'use client';
import { TourEngine, type TourStep } from './TourEngine';

export const USER_TOUR_KEY = 'bys_user_tour_v1';

const STEPS: TourStep[] = [
  {
    title: 'Welcome to MyLuckyWheels! 🎉',
    body: "You're one step closer to winning your dream car! This quick tour shows you how everything works. Use the arrow keys or buttons to navigate.",
  },
  {
    target: 'a[href="/dashboard"]',
    title: 'Your Dashboard',
    body: 'This is your home base. See your total tickets, active entries, reward points, and unread notifications all in one place.',
    placement: 'right',
  },
  {
    target: 'a[href="/raffles"]',
    title: 'Browse Raffles',
    body: 'Click here to see all active raffles. Each raffle shows the prize, ticket price, and how many slots are left. Pick your lucky number from the grid!',
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/tickets"]',
    title: 'My Tickets',
    body: 'All your purchased tickets live here. You can see which raffle each ticket is for, your ticket number, and the draw date. Keep this handy on draw day!',
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/orders"]',
    title: 'Order History',
    body: 'Every purchase you make is recorded here. You can track payment status (PENDING → PAID) and request a refund if needed.',
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/notifications"]',
    title: 'Notifications',
    body: "We'll notify you here when your payment is confirmed, when a draw result is published, and if you win! Make sure your email is verified so you don't miss anything.",
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/referrals"]',
    title: 'Refer Friends & Earn',
    body: 'Share your unique referral link with friends. Every friend who joins earns you reward points. Points can be used for future ticket discounts!',
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/rewards"]',
    title: 'Reward Points',
    body: 'Track all your earned points here — from referrals, welcome bonuses, and admin credits. Your points balance is shown on every page.',
    placement: 'right',
  },
  {
    target: 'a[href="/dashboard/profile"]',
    title: 'Complete Your Profile',
    body: 'Add your phone number and verify your email. A complete profile is required to claim your prize if you win. Do this now so you\'re ready!',
    placement: 'right',
  },
  {
    title: 'How to Buy a Ticket 🎟️',
    body: '1. Go to Raffles → pick a raffle\n2. Click a slot number on the grid\n3. Your slot is held for 5 minutes\n4. Click "Pay Now" and complete payment\n5. Your ticket is confirmed instantly!',
  },
  {
    title: 'How the Draw Works 🎲',
    body: 'When all slots are sold (or on the draw date), an admin runs a live draw on YouTube. A random ticket is picked from all PAID entries. The winner is announced publicly and notified by email.',
  },
  {
    title: "You're ready! 🚀",
    body: 'Head to the Raffles page and pick your lucky number. Good luck — your dream car could be one ticket away!',
  },
];

export function UserTour() {
  return <TourEngine steps={STEPS} storageKey={USER_TOUR_KEY} />;
}
