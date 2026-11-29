import type { Campaign, Event, FaqItem, Testimonial, TrustStat } from '@bys/types';

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'c1',
    title: 'Win a Mercedes-Benz GLE 63 AMG',
    subtitle: 'Grand Prize Raffle — Limited Tickets',
    description: 'Enter our flagship raffle for a chance to drive home in a brand-new Mercedes-Benz GLE 63 AMG S Coupe worth $124,500. Only 500 tickets available at $25 each.',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200&q=80',
    ctaLabel: 'Enter Now — $25/ticket',
    ctaHref: '/raffles/seed-raffle-1',
    status: 'ACTIVE',
    endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    badge: 'LIVE NOW',
  },
  {
    id: 'c2',
    title: 'Summer Supercar Series',
    subtitle: 'Three Draws. Three Supercars.',
    description: 'This summer we\'re giving away three supercars across three separate draws. Ferrari, Lamborghini, and Porsche — which one will you win?',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80',
    ctaLabel: 'View Campaign',
    ctaHref: '/campaigns',
    status: 'UPCOMING',
    badge: 'COMING SOON',
  },
  {
    id: 'c3',
    title: 'Electric Future Raffle',
    subtitle: 'Win a Tesla Model S Plaid',
    description: 'The future is electric. Win a Tesla Model S Plaid — the quickest production car ever made — in our special Electric Future campaign.',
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
    title: 'BYS Supercar Showcase 2024',
    description: 'Get up close with our entire fleet of prize vehicles. Test drives available for qualified attendees. Live draw demonstrations and exclusive ticket offers.',
    location: 'Dubai International Motor Show',
    address: 'Dubai World Trade Centre, Sheikh Zayed Rd, Dubai',
    date: '2024-11-15',
    time: '10:00 AM – 8:00 PM',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80',
    category: 'Showcase',
    isFeatured: true,
    registrationUrl: '/events/e1/register',
  },
  {
    id: 'e2',
    title: 'Grand Prize Draw — GLE 63 AMG',
    description: 'Join us live as we draw the winner of our flagship Mercedes-Benz GLE 63 AMG raffle. Streamed globally. All ticket holders welcome.',
    location: 'BYS HQ — Live Stream',
    address: 'Online & In-Person, Business Bay, Dubai',
    date: '2024-12-01',
    time: '7:00 PM GST',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&q=80',
    category: 'Draw',
    isFeatured: true,
    registrationUrl: '/events/e2/register',
  },
  {
    id: 'e3',
    title: 'VIP Track Day — Yas Marina Circuit',
    description: 'Exclusive track day for BYS Gold members. Drive our fleet of supercars on one of the world\'s finest circuits. Limited to 30 participants.',
    location: 'Yas Marina Circuit',
    address: 'Yas Island, Abu Dhabi, UAE',
    date: '2024-11-30',
    time: '8:00 AM – 4:00 PM',
    image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=80',
    category: 'VIP',
    isFeatured: false,
    registrationUrl: '/events/e3/register',
  },
  {
    id: 'e4',
    title: 'BYS Community Meetup — London',
    description: 'Meet fellow BYS members, share your stories, and get a first look at upcoming campaigns. Complimentary refreshments provided.',
    location: 'The Shard',
    address: '32 London Bridge St, London SE1 9SG',
    date: '2024-12-10',
    time: '6:00 PM – 9:00 PM',
    image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&q=80',
    category: 'Community',
    isFeatured: false,
    registrationUrl: '/events/e4/register',
  },
];

export const FAQS: FaqItem[] = [
  // How it works
  { id: 'f1', category: 'How It Works', question: 'How does the BYS raffle work?', answer: 'Purchase one or more tickets for any active raffle. Each ticket is assigned a unique number. When the draw date arrives, we use a certified random number generator to select the winning ticket. The winner receives the prize vehicle — fully registered and delivered.' },
  { id: 'f2', category: 'How It Works', question: 'How many tickets can I buy?', answer: 'You can purchase as many tickets as you like for any single raffle, up to the maximum available. More tickets means a higher chance of winning. There is no limit per person unless stated in the specific raffle terms.' },
  { id: 'f3', category: 'How It Works', question: 'What happens if a raffle doesn\'t sell out?', answer: 'If a raffle does not reach its minimum ticket threshold by the draw date, we will either extend the draw date or issue full refunds to all ticket holders. We will notify all participants by email at least 7 days in advance.' },
  { id: 'f4', category: 'How It Works', question: 'How is the winner selected?', answer: 'Winners are selected using a certified random number generator audited by an independent third party. The draw is conducted live and streamed publicly. All ticket numbers are entered into the system and one is selected at random.' },
  // Payments
  { id: 'f5', category: 'Payments', question: 'What payment methods do you accept?', answer: 'We accept all major credit and debit cards (Visa, Mastercard, Amex), Apple Pay, Google Pay, and bank transfers for bulk purchases. All payments are processed securely via Stripe.' },
  { id: 'f6', category: 'Payments', question: 'Can I get a refund on my tickets?', answer: 'Tickets are non-refundable once purchased, except in the case of a cancelled raffle. If a raffle is cancelled for any reason, all ticket holders will receive a full refund within 5–7 business days.' },
  // Winning
  { id: 'f7', category: 'Winning', question: 'How will I be notified if I win?', answer: 'Winners are notified immediately via email and phone. We also announce winners publicly on our website and social media channels. You have 30 days to claim your prize.' },
  { id: 'f8', category: 'Winning', question: 'How is the prize vehicle delivered?', answer: 'We arrange full delivery of the prize vehicle to your door, anywhere in the UAE. For international winners, we cover shipping costs to the nearest major port. All vehicles are fully registered and insured for the first year.' },
  { id: 'f9', category: 'Winning', question: 'Are there any taxes on the prize?', answer: 'In the UAE, there is no personal income tax on prizes. For international winners, you are responsible for any applicable taxes or import duties in your country of residence. We recommend consulting a local tax advisor.' },
  // Trust & Security
  { id: 'f10', category: 'Trust & Security', question: 'Is BYS licensed and regulated?', answer: 'Yes. BYS operates under a valid commercial raffle licence issued by the relevant UAE authorities. All our raffles are conducted in full compliance with local regulations. Our licence number is displayed on every raffle page.' },
  { id: 'f11', category: 'Trust & Security', question: 'How do I know the draw is fair?', answer: 'Every draw is independently audited and conducted live. We publish the full list of ticket numbers, the draw methodology, and the winner\'s ticket number after every draw. Our random number generator is certified by eCOGRA.' },
  { id: 'f12', category: 'Trust & Security', question: 'How is my personal data protected?', answer: 'We take data privacy seriously. Your personal information is encrypted, never sold to third parties, and handled in accordance with GDPR and UAE data protection laws. See our Privacy Policy for full details.' },
];

export const FAQ_CATEGORIES = [...new Set(FAQS.map((f) => f.category))];

export const TESTIMONIALS: Testimonial[] = [
  { id: 't1', name: 'Ahmed Al-Rashid', location: 'Dubai, UAE', avatar: 'https://i.pravatar.cc/80?img=11', rating: 5, text: 'I couldn\'t believe it when I got the call. I\'d bought 3 tickets on a whim and won a Porsche 911. The whole process was seamless — BYS delivered the car to my door within a week.', vehicle: 'Porsche 911 Carrera GTS', date: '2024-03-15' },
  { id: 't2', name: 'Sarah Mitchell', location: 'London, UK', avatar: 'https://i.pravatar.cc/80?img=5', rating: 5, text: 'Completely transparent process. I watched the live draw, saw my ticket number come up, and the team was on the phone within minutes. The BMW M4 is absolutely incredible.', vehicle: 'BMW M4 Competition', date: '2024-02-28' },
  { id: 't3', name: 'Marcus Weber', location: 'Munich, Germany', avatar: 'https://i.pravatar.cc/80?img=15', rating: 5, text: 'I\'ve entered 6 raffles and won on my second attempt. The platform is easy to use, the draws are fair, and the customer service is outstanding. Highly recommend.', vehicle: 'Tesla Model S Plaid', date: '2024-01-20' },
  { id: 't4', name: 'Priya Sharma', location: 'Mumbai, India', avatar: 'https://i.pravatar.cc/80?img=9', rating: 5, text: 'As an international winner, I was worried about logistics. BYS handled everything — shipping, customs, registration. The Range Rover arrived in perfect condition.', vehicle: 'Range Rover Sport', date: '2024-04-02' },
];

export const TRUST_STATS: TrustStat[] = [
  { label: 'Happy Winners', value: '2,400+', icon: '🏆' },
  { label: 'Vehicles Awarded', value: '₱2.4B+', icon: '🚗' },
  { label: 'Active Members', value: '180,000+', icon: '👥' },
  { label: 'Countries Reached', value: '62', icon: '🌍' },
];
