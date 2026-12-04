import type { Metadata } from 'next';
export const metadata: Metadata = { title: { template: '%s | BYS', default: 'BYS' } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
