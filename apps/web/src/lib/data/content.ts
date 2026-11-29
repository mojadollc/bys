import type { Campaign, Event, FaqItem, Testimonial, TrustStat } from '@bys/types';

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'c1',
    title: 'Win a Toyota Fortuner GR Sport',
    subtitle: 'Grand Prize Raffle — Limited Slots',
    description: 'Enter our flagship raffle for a chance to drive home in a brand-new Toyota Fortuner GR Sport worth ₱2,498,000. Only 500 slots available at ₱5,000 each.',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200&q=80',
    ctaLabel: 'Enter Now — ₱5,000/slot',
    ctaHref: '/raffles/seed-raffle-1',
    status: 'ACTIVE',
    endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    badge: 'LIVE NOW',
  },
  {
    id: 'c2',
    title: 'Paskong Panalo Series',
    subtitle: 'Three Draws. Three Dream Cars.',
    description: 'This holiday season we\'re giving away three vehicles across three separate draws. Honda CR-V, Mitsubishi Montero, and Ford Ranger — which one will you win?',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80',
    ctaLabel: 'View Campaign',
    ctaHref: '/campaigns',
    status: 'UPCOMING',
    badge: 'COMING SOON',
  },
  {
    id: 'c3',
    title: 'Electric Future Raffle',
    subtitle: 'Win a BYD Seal Premium',
    description: 'The future is electric. Win a BYD Seal Premium — the most advanced EV available in the Philippines — in our special Electric Future campaign.',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=1200&q=80',
    ctaLabel: 'Learn More',
    ctaHref: '/campaigns',
    status: 'UPCOMING',
    badge: 'ELECTRIC',
  },
];

export const EVENTS: Event[] = [
  {
    id: 'e1',
    title: 'BYS Vehicle Showcase 2025',
    description: 'Get up close with our entire fleet of prize vehicles. Live draw demonstrations and exclusive slot offers for attendees.',
    location: 'SM Mall of Asia Arena',
    address: 'Seaside Blvd, Pasay City, Metro Manila',
    date: '2025-03-15',
    time: '10:00 AM – 8:00 PM',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80',
    category: 'Showcase',
    isFeatured: true,
    registrationUrl: '/events/e1/register',
  },
  {
    id: 'e2',
    title: 'Grand Prize Draw — Toyota Fortuner GR',
    description: 'Join us live as we draw the winner of our flagship Toyota Fortuner GR Sport raffle. Streamed on Facebook & YouTube. All slot holders welcome.',
    location: 'BYS HQ — Live Stream',
    address: 'Online & In-Person, Quezon City, Metro Manila',
    date: '2025-04-01',
    time: '7:00 PM PHT',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80',
    category: 'Draw',
    isFeatured: true,
    registrationUrl: '/events/e2/register',
  },
  {
    id: 'e3',
    title: 'VIP Members Night — BGC',
    description: 'Exclusive evening for BYS Gold members. Meet the team, preview upcoming raffles, and enjoy complimentary dinner. Limited to 50 guests.',
    location: 'Shangri-La The Fort',
    address: '30th St cor. 5th Ave, Bonifacio Global City, Taguig',
    date: '2025-03-28',
    time: '6:00 PM – 10:00 PM',
    image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=80',
    category: 'VIP',
    isFeatured: false,
    registrationUrl: '/events/e3/register',
  },
  {
    id: 'e4',
    title: 'BYS Community Meetup — Cebu',
    description: 'Meet fellow BYS members in Cebu, share your stories, and get a first look at upcoming campaigns. Complimentary merienda provided.',
    location: 'Ayala Center Cebu',
    address: 'Cebu Business Park, Cebu City',
    date: '2025-04-12',
    time: '3:00 PM – 7:00 PM',
    image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&q=80',
    category: 'Community',
    isFeatured: false,
    registrationUrl: '/events/e4/register',
  },
];

export const FAQS: FaqItem[] = [
  // How it works
  { id: 'f1', category: 'How It Works', question: 'How does the BYS raffle work?', answer: 'Purchase one or more slots for any active raffle. Each slot is assigned a unique number. On draw day, we conduct a live random draw streamed on Facebook and YouTube. The winning slot holder receives the prize vehicle — fully registered and delivered anywhere in the Philippines.' },
  { id: 'f2', category: 'How It Works', question: 'How many slots can I buy?', answer: 'You can purchase as many slots as you like for any single raffle, up to the maximum available. More slots means a higher chance of winning. There is no limit per person unless stated in the specific raffle terms.' },
  { id: 'f3', category: 'How It Works', question: 'What happens if a raffle doesn\'t sell out?', answer: 'If a raffle does not reach its minimum slot threshold by the draw date, we will either extend the draw date or issue full refunds to all slot holders. We will notify all participants via SMS and email at least 7 days in advance.' },
  { id: 'f4', category: 'How It Works', question: 'How is the winner selected?', answer: 'Winners are selected via a live random draw streamed publicly on Facebook and YouTube. An independent witness is present at every draw. All slot numbers are entered into the verified pool and one is selected at random. The full process is documented and published.' },
  // Payments
  { id: 'f5', category: 'Payments', question: 'What payment methods do you accept?', answer: 'We accept GCash, Maya (PayMaya), Visa, Mastercard, and bank transfer (BDO, BPI, UnionBank). All payments are processed securely via our BSP-licensed payment gateway.' },
  { id: 'f6', category: 'Payments', question: 'Can I get a refund on my slots?', answer: 'Slots are non-refundable once purchased, except in the case of a cancelled raffle. If a raffle is cancelled for any reason, all slot holders will receive a full refund within 5–7 business days via their original payment method.' },
  { id: 'f7', category: 'Payments', question: 'Are there payment fees?', answer: 'GCash and Maya carry a 2.5% processing fee. Visa/Mastercard carry a 3.4% + ₱15 fee. Bank transfer is free but takes 1–2 business days to confirm. All fees are shown clearly before you complete payment.' },
  // Winning
  { id: 'f8', category: 'Winning', question: 'How will I be notified if I win?', answer: 'Winners are notified immediately via SMS, email, and phone call. We also announce winners publicly on our website, Facebook, and YouTube. You have 30 days to submit your claim.' },
  { id: 'f9', category: 'Winning', question: 'How is the prize vehicle delivered?', answer: 'We arrange full delivery of the prize vehicle to your door, anywhere in the Philippines. LTO registration transfer is handled by BYS at no cost to the winner. First-year comprehensive insurance is included.' },
  { id: 'f10', category: 'Winning', question: 'Are there any taxes on the prize?', answer: 'Under Philippine law, raffle prizes are subject to a 20% final withholding tax on the fair market value of the prize. BYS shoulders this tax on behalf of the winner — you receive the vehicle with zero additional cost.' },
  // Trust & Security
  { id: 'f11', category: 'Trust & Security', question: 'Is BYS licensed and regulated?', answer: 'Yes. BYS is a duly registered business in the Philippines and operates in compliance with PCSO regulations and applicable Philippine laws governing prize competitions. Our DTI and SEC registration details are available on request.' },
  { id: 'f12', category: 'Trust & Security', question: 'How do I know the draw is fair?', answer: 'Every draw is conducted live on Facebook and YouTube with an independent witness present. Before the draw, we publish a SHA-256 hash of the full slot pool — you can independently verify the result matches the pre-draw snapshot. Full draw recordings are archived permanently.' },
  { id: 'f13', category: 'Trust & Security', question: 'How is my personal data protected?', answer: 'Your personal information is encrypted at rest and in transit. We never sell your data to third parties. All data handling complies with the Philippine Data Privacy Act of 2012 (Republic Act 10173). See our Privacy Policy for full details.' },
];

export const FAQ_CATEGORIES = [...new Set(FAQS.map((f) => f.category))];

export const TESTIMONIALS: Testimonial[] = [
  { id: 't1', name: 'Rodel Santos', location: 'Quezon City, Metro Manila', avatar: 'https://i.pravatar.cc/80?img=11', rating: 5, text: 'Hindi ako makapaniwala nang matawagan ako. Bumili lang ako ng 3 slots at nanalo ng Toyota Fortuner! Ang bilis ng proseso — na-deliver sa amin ang sasakyan within 3 weeks.', vehicle: 'Toyota Fortuner LTD', date: '2024-11-15' },
  { id: 't2', name: 'Maria Cristina Reyes', location: 'Cebu City, Cebu', avatar: 'https://i.pravatar.cc/80?img=5', rating: 5, text: 'Napanood ko ang live draw sa Facebook at nakita ko ang aking slot number. Agad na tumawag ang BYS team. Transparent talaga ang proseso — sobrang legit!', vehicle: 'Honda CR-V Turbo', date: '2024-10-03' },
  { id: 't3', name: 'Jun Dela Cruz', location: 'Davao City, Davao del Sur', avatar: 'https://i.pravatar.cc/80?img=15', rating: 5, text: 'Sumali na ako ng 4 beses at nanalo sa ika-2 pagkakataon. Madaling gamitin ang platform, patas ang draw, at napakagaling ng customer service. Highly recommend sa lahat!', vehicle: 'Mitsubishi Montero Sport', date: '2024-09-20' },
  { id: 't4', name: 'Ana Liza Bautista', location: 'Iloilo City, Iloilo', avatar: 'https://i.pravatar.cc/80?img=9', rating: 5, text: 'Nag-alala ako sa delivery dahil malayo kami sa Manila pero inasikaso ng BYS lahat — registration, insurance, at delivery sa aming bahay. Walang dagdag na bayad!', vehicle: 'Ford Ranger Wildtrak', date: '2024-08-14' },
];

export const TRUST_STATS: TrustStat[] = [
  { label: 'Masasayang Panalo', value: '2,400+', icon: '🏆' },
  { label: 'Kabuuang Premyo', value: '₱2.4B+', icon: '🚗' },
  { label: 'Aktibong Miyembro', value: '180,000+', icon: '👥' },
  { label: 'Probinsyang Naabot', value: '62', icon: '🇵🇭' },
];
