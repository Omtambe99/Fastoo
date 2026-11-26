# Fastoo Development Roadmap

**Target:** Production-ready MVP in **5 Phases (10 Weeks)**  
**Tech Stack:** MongoDB + Mongoose, Express.js, React (Vite/Next), Node.js, Razorpay  

---

## Phase 0: Architecture & Project Setup (Week 1)
**Goal:** Establish repository structure, tooling, database connection, and CI/CD baseline.

### Deliverables
- [ ] Monorepo or dual-repo setup (`/client` React + Tailwind/UI library, `/server` Node.js + Express).
- [ ] Environment configuration & validation (`dotenv` + `zod` env schema for `MONGO_URI`, `JWT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`).
- [ ] MongoDB Atlas cluster & Mongoose connection manager with graceful shutdown.
- [ ] Core middleware: `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, centralized error handler, structured logger (Pino/Winston), `/api/health`.
- [ ] Linting & formatting (ESLint, Prettier) + Jest/Vitest & Supertest setup.

**Exit Criteria:** Server boots cleanly, connects to MongoDB, `/api/health` returns `200 OK`, and React starter renders.

---

## Phase 1: Auth, RBAC & Electronics Catalog (Weeks 2–3)
**Goal:** Enable user accounts, Shop Owner login, and full product/variant browsing.

### Deliverables
- [ ] **Auth Module:** Register, Email Verification, Login (JWT Access + `HttpOnly` Refresh Token), Logout, Forgot/Reset Password, Profile & Address Book APIs.
- [ ] **RBAC Middleware:** `authenticate` and `authorize('admin')` guards.
- [ ] **Catalog Models & APIs:** `Category`, `Product` (with `variants[]`, `specs[]`, `warrantyMonths`), `Review`.
- [ ] **Media Upload:** Cloudinary/S3 signed upload endpoint for product images.
- [ ] **Storefront UI:** Home page, Category & Brand navigation, Search bar, Faceted Filter sidebar, Product Detail Page (variant selector, specs table, reviews).
- [ ] **MongoDB Indexes:** Text index on product `title`/`brand`, compound indexes on `categoryId`, `variants.price`, `averageRating`.

**Exit Criteria:** Customers can register, log in, search/filter gadgets, and switch variants on PDP; Shop Owner can create products with variants via API/Admin UI.

---

## Phase 2: Cart, Atomic Inventory & Razorpay Checkout (Weeks 4–6)
**Goal:** Build a race-condition-free checkout with full Razorpay integration.

### Deliverables
- [ ] **Cart Module:** Server-side `Cart` model, guest `localStorage` cart, login cart-merge endpoint, live stock validation.
- [ ] **Coupon Module:** `Coupon` schema + validation service (expiry, min spend, usage limits).
- [ ] **Atomic Inventory Service:** Conditional `findOneAndUpdate` stock reservation (`stock` → `reserved`) inside Mongoose transactions.
- [ ] **Order & Payment Creation:** Server-side GST/shipping calculation, Razorpay `orders.create`, `Order` (`PENDING_PAYMENT`) & `Payment` persistence.
- [ ] **Razorpay Verification & Webhooks:**
  - `POST /api/payments/verify` (HMAC-SHA256 signature check).
  - `POST /api/webhooks/razorpay` (raw body signature verification + idempotent handling for `payment.captured`, `payment.failed`, `refund.processed`).
- [ ] **Background Cleanup Job:** Cron job (e.g., `node-cron`) every 2 minutes to expire `PENDING_PAYMENT` orders older than 15 minutes and release `reserved` stock.
- [ ] **Checkout UI:** Address selection, coupon input, order summary, Razorpay Checkout modal, Order Confirmation page.

**Exit Criteria:** End-to-end purchase succeeds in Razorpay Test Mode; concurrent checkout tests confirm zero overselling; webhook confirms order even if client tab is closed.

---

## Phase 3: Order Lifecycle, Shop Owner Dashboard & Notifications (Weeks 7–8)
**Goal:** Complete post-purchase customer experience and Shop Owner operations portal.

### Deliverables
- [ ] **Customer Order Portal:** Order history, live status timeline, printable/PDF GST invoice, pre-shipment cancellation (auto-triggers stock release & Razorpay refund).
- [ ] **Verified Reviews:** Allow review submission only when `order.orderStatus === 'DELIVERED'`.
- [ ] **Shop Owner Admin Dashboard:**
  - KPI summary cards (Revenue, Orders, AOV, Low-Stock Alerts).
  - Product & Variant CRUD UI + bulk stock editor.
  - Order Management table (filter by status, transition `CONFIRMED` → `PACKED` → `SHIPPED` → `DELIVERED`, attach courier/tracking ID, trigger refunds).
  - Coupon CRUD UI & Review moderation.
- [ ] **Transactional Emails:** Nodemailer/Resend templates for Verification, Order Confirmed, Shipped (with tracking), Cancelled, and Refunded.

**Exit Criteria:** Shop Owner can manage the entire store from the Admin Dashboard without touching the database; customers receive emails and invoices.

---

## Phase 4: Testing, Security Hardening & Launch Readiness (Weeks 9–10)
**Goal:** Verify reliability, security, and performance before production launch.

### Deliverables
- [ ] **Automated Test Suite:**
  - Unit tests: price/GST/coupon calculations, HMAC signature verification, order state transitions.
  - Integration tests (Supertest + MongoMemoryServer): auth flows, concurrent checkout race-condition test, webhook idempotency test.
  - E2E smoke tests (Playwright/Cypress): browse → add to cart → checkout → admin fulfill.
- [ ] **Security Audit:** Verify rate limiting, NoSQL sanitization, CORS, Helmet, no secret leakage in React bundle, RBAC negative tests.
- [ ] **Performance Tuning:** Lighthouse audit (target > 90 Performance/SEO), MongoDB `explain()` on catalog queries, CDN caching for images.
- [ ] **Production Deployment:** Deploy backend (Render/Railway/AWS ECS), frontend (Vercel/Cloudflare Pages), MongoDB Atlas (M10+ with automated backups), switch Razorpay to Live Keys & configure production webhook URL.

**Exit Criteria:** All P0 acceptance criteria pass, zero critical/high security findings, monitoring & alerts active in production.

---

## Phase 5: Post-MVP Enhancements (Week 11+)
- **P1:** Wishlist, Cash on Delivery (COD) with pin-code rules, Return/Replacement workflow, Review moderation UI.
- **P2:** Side-by-side Gadget Comparison, Courier API integration (Shiprocket/Delhivery), Serial/IMEI tracking on dispatch, CSV bulk import/export, WhatsApp notifications.
