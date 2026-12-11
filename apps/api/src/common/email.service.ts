import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface PasswordResetEmailData {
  toEmail:  string;
  toName:   string;
  resetUrl: string;
}

export interface VerificationEmailData {
  toEmail:   string;
  toName:    string;
  verifyUrl: string;
}

export interface GuestWelcomeData {
  toEmail:      string;
  toName:       string;
  setupUrl:     string;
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

// ── Shared design tokens ────────────────────────────────────────────────────
const GRAD   = 'linear-gradient(135deg,#FFBE0B 0%,#FB5607 50%,#FF006E 100%)';
const ORANGE = '#FB5607';
const YELLOW = '#FFBE0B';
const FONT   = "-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";

// Shared wrapper — white card on light-grey page background
function wrap(headerHtml: string, bodyHtml: string, year: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>MyLuckyWheels</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:${FONT};-webkit-font-smoothing:antialiased;">
  <!--[if mso]><table width="100%"><tr><td><![endif]-->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
    style="background:#f4f4f5;padding:32px 12px;">
    <tr><td align="center">

      <!-- Card -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="max-width:580px;width:100%;background:#ffffff;border-radius:20px;
               overflow:hidden;border:1px solid #e4e4e7;
               box-shadow:0 4px 24px rgba(0,0,0,0.07);">

        <!-- ── HEADER ── -->
        <tr>
          <td style="background:${GRAD};padding:36px 32px 32px;text-align:center;">
            <p style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:4px;
                      text-transform:uppercase;color:rgba(255,255,255,0.75);">
              MyLuckyWheels
            </p>
            ${headerHtml}
          </td>
        </tr>

        <!-- ── BODY ── -->
        <tr>
          <td style="padding:36px 32px;background:#ffffff;">
            ${bodyHtml}
          </td>
        </tr>

        <!-- ── FOOTER ── -->
        <tr>
          <td style="background:#f9f9f9;padding:20px 32px;text-align:center;
                     border-top:1px solid #e4e4e7;">
            <p style="margin:0 0 4px;font-size:12px;color:#71717a;">
              © ${year} MyLuckyWheels &nbsp;·&nbsp;
              <a href="https://myluckywheels.com" style="color:${ORANGE};text-decoration:none;">myluckywheels.com</a>
            </p>
            <p style="margin:0;font-size:11px;color:#a1a1aa;">
              Questions? &nbsp;<a href="mailto:support@myluckywheels.com"
                style="color:${ORANGE};text-decoration:none;">support@myluckywheels.com</a>
            </p>
          </td>
        </tr>

      </table>
      <!-- /Card -->

    </td></tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
</body>
</html>`;
}

// Reusable CTA button
function btn(href: string, label: string): string {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
    style="margin:28px 0;">
    <tr><td align="center">
      <!--[if mso]>
      <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${href}"
        style="height:52px;v-text-anchor:middle;width:240px;" arcsize="20%"
        fillcolor="#FB5607" strokecolor="none">
        <w:anchorlock/>
        <center style="color:#ffffff;font-family:${FONT};font-size:16px;font-weight:700;">
          ${label}
        </center>
      </v:roundrect>
      <![endif]-->
      <!--[if !mso]><!-->
      <a href="${href}"
        style="display:inline-block;background:${GRAD};color:#ffffff;
               text-decoration:none;font-weight:800;font-size:16px;
               padding:15px 40px;border-radius:12px;
               box-shadow:0 4px 18px rgba(251,86,7,0.38);
               letter-spacing:0.3px;">
        ${label}
      </a>
      <!--<![endif]-->
    </td></tr>
  </table>`;
}

// Fallback URL box
function urlBox(url: string): string {
  return `
  <div style="background:#f4f4f5;border-radius:10px;border:1px solid #e4e4e7;
              padding:12px 16px;margin:0 0 24px;word-break:break-all;">
    <p style="margin:0;font-size:11px;color:#71717a;line-height:1.6;">${url}</p>
  </div>`;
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
        host, port, secure: port === 465, auth: { user, pass },
      });
      this.logger.log(`Email service ready — SMTP ${host}:${port}`);
    } else {
      this.logger.warn('Email service disabled — SMTP_HOST/SMTP_USER/SMTP_PASS not configured');
    }
  }

  // ── Ticket receipt ──────────────────────────────────────────────────────

  async sendTicketReceipt(data: TicketReceiptData): Promise<void> {
    if (!this.enabled || !this.transporter) return;

    const fmt = (cents: number) =>
      `₱${(cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

    const pmLabel = (method?: string): string => {
      if (!method) return 'Xendit';
      const map: Record<string, string> = {
        CREDIT_CARD: 'Credit / Debit Card', DEBIT_CARD: 'Credit / Debit Card',
        EWALLET: 'eWallet', GCASH: 'GCash', MAYA: 'Maya',
        OVER_THE_COUNTER: 'Over the Counter', VIRTUAL_ACCOUNT: 'Virtual Account',
        QR_CODE: 'QR Code', CARD: 'Credit / Debit Card',
      };
      return map[method.toUpperCase()] ?? method.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    };

    const dateStr     = data.purchasedAt.toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'long', timeStyle: 'short' });
    const drawDateStr = data.drawDate.toLocaleString('en-PH',     { timeZone: 'Asia/Manila', dateStyle: 'long', timeStyle: 'short' });
    const subtotal    = data.tickets.reduce((s, t) => s + t.amountCents, 0);
    const pm          = pmLabel(data.paymentMethod);
    const year        = new Date().getFullYear();

    const ticketRows = data.tickets.map((t) => `
      <tr>
        <td style="padding:11px 16px;border-bottom:1px solid #f0f0f0;">
          <span style="font-family:monospace;font-size:15px;font-weight:800;color:${ORANGE};">
            #${String(t.ticketNumber).padStart(5, '0')}
          </span>
        </td>
        <td style="padding:11px 16px;border-bottom:1px solid #f0f0f0;
                   text-align:right;font-size:14px;color:#111111;">
          ${fmt(t.amountCents)}
        </td>
      </tr>`).join('');

    const header = `
      <h1 style="margin:0 0 8px;font-size:30px;font-weight:900;color:#ffffff;
                 text-shadow:0 1px 4px rgba(0,0,0,0.18);">
        🎟️ Payment Confirmed!
      </h1>
      <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.88);">
        Your ticket purchase was successful
      </p>`;

    const body = `
      <p style="margin:0 0 6px;font-size:16px;color:#111111;">
        Hi <strong>${data.toName}</strong>,
      </p>
      <p style="margin:0 0 28px;font-size:15px;color:#3f3f46;line-height:1.6;">
        You're officially entered in
        <strong style="color:${ORANGE};">${data.raffleTitle}</strong>.
        Here's your official receipt:
      </p>

      <!-- Purchase details -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#fafafa;border-radius:12px;border:1px solid #e4e4e7;margin-bottom:24px;">
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:12px;font-weight:700;text-transform:uppercase;
                     letter-spacing:1px;color:#71717a;width:50%;">Purchase Date</td>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#111111;text-align:right;">${dateStr}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:12px;font-weight:700;text-transform:uppercase;
                     letter-spacing:1px;color:#71717a;">Payment Method</td>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;font-weight:700;color:${ORANGE};text-align:right;">${pm}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:12px;font-weight:700;
                     text-transform:uppercase;letter-spacing:1px;color:#71717a;">Draw Date</td>
          <td style="padding:12px 16px;font-size:14px;color:#111111;text-align:right;">${drawDateStr}</td>
        </tr>
      </table>

      <!-- Tickets -->
      <p style="margin:0 0 10px;font-size:12px;font-weight:700;text-transform:uppercase;
                letter-spacing:1px;color:#71717a;">
        Your Ticket${data.tickets.length > 1 ? 's' : ''} (${data.tickets.length})
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#fafafa;border-radius:12px;border:1px solid #e4e4e7;margin-bottom:24px;">
        <tr>
          <th style="padding:10px 16px;border-bottom:1px solid #e4e4e7;text-align:left;
                     font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#71717a;">
            Ticket #
          </th>
          <th style="padding:10px 16px;border-bottom:1px solid #e4e4e7;text-align:right;
                     font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#71717a;">
            Price
          </th>
        </tr>
        ${ticketRows}
      </table>

      <!-- Totals -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#fafafa;border-radius:12px;border:1px solid #e4e4e7;margin-bottom:28px;">
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#3f3f46;">Subtotal</td>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#111111;text-align:right;">${fmt(subtotal)}</td>
        </tr>
        ${data.feeCents > 0 ? `
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#3f3f46;">Payment Fee</td>
          <td style="padding:12px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#d97706;text-align:right;">+${fmt(data.feeCents)}</td>
        </tr>` : ''}
        <tr style="background:linear-gradient(135deg,#fff8ee,#fff0f5);">
          <td style="padding:15px 16px;font-size:16px;font-weight:900;color:#111111;">
            Total Charged
          </td>
          <td style="padding:15px 16px;font-size:20px;font-weight:900;
                     color:${ORANGE};text-align:right;">
            ${fmt(data.grandTotalCents)}
          </td>
        </tr>
      </table>

      ${btn(data.dashboardUrl, 'View My Tickets →')}

      <p style="margin:0 0 24px;font-size:13px;color:#71717a;text-align:center;line-height:1.7;">
        Good luck in the draw! 🎉<br>
        Keep this email as your official receipt.
      </p>

      <!-- HitPay notice -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="border-top:2px solid #f4f4f5;padding-top:20px;text-align:center;">
            <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;
                      letter-spacing:1px;color:#a1a1aa;">
              Payment processed securely by
            </p>
            <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:${ORANGE};">
              Xendit
            </p>
            <p style="margin:0;font-size:11px;color:#a1a1aa;line-height:1.6;">
              Your payment details are encrypted and never stored by MyLuckyWheels.
            </p>
          </td>
        </tr>
      </table>`;

    const text = [
      'MyLuckyWheels — Payment Confirmed', '',
      `Hi ${data.toName},`,
      `You're entered in: ${data.raffleTitle}`,
      `Purchase Date: ${dateStr}`,
      `Payment Method: ${pm}`,
      `Draw Date: ${drawDateStr}`, '',
      'Tickets:',
      ...data.tickets.map((t) => `  #${t.ticketNumber} — ${fmt(t.amountCents)}`), '',
      `Subtotal: ${fmt(subtotal)}`,
      data.feeCents > 0 ? `Payment Fee: +${fmt(data.feeCents)}` : '',
      `Total Charged: ${fmt(data.grandTotalCents)}`, '',
      `View your tickets: ${data.dashboardUrl}`, '',
      'Good luck! 🎉',
    ].filter(Boolean).join('\n');

    try {
      await this.transporter!.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: `🎟️ Payment Confirmed — ${data.tickets.length} ticket${data.tickets.length > 1 ? 's' : ''} for ${data.raffleTitle}`,
        html: wrap(header, body, year),
        text,
      });
      this.logger.log(`Receipt email sent to ${data.toEmail} (${data.tickets.length} ticket(s))`);
    } catch (e) {
      this.logger.error(`Failed to send receipt email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Email verification ──────────────────────────────────────────────────

  async sendVerificationEmail(data: VerificationEmailData): Promise<void> {
    if (!this.enabled || !this.transporter) return;
    const year = new Date().getFullYear();

    const header = `
      <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;color:#ffffff;">
        ✉️ Verify Your Email
      </h1>
      <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.88);">
        One quick step to activate your account
      </p>`;

    const body = `
      <p style="margin:0 0 6px;font-size:16px;color:#111111;">
        Hi <strong>${data.toName}</strong>,
      </p>
      <p style="margin:0 0 8px;font-size:15px;color:#3f3f46;line-height:1.6;">
        Thanks for joining MyLuckyWheels! Please verify your email address to
        activate your account and start entering raffles.
      </p>
      <p style="margin:0 0 4px;font-size:13px;color:#71717a;">
        This link expires in <strong style="color:#111111;">24 hours</strong>.
      </p>

      ${btn(data.verifyUrl, 'Verify My Email →')}

      <p style="margin:0 0 12px;font-size:13px;color:#71717a;text-align:center;">
        Button not working? Copy and paste this link into your browser:
      </p>
      ${urlBox(data.verifyUrl)}
      <p style="margin:0;font-size:13px;color:#a1a1aa;text-align:center;line-height:1.6;">
        If you didn't create an account, you can safely ignore this email.
      </p>`;

    try {
      await this.transporter!.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: '✉️ Verify your email — MyLuckyWheels',
        html: wrap(header, body, year),
        text: `Hi ${data.toName},\n\nVerify your email address:\n${data.verifyUrl}\n\nExpires in 24 hours.\n\nMyLuckyWheels Team`,
      });
      this.logger.log(`Verification email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send verification email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Password reset ──────────────────────────────────────────────────────

  async sendPasswordResetEmail(data: PasswordResetEmailData): Promise<void> {
    if (!this.enabled || !this.transporter) return;
    const year = new Date().getFullYear();

    const header = `
      <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;color:#ffffff;">
        🔐 Reset Your Password
      </h1>
      <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.88);">
        We received a request to reset your password
      </p>`;

    const body = `
      <p style="margin:0 0 6px;font-size:16px;color:#111111;">
        Hi <strong>${data.toName}</strong>,
      </p>
      <p style="margin:0 0 8px;font-size:15px;color:#3f3f46;line-height:1.6;">
        Click the button below to set a new password for your MyLuckyWheels account.
      </p>
      <p style="margin:0 0 4px;font-size:13px;color:#71717a;">
        This link expires in <strong style="color:#111111;">1 hour</strong>.
      </p>

      ${btn(data.resetUrl, 'Reset My Password →')}

      <p style="margin:0 0 12px;font-size:13px;color:#71717a;text-align:center;">
        Button not working? Copy and paste this link into your browser:
      </p>
      ${urlBox(data.resetUrl)}

      <!-- Security notice -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="background:#fff8ee;border-radius:10px;border:1px solid #fed7aa;
                     padding:14px 16px;">
            <p style="margin:0;font-size:13px;color:#92400e;line-height:1.6;">
              ⚠️ <strong>Didn't request this?</strong> You can safely ignore this email.
              Your password will not change unless you click the link above.
            </p>
          </td>
        </tr>
      </table>`;

    try {
      await this.transporter!.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: '🔐 Reset your password — MyLuckyWheels',
        html: wrap(header, body, year),
        text: `Hi ${data.toName},\n\nReset your password (expires in 1 hour):\n${data.resetUrl}\n\nIf you didn't request this, ignore this email.\n\nMyLuckyWheels Team`,
      });
      this.logger.log(`Password reset email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send password reset email to ${data.toEmail}: ${e}`);
    }
  }

  // ── Guest welcome ───────────────────────────────────────────────────────

  async sendGuestWelcome(data: GuestWelcomeData): Promise<void> {
    if (!this.enabled || !this.transporter) return;
    const year = new Date().getFullYear();

    const header = `
      <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;color:#ffffff;">
        🎉 Welcome to MyLuckyWheels!
      </h1>
      <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.88);">
        Your account has been created
      </p>`;

    const body = `
      <p style="margin:0 0 6px;font-size:16px;color:#111111;">
        Hi <strong>${data.toName}</strong>,
      </p>
      <p style="margin:0 0 24px;font-size:15px;color:#3f3f46;line-height:1.6;">
        A MyLuckyWheels account was automatically created for you when you purchased
        your ticket. Set your password below to access your tickets, track your
        entries, and watch the live draw.
      </p>

      <!-- What you get -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#fafafa;border-radius:12px;border:1px solid #e4e4e7;margin-bottom:28px;">
        ${[
          ['🎟️', 'View all your tickets'],
          ['📺', 'Watch live draws'],
          ['🏆', 'Claim your prize if you win'],
        ].map(([icon, text]) => `
        <tr>
          <td style="padding:13px 16px;border-bottom:1px solid #f0f0f0;
                     font-size:14px;color:#3f3f46;">
            <span style="margin-right:10px;">${icon}</span>${text}
          </td>
        </tr>`).join('')}
      </table>

      ${btn(data.setupUrl, 'Set My Password →')}

      <p style="margin:0 0 12px;font-size:13px;color:#71717a;text-align:center;">
        Button not working? Copy and paste this link into your browser:
      </p>
      ${urlBox(data.setupUrl)}
      <p style="margin:0;font-size:13px;color:#a1a1aa;text-align:center;line-height:1.6;">
        This link expires in <strong style="color:#111111;">48 hours</strong>.
        If you didn't make this purchase, you can safely ignore this email.
      </p>`;

    try {
      await this.transporter!.sendMail({
        from: this.from,
        to: `${data.toName} <${data.toEmail}>`,
        subject: '🎉 Welcome to MyLuckyWheels — Set your password',
        html: wrap(header, body, year),
        text: `Welcome to MyLuckyWheels!\n\nSet your password here (expires in 48 hours):\n${data.setupUrl}\n\nMyLuckyWheels Team`,
      });
      this.logger.log(`Guest welcome email sent to ${data.toEmail}`);
    } catch (e) {
      this.logger.error(`Failed to send guest welcome email to ${data.toEmail}: ${e}`);
    }
  }
}
