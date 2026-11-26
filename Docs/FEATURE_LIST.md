# Fastoo Feature List & Acceptance Criteria

**Platform:** Fastoo Electronics & Gadgets E-Commerce  
**Stack:** MERN (MongoDB, Express, React, Node.js) + Mongoose + Razorpay  
**Priority Legend:** `P0` = MVP Launch Blocker | `P1` = Fast Follow | `P2` = Future Enhancement  

---

## 1. Authentication & Account Management

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-AUTH-01` | User Registration & Email Verification | Customer | P0 | Validates unique email, hashes password with bcrypt, sends verification link/OTP, assigns `customer` role. |
| `FEAT-AUTH-02` | JWT Login & Refresh Token Rotation | All | P0 | Issues 15m access token + `HttpOnly` refresh token; rotates refresh token on `/refresh`; revokes on logout. |
| `FEAT-AUTH-03` | Password Reset Flow | All | P0 | Sends expiring reset token; invalidates existing refresh tokens upon successful password change. |
| `FEAT-AUTH-04` | Address Book Management | Customer | P0 | Add, edit, delete, and set default shipping/billing addresses (max 10 per user). |
| `FEAT-AUTH-05` | Wishlist Management | Customer | P1 | Toggle products in/out of wishlist; view wishlist page with quick "Move to Cart". |

---

## 2. Electronics Catalog & Discovery

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-CAT-01` | Hierarchical Category & Brand Browsing | Guest / Customer | P0 | Navigate parent/child categories (e.g., Audio → Headphones) and filter by Brand. |
| `FEAT-CAT-02` | Product Detail Page (PDP) with Variants | Guest / Customer | P0 | Switch between variants (color, storage, RAM); dynamically updates price, MRP discount %, images, and stock status. |
| `FEAT-CAT-03` | Structured Technical Specifications | Guest / Customer | P0 | Displays grouped key-value specs (Display, Battery, Processor, Warranty) cleanly on PDP. |
| `FEAT-CAT-04` | Full-Text Search & Faceted Filters | Guest / Customer | P0 | Search by keyword/model; filter by price range, brand, rating, in-stock; sort by price/newest/rating; paginated results. |
| `FEAT-CAT-05` | Side-by-Side Gadget Comparison | Guest / Customer | P2 | Compare up to 3 electronics products across key technical specs. |

---

## 3. Cart, Coupons & Checkout

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-CART-01` | Persistent & Guest Cart + Auto-Merge | Guest / Customer | P0 | Guest cart saved in `localStorage`; merges with server cart on login, respecting stock limits. |
| `FEAT-CART-02` | Real-Time Stock & Quantity Validation | Guest / Customer | P0 | Prevents adding more than available `stock` or `maxQtyPerOrder`. |
| `FEAT-CART-03` | Promo / Coupon Application | Customer | P0 | Validates coupon code on server (active, expiry, min cart value, usage cap) and reflects discount in summary. |
| `FEAT-CART-04` | Server-Side Tax (GST) & Shipping Calc | Customer | P0 | Calculates GST breakdown and shipping fee strictly on backend before order creation. |

---

## 4. Payments (Razorpay)

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-PAY-01` | Razorpay Checkout Integration | Customer | P0 | Creates Razorpay order in paise; opens Checkout modal (UPI, Cards, NetBanking, Wallets). |
| `FEAT-PAY-02` | HMAC Signature Verification | System | P0 | Verifies `razorpay_signature` on `/api/payments/verify` before marking order `CONFIRMED`. |
| `FEAT-PAY-03` | Asynchronous Webhook Reconciliation | System | P0 | Handles `payment.captured`, `payment.failed`, `refund.processed` idempotently with `X-Razorpay-Signature` check. |
| `FEAT-PAY-04` | Cash on Delivery (COD) | Customer | P1 | Configurable COD option for eligible pin codes/order values below a max threshold. |
| `FEAT-PAY-05` | Razorpay Refunds (Full/Partial) | Shop Owner | P0 | Admin can trigger refund via Razorpay API; updates order & payment status on completion. |

---

## 5. Order Lifecycle & Returns

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-ORD-01` | Order History & Live Timeline | Customer | P0 | Lists all orders with status badges and timestamped `statusHistory` timeline. |
| `FEAT-ORD-02` | Downloadable GST Invoice | Customer | P0 | Generates clean printable/PDF tax invoice with store GSTIN, order items, and tax breakdown. |
| `FEAT-ORD-03` | Pre-Shipment Order Cancellation | Customer | P0 | Customer can cancel `PENDING_PAYMENT`, `CONFIRMED`, or `PACKED` orders; releases stock and initiates refund if prepaid. |
| `FEAT-ORD-04` | Return / Replacement Request | Customer | P1 | Available within `returnWindowDays` post-`DELIVERED`; captures reason and optional image. |
| `FEAT-ORD-05` | Order Fulfillment & Tracking | Shop Owner | P0 | Admin updates status (`PACKED` → `SHIPPED` → `DELIVERED`), adds courier & tracking number, and triggers notification. |

---

## 6. Inventory Management

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-INV-01` | Atomic Stock Reservation at Checkout | System | P0 | Decrements `stock` and increments `reserved` atomically via MongoDB conditional update; zero overselling under concurrency. |
| `FEAT-INV-02` | Expired Pending-Order Cleanup Job | System | P0 | Cron/worker releases `reserved` stock back to `stock` if `PENDING_PAYMENT` exceeds 15 minutes. |
| `FEAT-INV-03` | Low-Stock Alerts & Manual Adjustment | Shop Owner | P0 | Dashboard highlights SKUs below `lowStockThreshold`; admin can restock with audit reason. |
| `FEAT-INV-04` | Serial / IMEI Capture on Dispatch | Shop Owner | P2 | Optional input to record device serial/IMEI when marking an order `SHIPPED`. |

---

## 7. Reviews & Ratings

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-REV-01` | Verified Purchase Reviews | Customer | P0 | Only customers with `DELIVERED` order for that product can post 1 review; recalculates product average rating. |
| `FEAT-REV-02` | Review Moderation | Shop Owner | P1 | Admin can hide/unhide flagged reviews without deleting audit history. |

---

## 8. Shop Owner Admin Dashboard & Notifications

| ID | Feature | Role | Priority | Acceptance Criteria |
| :--- | :--- | :--- | :---: | :--- |
| `FEAT-ADM-01` | Sales & Operations KPI Dashboard | Shop Owner | P0 | Displays revenue (today/7d/30d), order counts by status, AOV, top products, and low-stock count. |
| `FEAT-ADM-02` | Product, Variant & Media CRUD | Shop Owner | P0 | Create/edit/archive products, manage variants, upload images to Cloudinary/S3. |
| `FEAT-ADM-03` | Coupon Management | Shop Owner | P0 | Create, toggle active/inactive, and track usage count of promo codes. |
| `FEAT-NOTIF-01` | Transactional Email Notifications | System | P0 | Sends branded emails for verification, order confirmation, shipping tracking, cancellation, and refund. |
| `FEAT-NOTIF-02` | Bulk Product Import/Export (CSV) | Shop Owner | P2 | Import/export product catalog and stock levels via CSV. |
