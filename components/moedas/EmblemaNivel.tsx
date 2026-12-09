/** Escudo do nível na Guilda GetFesta: cor do nível, número no centro. */
export default function EmblemaNivel({ numero, cor, className = "h-12 w-12" }: { numero: number; cor: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 56" className={className} aria-hidden>
      <path d="M24 2 44 9v17c0 13-8.5 22.5-20 28C12.500 48.500 4 39 4 26V9Z" fill="#1b1233" stroke={cor} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 7.500 39.500 13v13c0 10.200-6.400 17.800-15.500 22.500C14.900 43.800 8.500 36.200 8.500 26V13Z" fill={cor} fillOpacity="0.18" />
      <path d="M24 12 26.300 17.300l5.700.5-4.300 3.800 1.300 5.600L24 24.200l-5 3 1.300-5.600-4.300-3.800 5.700-.5Z" fill={cor} />
      <text x="24" y="43" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="inherit">
        {numero}
      </text>
    </svg>
  );
}
