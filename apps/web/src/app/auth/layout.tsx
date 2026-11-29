import type { Metadata } from 'next';
import Link from 'next/link';
import { Ticket } from 'lucide-react';

export const metadata: Metadata = { title: { template: '%s | BYS Auth', default: 'BYS Auth' } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-hero-gradient flex flex-col">
      {/* Minimal header */}
      <header className="py-6 px-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center shadow-brand">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">BYS<span className="text-brand-500">.</span></span>
        </Link>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>

      <footer className="py-6 text-center text-dark-300 text-xs">
        © {new Date().getFullYear()} BYS — Build Your Success
      </footer>
    </div>
  );
}
