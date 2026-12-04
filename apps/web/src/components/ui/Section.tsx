import { cn } from '@/lib/utils';

interface SectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  dark?: boolean;
}

export function Section({ children, className, id, dark }: SectionProps) {
  return (
    <section
      id={id}
      className={cn('section-pad', dark ? 'bg-dark-800' : 'bg-dark-900', className)}
    >
      <div className="container-bys">{children}</div>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  centered = false,
  dark = false,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  centered?: boolean;
  dark?: boolean;
}) {
  return (
    <div className={cn('mb-8', centered && 'text-center')}>
      {eyebrow && (
        <p className="text-brand-500 font-semibold text-sm uppercase tracking-widest mb-3">{eyebrow}</p>
      )}
      <h2 className={cn('text-3xl md:text-4xl font-bold mb-4', dark ? 'text-white' : 'text-slate-900')}>{title}</h2>
      {subtitle && <p className={cn('text-lg leading-relaxed max-w-2xl', dark ? 'text-slate-300' : 'text-slate-600')}>{subtitle}</p>}
    </div>
  );
}
