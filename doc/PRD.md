# Product Requirements Document (PRD): Fastoo Electronics E-Commerce Platform

**Version:** 1.0  
**Status:** Draft  
**Last Updated:** 2026-11-26  
**Tech Stack:** MERN (MongoDB, Express.js, React, Node.js), Mongoose ODM, Razorpay Payment Gateway  

---

## 1. Project Overview

### 1.1 Vision & Purpose
**Fastoo** is a modern, high-performance e-commerce web platform tailored specifically for **electronics and gadgets** (smartphones, laptops, audio gear, wearables, smart home devices, and accessories). The platform connects electronics shoppers (**Customers**) with the store operator (**Shop Owner / Admin**) through a fast, trustworthy, specification-rich storefront and a streamlined operations dashboard.

### 1.2 Problem Statement
Electronics shoppers require detailed technical specifications, variant comparisons (storage, RAM, color), transparent warranty details, and reliable payment/order tracking before purchasing high-ticket items. Generic e-commerce templates often lack variant-level inventory locking, technical spec filtering, and resilient payment reconciliation, leading to overselling, failed payments without order confirmation, and poor customer trust.

### 1.3 Target Audience
- **Customers:** Tech-savvy and mainstream consumers looking to browse, compare, and purchase electronics gadgets online with secure digital payments (UPI, cards, netbanking, wallets via Razorpay).
- **Shop Owners (Admins):** Store operators managing product catalogs, variant stock, pricing, promotions, order fulfillment, returns, and sales analytics.

### 1.4 Business Goals & Success Metrics (KPIs)
| Metric | Target (MVP Launch + 90 Days) |
| :--- | :--- |
| Checkout Conversion Rate | ≥ 3.0% of product-view sessions |
| Payment Success & Reconciliation | ≥ 99.5% verified without manual intervention |
| Oversell Incidents | 0 (strict atomic inventory control) |
| API p95 Latency | < 300 ms for catalog & cart endpoints |
| Page Load (LCP) | < 2.5 seconds on 4G mobile connections |

---

## 2. User Roles & Permissions (RBAC)

### 2.1 Role Definitions
1. **Guest (`guest`)**: Unauthenticated visitor. Can browse catalog, search/filter products, view specs/reviews, and manage a local/session cart.
2. **Customer (`customer`)**: Authenticated buyer. Can manage profile/addresses, wishlist, persistent cart, place orders, pay via Razorpay, track orders, download invoices, request cancellations/returns, and submit verified-purchase reviews.
3. **Shop Owner / Admin (`admin`)**: Store operator. Full access to catalog management (CRUD), variant/inventory management, order fulfillment & status transitions, refund initiation, coupon management, review moderation, and sales analytics.

> [!NOTE]
> **Future Extensibility:** The `role` field on the `User` schema will be designed as an enum (`customer`, `admin`, and extensible to `staff` or `vendor` if Fastoo expands into a multi-vendor marketplace in Phase 2+).

### 2.2 Permissions Matrix
| Capability | Guest | Customer | Shop Owner (`admin`) |
| :--- | :---: | :---: | :---: |
| Browse & search products, view specs & reviews | ✅ | ✅ | ✅ |
| Add to cart (local / guest session) | ✅ | ✅ | N/A |
| Wishlist & saved addresses | ❌ | ✅ | ❌ |
| Checkout & Razorpay payment | ❌ (prompts login) | ✅ | ❌ |
| View own orders & download GST invoice | ❌ | ✅ | ✅ (all orders) |
| Cancel order (pre-shipment) / Request return | ❌ | ✅ (own) | ✅ (override/approve) |
| Submit product review (verified buyer) | ❌ | ✅ | ❌ |
| Create/Edit/Delete products, categories, variants | ❌ | ❌ | ✅ |
| Adjust inventory & view stock logs | ❌ | ❌ | ✅ |
| Update order fulfillment status & initiate refunds | ❌ | ❌ | ✅ |
| Manage coupons & view analytics dashboard | ❌ | ❌ | ✅ |

---

## 3. Functional Requirements

### 3.1 Authentication & User Management
- **FR-AUTH-01:** Users can register with name, email, phone number, and password, with email/OTP verification.
- **FR-AUTH-02:** Login via email/phone + password returning short-lived JWT Access Token and `HttpOnly` Refresh Token.
- **FR-AUTH-03:** Forgot password / Reset password via time-limited signed token/OTP.
- **FR-AUTH-04:** Customer profile management: update name, phone, password, and manage multiple shipping/billing addresses (with default address flag).
- **FR-AUTH-05:** Automatic guest-cart-to-user-cart merge upon login.

### 3.2 Electronics Product Catalog & Discovery
- **FR-CAT-01:** Hierarchical categories (e.g., *Audio > Wireless Earbuds*, *Computing > Laptops*) and Brand management.
- **FR-CAT-02:** Products support **variants** (e.g., Color: *Midnight Black*, Storage: *256GB*, RAM: *16GB*), each with its own SKU, price, MRP (for discount %), images, and stock count.
- **FR-CAT-03:** Structured **Technical Specifications** (key-value pairs/groups such as *Battery Life*, *Processor*, *Display*, *Connectivity*, *Warranty Period*).
- **FR-CAT-04:** Full-text search (product title, brand, model number, tags) with auto-suggestions.
- **FR-CAT-05:** Faceted filtering: Category, Brand, Price range, Customer Rating, In-Stock availability, and key spec attributes; sorting by Relevance, Price (Low-High / High-Low), Newest, and Top Rated.
- **FR-CAT-06:** Wishlist functionality for authenticated customers.

### 3.3 Cart & Checkout
- **FR-CART-01:** Persistent server-side cart for logged-in users; `localStorage`/cookie-backed cart for guests.
- **FR-CART-02:** Real-time stock check when adding/updating cart quantities (cap at available stock and max-per-order limit for high-demand gadgets).
- **FR-CART-03:** Coupon/Promo code application with server-side validation (expiry, min order value, usage limit, category/product eligibility).
- **FR-CART-04:** Server-side price calculation: Item subtotal, discount, GST/tax breakdown, shipping fee (free above threshold), and final payable total in INR.

### 3.4 Order Management
- **FR-ORD-01:** Customers can view order history, detailed order timeline, payment receipt, and download a PDF/printable invoice.
- **FR-ORD-02:** Customers can cancel an order while it is in `PENDING_PAYMENT`, `CONFIRMED`, or `PACKED` (before `SHIPPED`).
- **FR-ORD-03:** Customers can request a return/replacement within the product's return window (e.g., 7 days post-`DELIVERED`) with reason & optional image proof.
- **FR-ORD-04:** Shop Owners can view, filter, and search all orders by status, date, customer, or order ID; update statuses; attach courier name & tracking ID; and approve/reject return requests.

### 3.5 Payments (Razorpay)
- **FR-PAY-01:** Support Razorpay Checkout (UPI, Credit/Debit Cards, NetBanking, Wallets).
- **FR-PAY-02:** Optional Cash on Delivery (COD) configurable per product/order threshold by Shop Owner.
- **FR-PAY-03:** Server-side payment signature verification and asynchronous Razorpay webhook processing.
- **FR-PAY-04:** Shop Owner can trigger full or partial refunds via Razorpay Refunds API directly from the admin order view.

### 3.6 Reviews & Ratings
- **FR-REV-01:** Only customers with a `DELIVERED` order containing the product can submit a rating (1–5 stars) and text review ("Verified Purchase" badge).
- **FR-REV-02:** Automatic recalculation of product `averageRating` and `reviewCount`.
- **FR-REV-03:** Shop Owner can moderate (hide/remove) abusive or spam reviews.

### 3.7 Shop Owner / Admin Dashboard
- **FR-ADM-01:** Overview KPIs: Total Revenue, Orders Today/Month, Average Order Value (AOV), Pending Shipments, Low-Stock Alerts.
- **FR-ADM-02:** Product & Variant CRUD with multi-image upload (e.g., Cloudinary / S3), bulk stock update, and active/draft toggle.
- **FR-ADM-03:** Coupon CRUD (percentage or flat discount, max cap, validity window, per-user limit).
- **FR-ADM-04:** Customer list view (read-only profile & order history, ability to block/unblock abusive accounts).

### 3.8 Notifications
- **FR-NOTIF-01:** Transactional emails (and optional SMS/WhatsApp hooks) for: Welcome/Verification, Order Confirmed, Payment Failed, Order Shipped (with tracking link), Out for Delivery, Delivered, and Refund Processed.
- **FR-NOTIF-02:** Admin alerts for new orders and low-stock SKUs.

---

## 4. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Performance** | API p95 response time < 300ms; MongoDB compound indexes on `category`, `brand`, `slug`, `price`, `orderId`, `userId`; React code-splitting & lazy-loaded routes; image optimization (WebP + CDN). |
| **Scalability** | Stateless Node/Express backend ready for horizontal scaling behind a load balancer; MongoDB Atlas replica set; connection pooling via Mongoose. |
| **Reliability & Idempotency** | Razorpay webhooks and order creation endpoints must be idempotent; graceful degradation if email/analytics services are temporarily down. |
| **Availability** | Target 99.9% uptime; `/health` and `/ready` endpoints for container orchestration and uptime monitors. |
| **Observability** | Structured JSON logging (Winston/Pino) with request correlation IDs; centralized error handling middleware; audit trail for admin inventory/order/refund mutations. |
| **Usability & Accessibility** | Mobile-first responsive UI; WCAG 2.1 AA compliance (keyboard navigation, ARIA labels, contrast ratios). |
| **Maintainability** | Modular Express architecture (Routes → Controllers → Services → Repositories/Models), TypeScript or JSDoc + Zod validation, automated unit & integration tests. |

---

## 5. Order Lifecycle

### 5.1 State Machine
```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Checkout Initiated
    PENDING_PAYMENT --> CONFIRMED: Payment Verified / Captured
    PENDING_PAYMENT --> PAYMENT_FAILED: Payment Failed / Timeout
    PAYMENT_FAILED --> PENDING_PAYMENT: Retry Payment
    PENDING_PAYMENT --> CANCELLED: User Cancels / TTL Expired

    CONFIRMED --> PACKED: Shop Owner Packs Order
    CONFIRMED --> CANCELLED: Customer/Admin Cancels
    PACKED --> SHIPPED: Handed to Courier (Tracking ID)
    PACKED --> CANCELLED: Admin Cancels

    SHIPPED --> OUT_FOR_DELIVERY: Courier Out for Delivery
    OUT_FOR_DELIVERY --> DELIVERED: Delivered to Customer

    DELIVERED --> RETURN_REQUESTED: Customer Requests Return (within window)
    RETURN_REQUESTED --> RETURN_APPROVED: Admin Approves Return
    RETURN_REQUESTED --> DELIVERED: Admin Rejects Return
    RETURN_APPROVED --> RETURNED: Item Received & Inspected

    CANCELLED --> REFUND_INITIATED: If Prepaid
    RETURNED --> REFUND_INITIATED: Refund Triggered
    REFUND_INITIATED --> REFUNDED: Razorpay Refund Processed
```

### 5.2 Key Transition Rules
- **Stock Reservation:** Occurs at `PENDING_PAYMENT`.
- **Stock Deduction (Final):** Committed at `CONFIRMED`.
- **Stock Release:** Automatic on `PAYMENT_FAILED` (after retry window/TTL), `CANCELLED`, or `RETURNED` (only if item is marked resellable by Shop Owner).
- **Audit Log:** Every status change records `{ status, changedBy, role, timestamp, note }` in `order.statusHistory`.

---

## 6. Payment Lifecycle (Razorpay)

### 6.1 End-to-End Flow
```mermaid
sequenceDiagram
    autonumber
    actor C as Customer (React)
    participant API as Express Backend
    participant DB as MongoDB
    participant RZP as Razorpay API

    C->>API: POST /api/orders/checkout (cartId, addressId, coupon)
    API->>DB: Validate prices, coupon & atomically reserve stock
    API->>RZP: orders.create({ amount (paise), currency: "INR", receipt })
    RZP-->>API: razorpay_order_id
    API->>DB: Save Order (PENDING_PAYMENT) & Payment (CREATED)
    API-->>C: Return razorpay_order_id, key_id, amount

    C->>RZP: Open Razorpay Checkout Modal & Complete Payment
    RZP-->>C: { razorpay_order_id, razorpay_payment_id, razorpay_signature }

    C->>API: POST /api/payments/verify
    API->>API: Verify HMAC-SHA256 signature using RAZORPAY_KEY_SECRET
    API->>DB: Update Payment (CAPTURED) & Order (CONFIRMED)
    API-->>C: Order Confirmed + Receipt

    Note over RZP,API: Asynchronous Reliability Path (Webhook)
    RZP->>API: POST /api/webhooks/razorpay (payment.captured / payment.failed)
    API->>API: Verify X-Razorpay-Signature & check idempotency key
    API->>DB: Reconcile Order/Payment if not already updated
    API-->>RZP: 200 OK
```

### 6.2 Razorpay Integration Rules
1. **Amount Integrity:** Always calculate `amount` on the backend in **paise** (`Math.round(totalINR * 100)`). Never accept `amount` from the frontend.
2. **Signature Verification:**
   `expectedSignature = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)`
   Use constant-time comparison (`crypto.timingSafeEqual`).
3. **Webhook Reconciliation:** Webhooks (`payment.captured`, `payment.failed`, `refund.processed`) act as the source of truth if the user's browser crashes or loses network right after paying.

---

## 7. Inventory Management

Electronics inventory requires strict concurrency control and SKU-level accuracy:
1. **Variant-Level Stock:** Inventory is tracked per `Product.variants[].sku`, storing `stock` (available) and `reserved` (held during checkout).
2. **Atomic Reservation (Preventing Overselling):**
   Use MongoDB atomic `findOneAndUpdate` with a conditional filter (`stock >= requestedQty`) inside a Mongoose session/transaction:
   ```js
   Product.findOneAndUpdate(
     { _id: productId, "variants.sku": sku, "variants.stock": { $gte: qty } },
     { $inc: { "variants.$.stock": -qty, "variants.$.reserved": qty } },
     { new: true, session }
   )
   ```
   If `null` is returned, abort checkout immediately with `409 Conflict (Insufficient Stock)`.
3. **Reservation TTL & Cleanup:** If an order stays in `PENDING_PAYMENT` beyond **15 minutes**, a scheduled background job (cron/worker) expires the order, marks it `CANCELLED`, and releases `reserved` back to `stock`.
4. **Low-Stock Alerts:** Each variant has a `lowStockThreshold` (default: `5`). Dropping below threshold triggers an admin dashboard alert.
5. **Serial / IMEI Tracking (Optional/MVP+):** For high-value electronics (phones, laptops), Shop Owners can record the dispatched `serialNumber` / `IMEI` on the order item for warranty & anti-fraud verification during returns.

---

## 8. Security Requirements

- **Authentication:** Passwords hashed with `bcrypt` (cost factor ≥ 12) or `argon2`. Short-lived JWT Access Tokens (15 min) + `HttpOnly`, `Secure`, `SameSite=Strict` Refresh Tokens with rotation & revocation list.
- **Authorization:** Express middleware enforcing `authenticate` and `authorize('admin')` plus resource-ownership checks (`order.userId === req.user.id`).
- **Input Validation & Injection Defense:** Strict schema validation (Zod/Joi) on all request bodies/params/queries. Strip `$` operators (`express-mongo-sanitize`) to prevent NoSQL injection.
- **API Hardening:** `helmet` security headers, strict CORS origin allowlist, rate limiting (`express-rate-limit`) on `/auth/*`, `/payments/*`, and `/webhooks/*`.
- **Payment & Secret Security:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` stored strictly in server environment variables, never exposed to React bundle. Raw request body preserved for webhook HMAC verification.
- **File Upload Security:** Validate MIME types, enforce max file size (e.g., 5MB), and store via signed URLs on Cloudinary/S3 rather than local disk.

---

## 9. Edge Cases & Failure Scenarios

| Scenario | Handling Strategy |
| :--- | :--- |
| **Race Condition: 2 users buy the last 1 unit simultaneously** | Atomic MongoDB conditional update (`stock >= qty`) guarantees only 1 succeeds; the second receives an immediate out-of-stock message before payment. |
| **User pays on Razorpay, then closes browser before `/verify` runs** | Razorpay fires `payment.captured` webhook; backend verifies webhook signature, confirms the order, converts `reserved` stock to sold, and emails the receipt. |
| **Duplicate Webhook Delivery** | Store processed `razorpay_event_id` / `payment_id` with unique index; if already processed, return `200 OK` without mutating state. |
| **Cleanup job cancels order right as late payment succeeds** | If `payment.captured` arrives for an expired/cancelled order, check stock availability: if available, re-confirm; if out of stock, auto-trigger Razorpay refund and notify customer. |
| **Price or Coupon changes while item is in cart** | Cart displays live product prices; checkout re-computes totals from DB and alerts the user if price/stock changed before opening Razorpay. |
| **Partial Order Cancellation / Return** | Order tracks `quantity` and `itemStatus` per line item; partial refunds calculate proportional tax/discount and pass exact `amount` to Razorpay Refunds API. |
| **Guest Cart Merge Conflict** | On login, merge guest cart items with DB cart: sum quantities capped at available stock, preferring latest variant selection. |

---

## 10. MVP Scope vs. Post-MVP

| Area | MVP Scope (Phase 1) | Post-MVP (Phase 2+) |
| :--- | :--- | :--- |
| **Users & Auth** | Email/password + JWT, address book, profile | Social OAuth (Google), SMS OTP login |
| **Catalog** | Categories, Brands, Variants, Specs table, Search & Filters | Side-by-side Gadget Comparison tool, Q&A section |
| **Cart & Checkout** | Persistent cart, Coupons, GST calculation, Razorpay + COD | EMI / Pay Later UI badges, Saved cards, Wallet credits |
| **Orders & Returns** | Full order lifecycle, PDF invoice, Cancel & Return request | Automated courier API integration (Shiprocket/Delhivery) |
| **Admin Portal** | KPI cards, Product/Stock/Order/Coupon/Review management | Multi-vendor marketplace support, Cohort analytics, CSV bulk import/export |
| **Notifications** | Transactional Email (Nodemailer/Resend) + In-app alerts | WhatsApp & Push notifications |

---

## 11. High-Level Architecture & Core Data Models

### 11.1 System Architecture
```mermaid
flowchart LR
    Client["React SPA (Storefront & Admin UI)"] -->|HTTPS / REST JSON| API["Node.js + Express API"]
    API -->|Mongoose ODM| Mongo[("MongoDB Atlas")]
    API -->|Orders & Refunds| RZP["Razorpay Gateway"]
    RZP -->|Signed Webhooks| API
    API -->|Product Media| CDN["Cloudinary / S3"]
    API -->|Transactional Emails| Mail["Email Service (Resend/SMTP)"]
```

### 11.2 Core Mongoose Collections
1. **`User`**: `name`, `email` (unique), `phone`, `passwordHash`, `role` (`customer` | `admin`), `addresses[]`, `wishlist[]`, `isBlocked`, `refreshTokens[]`.
2. **`Category`**: `name`, `slug` (unique), `parentCategory` (self-ref), `image`, `isActive`.
3. **`Product`**: `title`, `slug` (unique), `brand`, `categoryId`, `description`, `specs[]` (`{ group, key, value }`), `variants[]` (`{ sku, attributes, price, mrp, stock, reserved, lowStockThreshold, images[] }`), `warrantyMonths`, `returnWindowDays`, `averageRating`, `reviewCount`, `isActive`.
4. **`Cart`**: `userId` (unique), `items[]` (`{ productId, sku, quantity }`), `couponCode`, `updatedAt`.
5. **`Order`**: `orderNumber` (unique), `userId`, `items[]` (`{ productId, sku, title, price, quantity, taxAmount, itemStatus, serialNumber }`), `shippingAddress`, `pricing` (`{ subtotal, discount, tax, shippingFee, total }`), `paymentMethod` (`RAZORPAY` | `COD`), `paymentStatus`, `orderStatus`, `statusHistory[]`, `tracking` (`{ courier, trackingId, shippedAt }`), `expiresAt`.
6. **`Payment`**: `orderId`, `userId`, `razorpayOrderId` (unique), `razorpayPaymentId`, `razorpaySignature`, `amount` (paise), `currency`, `status`, `webhookEvents[]` (for idempotency).
7. **`Coupon`**: `code` (unique), `discountType` (`PERCENT` | `FLAT`), `value`, `maxDiscount`, `minOrderAmount`, `validFrom`, `validUntil`, `usageLimit`, `usedCount`, `isActive`.
8. **`Review`**: `productId`, `userId`, `orderId`, `rating`, `title`, `comment`, `isVerifiedPurchase`, `isHidden`.
