import { Section, SectionHeader } from '@/components/ui/Section';

const STEPS = [
  { step: '01', title: 'Choose a Raffle', desc: 'Browse our active raffles and select the prize vehicle you want to win. Each raffle has a fixed number of tickets.' },
  { step: '02', title: 'Buy Your Tickets', desc: 'Purchase one or more tickets securely. Each ticket gets a unique number. More tickets = better odds.' },
  { step: '03', title: 'Watch the Live Draw', desc: 'On draw day, we conduct a certified live draw streamed publicly. Every ticket number is entered into the system.' },
  { step: '04', title: 'Collect Your Car', desc: 'If your number is drawn, we contact you immediately and arrange full delivery of your prize vehicle to your door.' },
];

export function HowItWorksSection() {
  return (
    <Section>
      <SectionHeader
        eyebrow="How It Works"
        title={<>Four Steps to Your <span className="gradient-text">Dream Car</span></>}
        subtitle="Simple, transparent, and fair. Here's exactly how MyLuckyWheels raffles work."
        centered
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {STEPS.map(({ step, title, desc }, i) => (
          <div key={step} className="relative">
            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div className="hidden lg:block absolute top-8 left-[calc(100%-1rem)] w-8 h-px bg-dark-400 z-10" />
            )}
            <div className="card p-6 h-full">
              <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4">
                <span className="text-brand-500 font-black text-lg">{step}</span>
              </div>
              <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
              <p className="text-dark-100 text-sm leading-relaxed">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
