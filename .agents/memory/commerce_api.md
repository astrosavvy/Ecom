# Commerce API & Backend Specification (Medusa 2.18)

## Core endpoints
- Products: GET /store/products and /store/products/:id.
- Cart: POST /store/carts, /store/carts/:id/line-items and /store/carts/:id/complete.
- OTP config: GET /store/otp/config exposes enabled channels, code length and expiry/resend seconds only.
- Request/resend: POST /store/otp/request or /resend accepts {email} or {phone, channel: "whatsapp" | "sms"}; returns challenge_id, expires_at and resend_at.
- Verify: POST /store/otp/verify accepts the same contact, otp and optional challenge_id. It returns a ten-minute otp-login ticket for /auth/customer/younoya-mobile-otp. Legacy email clients without challenge_id remain compatible.
- Storefront journal: GET /store/blog/posts and /store/blog/posts/:slug.

## OTP security and delivery
- PBKDF2-SHA512, 100,000 iterations, cryptographic salt and timing-safe comparison. Six digits, at most ten minutes and five failed checks. Verification consumes the code atomically.
- PostgreSQL transaction-scoped identifier/IP locks enforce shared 60s phone-channel cooldown and default hourly caps of ten per identifier/twenty per IP. Unavailable storage denies delivery.
- New codes activate after provider acceptance. A failed resend preserves the previous valid code; accepted resends invalidate older codes. Provider timeout/rejection never triggers automatic retry or SMS fallback.
- India-only +91 mobile identity is shared by WhatsApp and SMS. Phone-only customers are supported; email accounts remain separate and checkout collects email.
- SMTP email backup; Gupshup WhatsApp approved authentication templates; Enterprise SMS HTTPS POST with Indian DLT sender/entity/template settings. All private configuration remains on the backend, never VITE variables or responses/logs.
- Mobile channels default disabled and require complete configuration plus controlled live verification before activation. Production ignores mock mode. Development mock uses six digits but never returns the code in API responses.
- Protocol, environment placeholders, migration/testing and rollout: backend/OTP_LOGIN.md. As of 2026-10-07 the backend is migrated/deployed, public health/config pass and only email is enabled.

## Storefront Keys & Local Testing Authentication (2026-11-23)
- **Production Publishable Key**: `pk_d4577228b532cf8c81a5b63e898652da2dbaf9730acd3f8f449ccda1f8482c75` (linked to `sc_01M1BRNHJ21JZT84E1CJVWVB9V`).
- **Local Dev / Testing Publishable Key**: `pk_test_younoya_local_dev_storefront_2026` (linked to default sales channel `sc_01M1BRNHJ21JZT84E1CJVWVB9V`).
- **Test Header Fallback**: The backend accepts `x-test-key`, `x-younoya-test-key`, and `x-local-test-key`. When present without `x-publishable-api-key`, the backend automatically resolves the test publishable key and links requests to the default sales channel.
- **Store CORS Allowed Origins**: Includes `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:4173`, `http://127.0.0.1:4173`, `http://localhost:8000`, `https://younoya.com`, `https://www.younoya.com`, and `https://api.younoya.com`.

## Custom modules
- younoya-otp: challenge, secure delivery, verification and atomic limits.
- younoya-mobile-auth: verified contact ticket to Medusa auth identity.
- younoya-blog: journal stories (16:9 cover, 1:1 list).
- younoya-themes: keepsake themes/product groupings.
- younoya-toolkits: curated boxes/rules.
- younoya-recipients: recipient profiles/addresses.
- younoya-astro: Vedic calculation and recommendations.

## Astrological Recommender & IST Standard (Updated 2026-11)
- **Timezone**: All birth calculations strictly operate in **Indian Standard Time (IST, UTC+05:30)**. UTC conversion of birth times is strictly prohibited.
- **Calculation Source**: High-precision planetary longitudes, Moon Rashi, Nakshatras, and Dashas are resolved via the external Vedic astrology API.
- **Two-Product Output Law**: The recommender returns strictly TWO products:
  1. `primary`: The core consecrated heirloom matching their Moon Rashi and ruling Dasha.
  2. `secondary`: The single complementary harmonic element or talisman.
  - The legacy 4-product recommendation system (`main + 3 suggestions`) is completely excised and invalid.


## Navratri catalogue and guest checkout (2026-10-08)
- Medusa 2 uses rupees, not paise. Catalogue/cart/order/admin amount unit is `inr-major-v2`; Razorpay converts once to paise, Shiprocket receives rupees. Reviewed historical records use `inr-paise-v1`; unknown records block financial processing. Superseded paise statements in historical milestones are not current implementation guidance.
- `/store/navratri` exposes verified sale availability only when launch readiness, product approval/publication, real inventory and price match pass. Static preview is available while the backend product stays draft.
- Ordering is guest-capable without OTP. `/store/commerce/guest-cart` returns a cart-bound secret stored in sessionStorage; PostgreSQL stores only its hash/expiry. Prepare/payment sessions/completion/recovery enforce this secret or customer ownership. Account order history/save/reopen retain OTP auth.
- `/store/commerce/pincode` resolves India city/district and state through validated, cached backend Postal PIN Code API requests; manual entry handles failure/ambiguity.
- Runbook: backend/NAVRATRI_RELEASE.md. Idempotent draft upsert and money migration never run the destructive seed or invent stock.

## Prepaid cutover and ritual products (2026-10-17)
- New checkout accepts only razorpay (also the omitted-method default); explicit cod is rejected. Public site config retains compatibility fields codEnabled=false and codFee=0. COD confirmation may recover an existing owned order only. Historical COD fulfilment, due-on-delivery records and amount units remain unchanged.
- GET /store/gift-guide/payment-confirm is owned, no-store and read-only under the completion lock. It returns completed/order plus restart_allowed; restart requires no completion execution and no payment sessions. Safe legacy recovery also returns its original cart. Uncertain attempts fail closed. Existing Razorpay recovery remains supported.
- GET /store/commerce/products/:handle/availability supports Navratri and Diwali Kalash; /store/navratri is a compatibility alias. Shared release checks protect guest creation and all checkout preparation, including customer/mixed carts.
- prepare-kalash imports only its owned Standard SKU at INR 5,599, initially draft; initial stock 50 only once. HSN 7116 and 0% GST approved by owner on 2026-10-18. Never reuse Navratri packaging/tax or reset stock on rerun. Explicit release-kalash configures product-only zero tax and verifies actual Medusa tax calculation before publishing. Dedicated single-set parcel is 35.56 x 35.56 x 12.7 cm, final gross 2.5 kg and zero extra tare; maxUnits 1. Larger/mixed selections require another suitable approved parcel.
- Backend deployment must use locally built src over SCP/SSH, preserve running PM2 environment, and verify health. Owner-approved rollout and boxed-set activation are deployed and verified; public Kalash ordering is enabled with stock 50. Policy revision unchanged. Full status and frontend release next actions: CHECKPOINT.md section 24.