# Fastoo Order Lifecycle & Inventory Reservation Design

This document defines the **Order State Machine**, **Valid State Transitions**, **Atomic Inventory Reservation**, and **TTL Expiry Handling** for Fastoo.

---

## 1. Order State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Checkout Initiated (Stock Reserved)
    PENDING_PAYMENT --> CONFIRMED: Payment Captured (Verify / Webhook)
    PENDING_PAYMENT --> PAYMENT_FAILED: Payment Failed
    PENDING_PAYMENT --> CANCELLED: Customer Cancels or 15m TTL Expires

    PAYMENT_FAILED --> PENDING_PAYMENT: Customer Retries Payment (if stock available)
    PAYMENT_FAILED --> CANCELLED: TTL Expires / Abandoned

    CONFIRMED --> PACKED: Shop Owner Packs Items
    CONFIRMED --> CANCELLED: Customer / Admin Cancels (Refund Initiated)

    PACKED --> SHIPPED: Shop Owner Dispatches (Courier + Tracking ID)
    PACKED --> CANCELLED: Admin Cancels (Refund Initiated)

    SHIPPED --> OUT_FOR_DELIVERY: Courier Out for Delivery
    OUT_FOR_DELIVERY --> DELIVERED: Delivered to Customer

    DELIVERED --> RETURN_REQUESTED: Customer Requests Return (within returnWindowDays)
    RETURN_REQUESTED --> RETURN_APPROVED: Shop Owner Approves
    RETURN_REQUESTED --> DELIVERED: Shop Owner Rejects
    RETURN_APPROVED --> RETURNED: Item Received & Inspected (Refund Initiated)
```

---

## 2. State Transition Matrix

| From State | To State | Actor | Preconditions | Inventory & Payment Side Effects |
| :--- | :--- | :--- | :--- | :--- |
| *(New)* | `PENDING_PAYMENT` | Customer | Cart non-empty, `quantity >= reqQty` for all SKUs | `quantity -= qty`, `reservedQuantity += qty`; `expiresAt = now + 15m` |
| `PENDING_PAYMENT` | `CONFIRMED` | System (Verify / Webhook) | Payment signature verified & captured | `reservedQuantity -= qty` (sold); `expiresAt = null`; clear Cart |
| `PENDING_PAYMENT` | `PAYMENT_FAILED` | System (Webhook / Client) | Razorpay reports payment failure | Keep `reservedQuantity` briefly if within 15m window for retry |
| `PENDING_PAYMENT` / `PAYMENT_FAILED` | `CANCELLED` | Customer / Cron Job | `expiresAt < now` or user cancels | `reservedQuantity -= qty`, `quantity += qty` (stock released) |
| `CONFIRMED` | `PACKED` | Shop Owner (`admin`) | Payment is `CAPTURED` (or `COD`) | Append `statusHistory`; notify customer |
| `CONFIRMED` / `PACKED` | `CANCELLED` | Customer (`CONFIRMED`/`PACKED`) or Admin | Not yet `SHIPPED` | `quantity += qty` (restock); if prepaid, trigger Razorpay Refund |
| `PACKED` | `SHIPPED` | Shop Owner (`admin`) | `courier` & `trackingNumber` provided | Set `tracking.shippedAt`; send tracking email |
| `SHIPPED` | `OUT_FOR_DELIVERY` | Shop Owner (`admin`) | Order is `SHIPPED` | Notify customer |
| `OUT_FOR_DELIVERY` | `DELIVERED` | Shop Owner (`admin`) | Order is `OUT_FOR_DELIVERY` | Set `tracking.deliveredAt`; unlocks Verified Review |
| `DELIVERED` | `RETURN_REQUESTED` | Customer | `now <= deliveredAt + returnWindowDays` | Capture return reason; notify Shop Owner |
| `RETURN_REQUESTED` | `RETURN_APPROVED` | Shop Owner (`admin`) | Valid return reason | Notify customer of pickup/return instructions |
| `RETURN_APPROVED` | `RETURNED` | Shop Owner (`admin`) | Item physically received & inspected | Trigger Razorpay Refund; optionally restock `quantity += qty` if resellable |

---

## 3. Atomic Inventory Reservation (Zero Overselling)

Electronics launches and flash deals can cause concurrent checkouts for the last unit of a gadget. Fastoo prevents overselling using **MongoDB atomic conditional updates** inside a Mongoose transaction:

```js
// Inside OrderService.initiateCheckout(userId, payload)
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  for (const item of validatedItems) {
    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: item.productId,
        isActive: true,
        quantity: { $gte: item.quantity } // Atomic guard
      },
      {
        $inc: {
          quantity: -item.quantity,
          reservedQuantity: item.quantity
        }
      },
      { new: true, session }
    );

    if (!updatedProduct) {
      throw new AppError(`Insufficient stock for ${item.name}`, 409, "INSUFFICIENT_STOCK");
    }
  }
  // Create Order (PENDING_PAYMENT) & Payment (CREATED) in the same session...
});
```

---

## 4. Reservation Expiry & Late Payment Reconciliation

```mermaid
sequenceDiagram
    autonumber
    participant Cron as ExpireOrders Job (Every 2m)
    participant DB as MongoDB
    participant RZP as Razorpay Webhook

    Cron->>DB: Find Orders where orderStatus IN [PENDING_PAYMENT, PAYMENT_FAILED] AND expiresAt < now
    loop For each expired order
        Cron->>DB: Start ACID Transaction
        Cron->>DB: Release reservedQuantity -> quantity
        Cron->>DB: Set orderStatus = CANCELLED (note: "Payment window expired")
        Cron->>DB: Commit Transaction
    end

    Note over RZP,DB: Edge Case: Late payment.captured arrives AFTER order was expired
    RZP->>DB: Webhook payment.captured for CANCELLED order
    alt Product still has quantity >= item.quantity
        DB->>DB: Re-deduct quantity & transition Order -> CONFIRMED
    else Stock sold out to another buyer
        DB->>RZP: Auto-trigger Razorpay Full Refund & notify Customer
    end
```
