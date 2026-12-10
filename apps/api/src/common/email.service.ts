import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface PasswordResetEmailData {
  toEmail:   string;
  toName:    string;
  resetUrl:  string;
}

export interface VerificationEmailData {
  toEmail: string;
  toName:  string;
  verifyUrl: string;
}

export interface GuestWelcomeData {
  toEmail:      string;
  toName:       string;
  setupUrl:     string;  // secure one-time password-setup link
  dashboardUrl: string;
}

export interface TicketReceiptData {
  toEmail:         string;
  toName:          string;
  raffleTitle:     string;
  tickets:         Array<{ ticketNumber: number; slotNumber: number; amountCents: number }>;
  feeCents:        number;
  grandTotalCents: number;
  purchasedAt:     Date;
  drawDate:        Date;
  dashboardUrl:    string;
  paymentMethod?:  string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;
  private readonly from: string;
  private readonly enabled: boolean;

  constructor(private config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST', '');
    const port = this.config.get<number>('SMTP_PORT', 587);
    const user = this.config.get<string>('SMTP_USER', '');
    const pass = this.config.get<string>('SMTP_PASS', '');
    this.from  = this.config.get<string>('SMTP_FROM', 'MyLuckyWheels <no-reply@myluckywheels.com>');
    this.enabled = !!(host && user && pass);

    if (this.enabled) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      this.logger.log(`Email service ready — SMTP ${host}:${port}`);
    } else {
      this.logger.warn('Email service disabled — SMTP_HOST/SMTP_USER/SMTP_PASS not configured');
    }
  }

  // ── Ticket receipt ────────────────────────────────────────────────────────

  async sendTicketReceipt(data: TicketReceiptData): Promise<void> {
    if (!this.enabled || !this.transporter) return;

    const fmt = (cents: number) =>
      `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

    const paymentMethodLabel = (method?: string): string => {
      if (!method) return 'HitPay';
      const map: Record<string, string> = {
        paynow_online: 'PayNow (Online)',
        qr_ph:         'QRPh',
        otc_nonbank:   'OTC Non-Bank',
        otc_bank:      'OTC Bank',
        card:          'Credit / Debit Card',
        grabpay:       'GrabPay',
        wechat:        'WeChat Pay',
        alipay:        'Alipay',
        fpx:           'FPX',
      };
      return map[method] ?? method.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    };
    const pmLabel = paymentMethodLabel(data.paymentMethod);

    const dateStr = data.purchasedAt.toLocaleString('en-PH', {
      timeZone: 'Asia/Manila', dateStyle: 'long', timeStyle: 'short',
    });
    const drawDateStr = data.drawDate.toLocaleString('en-PH', {
      timeZone: 'Asia/Manila', dateStyle: 'long', timeStyle: 'short',
    });

    const subtotalCents = data.tickets.reduce((s, t) => s + t.amountCents, 0);

    const ticketRowsLight = data.tickets.map((t) => `
      <tr>
        <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-family:monospace;color:#FB5607;font-weight:700;font-size:15px;">#${t.ticketNumber}</td>
        <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;color:#111827;text-align:right;">${fmt(t.amountCents)}</td>
      </tr>`).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
        <tr><td style="background:linear-gradient(135deg,#FFBE0B 0%,#FB5607 50%,#FF006E 100%);padding:36px 32px 28px;text-align:center;">
          <p style="margin:0 0 8px;color:rgba(255,255,255,0.85);font-size:12px;font-weight:700;letter-spacing:3px;text-transform:uppercase;">MyLuckyWheels</p>
          <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:900;text-shadow:0 1px 3px rgba(0,0,0,0.2);">🎟️ Payment Confirmed!</h1>
          <p style="margin:10px 0 0;color:rgba(255,255,255,0.9);font-size:14px;">Your ticket purchase was successful</p>
        </td></tr>
        <tr><td style="padding:32px;background:#ffffff;">
          <p style="margin:0 0 8px;color:#374151;font-size:15px;">Hi <strong style="color:#111827;">${data.toName}</strong>,</p>
          <p style="margin:0 0 28px;color:#374151;font-size:15px;">You're officially entered in <strong style="color:#FB5607;">${data.raffleTitle}</strong>. Here's your receipt:</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;">
            <tr><td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Purchase Date</td>
                <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#111827;text-align:right;font-size:14px;">${dateStr}</td></tr>
            <tr><td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Payment Method</td>
                <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#FB5607;text-align:right;font-size:14px;font-weight:700;">${pmLabel}</td></tr>
            <tr><td style="padding:12px 16px;color:#6b7280;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Draw Date</td>
                <td style="padding:12px 16px;color:#111827;text-align:right;font-size:14px;">${drawDateStr}</td></tr>
          </table>

          <p style="margin:0 0 12px;color:#6b7280;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Your Ticket${data.tickets.length > 1 ? 's' : ''} (${data.tickets.length})</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:24px;">
            <tr>
              <th style="padding:10px 16px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:11px;text-transform:uppercase;letter-spacing:1px;text-align:left;">Ticket #</th>
              <th style="padding:10px 16px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:11px;text-transform:uppercase;letter-spacing:1px;text-align:right;">Price</th>
            </tr>
            ${ticketRowsLight}
          </table>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;margin-bottom:32px;">
            <tr><td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:14px;">Subtotal</td>
                <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#111827;text-align:right;font-size:14px;">${fmt(subtotalCents)}</td></tr>
            ${data.feeCents > 0 ? `<tr><td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:14px;">Payment Fee</td><td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;color:#d97706;text-align:right;font-size:14px;">+${fmt(data.feeCents)}</td></tr>` : ''}
            <tr style="background:linear-gradient(135deg,#fff7ed,#fff1f2);"><td style="padding:14px 16px;color:#111827;font-size:16px;font-weight:900;">Total Charged</td>
                <td style="padding:14px 16px;color:#FB5607;text-align:right;font-size:18px;font-weight:900;">${fmt(data.grandTotalCents)}</td></tr>
          </table>

          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
            <tr><td align="center">
              <a href="${data.dashboardUrl}" style="display:inline-block;background:linear-gradient(135deg,#FFBE0B 0%,#FB5607 50%,#FF006E 100%);color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 36px;border-radius:10px;box-shadow:0 4px 14px rgba(251,86,7,0.35);">View My Tickets →</a>
            </td></tr>
          </table>

          <p style="margin:0;color:#6b7280;font-size:13px;text-align:center;line-height:1.7;">
            Good luck in the draw! 🎉<br>Keep this email as your official receipt.<br>
            Questions? <a href="mailto:support@myluckywheels.com" style="color:#FB5607;">support@myluckywheels.com</a>
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;">
            <tr><td style="border-top:2px solid #f3f4f6;padding-top:20px;text-align:center;">
              <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Payment processed securely by</p>
              <p style="margin:0 0 6px;color:#FB5607;font-size:15px;font-weight:700;">HitPay Payment Solutions Pte. Ltd.</p>
              <p style="margin:0;color:#9ca3af;font-size:11px;line-height:1.6;">This transaction was processed via HitPay, a licensed payment service provider.<br>Your payment details are encrypted and never stored by MyLuckyWheels.</p>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="background:#f9fafb;padding:20px 32px;text-align:center;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;">© ${new Date().getFullYear()} MyLuckyWheels. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

    const text = [
      'BYS Raffle — Payment Confirmed', '',
      `Hi ${data.toName},`,
      `You're entered in: ${data.raffleTitle}`,
      `Purchase Date: ${dateStr}`,
      `Payment Method: ${pmLabel}`,
      `Draw Date: ${drawDateStr}`, '',
      'Tickets purchased:',
      ...data.tickets.map((t) => `  Ticket #${t.ticketNumber} — ${fmt(t.amountCents)}`), '',
      `Subtotal: ${fmt(subtotalCents)}`,
      data.feeCents > 0 ? `Payment Fee: +${fmt(data.feeCents)}` : '',
      `Total Charged: ${fmt(data.grandTotalCents)}`, '',
      `View your tickets: ${data.dashboardUrl}`, '',
      'Good luck! 🎉', '',
      '---',
      'Payment processed securely by HitPay Payment Solutions Pte. Ltd.',
      'Your payment details are encrypted and never stored by BYS.',
    ].filter((l) => l !== undefined).join('\n');

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: `🎟️ Your MyLuckyWheels Ticket Receipt — ${data.tickets.length} ticket${data.tickets.length > 1 ? 's' : ''} for ${data.raffleTitle}`,
        html,
        text,
      });
      this.logger.log(`Receipt email sent to ${data.toEmail} for ${data.tickets.length} ticket(s)`);
    } catch (e) {
      this.logger.error(`Failed to send receipt email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Password reset ─────────────────────────────────────────────────────

  async sendPasswordResetEmail(data: PasswordResetEmailData): Promise<void> {
    if (!this.enabled || !this.transporter) return;

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f0f1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f1a;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#1a1a2e;border-radius:16px;overflow:hidden;border:1px solid #2a2a3a;">
        <tr><td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:28px 32px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:900;">Reset Your Password</h1>
          <p style="margin:8px 0 0;color:#ddd6fe;font-size:14px;">We received a request to reset your password</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 16px;color:#94a3b8;font-size:15px;">Hi <strong style="color:#e2e8f0;">${data.toName}</strong>,</p>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;">Click the button below to reset your password. This link will expire in <strong style="color:#e2e8f0;">1 hour</strong>.</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr><td align="center">
              <a href="${data.resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:16px 36px;border-radius:10px;">Reset My Password</a>
            </td></tr>
          </table>
          <p style="margin:0 0 16px;color:#64748b;font-size:13px;text-align:center;">If you did not request a password reset, you can safely ignore this email. Your password will not change.</p>
          <div style="background:#0f0f1a;border-radius:10px;border:1px solid #2a2a3a;padding:12px 16px;margin-bottom:24px;">
            <p style="margin:0;color:#64748b;font-size:11px;word-break:break-all;">${data.resetUrl}</p>
          </div>
          <p style="margin:0;color:#475569;font-size:13px;text-align:center;">Questions? <a href="mailto:support@bys.beegoo.app" style="color:#7c3aed;">support@bys.beegoo.app</a></p>
        </td></tr>
        <tr><td style="background:#0f0f1a;padding:16px 32px;text-align:center;border-top:1px solid #2a2a3a;">
          <p style="margin:0;color:#334155;font-size:12px;">© ${new Date().getFullYear()} MyLuckyWheels. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: 'Reset Your Password — MyLuckyWheels',
        html,
        text: `Hi ${data.toName},\n\nClick the link below to reset your password (expires in 1 hour):\n${data.resetUrl}\n\nIf you did not request this, ignore this email.\n\nMyLuckyWheels Team`,
      });
      this.logger.log(`Password reset email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send password reset email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Email verification ────────────────────────────────────────────────────

  async sendVerificationEmail(data: VerificationEmailData): Promise<void> {
    if (!this.enabled || !this.transporter) return;

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f0f1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f1a;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#1a1a2e;border-radius:16px;overflow:hidden;border:1px solid #2a2a3a;">
        <tr><td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:28px 32px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:900;">Verify Your Email Address</h1>
          <p style="margin:8px 0 0;color:#ddd6fe;font-size:14px;">One quick step to activate your account</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 16px;color:#94a3b8;font-size:15px;">Hi <strong style="color:#e2e8f0;">${data.toName}</strong>,</p>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;">Thank you for registering! Please verify your email address by clicking the button below:</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr><td align="center">
              <a href="${data.verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:16px 36px;border-radius:10px;">Verify My Email</a>
            </td></tr>
          </table>
          <p style="margin:0 0 16px;color:#64748b;font-size:13px;text-align:center;">This link will expire in 24 hours. If you did not create an account, you can safely ignore this email.</p>
          <div style="background:#0f0f1a;border-radius:10px;border:1px solid #2a2a3a;padding:12px 16px;margin-bottom:24px;">
            <p style="margin:0;color:#64748b;font-size:11px;word-break:break-all;">${data.verifyUrl}</p>
          </div>
          <p style="margin:0;color:#475569;font-size:13px;text-align:center;">Questions? <a href="mailto:support@myluckywheels.com" style="color:#7c3aed;">support@myluckywheels.com</a></p>
        </td></tr>
        <tr><td style="background:#0f0f1a;padding:16px 32px;text-align:center;border-top:1px solid #2a2a3a;">
          <p style="margin:0;color:#334155;font-size:12px;">© ${new Date().getFullYear()} MyLuckyWheels. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: 'Verify Your Email Address — MyLuckyWheels',
        html,
        text: `Hi ${data.toName},\n\nThank you for registering! Please verify your email address:\n${data.verifyUrl}\n\nThis link will expire in 24 hours.\n\nMyLuckyWheels Team`,
      });
      this.logger.log(`Verification email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send verification email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Guest welcome (auto-created account) ─────────────────────────────────

  async sendGuestWelcome(data: GuestWelcomeData): Promise<void> {
    if (!this.enabled || !this.transporter) return;

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f0f1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f1a;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#1a1a2e;border-radius:16px;overflow:hidden;border:1px solid #2a2a3a;">
        <tr><td style="background:linear-gradient(135deg,#f97316,#ea580c);padding:28px 32px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:900;">🎉 Welcome to MyLuckyWheels!</h1>
          <p style="margin:8px 0 0;color:#fed7aa;font-size:14px;">Your account has been created</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 16px;color:#94a3b8;font-size:15px;">Hi <strong style="color:#e2e8f0;">${data.toName}</strong>,</p>
          <p style="margin:0 0 24px;color:#94a3b8;font-size:15px;">A BYS account was automatically created for you when you purchased your ticket. Click the button below to set your password and access your account:</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr><td align="center">
              <a href="${data.setupUrl}" style="display:inline-block;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:16px 36px;border-radius:10px;">Set My Password →</a>
            </td></tr>
          </table>
          <p style="margin:0 0 16px;color:#64748b;font-size:13px;text-align:center;">This link expires in 48 hours. If you did not make this purchase, you can safely ignore this email.</p>
          <div style="background:#0f0f1a;border-radius:10px;border:1px solid #2a2a3a;padding:12px 16px;margin-bottom:24px;">
            <p style="margin:0;color:#64748b;font-size:11px;word-break:break-all;">${data.setupUrl}</p>
          </div>
          <p style="margin:0;color:#475569;font-size:13px;text-align:center;">Questions? <a href="mailto:support@myluckywheels.com" style="color:#f97316;">support@myluckywheels.com</a></p>
        </td></tr>
        <tr><td style="background:#0f0f1a;padding:16px 32px;text-align:center;border-top:1px solid #2a2a3a;">
          <p style="margin:0;color:#334155;font-size:12px;">© ${new Date().getFullYear()} MyLuckyWheels.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: '🎉 Welcome to MyLuckyWheels — Set your password',
        html,
        text: `Welcome to MyLuckyWheels!\n\nAn account was created for you. Set your password here:\n${data.setupUrl}\n\nThis link expires in 48 hours.`,
      });
      this.logger.log(`Guest welcome email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send guest welcome email to ${data.toEmail}: ${e}`);
    }
  }
}
