'use client';
import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FAQS, FAQ_CATEGORIES } from '@/lib/data/content';

function AccordionItem({ question, answer, open, onToggle }: {
  question: string; answer: string; open: boolean; onToggle: () => void;
}) {
  return (
    <div className={cn('border rounded-xl overflow-hidden transition-colors', open ? 'border-brand-500/40 bg-dark-800' : 'border-dark-500 bg-dark-800 hover:border-dark-400')}>
      <button
        className="w-full flex items-center justify-between gap-4 p-5 text-left"
        onClick={onToggle}
      >
        <span className="text-white font-medium leading-snug">{question}</span>
        <ChevronDown className={cn('w-5 h-5 text-brand-500 flex-shrink-0 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="px-5 pb-5 text-dark-100 text-sm leading-relaxed border-t border-dark-600 pt-4">
          {answer}
        </div>
      )}
    </div>
  );
}

export default function FaqPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [openId, setOpenId] = useState<string | null>('f1');
  const [search, setSearch] = useState('');

  const categories = ['All', ...FAQ_CATEGORIES];
  const filtered = FAQS.filter((f) => {
    const matchCat = activeCategory === 'All' || f.category === activeCategory;
    const matchSearch = !search || f.question.toLowerCase().includes(search.toLowerCase()) || f.answer.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <p className="text-brand-500 font-semibold text-xs uppercase tracking-[0.2em] mb-3">FAQ</p>
          <h1 className="text-5xl font-black text-white mb-4">
            Mga Madalas na <span className="gradient-text">Tanong</span>
          </h1>
          <p className="text-dark-100 text-xl max-w-xl mb-8">
            Lahat ng kailangan mong malaman tungkol sa BYS raffles, payments, at pagwawagi.
          </p>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300" />
            <input
              type="text"
              placeholder="Maghanap ng tanong..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-11 w-full"
            />
          </div>
        </div>
      </div>

      <div className="container-bys py-16">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          {/* Category sidebar */}
          <div className="lg:col-span-1">
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-[0.15em]">Categories</h3>
            <nav className="flex flex-row lg:flex-col gap-2 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    'px-4 py-2.5 rounded-xl text-sm font-medium text-left transition-all',
                    activeCategory === cat
                      ? 'bg-brand-500 text-white shadow-brand'
                      : 'text-dark-200 hover:text-white hover:bg-dark-700 bg-dark-800 border border-dark-500',
                  )}
                >
                  {cat}
                </button>
              ))}
            </nav>
          </div>

          {/* Accordion */}
          <div className="lg:col-span-3 space-y-3">
            {filtered.length === 0 ? (
              <div className="text-center py-16 text-dark-300">
                <p className="text-lg">Walang nahanap na tanong.</p>
                <button onClick={() => { setSearch(''); setActiveCategory('All'); }} className="text-brand-400 text-sm mt-2 hover:underline">I-clear ang filter</button>
              </div>
            ) : (
              filtered.map((faq) => (
                <AccordionItem
                  key={faq.id}
                  question={faq.question}
                  answer={faq.answer}
                  open={openId === faq.id}
                  onToggle={() => setOpenId(openId === faq.id ? null : faq.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
