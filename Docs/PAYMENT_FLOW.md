# Fastoo Payment Flow & Razorpay Integration Design

**Gateway:** Razorpay (INR / Paise)  
**Verification:** Synchronous HMAC-SHA256 + Asynchronous Signed Webhooks  

---

## 1. Payment State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED: Razorpay Order Created (orders.create)
    CREATED --> ATTEMPTED: User Submits Payment in Modal
    CREATED --> CAPTURED: Webhook payment.captured
    ATTEMPTED --> CAPTURED: Signature Verified / Webhook payment.captured
    ATTEMPTED --> FAILED: Payment Declined / Webhook payment.failed
    CREATED --> FAILED: Order Expired / Abandoned

    CAPTURED --> REFUND_PENDING: Admin/Cancel Triggers Refund
    REFUND_PENDING --> PARTIALLY_REFUNDED: Webhook refund.processed (partial)
    REFUND_PENDING --> REFUNDED: Webhook refund.processed (full)
```

---

## 2. End-to-End Payment & Verification Sequence

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer (React)
    participant API as Express Backend
    participant DB as MongoDB (ACID)
    participant RZP as Razorpay API

    C->>API: POST /api/v1/orders/checkout (addressId, couponCode, paymentMethod)
    API->>DB: Compute totals server-side (INR -> paise) & Reserve Stock
    API->>RZP: razorpay.orders.create({ amount: paise, currency: "INR", receipt: orderId })
    RZP-->>API: { id: "order_Rzp123", status: "created" }
    API->>DB: Save Order (PENDING_PAYMENT) & Payment (CREATED)
    API-->>C: 201 Created { orderId, razorpayOrderId, amount, keyId }

    C->>RZP: Open Razorpay Checkout Modal (keyId, razorpayOrderId, amount)
    C->>RZP: Complete UPI / Card / NetBanking Payment
    RZP-->>C: Handler callback { razorpay_order_id, razorpay_payment_id, razorpay_signature }

    C->>API: POST /api/v1/payments/verify
    API->>API: Verify HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id)
    alt Signature Valid
        API->>DB: ACID Tx: Payment -> CAPTURED, Order -> CONFIRMED, Commit Stock, Clear Cart
        API-->>C: 200 OK { orderStatus: "CONFIRMED" }
    else Signature Invalid
        API-->>C: 400 Bad Request (INVALID_SIGNATURE)
    end
```

---

## 3. Asynchronous Webhook Reconciliation & Idempotency

If the customer's browser crashes, loses internet, or closes the tab right after paying on Razorpay, `/api/v1/payments/verify` will never be called. Razorpay's webhook guarantees eventual consistency.

```mermaid
sequenceDiagram
    autonumber
    participant RZP as Razorpay Server
    participant Hook as POST /api/v1/webhooks/razorpay
    participant DB as MongoDB

    RZP->>Hook: POST raw JSON + Headers (X-Razorpay-Signature, x-razorpay-event-id)
    Hook->>Hook: Compute HMAC-SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET)
    alt Invalid Signature
        Hook-->>RZP: 400 Bad Request
    else Valid Signature
        Hook->>DB: Insert WebhookEvent { eventId, status: "RECEIVED" }
        alt Duplicate Key Error (E11000 on eventId)
            Hook-->>RZP: 200 OK (Already Processed - Idempotent)
        else New Event
            Hook->>DB: Start ACID Transaction
            alt event == "payment.captured"
                Hook->>DB: If Order is PENDING_PAYMENT/PAYMENT_FAILED -> Set CAPTURED & CONFIRMED
                Hook->>DB: If Order already CONFIRMED (via /verify) -> No-op
            else event == "payment.failed"
                Hook->>DB: Set Payment -> FAILED, Order -> PAYMENT_FAILED
            else event == "refund.processed"
                Hook->>DB: Update Refund status -> PROCESSED & Order -> REFUNDED
            end
            Hook->>DB: Set WebhookEvent.status = "PROCESSED" & Commit
            Hook-->>RZP: 200 OK
        end
    end
```

---

## 4. Critical Implementation & Security Rules

1. **Server-Side Amount Authority:**
   - The frontend **never** sends `amount`, `price`, or `discount` to `/checkout`.
   - The backend fetches live `Product.price`, validates `Coupon`, computes GST + shipping, and converts to paise (`Math.round(grandTotal * 100)`).
2. **Constant-Time Signature Comparison:**
   ```js
   const expected = crypto
     .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
     .update(`${razorpay_order_id}|${razorpay_payment_id}`)
     .digest("hex");

   const isValid = crypto.timingSafeEqual(
     Buffer.from(expected, "utf8"),
     Buffer.from(razorpay_signature, "utf8")
   );
   ```
3. **Raw Body Parsing for Webhooks:**
   Mount `express.raw({ type: "application/json" })` specifically on `/api/v1/webhooks/razorpay` *before* global `express.json()` so `req.body` remains an unmodified `Buffer` for signature verification.
4. **Refund Processing:**
   - Full or partial refunds are triggered by `Admin` or `Customer` cancellation via `razorpay.payments.refund(razorpayPaymentId, { amount: refundPaise, notes: { orderId, reason } })`.
   - Payment transitions to `REFUND_PENDING` immediately and settles to `REFUNDED` / `PARTIALLY_REFUNDED` upon `refund.processed` webhook.
