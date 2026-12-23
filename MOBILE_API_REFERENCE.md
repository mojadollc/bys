# BYS Raffle — Customer Mobile API Reference (Android)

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
| POST | `/api/auth/firebase/verify-email` | ✅ | Verify email via Firebase token |
| POST | `/api/auth/firebase/verify-phone` | ✅ | Verify phone via Firebase token |
| POST | `/api/auth/phone/check` | ❌ | Check if phone number is registered |
| POST | `/api/auth/phone/verify-otp` | ❌ | Verify Firebase phone OTP → returns tokens |
| POST | `/api/auth/phone/login` | ❌ | Login with phone + PIN |
| POST | `/api/auth/phone/set-pin` | ✅ | Set 4-digit PIN |
| POST | `/api/auth/phone/reset-pin` | ❌ | Reset PIN via Firebase OTP |
| POST | `/api/auth/fcm/token` | ✅ | Register FCM device token for push notifications |

### Register
```json
POST /api/auth/register
{
  "name": "Juan dela Cruz",
  "email": "user@example.com",
  "password": "SecurePass123!",
  "referralCode": "optional"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Login (Email + Password)
```json
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Guest Login
```json
POST /api/auth/guest
{
  "name": "Guest User",
  "email": "optional@example.com",
  "phone": "optional"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Refresh Token
```json
POST /api/auth/refresh
{ "refreshToken": "<refreshToken>" }
// Response: { "accessToken": "...", "refreshToken": "..." }
```

### Logout
```json
POST /api/auth/logout
{ "refreshToken": "<refreshToken>" }
```

### Phone Check
```json
POST /api/auth/phone/check
{ "phone": "09171234567" }
// Response: { "exists": true/false }
```

### Phone OTP Verify (Firebase flow)
> Firebase handles the OTP on the client. Pass the resulting Firebase ID token here.
```json
POST /api/auth/phone/verify-otp
{
  "idToken": "<firebase_id_token>",
  "name": "Juan dela Cruz",
  "referralCode": "optional"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Phone PIN Login
```json
POST /api/auth/phone/login
{
  "phone": "09171234567",
  "pin": "1234"
}
// Response: { "accessToken": "...", "refreshToken": "...", "user": { ... } }
```

### Set PIN
```json
POST /api/auth/phone/set-pin
{ "pin": "1234" }
```

### Reset PIN (Firebase OTP required)
```json
POST /api/auth/phone/reset-pin
{
  "idToken": "<firebase_id_token>",
  "newPin": "5678"
}
```

### Save FCM Token
```json
POST /api/auth/fcm/token
{
  "token": "<fcm_device_token>",
  "userAgent": "MyApp/1.0 Android/14"
}
```

---

## 👤 User Profile — `/api/users/me`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET   | `/api/users/me/profile` | ✅ | Get own profile |
| PATCH | `/api/users/me/profile` | ✅ | Update profile |
| PATCH | `/api/users/me/security` | ✅ | Update security settings |
| GET   | `/api/users/me/dashboard` | ✅ | Dashboard summary (tickets, wins, rewards) |
| GET   | `/api/users/me/tickets` | ✅ | All my tickets |

### Update Profile
```json
PATCH /api/users/me/profile
{
  "name": "Juan dela Cruz",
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
| GET    | `/api/slots/grid/:raffleId` | ❌/✅ | Slot availability grid (pass token to see your own reserved slots) |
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
| GET  | `/api/orders/fees` | ❌ | Get fee breakdown |
| GET  | `/api/orders/discounts` | ❌ | Get all active discount rules |
| GET  | `/api/orders/discounts/:raffleId` | ❌ | Get discounts for a specific raffle |
| POST | `/api/orders` | ✅ | Create order → returns HitPay payment URL |
| GET  | `/api/orders/my/history` | ✅ | My order history |
| GET  | `/api/orders/:id` | ✅ | Get single order details |
| POST | `/api/orders/:id/payment-url` | ✅ | Re-fetch payment URL for a pending order |
| POST | `/api/orders/refund` | ✅ | Request a refund |

### Create Order (Checkout)
```json
POST /api/orders
{
  "raffleId": "<uuid>",
  "slotNumbers": [42, 43, 44],
  "idempotencyKey": "order-<uuid-or-unique-string>"
}
// Response: { "orderId": "...", "paymentUrl": "https://hit.pay/...", "totalCents": 150000 }
```

> ⚠️ `idempotencyKey` is required — min 8 chars, max 128. Use a UUID generated on the client per checkout attempt.
> Open `paymentUrl` in a Chrome Custom Tab or WebView.
> HitPay redirects to `https://myluckywheels.com/dashboard/tickets?payment=success` on completion — intercept this URL to close the tab.

### Re-fetch Payment URL (user closed tab)
```json
POST /api/orders/:id/payment-url
// Response: { "paymentUrl": "https://hit.pay/..." }
```

### Request Refund
```json
POST /api/orders/refund
{
  "orderId": "<uuid>",
  "reason": "Changed my mind"
}
```

---

## 🎫 Tickets — `/api/tickets`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/tickets/raffle/:raffleId` | ❌ | All paid tickets for a raffle |

> Your own tickets → `GET /api/users/me/tickets`

---

## 🔔 Notifications — `/api/notifications`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET    | `/api/notifications` | ✅ | Get all notifications |
| GET    | `/api/notifications/unread-count` | ✅ | Unread count (for badge) |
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
| GET | `/api/arena/events/:id/live-draw` | ❌ | Live draw state — poll every 3s during draw |
| GET | `/api/arena/events/:id/activity-log` | ❌ | Draw activity log |
| GET | `/api/arena/events/:id/history` | ❌ | Draw history |
| GET | `/api/arena/results/:raffleId` | ❌ | Public draw result / winner |
| GET | `/api/arena/snapshots/:snapshotId/verify?hash=<hash>` | ❌ | Verify snapshot integrity |
| GET | `/api/arena/snapshots/:snapshotId/tickets` | ❌ | Tickets included in snapshot |
| POST | `/api/arena/claims` | ✅ | Submit winner claim |
| GET  | `/api/arena/claims/mine` | ✅ | Get my claim status |

### Submit Winner Claim
```json
POST /api/arena/claims
{
  "drawId": "<uuid>",
  "fullName": "Juan dela Cruz",
  "contactEmail": "user@example.com",
  "contactPhone": "+639171234567",
  "idDocRef": "PSN-123456789",
  "notes": "Optional notes"
}
```

---

## 🔗 Referrals — `/api/referrals` & `/api/referral-links`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/referrals/my` | ✅ | My referrals list |
| GET | `/api/referrals/rewards` | ✅ | My referral rewards |
| GET | `/api/referrals/rewards/summary` | ✅ | Referral rewards summary |
| GET | `/api/referral-links/my` | ✅ | Get/create my referral link + QR code |
| GET | `/api/referral-links/click/:slug` | ❌ | Record referral click (call on deep link open) |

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

## 🚗 Vehicles, Campaigns & Winner Stories

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/vehicles` | ❌ | List active vehicles |
| GET | `/api/vehicles/:id` | ❌ | Get vehicle details |
| GET | `/api/campaigns` | ❌ | List active campaigns |
| GET | `/api/campaigns/:id` | ❌ | Get campaign details |
| GET | `/api/winner-stories` | ❌ | List winner stories |

---

## 💬 Support Chat — `/api/support/conversation`

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET   | `/api/support/conversation` | ✅ | Get or create support conversation |
| POST  | `/api/support/conversation/message` | ✅ | Send a message |
| POST  | `/api/support/conversation/request-human` | ✅ | Request human agent |
| POST  | `/api/support/conversation/close` | ✅ | Close conversation |
| PATCH | `/api/support/conversation/read` | ✅ | Mark messages as read |

### Send Message
```json
POST /api/support/conversation/message
{ "body": "Hello, I need help with my order." }
```

---

## 📊 Analytics & Visitor Intelligence

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/analytics/track` | ❌ | Track screen view |
| GET  | `/api/analytics/public-stats` | ❌ | Live member + ticket counts |
| POST | `/api/tracking/event` | ❌ | Track user action event |
| POST | `/api/tracking/lead` | ❌ | Submit lead capture form |

### Track Screen View
```json
POST /api/analytics/track
{ "path": "/raffle/123", "referrer": "" }
```

### Track User Action
```json
POST /api/tracking/event
{
  "visitorId": "<device-uuid>",
  "userId": "<user-id-if-logged-in>",
  "type": "RAFFLE_VIEW",
  "raffleId": "<uuid>",
  "raffleTitle": "Grand Draw 2026",
  "slotNumbers": [42],
  "referrer": "",
  "utmSource": "",
  "utmMedium": "",
  "utmCampaign": "",
  "metadata": {}
}
```

> ⚠️ `visitorId` must be a stable UUID generated once per device install and persisted in SharedPreferences. Never regenerate it on each launch.

### Valid `type` values for `POST /api/tracking/event`

| Type | When to fire |
|------|--------------|
| `PAGE_VIEW` | Every screen open |
| `RAFFLE_VIEW` | User opens raffle detail screen |
| `SLOT_CHECKED` | User opens the slot grid |
| `SLOT_SELECTED` | User taps/selects a slot |
| `CHECKOUT_STARTED` | User proceeds to payment (before opening HitPay) |
| `CHECKOUT_ABANDONED` | User backs out / closes payment tab without completing |
| `PURCHASE_COMPLETED` | Payment redirect success intercepted (WebView/Custom Tab) |

> `LEAD_CAPTURED` is fired automatically by the server when `POST /api/tracking/lead` is called — do not fire it manually.

### Lead Capture (pre-registration interest form)
```json
POST /api/tracking/lead
{
  "visitorId": "<device-uuid>",
  "name": "Juan dela Cruz",
  "email": "user@example.com",
  "phone": "+639171234567",
  "raffleId": "<uuid>",
  "raffleTitle": "Grand Draw 2026",
  "slotNumbers": [42, 43],
  "consentGiven": true,
  "source": "android_app"
}
```

### Recommended tracking sequence on Android

```
App open
  → POST /api/tracking/event  { type: "PAGE_VIEW", visitorId, path: "/home" }
  → GET  /api/referral-links/click/:slug  (if opened via referral deep link)

Raffle screen opened
  → POST /api/tracking/event  { type: "RAFFLE_VIEW", visitorId, raffleId, raffleTitle }

Slot grid opened
  → POST /api/tracking/event  { type: "SLOT_CHECKED", visitorId, raffleId }

Slot tapped
  → POST /api/tracking/event  { type: "SLOT_SELECTED", visitorId, raffleId, slotNumbers: [42] }

Pay button tapped
  → POST /api/tracking/event  { type: "CHECKOUT_STARTED", visitorId, raffleId, slotNumbers: [42,43] }

User closes payment tab without paying
  → POST /api/tracking/event  { type: "CHECKOUT_ABANDONED", visitorId, raffleId, slotNumbers: [42,43] }

Payment success redirect intercepted
  → POST /api/tracking/event  { type: "PURCHASE_COMPLETED", visitorId, userId, raffleId, slotNumbers: [42,43] }
```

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

## 🔄 Complete Customer App Flow

```
1. App launch
   → POST /api/analytics/track          (screen view)
   → GET  /api/analytics/public-stats   (live member/ticket count on home)

2. Auth
   Option A — Email/Password:
     → POST /api/auth/register  OR  POST /api/auth/login
   Option B — Phone OTP (Firebase):
     → POST /api/auth/phone/check        (check if registered)
     → Firebase SDK sends OTP → user enters code → Firebase returns idToken
     → POST /api/auth/phone/verify-otp   (exchange idToken for app tokens)
   Option C — Phone + PIN (returning user):
     → POST /api/auth/phone/login
   Option D — Guest:
     → POST /api/auth/guest
     → POST /api/auth/upgrade-guest      (when user wants to register later)

   After any login:
     → Store accessToken + refreshToken in Android Keystore
     → POST /api/auth/fcm/token          (register device for push)

3. Home screen
   → GET /api/raffles                    (active raffles list)
   → GET /api/arena/events               (upcoming draws)
   → GET /api/winner-stories             (social proof)

4. Raffle detail
   → GET /api/raffles/:id
   → GET /api/slots/grid/:raffleId       (slot availability map)
   → GET /api/orders/fees                (show fee breakdown before checkout)
   → GET /api/orders/discounts/:raffleId (show applicable discounts)

5. Purchase flow
   → POST /api/slots/reserve-many        (lock selected slots)
   → POST /api/orders                    (create order → get paymentUrl)
   → Open paymentUrl in Chrome Custom Tab
   → Intercept redirect to /dashboard/tickets?payment=success → close tab
   → GET  /api/orders/my/history         (confirm PAID status)

6. My account
   → GET /api/users/me/profile
   → GET /api/users/me/dashboard         (summary: tickets, wins, rewards)
   → GET /api/users/me/tickets           (all my tickets)
   → GET /api/orders/my/history          (order history)

7. Live draw screen
   → GET /api/arena/events/raffle/:raffleId
   → Poll GET /api/arena/events/:id/live-draw  every 3s while LIVE
   → GET /api/arena/results/:raffleId    (after draw completes)
   → POST /api/arena/claims              (if I won, submit claim)

8. Notifications
   → GET /api/notifications/unread-count (badge on app icon / tab)
   → GET /api/notifications              (inbox list)
   → PATCH /api/notifications/:id/read
   → PATCH /api/notifications/read-all

9. Referrals
   → GET /api/referral-links/my          (share my referral link/QR)
   → GET /api/referrals/rewards/summary  (my reward points)

10. Token refresh (interceptor)
    → On any 401 response → POST /api/auth/refresh
    → Retry original request with new accessToken
    → On refresh failure → force logout → redirect to login
```

---

## ⚠️ Error Responses

```json
{
  "statusCode": 400,
  "message": "Slot already reserved",
  "error": "Bad Request"
}
```

| Status | Meaning | Action |
|--------|---------|--------|
| 400 | Validation error / bad input | Show error message |
| 401 | Token expired or invalid | Refresh token → retry |
| 403 | Not allowed | Show "access denied" |
| 404 | Not found | Show empty state |
| 409 | Conflict (slot taken, duplicate order) | Prompt user to pick another slot |
| 500 | Server error | Show generic error + retry button |
