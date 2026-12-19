interface SonrisaVerdeLogoProps {
  compact?: boolean;
}

export function SonrisaVerdeLogo({ compact = false }: SonrisaVerdeLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-sonrisa-verde.svg"
        alt="Sonrisa Verde"
        className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
      />
      <div className="leading-tight">
        <p className="text-[15px] font-bold tracking-tight text-[#1B4332]">
          Sonrisa <span className="text-[#2D6A4F]">Verde</span>
        </p>
        {!compact && (
          <p className="text-[11px] font-medium text-[#4B5D52]">
            por Reciclando Sonrisas
          </p>
        )}
      </div>
    </div>
  );
}
