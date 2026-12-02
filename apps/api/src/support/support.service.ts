import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

// ── Rule-based AI fallback (no OpenAI key needed) ─────────────────────────────

const FAQ: Array<{ patterns: RegExp[]; answer: string }> = [
  {
    patterns: [/how.*(buy|purchase|get).*(ticket|slot)/i, /how.*enter/i, /how.*join/i],
    answer: `Here's how to buy a ticket:\n1. Go to **Raffles** and pick an active raffle\n2. Click any available slot number on the grid\n3. Your slot is held for **5 minutes** — complete payment before it expires\n4. After payment, your ticket is confirmed and you're entered in the draw!\n\nNeed help with a specific raffle?`,
  },
  {
    patterns: [/payment.*fail/i, /fail.*pay/i, /not.*paid/i, /payment.*issue/i, /can.*t.*pay/i],
    answer: `Sorry to hear about the payment issue! Here's what to check:\n\n• **Card declined** — try a different card or use GCash/Maya\n• **Slot expired** — your 5-minute hold may have lapsed. Go back and reserve the slot again\n• **Duplicate order** — check My Orders to see if it went through\n\nIf the problem persists, click **"Talk to a human"** below and our team will sort it out right away.`,
  },
  {
    patterns: [/refund/i, /money back/i, /cancel.*order/i],
    answer: `Refund requests are handled within **24 hours**. Here's our policy:\n\n• Refunds are available for PAID orders before the draw date\n• Go to **My Orders** → click the order → request a refund\n• Your slot will be released back to the pool\n\nIf you need urgent help, click **"Talk to a human"** and an agent will assist you.`,
  },
  {
    patterns: [/when.*draw/i, /draw.*date/i, /when.*winner/i, /result/i],
    answer: `Draw dates are shown on each raffle page. Here's how it works:\n\n1. When all slots are sold (or on the scheduled date), the admin runs a **live draw on YouTube**\n2. A random ticket is picked from all confirmed entries\n3. The winner is announced publicly and **notified by email and in-app notification**\n4. Check the **Arena** page for live draw events\n\nYou can also check your tickets at **My Tickets** to see draw dates.`,
  },
  {
    patterns: [/ticket.*number/i, /my.*ticket/i, /where.*ticket/i, /check.*ticket/i],
    answer: `Your tickets are in **Dashboard → My Tickets**. Each ticket shows:\n\n• Your ticket/slot number\n• The raffle name and prize\n• Payment status (PAID = confirmed entry)\n• The draw date\n\nOnly **PAID** tickets are entered in the draw. RESERVED tickets need payment to be confirmed.`,
  },
  {
    patterns: [/referral/i, /invite/i, /refer.*friend/i, /earn.*point/i],
    answer: `You can earn reward points by referring friends! Here's how:\n\n1. Go to **Dashboard → My Referrals**\n2. Copy your unique referral link\n3. Share it with friends\n4. When they sign up and buy a ticket, you earn **100 points**\n\nPoints can be used for future ticket discounts. Check your balance at **My Rewards**.`,
  },
  {
    patterns: [/reward.*point/i, /point.*balance/i, /how.*point/i],
    answer: `Reward points are earned through referrals, welcome bonuses, and special promotions.\n\n• Check your balance at **Dashboard → My Rewards**\n• Points are applied automatically at checkout as discounts\n• Points never expire\n\nWant to earn more? Refer friends using your referral link!`,
  },
  {
    patterns: [/verify.*email/i, /email.*verif/i, /not.*verified/i],
    answer: `To verify your email:\n\n1. Go to **Dashboard → Profile**\n2. Click **"Resend Verification Email"**\n3. Check your inbox (and spam folder)\n4. Click the link in the email\n\nEmail verification is required to claim prizes. If you're not receiving emails, make sure you registered with the correct address.`,
  },
  {
    patterns: [/change.*password/i, /forgot.*password/i, /reset.*password/i],
    answer: `To change your password:\n\n• **If logged in:** Go to **Dashboard → Security** → Change Password\n• **If locked out:** Go to the login page → click **"Forgot Password"** → check your email for a reset link\n\nPasswords must be at least 8 characters with a number and uppercase letter.`,
  },
  {
    patterns: [/prize/i, /what.*win/i, /car/i, /vehicle/i],
    answer: `Each raffle has a specific prize shown on the raffle page — usually a brand new car! 🚗\n\nTo see current prizes:\n1. Go to **Raffles** on the main site\n2. Click any active raffle to see the full prize details, specs, and photos\n\nWinners are contacted directly and must submit a claim with valid ID within 30 days.`,
  },
  {
    patterns: [/hello|hi|hey|good morning|good afternoon|good evening/i],
    answer: `Hello! 👋 Welcome to BYS Support!\n\nI'm your AI assistant. I can help you with:\n• Buying tickets\n• Payment issues\n• Checking your tickets\n• Refunds\n• Referrals & rewards\n• Draw dates & results\n\nWhat can I help you with today?`,
  },
  {
    patterns: [/thank|thanks|salamat/i],
    answer: `You're welcome! 😊 Is there anything else I can help you with? If you need to speak with a human agent, just click **"Talk to a human"** below.`,
  },
  {
    patterns: [/human|agent|person|staff|support team|real person/i],
    answer: `I'll connect you with a human agent right away! 🙋\n\nClick **"Talk to a human"** below and our support team will be with you shortly. During business hours (Mon–Sat, 9AM–6PM PHT), response time is usually under 15 minutes.`,
  },
];

function getBotReply(message: string): string {
  for (const faq of FAQ) {
    if (faq.patterns.some((p) => p.test(message))) return faq.answer;
  }
  return `Thanks for reaching out! I'm not sure I fully understand your question.\n\nHere's what I can help with:\n• **Buying tickets** — how to reserve and pay\n• **Payment issues** — failed payments, expired slots\n• **Refunds** — how to request one\n• **My tickets** — where to find them\n• **Draw dates** — when results are announced\n• **Referrals & rewards** — earning points\n\nOr click **"Talk to a human"** below to speak with our support team directly.`;
}

async function getOpenAIReply(message: string, history: string, apiKey: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content: `You are a friendly, helpful customer support agent for BYS (Build Your Success), a car raffle platform in the Philippines. 
You help users with: buying raffle tickets, payment issues, refunds, checking ticket status, draw dates, referrals, and reward points.
Keep answers concise, warm, and use bullet points when listing steps.
Currency is Philippine Peso (₱). 
If you cannot resolve the issue, suggest the user click "Talk to a human" to escalate.
Do NOT make up specific raffle details, prices, or dates — tell the user to check the Raffles page.`,
        },
        ...(history ? [{ role: 'assistant' as const, content: history }] : []),
        { role: 'user' as const, content: message },
      ],
    }),
  });
  if (!res.ok) throw new Error('OpenAI error');
  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? getBotReply(message);
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(private prisma: PrismaService) {}

  // ── User: get or create their open conversation ───────────────────────────

  async getOrCreateConversation(userId: string) {
    const existing = await this.prisma.supportConversation.findFirst({
      where: { userId, status: { not: 'CLOSED' } },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (existing) return existing;

    const conv = await this.prisma.supportConversation.create({
      data: { userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    // Welcome message from bot
    await this.prisma.supportMessage.create({
      data: {
        conversationId: conv.id,
        senderRole: 'BOT',
        isBot: true,
        body: `Hi there! 👋 Welcome to BYS Support!\n\nI'm your AI assistant. I can help you with buying tickets, payment issues, refunds, draw dates, and more.\n\nWhat can I help you with today?`,
      },
    });

    return this.prisma.supportConversation.findUnique({
      where: { id: conv.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  }

  // ── User: send a message ──────────────────────────────────────────────────

  async userSend(userId: string, body: string) {
    const conv = await this.prisma.supportConversation.findFirst({
      where: { userId, status: { not: 'CLOSED' } },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 6 } },
    });
    if (!conv) throw new NotFoundException('No active conversation');

    // Save user message
    await this.prisma.supportMessage.create({
      data: { conversationId: conv.id, senderId: userId, senderRole: 'USER', body },
    });
    await this.prisma.supportConversation.update({
      where: { id: conv.id },
      data: { unreadAgent: { increment: 1 }, updatedAt: new Date() },
    });

    // If human agent is active, don't reply with bot
    if (conv.status === 'ACTIVE' || conv.status === 'WAITING') {
      return this.getConversation(conv.id);
    }

    // Generate AI/bot reply
    let botReply: string;
    const apiKey = process.env['OPENAI_API_KEY'];
    if (apiKey) {
      try {
        const history = conv.messages
          .reverse()
          .map((m) => `${m.senderRole}: ${m.body}`)
          .join('\n');
        botReply = await getOpenAIReply(body, history, apiKey);
      } catch (e) {
        this.logger.warn(`OpenAI failed, using rule-based: ${e}`);
        botReply = getBotReply(body);
      }
    } else {
      botReply = getBotReply(body);
    }

    await this.prisma.supportMessage.create({
      data: { conversationId: conv.id, senderRole: 'BOT', isBot: true, body: botReply },
    });
    await this.prisma.supportConversation.update({
      where: { id: conv.id },
      data: { unreadUser: { increment: 1 }, updatedAt: new Date() },
    });

    return this.getConversation(conv.id);
  }

  // ── User: request human handoff ───────────────────────────────────────────

  async requestHuman(userId: string) {
    const conv = await this.prisma.supportConversation.findFirst({
      where: { userId, status: { not: 'CLOSED' } },
    });
    if (!conv) throw new NotFoundException('No active conversation');
    if (conv.status === 'ACTIVE') return { message: 'Agent already assigned' };

    await this.prisma.supportConversation.update({
      where: { id: conv.id },
      data: { status: 'WAITING', updatedAt: new Date() },
    });

    await this.prisma.supportMessage.create({
      data: {
        conversationId: conv.id,
        senderRole: 'BOT',
        isBot: true,
        body: `✋ Got it! I've flagged your conversation for a human agent.\n\nOur support team is available **Mon–Sat, 9AM–6PM PHT**. You'll be notified here as soon as an agent joins. Feel free to keep typing — we'll see everything when we connect.`,
      },
    });

    return this.getConversation(conv.id);
  }

  // ── User: close conversation ──────────────────────────────────────────────

  async closeConversation(userId: string) {
    const conv = await this.prisma.supportConversation.findFirst({
      where: { userId, status: { not: 'CLOSED' } },
    });
    if (!conv) return { message: 'No active conversation' };
    await this.prisma.supportConversation.update({
      where: { id: conv.id },
      data: { status: 'CLOSED', closedAt: new Date() },
    });
    return { message: 'Conversation closed' };
  }

  // ── Agent: list open conversations ───────────────────────────────────────

  listOpen() {
    return this.prisma.supportConversation.findMany({
      where: { status: { in: ['WAITING', 'ACTIVE', 'BOT'] } },
      include: {
        user: { select: { id: true, name: true, email: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  // ── Agent: get full conversation ─────────────────────────────────────────

  async getConversation(convId: string) {
    const conv = await this.prisma.supportConversation.findUnique({
      where: { id: convId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    return conv;
  }

  // ── Agent: claim a WAITING conversation ──────────────────────────────────

  async claimConversation(convId: string, agentId: string) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: convId } });
    if (!conv) throw new NotFoundException('Conversation not found');
    if (conv.status === 'CLOSED') throw new ForbiddenException('Conversation is closed');

    await this.prisma.supportConversation.update({
      where: { id: convId },
      data: { status: 'ACTIVE', agentId, updatedAt: new Date() },
    });

    await this.prisma.supportMessage.create({
      data: {
        conversationId: convId,
        senderId: agentId,
        senderRole: 'AGENT',
        isBot: false,
        body: `👋 Hi! I'm a BYS support agent and I've joined the chat. How can I help you today?`,
      },
    });

    await this.prisma.supportConversation.update({
      where: { id: convId },
      data: { unreadUser: { increment: 1 } },
    });

    return this.getConversation(convId);
  }

  // ── Agent: send a message ─────────────────────────────────────────────────

  async agentSend(convId: string, agentId: string, body: string) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: convId } });
    if (!conv) throw new NotFoundException('Conversation not found');
    if (conv.status === 'CLOSED') throw new ForbiddenException('Conversation is closed');

    await this.prisma.supportMessage.create({
      data: { conversationId: convId, senderId: agentId, senderRole: 'AGENT', body },
    });
    await this.prisma.supportConversation.update({
      where: { id: convId },
      data: { unreadUser: { increment: 1 }, updatedAt: new Date() },
    });

    return this.getConversation(convId);
  }

  // ── Agent: close conversation ─────────────────────────────────────────────

  async agentClose(convId: string, agentId: string) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: convId } });
    if (!conv) throw new NotFoundException('Conversation not found');

    await this.prisma.supportMessage.create({
      data: {
        conversationId: convId,
        senderId: agentId,
        senderRole: 'AGENT',
        body: `✅ This conversation has been resolved and closed. Thank you for contacting BYS Support! If you need further help, feel free to start a new chat.`,
      },
    });

    await this.prisma.supportConversation.update({
      where: { id: convId },
      data: { status: 'CLOSED', closedAt: new Date(), unreadUser: { increment: 1 } },
    });

    return { message: 'Closed' };
  }

  // ── User: mark messages read ──────────────────────────────────────────────

  async markUserRead(userId: string) {
    const conv = await this.prisma.supportConversation.findFirst({
      where: { userId, status: { not: 'CLOSED' } },
    });
    if (!conv) return;
    await this.prisma.supportConversation.update({
      where: { id: conv.id },
      data: { unreadUser: 0 },
    });
  }

  async markAgentRead(convId: string) {
    await this.prisma.supportConversation.update({
      where: { id: convId },
      data: { unreadAgent: 0 },
    });
  }

  // ── Stats for admin badge ─────────────────────────────────────────────────

  async getUnreadCount() {
    const waiting = await this.prisma.supportConversation.count({ where: { status: 'WAITING' } });
    const active  = await this.prisma.supportConversation.count({ where: { status: 'ACTIVE', unreadAgent: { gt: 0 } } });
    return { waiting, active, total: waiting + active };
  }
}
