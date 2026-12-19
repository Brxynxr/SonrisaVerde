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
    <section className="rounded-xl border border-[#E3E9DF] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B4332]">
            <BookOpen className="h-4 w-4 text-[#2D6A4F]" />
            Asistente Normativo RAG (DIAN · Ley 1581 · RENOVA)
          </h3>
          <p className="mt-1 text-xs text-[#4B5D52]">
            Consulta reglamentos compartidos entre la Fundación Reciclando Sonrisas y las organizaciones.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTED_QUESTIONS[role].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleAsk(q)}
            className="rounded-full border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-1 text-xs text-[#1B4332] hover:border-[#8CB87E] hover:bg-[#EEF4EB]"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Pregunta sobre facturas DIAN, privacidad de menores o reglas RENOVA..."
          className="flex-1 rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-2 text-sm text-[#132219] focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white hover:bg-[#2D6A4F] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {loading ? "Consultando..." : "Consultar"}
        </button>
      </form>

      {result && (
        <div className="mt-4 space-y-3 rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-4 text-sm">
          <div className="flex items-center justify-between text-xs text-[#4B5D52]">
            <span className="font-medium text-[#1B4332]">Respuesta basada en reglamentos</span>
            <span className="font-mono">motor: {result.provider_used}</span>
          </div>
          <p className="whitespace-pre-line leading-relaxed text-[#132219]">{result.answer}</p>

          {result.citations.length > 0 && (
            <div className="border-t border-[#E3E9DF] pt-2.5">
              <p className="text-xs font-medium text-[#4B5D52]">Fuentes citadas:</p>
              <ul className="mt-1.5 space-y-1">
                {result.citations.map((c) => (
                  <li key={c.slug} className="text-xs text-[#1B4332]">
                    <span className="font-semibold">{c.title}</span> —{" "}
                    <span className="text-[#4B5D52]">{c.source_label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[11px] text-[#4B5D52]">{result.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
