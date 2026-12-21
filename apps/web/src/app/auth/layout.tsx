import type { Metadata } from 'next';
export const metadata: Metadata = { title: { template: '%s | MyLuckyWheels', default: 'MyLuckyWheels' } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
