import { BookOpen, Send } from "lucide-react";
import { useState } from "react";
import { queryRagApi } from "../lib/api";
import type { RagQueryResponse } from "../lib/types";

interface RagAssistantProps {
  role: "organization" | "foundation";
}

const SUGGESTED_QUESTIONS: Record<"organization" | "foundation", string[]> = {
  organization: [
    "¿Qué debe traer la factura para que aprueben el hito?",
    "¿Puedo subir fotos donde salgan los niños?",
    "¿Qué necesito para obtener el Sello Renova?",
  ],
  foundation: [
    "¿Qué requisitos exige la DIAN para el Certificado de Donación?",
    "¿Qué reglas aplican para prevención de lavado de donantes?",
    "¿Qué datos sí pueden ir a Stellar Testnet?",
  ],
};

export function RagAssistant({ role }: RagAssistantProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RagQueryResponse | null>(null);

  async function handleAsk(qText?: string) {
    const query = (qText ?? question).trim();
    if (query.length < 5) return;
    setQuestion(query);
    setLoading(true);
    try {
      const res = await queryRagApi(query, role);
      setResult(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="surface-card p-6">
      <div>
        <h3 className="flex items-center gap-2 text-base font-semibold text-[#0F1F17]">
          <BookOpen className="h-4 w-4 text-[#1E563B]" />
          Asistente Normativo RAG (DIAN · Ley 1581 · RENOVA)
        </h3>
        <p className="mt-1 text-xs text-[#4C6155]">
          Consulta reglamentos compartidos entre la Fundación Reciclando Sonrisas y las organizaciones.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS[role].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleAsk(q)}
            className="rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-3.5 py-1.5 text-xs font-medium text-[#0F291E] transition-colors hover:border-[#8CB87E] hover:bg-[#EAF2E7]"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleAsk();
        }}
        className="mt-4 flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Pregunta sobre facturas DIAN, privacidad de menores o reglas RENOVA..."
          className="flex-1 rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-4 py-2.5 text-sm text-[#0F1F17] focus:border-[#1E563B] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {loading ? "Consultando…" : "Consultar"}
        </button>
      </form>

      {result && (
        <div className="animate-view-enter mt-5 space-y-3 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-5 text-sm">
          <div className="flex items-center justify-between text-xs text-[#4C6155]">
            <span className="font-semibold text-[#0F291E]">Respuesta fundamentada</span>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#1E563B]">
              motor: {result.provider_used}
            </span>
          </div>
          <p className="whitespace-pre-line leading-relaxed text-[#0F1F17]">{result.answer}</p>

          {result.citations.length > 0 && (
            <div className="border-t border-[#E1EAE0] pt-3">
              <p className="text-xs font-semibold text-[#4C6155]">Fuentes citadas:</p>
              <ul className="mt-1.5 space-y-1">
                {result.citations.map((c) => (
                  <li key={c.slug} className="text-xs text-[#0F291E]">
                    <span className="font-semibold">{c.title}</span> —{" "}
                    <span className="text-[#4C6155]">{c.source_label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[11px] text-[#4C6155]">{result.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
