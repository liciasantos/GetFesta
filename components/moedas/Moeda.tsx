/** Moeda da Guilda GetFesta em SVG (sem imagem pesada): ouro com borda de contas
 * e um balão gravado no centro. */
export default function Moeda({ className = "h-6 w-6", titulo }: { className?: string; titulo?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <defs>
        <linearGradient id="moeda-g" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffe28a" />
          <stop offset="0.55" stopColor="#f5b82e" />
          <stop offset="1" stopColor="#b97a06" />
        </linearGradient>
        <linearGradient id="moeda-miolo" x1="14" y1="10" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff1bd" />
          <stop offset="1" stopColor="#f0b43a" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22.5" fill="#8f5d05" />
      <circle cx="24" cy="24" r="21.5" fill="url(#moeda-g)" />
      {/* borda de contas, como moeda de baú */}
      <circle cx="24" cy="24" r="19" fill="none" stroke="#9a6405" strokeOpacity="0.7" strokeWidth="1.6" strokeDasharray="1.6 2.2" strokeLinecap="round" />
      <circle cx="24" cy="24" r="15.5" fill="url(#moeda-miolo)" stroke="#a86f06" strokeOpacity="0.6" strokeWidth="1.2" />
      {/* balão gravado */}
      <path d="M24 12.5c-4 0-6.6 3-6.6 6.6 0 3.9 2.9 7 6.6 8.2 3.7-1.2 6.6-4.3 6.6-8.2 0-3.6-2.6-6.6-6.6-6.6Z" fill="#fff8de" stroke="#a86f06" strokeOpacity="0.65" strokeWidth="1" />
      <path d="m24 27.3-1.5 2h3Z" fill="#a86f06" fillOpacity="0.75" />
      <path d="M24 29.4c-1 2-1 3.6 0 5.6" fill="none" stroke="#a86f06" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
      <path d="M20.6 16.4c.6-1.3 1.7-2.1 3-2.3" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
