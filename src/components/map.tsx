/** A drawn map. No map service is loaded, so no visitor data goes to one. */
export function StudioMap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 700 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map showing the studio on Balsa Lane" className={className}>
      <rect width="700" height="480" className="fill-map" />
      <g fill="none" strokeLinecap="round" className="stroke-map-road">
        <path d="M-20 130C140 118 300 150 720 96" strokeWidth="22" />
        <path d="M-20 300C180 288 420 322 720 270" strokeWidth="30" />
        <path d="M150-20c-14 160 6 330-20 520M360-20c-6 180 10 330-8 520M560-20c14 170-14 330 10 520" strokeWidth="16" />
        <path d="M-20 420c220-14 460 30 740-40" strokeWidth="12" />
      </g>
      <path d="M600 480c-20-90 30-170 100-190v190z" className="fill-map-park" />
      <circle cx="357" cy="298" r="54" opacity=".28" className="fill-map-pin" />
      <path d="M357 300c-22-28-34-44-34-62a34 34 0 0 1 68 0c0 18-12 34-34 62z" className="fill-map-pin" />
      <circle cx="357" cy="238" r="12" className="fill-map" />
    </svg>
  );
}
