'use client';
import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const CONTACT_INFO = [
  { icon: Mail,          label: 'Email',         value: 'hello@myluckywheels.com',      href: 'mailto:hello@myluckywheels.com' },
  { icon: Phone,         label: 'Phone / Viber', value: '+63 917 000 0000',            href: 'tel:+639170000000' },
  { icon: MessageCircle, label: 'Facebook',       value: 'fb.com/MyLuckyWheels',         href: 'https://fb.com/MyLuckyWheels' },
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
            Get in <span className="gradient-text">Touch</span>
          </h1>
          <p className="text-dark-100 text-xl max-w-xl">
            Our team is here to help — whether it's about a raffle, a slot, or a partnership.
          </p>
        </div>
      </div>

      <div className="container-bys py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Contact info */}
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-slate-900">Contact Information</h2>
            {CONTACT_INFO.map(({ icon: Icon, label, value, href }) => (
              <a key={label} href={href} className="flex items-start gap-4 group">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-500/20 transition-colors">
                  <Icon className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <p className="text-slate-500 text-xs uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-slate-900 font-medium">{value}</p>
                </div>
              </a>
            ))}

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mt-6">
              <h3 className="text-slate-900 font-semibold mb-3">Response Times</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex justify-between"><span>General inquiries</span><span className="text-slate-900">Within 24h</span></li>
                <li className="flex justify-between"><span>Winner claims</span><span className="text-slate-900">Within 4h</span></li>
                <li className="flex justify-between"><span>Compliance</span><span className="text-slate-900">Within 48h</span></li>
              </ul>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-2">
            {submitted ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10 text-center">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Message Received!</h3>
                <p className="text-slate-600 mb-6">Thanks for reaching out. We'll get back to you within 24 hours.</p>
                <Button variant="secondary" onClick={() => setSubmitted(false)}>Send Another Message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-2xl p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-900">Send a Message</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Full Name *</label>
                    <input name="name" required value={form.name} onChange={handleChange} placeholder="Your name" className="input" />
                  </div>
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Email Address *</label>
                    <input name="email" type="email" required value={form.email} onChange={handleChange} placeholder="you@example.com" className="input" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Phone / Viber (optional)</label>
                    <input name="phone" type="tel" inputMode="numeric" maxLength={11} pattern="09[0-9]{9}" value={form.phone} onChange={handleChange} placeholder="09000000000" className="input" />
                  </div>
                  <div>
                    <label className="block text-dark-200 text-sm mb-1.5">Subject *</label>
                    <select name="subject" value={form.subject} onChange={handleChange} className="input">
                      {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-dark-200 text-sm mb-1.5">Message *</label>
                  <textarea
                    name="message" required rows={5}
                    value={form.message} onChange={handleChange}
                    placeholder="How can we help you?"
                    className="input resize-none"
                  />
                </div>

                <Button type="submit" loading={loading} className="w-full py-4">
                  Send Message <Send className="w-4 h-4" />
                </Button>

                <p className="text-dark-400 text-xs text-center">
                  By submitting this form you agree to our{' '}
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
