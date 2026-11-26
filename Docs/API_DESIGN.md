# Fastoo REST API Design Specification

**Base URL:** `/api/v1`  
**Content-Type:** `application/json` (except `/webhooks/razorpay` raw body)  
**Authentication:** Bearer JWT (`Authorization: Bearer <accessToken>`) + `HttpOnly` Refresh Cookie  

---

## 1. Standard Response Envelope

### Success Response
```json
{
  "success": true,
  "message": "Order confirmed successfully",
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 142, "totalPages": 8 }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Insufficient stock for Sony WH-1000XM5",
    "details": [{ "sku": "SNY-XM5-BLK", "available": 1, "requested": 2 }]
  }
}
```

---

## 2. Auth & User Endpoints (`/api/v1/auth`, `/api/v1/users`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | Public | Register customer account & send verification email |
| `POST` | `/auth/login` | Public | Authenticate & issue access token + refresh cookie |
| `POST` | `/auth/refresh` | Public (Cookie) | Rotate refresh token & issue new access token |
| `POST` | `/auth/logout` | Authenticated | Revoke refresh token & clear cookie |
| `POST` | `/auth/forgot-password` | Public | Send password reset link/OTP |
| `POST` | `/auth/reset-password` | Public | Reset password with valid token |
| `GET` | `/users/me` | Customer | Get current user profile & addresses |
| `PATCH` | `/users/me` | Customer | Update name/phone |
| `POST` | `/users/me/addresses` | Customer | Add shipping address |
| `DELETE` | `/users/me/addresses/:addressId` | Customer | Remove shipping address |

---

## 3. Product Catalog Endpoints (`/api/v1/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/products` | Public | List products with search (`q`), filters (`category`, `brand`, `minPrice`, `maxPrice`, `inStock`), `sort`, `page`, `limit` |
| `GET` | `/products/:slug` | Public | Get full product details, specs, stock status & reviews |
| `POST` | `/products` | Admin | Create new electronics product & SKU |
| `PATCH` | `/products/:productId` | Admin | Update product details, price, specs, or `quantity` |
| `DELETE` | `/products/:productId` | Admin | Soft-deactivate product (`isActive: false`) |
| `POST` | `/products/:productId/reviews` | Customer | Submit verified-purchase review (requires `DELIVERED` order) |

---

## 4. Cart Endpoints (`/api/v1/cart`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/cart` | Customer | Get cart with live product prices, stock check, & subtotal |
| `POST` | `/cart/items` | Customer | Add item `{ productId, sku, quantity }` (validates stock) |
| `PATCH` | `/cart/items/:sku` | Customer | Update item quantity |
| `DELETE` | `/cart/items/:sku` | Customer | Remove item from cart |
| `POST` | `/cart/merge` | Customer | Merge guest `localStorage` cart into server cart on login |
| `POST` | `/cart/coupon` | Customer | Apply/validate coupon code `{ code }` |

---

## 5. Order Endpoints (`/api/v1/orders`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/orders/checkout` | Customer | Reserve stock, create Order (`PENDING_PAYMENT`) & Razorpay Order |
| `GET` | `/orders` | Customer | List current user's orders (paginated) |
| `GET` | `/orders/:orderId` | Customer / Admin | Get full order details, `statusHistory`, & tracking |
| `POST` | `/orders/:orderId/cancel` | Customer | Cancel order pre-shipment (`PENDING_PAYMENT`, `CONFIRMED`, `PACKED`) |
| `POST` | `/orders/:orderId/return` | Customer | Request return within `returnWindowDays` |
| `GET` | `/orders/:orderId/invoice` | Customer / Admin | Download GST tax invoice |

### Sample Checkout Request & Response
**Request (`POST /api/v1/orders/checkout`):**
```json
{
  "addressId": "6745a1b2c3d4e5f600001234",
  "paymentMethod": "RAZORPAY",
  "couponCode": "FASTOO10"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "orderId": "FST-ORD-20261126-0042",
    "orderStatus": "PENDING_PAYMENT",
    "razorpay": {
      "keyId": "rzp_test_xxxxxxxx",
      "razorpayOrderId": "order_Rzp987654321",
      "amount": 2699900,
      "currency": "INR"
    },
    "expiresAt": "2026-11-26T07:59:49.000Z"
  }
}
```

---

## 6. Payment & Webhook Endpoints (`/api/v1/payments`, `/api/v1/webhooks`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/payments/verify` | Customer | Verify Razorpay signature `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` |
| `POST` | `/payments/:orderId/retry` | Customer | Retry payment for `PAYMENT_FAILED` order (if still within reservation window) |
| `POST` | `/webhooks/razorpay` | Razorpay (Signed) | Idempotent webhook listener (`payment.captured`, `payment.failed`, `refund.processed`) |

---

## 7. Shop Owner Admin Endpoints (`/api/v1/admin`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/dashboard` | Admin | KPIs: revenue, order counts by status, AOV, low-stock SKUs |
| `GET` | `/admin/orders` | Admin | List/filter all orders (`status`, `dateFrom`, `dateTo`, `q`) |
| `PATCH` | `/admin/orders/:orderId/status` | Admin | Transition order (`PACKED`, `SHIPPED` + tracking, `OUT_FOR_DELIVERY`, `DELIVERED`, `RETURN_APPROVED`, `RETURNED`) |
| `POST` | `/admin/orders/:orderId/refund` | Admin | Trigger full or partial Razorpay refund |
| `GET` | `/admin/inventory/low-stock` | Admin | List SKUs where `quantity <= lowStockThreshold` |
| `PATCH` | `/admin/inventory/:productId` | Admin | Adjust stock quantity with audit note |
| `GET` | `/admin/users` | Admin | List customers & block/unblock accounts |
