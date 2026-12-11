'use client';

const LIGHTS = [
  { color: '#FF006E', delay: 0 },
  { color: '#FFBE0B', delay: 0.4 },
  { color: '#22c55e', delay: 0.8 },
  { color: '#3A86FF', delay: 1.2 },
  { color: '#FB5607', delay: 0.2 },
  { color: '#FF006E', delay: 1.6 },
  { color: '#FFBE0B', delay: 0.6 },
  { color: '#22c55e', delay: 1.0 },
];

export function PricePill({ price }: { price: string }) {
  return (
    <div
      className="relative flex items-center gap-2 px-4 py-2.5 rounded-2xl overflow-visible"
      style={{ background: 'rgba(255,190,11,0.1)', border: '1px solid rgba(255,190,11,0.35)' }}
    >
      {/* ★ Starburst promo badge ★ */}
      <div
        className="absolute pointer-events-none z-20"
        style={{ top: '-14px', right: '-14px', width: '44px', height: '44px', animation: 'starSpin 6s linear infinite' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
            clipPath: 'polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)',
            filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.9))',
          }}
        />
        <span
          className="absolute inset-0 flex items-center justify-center text-white font-black text-center leading-none"
          style={{ fontSize: '8px', textShadow: '0 1px 2px rgba(0,0,0,0.5)', paddingTop: '2px' }}
        >
          PER<br/>SLOT
        </span>
      </div>
      {/* ── Santa hat — positioned top-left corner of pill ── */}
      <div
        className="absolute pointer-events-none"
        style={{ top: '-22px', left: '6px', width: '36px', height: '36px' }}
      >
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{ animation: 'hatWobble 2.4s ease-in-out infinite', transformOrigin: 'bottom center', overflow: 'visible' }}>
          {/* White brim */}
          <ellipse cx="18" cy="28" rx="16" ry="5" fill="white" opacity="0.95" />
          {/* Red cone */}
          <path d="M18 26 L8 28 L16 4 Q18 0 20 4 L28 28 Z" fill="#e53e3e" />
          {/* Highlight on cone */}
          <path d="M18 26 L16 4 Q18 0 19 4 L22 26 Z" fill="#fc8181" opacity="0.5" />
          {/* White pompom */}
          <circle cx="18" cy="4" r="4.5" fill="white" opacity="0.97"
            style={{ animation: 'pompomBounce 2.4s ease-in-out infinite', transformOrigin: '18px 4px' }} />
          {/* Pompom shine */}
          <circle cx="16.5" cy="2.5" r="1.2" fill="white" opacity="0.6" />
        </svg>
      </div>

      {/* ── Christmas lights string — sits along top edge of pill ── */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-around px-2 pointer-events-none"
        style={{ transform: 'translateY(-8px)' }}>
        {LIGHTS.map((l, i) => (
          <div key={i} className="flex flex-col items-center" style={{ gap: '1px' }}>
            {/* Wire drop */}
            <div style={{ width: '1px', height: `${4 + (i % 3) * 2}px`, background: 'rgba(255,255,255,0.25)' }} />
            {/* Bulb */}
            <div
              style={{
                width: '6px',
                height: '8px',
                borderRadius: '2px 2px 3px 3px',
                background: l.color,
                boxShadow: `0 0 6px 2px ${l.color}`,
                animation: `bulbBlink 1.8s ${l.delay}s ease-in-out infinite`,
              }}
            />
          </div>
        ))}
      </div>

      {/* ── Price content ── */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest leading-none mb-0.5" style={{ color: '#FFBE0B' }}>Per Slot</p>
        <p className="text-2xl sm:text-3xl font-black text-white leading-none">{price}</p>
      </div>

      <style>{`
        @keyframes hatWobble {
          0%,100% { transform: rotate(-6deg) translateY(0px); }
          25%      { transform: rotate(4deg)  translateY(-2px); }
          50%      { transform: rotate(-3deg) translateY(-1px); }
          75%      { transform: rotate(5deg)  translateY(-3px); }
        }
        @keyframes pompomBounce {
          0%,100% { transform: scale(1); }
          50%      { transform: scale(1.18); }
        }
        @keyframes bulbBlink {
          0%,100% { opacity: 1; }
          45%,55% { opacity: 0.12; filter: brightness(0.2); }
        }
        @keyframes starSpin {
          0%   { transform: rotate(0deg) scale(1); }
          50%  { transform: rotate(180deg) scale(1.12); }
          100% { transform: rotate(360deg) scale(1); }
        }
      `}</style>
    </div>
  );
}
