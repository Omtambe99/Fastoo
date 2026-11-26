# Fastoo Database Schema & Data Architecture

**Database:** MongoDB (Replica Set required for ACID Multi-Document Transactions)  
**ODM:** Mongoose  
**Collections:** `users`, `products`, `carts`, `orders`, `payments`, `webhook_events`  

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o| CART : "owns (1:1)"
    USER ||--o{ ORDER : "places (1:N)"
    USER ||--o{ PAYMENT : "initiates (1:N)"
    ORDER ||--o{ PAYMENT : "paid via (1:N)"
    ORDER }o--|{ PRODUCT : "contains items from"
    CART }o--o{ PRODUCT : "references"
    PAYMENT ||--o{ WEBHOOK_EVENT : "reconciled by (1:N)"

    USER {
        ObjectId _id PK
        string email UK
        string phone UK
        string role
        boolean isBlocked
    }

    PRODUCT {
        ObjectId _id PK
        string productId UK
        string slug UK
        string name
        string sku UK
        number price
        number quantity
        number reservedQuantity
        boolean isActive
    }

    CART {
        ObjectId _id PK
        ObjectId userId FK, UK
        array items
        string couponCode
    }

    ORDER {
        ObjectId _id PK
        string orderId UK
        ObjectId userId FK
        array items
        object pricing
        string orderStatus
        string paymentStatus
        date expiresAt
    }

    PAYMENT {
        ObjectId _id PK
        string paymentId UK
        ObjectId orderId FK
        ObjectId userId FK
        string razorpayOrderId UK
        string razorpayPaymentId UK
        number amount
        string status
    }

    WEBHOOK_EVENT {
        ObjectId _id PK
        string eventId UK
        string eventType
        string razorpayOrderId
        string status
        number attempts
    }
```

---

## 2. Database Relationships & Modeling Strategy

| Relationship | Cardinality | Modeling Pattern | Rationale |
| :--- | :---: | :--- | :--- |
| `User` ↔ `Cart` | 1 : 1 | Referenced (`Cart.userId` unique) | Cart mutates frequently; separating it avoids bloating the `User` document and reduces write contention. |
| `User` → `Order` | 1 : N | Referenced (`Order.userId`) | Orders grow unboundedly over time; referencing keeps `User` lightweight. |
| `Order` ↔ `Product` | N : M | Snapshot + Reference (`Order.items[].productId`) | Order line items **embed a price/name/SKU snapshot** at checkout time so future product edits never alter historical invoices. |
| `Order` → `Payment` | 1 : N | Referenced (`Payment.orderId`) | Supports payment retries (multiple failed attempts before 1 captured payment) and clean refund tracking. |
| `Payment` → `WebhookEvent` | 1 : N | Referenced (`razorpayOrderId` / `razorpayPaymentId`) | Decouples raw Razorpay webhook audit logs and idempotency tracking from business payment state. |

---

## 3. Collection Schemas & Validation Rules

### 3.1 `User` (`users`)
```js
const AddressSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
  line1: { type: String, required: true, trim: true, maxlength: 200 },
  line2: { type: String, trim: true, maxlength: 200 },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  postalCode: { type: String, required: true, match: /^\d{6}$/ },
  country: { type: String, default: "IN", immutable: true },
  isDefault: { type: Boolean, default: false }
}, { _id: true });

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  phone: { type: String, required: true, trim: true, match: /^[6-9]\d{9}$/ },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["customer", "admin"], default: "customer", index: true },
  addresses: {
    type: [AddressSchema],
    validate: [arr => arr.length <= 10, "Maximum 10 addresses allowed"]
  },
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  refreshTokens: [{ tokenHash: String, expiresAt: Date }],
  isEmailVerified: { type: Boolean, default: false },
  isBlocked: { type: Boolean, default: false }
}, { timestamps: true });
```

### 3.2 `Product` (`products`)
Supports electronics-specific attributes, technical specs, and atomic inventory fields (`quantity` & `reservedQuantity`).
```js
const SpecSchema = new mongoose.Schema({
  group: { type: String, required: true, trim: true }, // e.g., "Display", "Battery"
  key: { type: String, required: true, trim: true },   // e.g., "Screen Size"
  value: { type: String, required: true, trim: true }  // e.g., "6.7-inch AMOLED"
}, { _id: false });

const ProductSchema = new mongoose.Schema({
  productId: { type: String, required: true, trim: true, uppercase: true }, // e.g., "FST-ELC-0001"
  sku: { type: String, required: true, trim: true, uppercase: true },       // e.g., "APP-IP15-256-BLK"
  name: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
  slug: { type: String, required: true, lowercase: true, trim: true },
  brand: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true }, // e.g., "Smartphones", "Audio"
  description: { type: String, required: true, maxlength: 5000 },
  attributes: {
    color: { type: String, trim: true },
    storage: { type: String, trim: true },
    ram: { type: String, trim: true }
  },
  specs: [SpecSchema],
  price: { type: Number, required: true, min: 1 },        // Selling price in INR
  mrp: { type: Number, required: true, min: 1 },          // Maximum Retail Price
  gstRatePercent: { type: Number, default: 18, min: 0, max: 28 },
  quantity: { type: Number, required: true, min: 0, default: 0 },         // Available sellable stock
  reservedQuantity: { type: Number, required: true, min: 0, default: 0 }, // Held in PENDING_PAYMENT
  lowStockThreshold: { type: Number, default: 5, min: 0 },
  images: {
    type: [{ url: String, publicId: String }],
    validate: [arr => arr.length >= 1 && arr.length <= 10, "1 to 10 images required"]
  },
  warrantyMonths: { type: Number, default: 12, min: 0 },
  returnWindowDays: { type: Number, default: 7, min: 0 },
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Schema-level validation: price <= mrp
ProductSchema.pre("validate", function (next) {
  if (this.price > this.mrp) {
    return next(new Error("Selling price cannot exceed MRP"));
  }
  next();
});
```

### 3.3 `Cart` (`carts`)
```js
const CartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 10 }
}, { _id: false });

const CartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [CartItemSchema],
  couponCode: { type: String, trim: true, uppercase: true, default: null }
}, { timestamps: true });
```

### 3.4 `Order` (`orders`)
```js
const OrderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },        // Snapshot
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 1 },
  gstRatePercent: { type: Number, required: true },
  taxAmount: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
  itemStatus: {
    type: String,
    enum: ["ACTIVE", "CANCELLED", "RETURN_REQUESTED", "RETURNED"],
    default: "ACTIVE"
  }
}, { _id: true });

const StatusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  role: { type: String, enum: ["customer", "admin", "system"], required: true },
  note: { type: String, maxlength: 300 },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, uppercase: true }, // e.g., "FST-ORD-20261126-0001"
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: { type: [OrderItemSchema], validate: [arr => arr.length >= 1, "Order must have >= 1 item"] },
  shippingAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: "IN" }
  },
  pricing: {
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxTotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 1 }
  },
  couponCode: { type: String, default: null },
  paymentMethod: { type: String, enum: ["RAZORPAY", "COD"], required: true },
  paymentStatus: {
    type: String,
    enum: ["PENDING", "CAPTURED", "FAILED", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"],
    default: "PENDING"
  },
  orderStatus: {
    type: String,
    enum: [
      "PENDING_PAYMENT", "CONFIRMED", "PACKED", "SHIPPED",
      "OUT_FOR_DELIVERY", "DELIVERED", "PAYMENT_FAILED",
      "CANCELLED", "RETURN_REQUESTED", "RETURN_APPROVED", "RETURNED"
    ],
    default: "PENDING_PAYMENT"
  },
  statusHistory: [StatusHistorySchema],
  tracking: {
    courier: String,
    trackingNumber: String,
    shippedAt: Date,
    deliveredAt: Date
  },
  expiresAt: { type: Date, default: null } // Set to now + 15m for PENDING_PAYMENT
}, { timestamps: true });
```

### 3.5 `Payment` (`payments`)
```js
const RefundSchema = new mongoose.Schema({
  razorpayRefundId: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 }, // in paise
  reason: String,
  status: { type: String, enum: ["PENDING", "PROCESSED", "FAILED"], default: "PENDING" },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const PaymentSchema = new mongoose.Schema({
  paymentId: { type: String, required: true, uppercase: true }, // Internal ID
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  razorpayOrderId: { type: String, required: true },
  razorpayPaymentId: { type: String, default: null },
  razorpaySignature: { type: String, default: null },
  amount: { type: Number, required: true, min: 100 }, // Paise (100 paise = 1 INR)
  currency: { type: String, default: "INR", immutable: true },
  method: { type: String, default: null }, // upi, card, netbanking, wallet
  status: {
    type: String,
    enum: ["CREATED", "ATTEMPTED", "CAPTURED", "FAILED", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"],
    default: "CREATED"
  },
  refunds: [RefundSchema],
  failureReason: { type: String, default: null }
}, { timestamps: true });
```

### 3.6 `WebhookEvent` (`webhook_events`)
```js
const WebhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true }, // Razorpay x-razorpay-event-id header
  eventType: { type: String, required: true }, // e.g., "payment.captured"
  razorpayOrderId: { type: String, index: true },
  razorpayPaymentId: { type: String, index: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  signature: { type: String, required: true },
  status: {
    type: String,
    enum: ["RECEIVED", "PROCESSED", "IGNORED", "FAILED"],
    default: "RECEIVED"
  },
  attempts: { type: Number, default: 1 },
  errorMessage: { type: String, default: null },
  processedAt: { type: Date, default: null }
}, { timestamps: true });
```

---

## 4. Indexes & Unique Constraints

| Collection | Index Definition | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `users` | `{ email: 1 }` | Unique | Fast login lookup & prevent duplicate accounts |
| `users` | `{ phone: 1 }` | Unique | Unique phone per account |
| `products` | `{ productId: 1 }`, `{ sku: 1 }`, `{ slug: 1 }` | Unique | Canonical lookups & URL routing |
| `products` | `{ isActive: 1, category: 1, brand: 1, price: 1 }` | Compound | Fast faceted filtering & price sorting |
| `products` | `{ name: "text", brand: "text", description: "text" }` | Text | Full-text search bar queries |
| `carts` | `{ userId: 1 }` | Unique | 1:1 cart lookup per user |
| `orders` | `{ orderId: 1 }` | Unique | Human-readable order lookup |
| `orders` | `{ userId: 1, createdAt: -1 }` | Compound | Customer order history pagination |
| `orders` | `{ orderStatus: 1, expiresAt: 1 }` | Compound | Fast scan for 15-min expired `PENDING_PAYMENT` orders |
| `payments` | `{ paymentId: 1 }`, `{ razorpayOrderId: 1 }` | Unique | Payment reconciliation & lookup |
| `payments` | `{ razorpayPaymentId: 1 }` | Unique Sparse | Prevents duplicate capture records (`sparse: true` allows `null`) |
| `payments` | `{ orderId: 1, status: 1 }` | Compound | Order-to-payment status checks |
| `webhook_events` | `{ eventId: 1 }` | Unique | **Idempotency gate** — rejects duplicate Razorpay webhook deliveries |
| `webhook_events` | `{ createdAt: 1 }` | TTL (90 days) | Auto-purges old webhook logs after 90 days |

---

## 5. ACID Transaction Boundaries

All multi-document state mutations use `mongoose.startSession()` and `session.withTransaction()`:

1. **Boundary 1 — Checkout Initiation (`OrderService.initiateCheckout`)**
   - **Operations inside transaction:**
     1. Atomically decrement `Product.quantity` and increment `Product.reservedQuantity` (`quantity >= reqQty`) for every cart item.
     2. Create `Order` (`orderStatus: "PENDING_PAYMENT"`, `expiresAt: now + 15m`).
     3. Create `Payment` (`status: "CREATED"`).
   - **External Call Note:** Razorpay `orders.create()` is called *before* committing or *after* reservation; if Razorpay API fails, the transaction aborts and stock reservation is automatically rolled back.

2. **Boundary 2 — Payment Capture (`PaymentService.verifyAndCapture`)**
   - **Operations inside transaction:**
     1. Update `Payment.status = "CAPTURED"`, store `razorpayPaymentId` & `razorpaySignature`.
     2. Update `Order.paymentStatus = "CAPTURED"`, `Order.orderStatus = "CONFIRMED"`, clear `expiresAt = null`, append `statusHistory`.
     3. Decrement `Product.reservedQuantity` (finalizing stock deduction).
     4. Clear `Cart.items = []`.

3. **Boundary 3 — Cancellation / TTL Expiry (`OrderService.cancelOrExpireOrder`)**
   - **Operations inside transaction:**
     1. Guard: `Order.orderStatus` must be `PENDING_PAYMENT`, `CONFIRMED`, or `PACKED`.
     2. If `PENDING_PAYMENT`, release `reservedQuantity` back to `quantity`. If `CONFIRMED`/`PACKED`, increment `quantity` back.
     3. Update `Order.orderStatus = "CANCELLED"` and append `statusHistory`.

4. **Boundary 4 — Webhook Reconciliation (`WebhookService.processEvent`)**
   - **Operations inside transaction:**
     1. Insert `WebhookEvent` with `eventId` (unique index catches duplicates immediately).
     2. Apply idempotent state transition on `Payment` and `Order` if not already in target state.
     3. Mark `WebhookEvent.status = "PROCESSED"`.
