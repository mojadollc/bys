'use client';
import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const CONTACT_INFO = [
  { icon: Mail,          label: 'Email',         value: 'hello@bys.ph',                href: 'mailto:hello@bys.ph' },
  { icon: Phone,         label: 'Phone / Viber', value: '+63 917 000 0000',            href: 'tel:+639170000000' },
  { icon: MessageCircle, label: 'Facebook',       value: 'fb.com/BYSRaffle',            href: 'https://fb.com/BYSRaffle' },
  { icon: MapPin,        label: 'Address',        value: 'Quezon City, Metro Manila',   href: '#' },
  { icon: Clock,         label: 'Hours',          value: 'Mon–Sat 9am–6pm PHT',         href: '#' },
];

const SUBJECTS = ['General Inquiry', 'Slot Purchase Help', 'Winner Claim', 'Partnership', 'Press & Media', 'Compliance'];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '' });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    setSubmitted(true);
  }

  return (
    <>
      <div className="bg-hero-gradient pt-[var(--nav-height)]">
        <div className="container-bys py-16">
          <p className="text-brand-500 font-semibold text-xs uppercase tracking-[0.2em] mb-3">Contact</p>
          <h1 className="text-5xl font-black text-white mb-4">
            Makipag-<span className="gradient-text">Ugnayan</span>
          </h1>
          <p className="text-dark-100 text-xl max-w-xl">
            Nandito ang aming team para tumulong. Maging tanong man ito tungkol sa raffle, slot, o partnership.
          </p>
        </div>
      </div>

      <div className="container-bys py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Contact info */}
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-white">Contact Information</h2>
            {CONTACT_INFO.map(({ icon: Icon, label, value, href }) => (
              <a key={label} href={href} className="flex items-start gap-4 group">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-500/20 transition-colors">
                  <Icon className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <p className="text-dark-300 text-xs uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-white font-medium">{value}</p>
                </div>
              </a>
            ))}

            <div className="bg-dark-800 border border-dark-500 rounded-2xl p-5 mt-6">
              <h3 className="text-white font-semibold mb-3">Response Times</h3>
              <ul className="space-y-2 text-sm text-dark-200">
                <li className="flex justify-between"><span>General inquiries</span><span className="text-white">Within 24h</span></li>
                <li className="flex justify-between"><span>Winner claims</span><span className="text-white">Within 4h</span></li>
                <li className="flex justify-between"><span>Compliance</span><span className="text-white">Within 48h</span></li>
              </ul>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-2">
            {submitted ? (
              <div className="bg-dark-800 border border-dark-500 rounded-2xl p-10 text-center">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-white mb-2">Natanggap ang Mensahe!</h3>
                <p className="text-dark-200 mb-6">Salamat sa pakikipag-ugnayan. Babalik kami sa loob ng 24 na oras.</p>
                <Button variant="secondary" onClick={() => setSubmitted(false)}>Magpadala ng Isa Pa</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-dark-800 border border-dark-500 rounded-2xl p-8 space-y-5">
                <h2 className="text-xl font-bold text-white">Magpadala ng Mensahe</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Buong Pangalan *</label>
                    <input name="name" required value={form.name} onChange={handleChange} placeholder="Iyong pangalan" className="input" />
                  </div>
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Email Address *</label>
                    <input name="email" type="email" required value={form.email} onChange={handleChange} placeholder="ikaw@example.com" className="input" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Phone / Viber (optional)</label>
                    <input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+63 9XX XXX XXXX" className="input" />
                  </div>
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Subject *</label>
                    <select name="subject" value={form.subject} onChange={handleChange} className="input">
                      {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-dark-200 text-sm mb-1.5">Mensahe *</label>
                  <textarea
                    name="message" required rows={5}
                    value={form.message} onChange={handleChange}
                    placeholder="Paano namin matutulungan kayo?"
                    className="input resize-none"
                  />
                </div>

                <Button type="submit" loading={loading} className="w-full py-4">
                  Ipadala ang Mensahe <Send className="w-4 h-4" />
                </Button>

                <p className="text-dark-400 text-xs text-center">
                  Sa pag-submit ng form na ito, sumasang-ayon ka sa aming{' '}
                  <a href="/privacy" className="text-brand-400 hover:underline">Privacy Policy</a>.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
