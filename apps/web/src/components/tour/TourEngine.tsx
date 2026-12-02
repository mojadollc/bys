'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { X, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

export interface TourStep {
  /** CSS selector or element id to spotlight. null = center modal */
  target?: string;
  title: string;
  body: string;
  /** Where to place the tooltip relative to target */
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

interface Rect { top: number; left: number; width: number; height: number }

const PAD = 12; // spotlight padding

function getRect(selector: string): Rect | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top + window.scrollY, left: r.left + window.scrollX, width: r.width, height: r.height };
}

function SpotlightOverlay({ rect, onSkip }: { rect: Rect | null; onSkip: () => void }) {
  if (!rect) {
    // Full-screen dim for center modals
    return <div className="fixed inset-0 bg-black/60 z-[9998]" onClick={onSkip} />;
  }
  const t = rect.top - PAD;
  const l = rect.left - PAD;
  const w = rect.width + PAD * 2;
  const h = rect.height + PAD * 2;
  return (
    <div className="fixed inset-0 z-[9998] pointer-events-none">
      {/* top */}
      <div className="absolute inset-x-0 top-0 bg-black/60 pointer-events-auto" style={{ height: t }} onClick={onSkip} />
      {/* bottom */}
      <div className="absolute inset-x-0 bottom-0 bg-black/60 pointer-events-auto" style={{ top: t + h }} onClick={onSkip} />
      {/* left */}
      <div className="absolute bg-black/60 pointer-events-auto" style={{ top: t, left: 0, width: l, height: h }} onClick={onSkip} />
      {/* right */}
      <div className="absolute bg-black/60 pointer-events-auto" style={{ top: t, left: l + w, right: 0, height: h }} onClick={onSkip} />
      {/* spotlight ring */}
      <div
        className="absolute rounded-xl ring-2 ring-indigo-400 ring-offset-0 shadow-[0_0_0_4px_rgba(99,102,241,0.3)]"
        style={{ top: t, left: l, width: w, height: h }}
      />
    </div>
  );
}

function TooltipCard({
  step, rect, index, total, onNext, onPrev, onSkip,
}: {
  step: TourStep; rect: Rect | null; index: number; total: number;
  onNext: () => void; onPrev: () => void; onSkip: () => void;
}) {
  const isLast = index === total - 1;
  const cardRef = useRef<HTMLDivElement>(null);

  // Position card relative to spotlight rect
  const style: React.CSSProperties = { position: 'fixed', zIndex: 9999 };
  if (!rect) {
    style.top = '50%'; style.left = '50%';
    style.transform = 'translate(-50%, -50%)';
  } else {
    const placement = step.placement ?? 'bottom';
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = 320;
    const cardH = 200;

    if (placement === 'bottom') {
      style.top  = Math.min(rect.top - window.scrollY + rect.height + PAD + 8, vh - cardH - 8);
      style.left = Math.max(8, Math.min(rect.left - window.scrollX + rect.width / 2 - cardW / 2, vw - cardW - 8));
    } else if (placement === 'top') {
      style.top  = Math.max(8, rect.top - window.scrollY - cardH - PAD - 8);
      style.left = Math.max(8, Math.min(rect.left - window.scrollX + rect.width / 2 - cardW / 2, vw - cardW - 8));
    } else if (placement === 'right') {
      style.top  = Math.max(8, Math.min(rect.top - window.scrollY + rect.height / 2 - cardH / 2, vh - cardH - 8));
      style.left = Math.min(rect.left - window.scrollX + rect.width + PAD + 8, vw - cardW - 8);
    } else {
      style.top  = Math.max(8, Math.min(rect.top - window.scrollY + rect.height / 2 - cardH / 2, vh - cardH - 8));
      style.left = Math.max(8, rect.left - window.scrollX - cardW - PAD - 8);
    }
  }

  // Keyboard nav
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight' || e.key === 'Enter') onNext();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'Escape') onSkip();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNext, onPrev, onSkip]);

  return (
    <div
      ref={cardRef}
      style={style}
      className="w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
            {index + 1} / {total}
          </span>
          <p className="text-sm font-bold text-slate-900">{step.title}</p>
        </div>
        <button onClick={onSkip} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <p className="px-4 pb-4 text-sm text-slate-600 leading-relaxed">{step.body}</p>

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-1.5 pb-3">
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} className={`rounded-full transition-all ${i === index ? 'w-4 h-1.5 bg-indigo-600' : 'w-1.5 h-1.5 bg-slate-200'}`} />
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-100">
        <button
          onClick={onPrev}
          disabled={index === 0}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-30 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        <button
          onClick={onNext}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
            isLast
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          {isLast ? <><CheckCircle2 className="w-3.5 h-3.5" /> Done</> : <>Next <ArrowRight className="w-3.5 h-3.5" /></>}
        </button>
      </div>
    </div>
  );
}

interface TourEngineProps {
  steps: TourStep[];
  storageKey: string;       // localStorage key — tour won't show again after completion
  onDone?: () => void;
  autoStart?: boolean;      // start immediately (default true)
}

export function TourEngine({ steps, storageKey, onDone, autoStart = true }: TourEngineProps) {
  const [active, setActive]   = useState(false);
  const [index, setIndex]     = useState(0);
  const [rect, setRect]       = useState<Rect | null>(null);

  const step = steps[index];

  const updateRect = useCallback(() => {
    if (!step?.target) { setRect(null); return; }
    const r = getRect(step.target);
    setRect(r);
    if (r) {
      // Scroll target into view
      const el = document.querySelector(step.target);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [step]);

  useEffect(() => {
    if (!autoStart) return;
    const seen = localStorage.getItem(storageKey);
    if (!seen) setActive(true);
  }, [autoStart, storageKey]);

  useEffect(() => {
    if (!active) return;
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [active, index, updateRect]);

  function next() {
    if (index < steps.length - 1) { setIndex((i) => i + 1); }
    else { finish(); }
  }
  function prev() { if (index > 0) setIndex((i) => i - 1); }
  function finish() {
    localStorage.setItem(storageKey, '1');
    setActive(false);
    onDone?.();
  }

  if (!active) return null;

  return (
    <>
      <SpotlightOverlay rect={rect} onSkip={finish} />
      <TooltipCard
        step={step} rect={rect} index={index} total={steps.length}
        onNext={next} onPrev={prev} onSkip={finish}
      />
    </>
  );
}

/** Call this to manually restart a tour (e.g. from Help page) */
export function resetTour(storageKey: string) {
  localStorage.removeItem(storageKey);
}
