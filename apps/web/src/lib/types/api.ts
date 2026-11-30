export interface ApiVehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  condition: string;
  priceCents: number;
  description: string;
  imageUrls: string[];
  features: string[];
  isActive: boolean;
  raffleId: string | null;
  raffle: { ticketPrice: string } | null;
  createdAt: string;
}

export interface ApiCampaign {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
  status: string;
  endsAt: string | null;
  badge: string | null;
  createdAt: string;
}
