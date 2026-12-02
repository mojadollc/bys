'use client';
import { useState, useRef, useEffect } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface TooltipProps {
  content: string;
  title?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  /** icon size — default 'sm' */
  size?: 'sm' | 'md';
}

export function Tooltip({ content, title, placement = 'top', size = 'sm' }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  const positionCls: Record<string, string> = {
    top:    'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left:   'right-full top-1/2 -translate-y-1/2 mr-2',
    right:  'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-slate-400 hover:text-indigo-500 transition-colors focus:outline-none"
        aria-label="Help"
      >
        <HelpCircle className={iconCls} />
      </button>

      {open && (
        <div className={`absolute z-50 w-64 ${positionCls[placement]}`}>
          <div className="bg-slate-900 text-white rounded-xl shadow-xl p-3 text-xs leading-relaxed">
            {title && (
              <div className="flex items-center justify-between mb-1.5">
                <p className="font-semibold text-white">{title}</p>
                <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <p className="text-slate-300">{content}</p>
          </div>
          {/* Arrow */}
          <div className={`absolute w-2 h-2 bg-slate-900 rotate-45 ${
            placement === 'top'    ? 'top-full left-1/2 -translate-x-1/2 -mt-1' :
            placement === 'bottom' ? 'bottom-full left-1/2 -translate-x-1/2 -mb-1' :
            placement === 'left'   ? 'left-full top-1/2 -translate-y-1/2 -ml-1' :
                                     'right-full top-1/2 -translate-y-1/2 -mr-1'
          }`} />
        </div>
      )}
    </div>
  );
}
