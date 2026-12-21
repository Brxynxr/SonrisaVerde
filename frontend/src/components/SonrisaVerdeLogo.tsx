interface SonrisaVerdeLogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function SonrisaVerdeLogo({
  compact = false,
  inverted = false,
}: SonrisaVerdeLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-sonrisa-verde.svg"
        alt="Sonrisa Verde"
        className={`h-9 w-9 shrink-0 rounded-xl shadow-xs ${
          inverted ? "ring-1 ring-white/25" : ""
        }`}
      />
      <div className="leading-tight">
        <p
          className={`text-[15px] font-bold tracking-tight transition-colors ${
            inverted ? "text-white" : "text-[#0F291E]"
          }`}
        >
          Sonrisa{" "}
          <span className={inverted ? "text-[#8CE0A7]" : "text-[#1E563B]"}>Verde</span>
        </p>
        {!compact && (
          <p
            className={`text-[11px] font-medium transition-colors ${
              inverted ? "text-white/75" : "text-[#4C6155]"
            }`}
          >
            por Reciclando Sonrisas
          </p>
        )}
      </div>
    </div>
  );
}
