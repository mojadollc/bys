# BYS Raffle — Mobile API Reference (Android)

**Base URL:** `https://myluckywheels.com/api`

All authenticated requests require:
```
Authorization: Bearer <accessToken>
Content-Type: application/json
```

---

## 🔐 Authentication — `/api/auth`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/auth/register` | ❌ | Register with email + password |
| POST | `/api/auth/login` | ❌ | Login → returns `accessToken` + `refreshToken` |
| POST | `/api/auth/refresh` | ❌ | Refresh access token |
| POST | `/api/auth/logout` | ❌ | Invalidate refresh token |
| POST | `/api/auth/guest` | ❌ | Guest login (anonymous) |
| POST | `/api/auth/upgrade-guest` | ✅ | Convert guest → full account |
| POST | `/api/auth/verify-email` | ❌ | Verify email with token |
| POST | `/api/auth/resend-verification` | ✅ | Resend verification email |
| POST | `/api/auth/forgot-password` | ❌ | Send password reset email |
| POST | `/api/auth/reset-password` | ❌ | Reset password with token |
| POST | `/api/auth/change-password` | ✅ | Change password (logged in) |
| GET  | `/api/auth/firebase/status` | ✅ | Check Firebase config status |
| POST | `/api/auth/firebase/verify-email` | ✅ | Verify email via Firebase token |
| POST | `/api/auth/firebase/verify-phone` | ✅ | Verify phone via Firebase token |
| POST | `/api/auth/phone/check` | ❌ | Check if phone number is registered |
| POST | `/api/auth/phone/verify-otp` | ❌ | Verify phone OTP → returns tokens |
| POST | `/api/auth/phone/login` | ❌ | Login with phone + PIN |
| POST | `/api/auth/phone/set-pin` | ✅ | Set PIN for phone login |
| POST | `/api/auth/phone/reset-pin` | ❌ | Reset PIN via OTP |
| POST | `/api/auth/fcm/token` | ✅ | Save FCM device token for push notifications |

### Register
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

### Login
```json
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Refresh Token
```json
POST /api/auth/refresh
{ "refreshToken": "<refreshToken>" }
```

### Phone OTP Login
```json
POST /api/auth/phone/verify-otp
{ "phone": "+639171234567", "otp": "123456" }
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Save FCM Token
```json
POST /api/auth/fcm/token
{ "token": "<fcm_device_token>" }
```

---

## 👤 User Profile — `/api/users`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET  | `/api/users/me/profile` | ✅ | Get own profile |
| PATCH | `/api/users/me/profile` | ✅ | Update name, avatar, etc. |
| PATCH | `/api/users/me/security` | ✅ | Update security settings |
| GET  | `/api/users/me/dashboard` | ✅ | Dashboard summary (tickets, wins, rewards) |
| GET  | `/api/users/me/tickets` | ✅ | All my tickets |

### Update Profile
```json
PATCH /api/users/me/profile
{
  "name": "John Doe",
  "phone": "+639171234567"
}
```

---

## 🎟️ Raffles — `/api/raffles`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/raffles` | ❌ | List all active/public raffles |
| GET | `/api/raffles/:id` | ❌ | Get single raffle details |

---

## 🪑 Slots — `/api/slots`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET    | `/api/slots/grid/:raffleId` | ❌/✅ | Get slot grid (availability map) |
| POST   | `/api/slots/reserve` | ✅ | Reserve a single slot |
| POST   | `/api/slots/reserve-many` | ✅ | Reserve multiple slots atomically |
| DELETE | `/api/slots/release` | ✅ | Release a reservation |
| GET    | `/api/slots/my/:raffleId` | ✅ | Get my active reservations for a raffle |

### Reserve Single Slot
```json
POST /api/slots/reserve
{ "raffleId": "<uuid>", "slotNumber": 42 }
```

### Reserve Multiple Slots
```json
POST /api/slots/reserve-many
{ "raffleId": "<uuid>", "slotNumbers": [42, 43, 44] }
```

### Release Slot
```json
DELETE /api/slots/release
{ "raffleId": "<uuid>", "slotNumber": 42 }
```

---

## 🛒 Orders & Payment — `/api/orders`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET  | `/api/orders/fees` | ❌ | Get fee breakdown info |
| GET  | `/api/orders/discounts` | ❌ | Get all active discount rules |
| GET  | `/api/orders/discounts/:raffleId` | ❌ | Get discounts for a specific raffle |
| POST | `/api/orders` | ✅ | Create order → returns HitPay payment URL |
| GET  | `/api/orders/my/history` | ✅ | My order history |
| GET  | `/api/orders/:id` | ✅ | Get single order |
| POST | `/api/orders/:id/payment-url` | ✅ | Re-fetch payment URL for pending order |
| POST | `/api/orders/refund` | ✅ | Request a refund |

### Create Order (Checkout)
```json
POST /api/orders
{
  "raffleId": "<uuid>",
  "slotNumbers": [42, 43, 44],
  "discountCode": "SAVE10"
}
// Response: { "orderId": "...", "paymentUrl": "https://hit.pay/...", "totalCents": 150000 }
```

> After creating an order, open `paymentUrl` in an in-app browser / WebView.
> HitPay will redirect to `https://myluckywheels.com/dashboard/tickets?payment=success` on completion.

### Re-fetch Payment URL
```json
POST /api/orders/:id/payment-url
// Response: { "paymentUrl": "https://hit.pay/..." }
```

---

## 🎫 Tickets — `/api/tickets`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/tickets/raffle/:raffleId` | ❌ | All tickets for a raffle |

> Your own tickets are available via `GET /api/users/me/tickets`

---

## 🔔 Notifications — `/api/notifications`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET    | `/api/notifications` | ✅ | Get all notifications |
| GET    | `/api/notifications/unread-count` | ✅ | Get unread count badge |
| PATCH  | `/api/notifications/read-all` | ✅ | Mark all as read |
| PATCH  | `/api/notifications/:id/read` | ✅ | Mark single notification as read |
| DELETE | `/api/notifications/:id` | ✅ | Delete a notification |

---

## 🏆 Draw Arena — `/api/arena`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/arena/events` | ❌ | List all draw events |
| GET | `/api/arena/events/raffle/:raffleId` | ❌ | Get draw event for a raffle |
| GET | `/api/arena/events/:id` | ❌ | Get single draw event |
| GET | `/api/arena/events/:id/live-draw` | ❌ | Live draw state (poll this during draw) |
| GET | `/api/arena/events/:id/activity-log` | ❌ | Draw activity log |
| GET | `/api/arena/events/:id/history` | ❌ | Draw history |
| GET | `/api/arena/results/:raffleId` | ❌ | Public draw result / winner |
| GET | `/api/arena/snapshots/:snapshotId/verify` | ❌ | Verify snapshot hash |
| GET | `/api/arena/snapshots/:snapshotId/tickets` | ❌ | Tickets in snapshot |
| POST | `/api/arena/claims` | ✅ | Submit winner claim |
| GET  | `/api/arena/claims/mine` | ✅ | Get my claim status |

### Submit Winner Claim
```json
POST /api/arena/claims
{
  "drawId": "<uuid>",
  "fullName": "John Doe",
  "contactEmail": "user@example.com",
  "contactPhone": "+639171234567",
  "idDocRef": "PSN-123456789",
  "notes": "Optional notes"
}
```

---

## 🔗 Referrals — `/api/referrals`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/referrals/my` | ✅ | My referrals list |
| GET | `/api/referrals/rewards` | ✅ | My referral rewards |
| GET | `/api/referrals/rewards/summary` | ✅ | Referral rewards summary |
| GET | `/api/referral-links/my` | ✅ | Get/create my referral link + QR code |
| GET | `/api/referral-links/click/:slug` | ❌ | Record referral click (use on app open with deep link) |

---

## 📝 Blog — `/api/blog`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/blog?page=1&limit=12&tag=news` | ❌ | List published blog posts |
| GET | `/api/blog/slug/:slug` | ❌ | Get post by slug |

---

## 📅 Events — `/api/events`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/events` | ❌ | List published events |

---

## 🚗 Vehicles & Campaigns — Public

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/vehicles` | ❌ | List active vehicles |
| GET | `/api/vehicles/:id` | ❌ | Get vehicle details |
| GET | `/api/campaigns` | ❌ | List active campaigns |
| GET | `/api/campaigns/:id` | ❌ | Get campaign details |
| GET | `/api/winner-stories` | ❌ | List winner stories |

---

## 💬 Support Chat — `/api/support`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET  | `/api/support/conversation` | ✅ | Get or create support conversation |
| POST | `/api/support/conversation/message` | ✅ | Send a message |
| POST | `/api/support/conversation/request-human` | ✅ | Request human agent |
| POST | `/api/support/conversation/close` | ✅ | Close conversation |
| PATCH | `/api/support/conversation/read` | ✅ | Mark messages as read |

### Send Message
```json
POST /api/support/conversation/message
{ "body": "Hello, I need help with my order." }
```

---

## 📊 Analytics — `/api/analytics`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/analytics/track` | ❌ | Track page/screen view |
| GET  | `/api/analytics/public-stats` | ❌ | Live member + ticket counts |

### Track Screen View
```json
POST /api/analytics/track
{ "path": "/raffle/123", "referrer": "" }
```

---

## 📡 Tracking — `/api/tracking`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/tracking/event` | ❌ | Track user action event |
| POST | `/api/tracking/lead` | ❌ | Submit lead capture form |

### Track Event
```json
POST /api/tracking/event
{
  "visitorId": "<device-uuid>",
  "userId": "<user-id-if-logged-in>",
  "type": "slot_selected",
  "raffleId": "<uuid>",
  "slotNumbers": [42]
}
```

---

## 🔔 Web Push — `/api/push`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET    | `/api/push/vapid-public-key` | ❌ | Get VAPID public key |
| POST   | `/api/push/subscribe` | ✅ | Subscribe to push notifications |
| DELETE | `/api/push/unsubscribe` | ✅ | Unsubscribe from push notifications |

> For Android, prefer FCM via `POST /api/auth/fcm/token` instead of Web Push.

---

## ❤️ Health — `/api/health`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/health` | ❌ | API + DB + Redis health check |

```json
// Expected response:
{ "status": "ok", "info": { "database": { "status": "up" }, "redis": { "status": "up" } } }
```

---

## 🔄 Typical Mobile Flow

```
1. App launch
   → POST /api/analytics/track  (screen view)
   → GET  /api/analytics/public-stats  (show live member count)

2. Auth
   → POST /api/auth/login  OR  POST /api/auth/phone/verify-otp
   → Store accessToken + refreshToken securely (Keystore)
   → POST /api/auth/fcm/token  (register device for push)

3. Home screen
   → GET /api/raffles  (list active raffles)
   → GET /api/arena/events  (upcoming draws)

4. Raffle detail
   → GET /api/raffles/:id
   → GET /api/slots/grid/:raffleId  (show slot availability)

5. Purchase flow
   → POST /api/slots/reserve-many  (lock selected slots)
   → GET  /api/orders/fees  (show fee breakdown)
   → POST /api/orders  (create order → get paymentUrl)
   → Open paymentUrl in WebView / Custom Tab
   → On redirect to /dashboard/tickets?payment=success → close WebView
   → GET  /api/orders/my/history  (confirm order status)

6. My tickets
   → GET /api/users/me/tickets
   → GET /api/users/me/dashboard

7. Live draw
   → GET /api/arena/events/raffle/:raffleId
   → Poll GET /api/arena/events/:id/live-draw  every 3s during draw
   → GET /api/arena/results/:raffleId  (after draw completes)

8. Notifications
   → GET /api/notifications/unread-count  (badge)
   → GET /api/notifications  (inbox)
   → PATCH /api/notifications/:id/read

9. Token refresh
   → On 401 response → POST /api/auth/refresh
   → Retry original request with new accessToken
```

---

## ⚠️ Error Responses

All errors follow NestJS standard format:

```json
{
  "statusCode": 400,
  "message": "Slot already reserved",
  "error": "Bad Request"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized — refresh token or re-login |
| 403 | Forbidden — insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict (e.g. slot already taken) |
| 500 | Server error |
