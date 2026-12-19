"""RAG Normativo Compartido (DIAN, ESAL, Ley 1581, SARLAFT y Reglamento RENOVA).

Combina archivos Markdown curados en `backend/app/knowledge_base/` con documentos
adicionales cargados por la Fundación desde PostgreSQL (`regulations`).
Usa recuperación léxica ligera (cero dependencias vectoriales externas, <10 ms)
y síntesis opcional con Groq (`openai/gpt-oss-20b`) con fallback determinista local.
"""

from __future__ import annotations

import math
import os
import re
import unicodedata
from pathlib import Path
from typing import Literal

import httpx
from pydantic import BaseModel, Field

from .pii_guard import scan_and_redact_pii

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
KNOWLEDGE_BASE_DIR = Path(__file__).resolve().parents[1] / "knowledge_base"
LEGAL_DISCLAIMER = (
    "Orientación informativa basada en los reglamentos cargados por la Fundación Reciclando Sonrisas; "
    "no reemplaza concepto jurídico ni contable oficial."
)

_STOPWORDS = {
    "de", "la", "que", "el", "en", "y", "a", "los", "del", "se", "las", "por",
    "un", "para", "con", "no", "una", "su", "al", "lo", "como", "mas", "pero",
    "sus", "le", "ya", "o", "este", "si", "porque", "esta", "entre", "cuando",
    "muy", "sin", "sobre", "tambien", "me", "hasta", "hay", "donde", "quien",
    "desde", "todo", "nos", "durante", "todos", "uno", "les", "ni", "contra",
    "otros", "ese", "eso", "ante", "ellos", "e", "esto", "mi", "antes", "unos",
    "que", "cual", "puede", "puedo", "debe", "deben", "son", "ser", "es", "tiene",
}


class RegulationDocument(BaseModel):
    slug: str
    title: str
    category: str
    source_label: str
    content: str


class RagCitation(BaseModel):
    slug: str
    title: str
    category: str
    source_label: str
    excerpt: str
    score: float


class RagQueryRequest(BaseModel):
    question: str = Field(..., min_length=5, max_length=1000)
    role: Literal["organization", "foundation", "donor", "public"] = "organization"
    top_k: int = Field(default=3, ge=1, le=5)


class RagQueryResponse(BaseModel):
    answer: str
    citations: list[RagCitation]
    provider_used: Literal["groq", "fallback"]
    disclaimer: str = LEGAL_DISCLAIMER
    pii_warnings: list[str] = Field(default_factory=list)


def _normalize_text(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text.lower())
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def _tokenize(text: str) -> list[str]:
    cleaned = _normalize_text(text)
    tokens = re.findall(r"[a-z0-9]{3,}", cleaned)
    return [t for t in tokens if t not in _STOPWORDS]


def _parse_markdown_doc(path: Path) -> RegulationDocument:
    raw = path.read_text(encoding="utf-8")
    meta = {
        "slug": path.stem.replace("_", "-"),
        "title": path.stem.replace("_", " ").title(),
        "category": "Normativa",
        "source_label": path.name,
    }
    body = raw
    if raw.startswith("---"):
        parts = raw.split("---", 2)
        if len(parts) == 3:
            fm_lines = parts[1].strip().splitlines()
            for line in fm_lines:
                if ":" in line:
                    k, v = line.split(":", 1)
                    k_clean = k.strip()
                    if k_clean in meta:
                        meta[k_clean] = v.strip().strip('"').strip("'")
            body = parts[2].strip()
    return RegulationDocument(
        slug=meta["slug"],
        title=meta["title"],
        category=meta["category"],
        source_label=meta["source_label"],
        content=body,
    )


def load_base_documents(kb_dir: Path | None = None) -> list[RegulationDocument]:
    """Carga los documentos normativos Markdown de `knowledge_base/`."""
    target_dir = kb_dir or KNOWLEDGE_BASE_DIR
    if not target_dir.exists():
        return []
    docs = [_parse_markdown_doc(p) for p in sorted(target_dir.glob("*.md"))]
    return docs


def retrieve_relevant_chunks(
    question: str,
    *,
    extra_documents: list[RegulationDocument] | None = None,
    top_k: int = 3,
) -> list[RagCitation]:
    """Recupera los fragmentos más relevantes usando puntaje TF-IDF ligero."""
    docs_by_slug: dict[str, RegulationDocument] = {
        d.slug: d for d in load_base_documents()
    }
    for extra in extra_documents or []:
        docs_by_slug[extra.slug] = extra

    all_docs = list(docs_by_slug.values())
    if not all_docs:
        return []

    query_tokens = _tokenize(question)
    if not query_tokens:
        return [
            RagCitation(
                slug=d.slug,
                title=d.title,
                category=d.category,
                source_label=d.source_label,
                excerpt=d.content[:320].strip(),
                score=0.1,
            )
            for d in all_docs[:top_k]
        ]

    # Document frequency para ponderar términos específicos (ej. "dian", "1581", "factura", "menores")
    doc_token_sets = [set(_tokenize(f"{d.title} {d.category} {d.content}")) for d in all_docs]
    total_docs = len(all_docs)
    idf: dict[str, float] = {}
    for tok in set(query_tokens):
        df = sum(1 for s in doc_token_sets if tok in s)
        idf[tok] = math.log((total_docs + 1) / (df + 1)) + 1.0

    scored: list[RagCitation] = []
    for doc in all_docs:
        paragraphs = [p.strip() for p in re.split(r"\n{2,}", doc.content) if len(p.strip()) > 30]
        if not paragraphs:
            paragraphs = [doc.content]

        best_para = paragraphs[0]
        best_score = 0.0
        title_tokens = set(_tokenize(f"{doc.title} {doc.category}"))

        for para in paragraphs:
            para_tokens = _tokenize(para)
            para_set = set(para_tokens)
            score = 0.0
            for qt in query_tokens:
                if qt in para_set:
                    score += idf.get(qt, 1.0) * 1.5
                elif any(pt.startswith(qt[:4]) for pt in para_set if len(qt) >= 4):
                    score += idf.get(qt, 1.0) * 0.6
                if qt in title_tokens:
                    score += idf.get(qt, 1.0) * 0.8
            if score > best_score:
                best_score = score
                best_para = para

        if best_score > 0:
            clean_excerpt = re.sub(r"\s+", " ", best_para).strip()[:360]
            scored.append(
                RagCitation(
                    slug=doc.slug,
                    title=doc.title,
                    category=doc.category,
                    source_label=doc.source_label,
                    excerpt=clean_excerpt,
                    score=round(best_score, 3),
                )
            )

    scored.sort(key=lambda c: c.score, reverse=True)
    if not scored:
        return [
            RagCitation(
                slug=all_docs[0].slug,
                title=all_docs[0].title,
                category=all_docs[0].category,
                source_label=all_docs[0].source_label,
                excerpt=re.sub(r"\s+", " ", all_docs[0].content)[:320],
                score=0.0,
            )
        ]
    return scored[:top_k]


def _synthesize_with_groq(
    question: str,
    role: str,
    citations: list[RagCitation],
    api_key: str,
    model: str,
) -> str:
    context_blocks = "\n\n".join(
        f"[{idx + 1}] {c.title} ({c.source_label}):\n{c.excerpt}"
        for idx, c in enumerate(citations)
    )
    system_prompt = (
        "Eres el Asistente Normativo RAG del programa RENOVA de la Fundación Reciclando Sonrisas "
        "(Colombia). Responde de forma clara, práctica y concisa en español usando EXCLUSIVAMENTE "
        "los fragmentos de reglamentos suministrados. Cita siempre el título o norma fuente entre paréntesis. "
        "Nunca inventes artículos ni solicites datos personales."
    )
    user_prompt = (
        f"Rol que consulta: {role}\n"
        f"Pregunta: {question}\n\n"
        f"Fragmentos de reglamentos recuperados:\n{context_blocks}"
    )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "temperature": 0.15,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    with httpx.Client(timeout=10.0) as client:
        response = client.post(GROQ_CHAT_URL, headers=headers, json=payload)
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"].strip()


def query_regulations(
    request: RagQueryRequest,
    *,
    extra_documents: list[RegulationDocument] | None = None,
    use_external_llm: bool = True,
) -> RagQueryResponse:
    """Responde una consulta normativa citando exactamente las fuentes recuperadas."""
    scan = scan_and_redact_pii(request.question)
    clean_question = scan.redacted_text
    citations = retrieve_relevant_chunks(
        clean_question,
        extra_documents=extra_documents,
        top_k=request.top_k,
    )

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip()
    provider_setting = os.getenv("AI_PROVIDER", "groq").strip().lower()

    if use_external_llm and provider_setting != "fallback" and api_key and citations:
        try:
            answer = _synthesize_with_groq(clean_question, request.role, citations, api_key, model)
            return RagQueryResponse(
                answer=answer,
                citations=citations,
                provider_used="groq",
                pii_warnings=scan.warnings,
            )
        except Exception:
            pass

    if not citations:
        fallback_answer = (
            "No se encontraron fragmentos específicos en la base normativa cargada. "
            "Consulta directamente al equipo administrativo de la Fundación Reciclando Sonrisas."
        )
    else:
        bullets = "\n".join(
            f"• {c.title} ({c.source_label}): {c.excerpt}"
            for c in citations
        )
        fallback_answer = (
            f"Según los reglamentos cargados para {request.role}, esto aplica a tu consulta:\n{bullets}"
        )

    return RagQueryResponse(
        answer=fallback_answer,
        citations=citations,
        provider_used="fallback",
        pii_warnings=scan.warnings,
    )
