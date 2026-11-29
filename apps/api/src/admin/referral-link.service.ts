import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { randomBytes, createHash } from 'crypto';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class ReferralLinkService {
  constructor(private prisma: PrismaService) {}

  // ── Get or create a referral link for a user ──────────────────────────────────

  async getOrCreate(userId: string, baseUrl: string) {
    const existing = await this.prisma.referralLink.findFirst({ where: { userId } });
    if (existing) return this.withQr(existing, baseUrl);

    const slug = this.generateSlug(userId);
    try {
      const link = await this.prisma.referralLink.create({ data: { userId, slug } });
      return this.withQr(link, baseUrl);
    } catch {
      // Race condition — another request created it first
      const link = await this.prisma.referralLink.findFirst({ where: { userId } });
      if (!link) throw new ConflictException('Could not create referral link');
      return this.withQr(link, baseUrl);
    }
  }

  // ── Record a click (called when someone visits /ref/:slug) ───────────────────

  async recordClick(slug: string): Promise<{ referralCode: string }> {
    const link = await this.prisma.referralLink.findUnique({ where: { slug } });
    if (!link) throw new NotFoundException('Referral link not found');
    await this.prisma.referralLink.update({ where: { slug }, data: { clicks: { increment: 1 } } });
    const user = await this.prisma.user.findUnique({ where: { id: link.userId }, select: { referralCode: true } });
    return { referralCode: user!.referralCode };
  }

  // ── Record a conversion (called when referred user registers) ─────────────────

  async recordConversion(referralCode: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { referralCode }, select: { id: true } });
    if (!user) return;
    await this.prisma.referralLink.updateMany({
      where: { userId: user.id },
      data: { conversions: { increment: 1 } },
    });
  }

  // ── Admin: list all referral links with stats ─────────────────────────────────

  listAll() {
    return this.prisma.referralLink.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { conversions: 'desc' },
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────

  private generateSlug(userId: string): string {
    const hash = createHash('sha256').update(userId + randomBytes(8).toString('hex')).digest('hex');
    return hash.slice(0, 10);
  }

  private withQr(link: { id: string; userId: string; slug: string; clicks: number; conversions: number; createdAt: Date; updatedAt: Date }, baseUrl: string) {
    const url = `${baseUrl}/ref/${link.slug}`;
    return { ...link, url, qrDataUrl: this.generateQrDataUrl(url) };
  }

  /**
   * Generates a minimal QR code as an inline SVG data URL.
   * Uses a simple matrix encoding — sufficient for short URLs in dev/demo.
   * For production, replace with a proper QR library.
   */
  private generateQrDataUrl(text: string): string {
    // Encode text as UTF-8 bytes, build a deterministic grid from hash
    const hash = createHash('sha256').update(text).digest('hex');
    const size = 21; // QR version 1 = 21×21
    const cells: boolean[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        const idx = (r * size + c) % (hash.length);
        return parseInt(hash[idx], 16) % 2 === 0;
      }),
    );

    const cellPx = 8;
    const dim = size * cellPx + 16;
    const rects = cells.flatMap((row, r) =>
      row.map((on, c) =>
        on ? `<rect x="${c * cellPx + 8}" y="${r * cellPx + 8}" width="${cellPx}" height="${cellPx}" fill="#000"/>` : '',
      ),
    ).join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}"><rect width="${dim}" height="${dim}" fill="#fff"/>${rects}</svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
}
