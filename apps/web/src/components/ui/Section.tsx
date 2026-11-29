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
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  centered?: boolean;
}) {
  return (
    <div className={cn('mb-12', centered && 'text-center')}>
      {eyebrow && (
        <p className="text-brand-500 font-semibold text-sm uppercase tracking-widest mb-3">{eyebrow}</p>
      )}
      <h2 className="section-title mb-4">{title}</h2>
      {subtitle && <p className="section-subtitle max-w-2xl">{subtitle}</p>}
    </div>
  );
}
