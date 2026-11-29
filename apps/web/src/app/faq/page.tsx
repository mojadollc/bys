'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FAQS, FAQ_CATEGORIES } from '@/lib/data/content';

function AccordionItem({ question, answer, open, onToggle }: {
  question: string; answer: string; open: boolean; onToggle: () => void;
}) {
  return (
    <div className="border border-dark-500 rounded-xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-dark-700 transition-colors"
        onClick={onToggle}
      >
        <span className="text-white font-medium">{question}</span>
        <ChevronDown className={cn('w-5 h-5 text-brand-500 flex-shrink-0 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="px-5 pb-5 text-dark-100 text-sm leading-relaxed border-t border-dark-500 pt-4">
          {answer}
        </div>
      )}
    </div>
  );
}

export default function FaqPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [openId, setOpenId] = useState<string | null>('f1');

  const categories = ['All', ...FAQ_CATEGORIES];
  const filtered = activeCategory === 'All' ? FAQS : FAQS.filter((f) => f.category === activeCategory);

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <p className="text-brand-500 font-semibold text-sm uppercase tracking-widest mb-3">FAQ</p>
          <h1 className="text-5xl font-black text-white mb-4">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h1>
          <p className="text-dark-100 text-xl max-w-xl">
            Everything you need to know about BYS raffles, payments, winning, and more.
          </p>
        </div>
      </div>

      <div className="container-bys py-16">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          {/* Category sidebar */}
          <div className="lg:col-span-1">
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Categories</h3>
            <nav className="flex flex-row lg:flex-col gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium text-left transition-all',
                    activeCategory === cat
                      ? 'bg-brand-500 text-white'
                      : 'text-dark-100 hover:text-white hover:bg-dark-700',
                  )}
                >
                  {cat}
                </button>
              ))}
            </nav>
          </div>

          {/* Accordion */}
          <div className="lg:col-span-3 space-y-3">
            {filtered.map((faq) => (
              <AccordionItem
                key={faq.id}
                question={faq.question}
                answer={faq.answer}
                open={openId === faq.id}
                onToggle={() => setOpenId(openId === faq.id ? null : faq.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
