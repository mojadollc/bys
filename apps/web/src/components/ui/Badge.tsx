import { cn } from '@/lib/utils';

type BadgeVariant = 'orange' | 'green' | 'blue' | 'gray' | 'red' | 'purple';

const variants: Record<BadgeVariant, string> = {
  orange: 'badge-orange',
  green:  'badge-green',
  blue:   'badge-blue',
  gray:   'badge-gray',
  red:    'badge bg-red-500/20 text-red-400 border border-red-500/30',
  purple: 'badge bg-purple-500/20 text-purple-400 border border-purple-500/30',
};

export function Badge({ label, variant = 'orange', className }: { label: string; variant?: BadgeVariant; className?: string }) {
  return <span className={cn(variants[variant], className)}>{label}</span>;
}

export function badgeVariantForStatus(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    ACTIVE: 'green', LIVE: 'green', NEW: 'blue', CERTIFIED: 'blue',
    USED: 'gray', UPCOMING: 'purple', ENDED: 'gray', CANCELLED: 'red',
    FEATURED: 'orange', HOT: 'red', ELECTRIC: 'blue', RARE: 'purple',
    'RAFFLE PRIZE': 'orange', 'ULTRA LUXURY': 'purple', 'COMING SOON': 'purple',
    'LIVE NOW': 'green',
  };
  return map[status] ?? 'gray';
}
