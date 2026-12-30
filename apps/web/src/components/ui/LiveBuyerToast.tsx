'use client';
import { useEffect, useRef, useState } from 'react';
import { MapPin, Ticket } from 'lucide-react';

// ── Philippine data pools ────────────────────────────────────────────────────

const FIRST = [
  'Maria','Jose','Juan','Ana','Carlo','Liza','Mark','Grace','Ryan','Jessa',
  'Kevin','Kristine','Renz','Lovely','Arjay','Maricel','Jayson','Rowena',
  'Aldrin','Sheila','Noel','Hazel','Rommel','Aileen','Danilo','Marites',
  'Erwin','Jonalyn','Rodel','Vanessa','Alvin','Rosemarie','Gerry','Jennie',
  'Marvin','Cynthia','Nico','Florencia','Bong','Irene','Raffy','Lourdes',
  'Jhon','Melanie','Arnel','Cristina','Jomar','Analiza','Ricky','Teresita',
];

const LAST = [
  'Santos','Reyes','Cruz','Bautista','Ocampo','Garcia','Mendoza','Torres',
  'Flores','Villanueva','Ramos','Dela Cruz','Gonzales','Aquino','Diaz',
  'Castillo','Morales','Hernandez','Lim','Tan','Sy','Uy','Co','Chua',
  'Soriano','Pascual','Aguilar','Navarro','Domingo','Manalo','Tolentino',
  'Macaraeg','Buenaventura','Evangelista','Macapagal','Delos Santos',
];

const LOCATIONS = [
  'Quezon City','Manila','Makati','Pasig','Taguig','Caloocan','Marikina',
  'Parañaque','Las Piñas','Muntinlupa','Valenzuela','Malabon','Navotas',
  'Mandaluyong','San Juan','Pasay','Pateros','Cebu City','Davao City',
  'Zamboanga City','Cagayan de Oro','Iloilo City','Bacolod','General Santos',
  'Antipolo','Bacoor','Imus','Dasmariñas','Calamba','San Jose del Monte',
  'Biñan','Santa Rosa','Cabuyao','Lucena','Batangas City','Lipa','Tanauan',
  'Cabanatuan','San Fernando, Pampanga','Angeles City','Olongapo','Baguio City',
  'Dagupan','Vigan','Laoag','Tuguegarao','Iligan','Butuan','Cotabato City',
  'Tacloban','Ormoc','Legazpi','Naga City','Puerto Princesa','Tagaytay',
];

const SLOT_ACTIONS = [
  'just grabbed a slot',
  'just reserved a slot',
  'just picked a lucky number',
  'just joined the raffle',
  'just secured a slot',
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

function maskPhone(): string {
  const prefix = ['0917','0918','0919','0920','0921','0922','0923','0926',
                  '0927','0928','0929','0930','0935','0936','0939','0942',
                  '0945','0947','0948','0949','0950','0955','0956','0961',
                  '0966','0967','0977','0995','0996','0997','0998','0999'];
  const p = pick(prefix);
  const mid = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  const end = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `${p}***${end.slice(-3)}`;
}

function initials(first: string, last: string): string {
  return `${first[0]}${last[0]}`.toUpperCase();
}

const GRAD_PAIRS = [
  ['#FFBE0B','#FB5607'],
  ['#FB5607','#FF006E'],
  ['#8338EC','#3A86FF'],
  ['#3A86FF','#06D6A0'],
  ['#FF006E','#8338EC'],
  ['#06D6A0','#FFBE0B'],
];

interface Toast {
  id: number;
  first: string;
  last: string;
  phone: string;
  location: string;
  raffle: string;
  action: string;
  grad: string[];
  slot: number;
}

interface ActiveRaffle { id: string; title: string; maxTickets: number; }

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

// ── Component ────────────────────────────────────────────────────────────────

export default function LiveBuyerToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [raffles, setRaffles] = useState<ActiveRaffle[]>([]);
  const counterRef = useRef(0);
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch active raffles once
  useEffect(() => {
    fetch(`${BASE}/raffles`)
      .then((r) => r.json())
      .then((data: ActiveRaffle[]) => {
        const active = Array.isArray(data) ? data.filter((r: any) => r.status === 'ACTIVE') : [];
        setRaffles(active.length ? active : [{ id: 'demo', title: 'MyLuckyWheels Raffle', maxTickets: 15000 }]);
      })
      .catch(() => setRaffles([{ id: 'demo', title: 'MyLuckyWheels Raffle', maxTickets: 15000 }]));
  }, []);

  // Schedule toasts once raffles are loaded
  useEffect(() => {
    if (!raffles.length) return;

    function scheduleNext() {
      // Random interval 8–22 seconds
      const delay = 8000 + Math.random() * 14000;
      timerRef.current = setTimeout(() => {
        const raffle = pick(raffles);
        const first  = pick(FIRST);
        const last   = pick(LAST);
        const grad   = pick(GRAD_PAIRS);
        const id     = ++counterRef.current;

        const toast: Toast = {
          id,
          first,
          last,
          phone:    maskPhone(),
          location: pick(LOCATIONS),
          raffle:   raffle.title,
          action:   pick(SLOT_ACTIONS),
          grad,
          slot:     Math.floor(Math.random() * raffle.maxTickets) + 1,
        };

        setToasts((prev) => [...prev.slice(-2), toast]); // max 3 visible
        // Auto-dismiss after 5.5 s
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5500);
        scheduleNext();
      }, delay);
    }

    // First pop after 4–8 s
    timerRef.current = setTimeout(() => {
      scheduleNext();
    }, 4000 + Math.random() * 4000);

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [raffles]);

  if (!toasts.length) return null;

  return (
    <>
      <style>{`
        @keyframes toastIn {
          0%   { opacity: 0; transform: translateX(-110%) scale(0.92); }
          60%  { transform: translateX(4%) scale(1.01); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes toastOut {
          0%   { opacity: 1; transform: translateX(0) scale(1); }
          100% { opacity: 0; transform: translateX(-110%) scale(0.92); }
        }
        @keyframes pingRing {
          0%   { transform: scale(1);   opacity: 0.7; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes dotPulse {
          0%,100% { opacity: 1; }
          50%     { opacity: 0.3; }
        }
        .toast-enter { animation: toastIn 0.55s cubic-bezier(0.34,1.56,0.64,1) forwards; }
      `}</style>

      <div
        className="fixed bottom-6 left-4 z-[9999] flex flex-col gap-2.5 pointer-events-none"
        style={{ maxWidth: 'min(340px, calc(100vw - 2rem))' }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-enter pointer-events-auto"
          >
            <div
              className="relative flex items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl"
              style={{
                background: 'rgba(15,15,15,0.96)',
                border: '1px solid rgba(255,255,255,0.10)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
              }}
            >
              {/* Live dot */}
              <div className="absolute top-2.5 right-3 flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                  style={{ animation: 'dotPulse 1.4s ease-in-out infinite' }}
                />
              </div>

              {/* Avatar with ping ring */}
              <div className="relative flex-shrink-0">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${t.grad[0]}, ${t.grad[1]})`,
                    animation: 'pingRing 1.8s ease-out infinite',
                  }}
                />
                <div
                  className="relative w-10 h-10 rounded-full flex items-center justify-center font-black text-white text-sm"
                  style={{ background: `linear-gradient(135deg, ${t.grad[0]}, ${t.grad[1]})` }}
                >
                  {initials(t.first, t.last)}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Name + phone */}
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-white font-bold text-sm leading-tight">
                    {t.first} {t.last[0]}.
                  </span>
                  <span className="text-white/40 text-xs font-mono">{t.phone}</span>
                </div>

                {/* Action */}
                <p className="text-white/60 text-xs leading-snug mt-0.5">
                  <span
                    className="font-semibold"
                    style={{ color: t.grad[0] }}
                  >
                    {t.action}
                  </span>
                  {' '}on{' '}
                  <span className="text-white/80 font-medium truncate">{t.raffle}</span>
                </p>

                {/* Location + slot */}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="flex items-center gap-0.5 text-white/35 text-[10px]">
                    <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                    {t.location}
                  </span>
                  <span className="text-white/20 text-[10px]">·</span>
                  <span className="flex items-center gap-0.5 text-white/35 text-[10px]">
                    <Ticket className="w-2.5 h-2.5 flex-shrink-0" />
                    Slot #{t.slot.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
