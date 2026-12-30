import { redirect, notFound } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

async function resolveSlug(slug: string): Promise<string | null> {
  try {
    // Call the API internally — increment clicks + get destination
    const res = await fetch(`${API}/admin/short-links/resolve/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json() as { destination: string };
    return data.destination;
  } catch {
    return null;
  }
}

export default async function ShortLinkRedirect({
  params,
}: {
  params: { slug: string };
}) {
  const destination = await resolveSlug(params.slug);
  if (!destination) notFound();
  redirect(destination);
}
