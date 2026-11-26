# Fastoo System Architecture (Modular Monolith)

**Architecture Style:** Modular Monolithic Architecture  
**Frontend:** React (Vite + React Router + TanStack Query + Zustand + Tailwind CSS)  
**Backend:** Node.js + Express.js + Mongoose ODM  
**Database:** MongoDB Atlas (Replica Set)  
**External Services:** Razorpay (Payments & Webhooks), Cloudinary/S3 (Media), SMTP/Resend (Email)  

---

## 1. Why Modular Monolith?

For Fastoo's electronics e-commerce platform, a **Modular Monolith** provides the optimal balance between velocity, transactional integrity, and long-term maintainability:
- **ACID Transactions:** Checkout requires atomic updates across `Product`, `Order`, `Payment`, and `Cart`. Keeping these modules in one Express process with a single Mongoose connection enables native MongoDB multi-document transactions without distributed saga complexity.
- **Strict Module Boundaries:** Domain logic is isolated into self-contained feature modules (`auth`, `products`, `cart`, `orders`, `payments`, `webhooks`, `admin`), preventing "spaghetti code."
- **Future-Ready:** If traffic on `products` or `webhooks` spikes later, any module can be extracted into a standalone microservice because cross-module dependencies are strictly interface-driven.

---

## 2. High-Level System Context Diagram

```mermaid
flowchart TB
    subgraph Client["Client Tier (Browser)"]
        ReactApp["React SPA\n(Storefront + Shop Owner Admin UI)"]
        RzpSDK["Razorpay Checkout.js"]
    end

    subgraph Server["Application Tier (Node.js / Express Modular Monolith)"]
        MW["Security & Observability Middleware\n(Helmet, CORS, RateLimit, Morgan/Pino, Auth/RBAC)"]
        
        subgraph Modules["Domain Modules"]
            AuthMod["Auth & Users Module"]
            ProdMod["Products & Inventory Module"]
            CartMod["Cart Module"]
            OrderMod["Orders Module"]
            PayMod["Payments Module"]
            HookMod["Webhooks Module"]
            AdminMod["Admin Analytics Module"]
        end

        Cron["Background Worker (node-cron)\n15-min Pending Order Expiry"]
        EventBus["Internal Event Bus\n(Async Email/Alerts)"]
    end

    subgraph Data["Data & External Services"]
        Mongo[("MongoDB Atlas\n(Replica Set)")]
        Razorpay["Razorpay Gateway API"]
        Media["Cloudinary / AWS S3"]
        Email["Transactional Email\n(Resend / Nodemailer)"]
    end

    ReactApp -->|HTTPS REST / JSON| MW
    ReactApp <-->|Checkout Modal| RzpSDK
    MW --> Modules
    Modules -->|Mongoose ODM + ACID Sessions| Mongo
    PayMod -->|Create Order & Refunds| Razorpay
    Razorpay -->|Signed Webhooks| HookMod
    ProdMod -->|Media Upload| Media
    Cron -->|Release Expired Stock| OrderMod
    OrderMod --> EventBus
    PayMod --> EventBus
    EventBus --> Email
```

---

## 3. Backend Modular Monolith Structure

```text
server/
├── src/
│   ├── app.js                     # Express app wiring (middleware, routes, error handler)
│   ├── server.js                  # HTTP server bootstrap, DB connect, graceful shutdown
│   ├── config/
│   │   ├── env.js                 # Zod-validated environment variables
│   │   ├── db.js                  # Mongoose connection & replica set config
│   │   └── razorpay.js            # Razorpay SDK instance
│   ├── shared/
│   │   ├── middleware/
│   │   │   ├── authenticate.js    # JWT verification -> req.user
│   │   │   ├── authorize.js       # RBAC guard: authorize("admin")
│   │   │   ├── validate.js        # Zod request validation middleware
│   │   │   ├── rateLimiter.js     # Endpoint-specific rate limits
│   │   │   └── errorHandler.js    # Centralized AppError -> JSON response
│   │   ├── utils/
│   │   │   ├── AppError.js
│   │   │   ├── logger.js          # Pino structured logger
│   │   │   └── eventBus.js        # Node EventEmitter for async notifications
│   │   └── jobs/
│   │       └── expireOrders.job.js # Cron job releasing expired stock reservations
│   └── modules/
│       ├── auth/                  # auth.routes.js, auth.controller.js, auth.service.js, user.model.js
│       ├── products/              # product.routes.js, product.controller.js, product.service.js, product.model.js
│       ├── cart/                  # cart.routes.js, cart.controller.js, cart.service.js, cart.model.js
│       ├── orders/                # order.routes.js, order.controller.js, order.service.js, order.model.js
│       ├── payments/              # payment.routes.js, payment.controller.js, payment.service.js, payment.model.js
│       ├── webhooks/              # webhook.routes.js, webhook.controller.js, webhook.service.js, webhook.model.js
│       └── admin/                 # admin.routes.js, admin.controller.js, admin.service.js
└── tests/                         # unit/ & integration/
```

### Module Communication Rules
1. **Layered Responsibility:** `Routes` (HTTP & validation) → `Controller` (parse req/res) → `Service` (business logic & transactions) → `Model` (Mongoose queries).
2. **Cross-Module Calls:** A module's `Service` may only call another module's `Service` (never import another module's `Model` directly for writes). For example, `OrderService` calls `ProductService.reserveStock(items, session)` rather than mutating `Product` directly.
3. **Async Side Effects:** Non-critical side effects (sending confirmation emails, low-stock admin alerts) are emitted via `eventBus` after the MongoDB transaction commits, ensuring email latency never blocks checkout.

---

## 4. Frontend Architecture (React)

```text
client/
├── src/
│   ├── app/
│   │   ├── router.jsx             # Public, ProtectedRoute (Customer), AdminRoute (Shop Owner)
│   │   ├── queryClient.js         # TanStack Query defaults (retries, staleTime)
│   │   └── apiClient.js           # Axios instance with JWT interceptor & auto-refresh
│   ├── stores/
│   │   ├── useAuthStore.js        # Zustand: accessToken, user, role
│   │   └── useGuestCartStore.js   # Zustand + localStorage for unauthenticated cart
│   ├── features/
│   │   ├── auth/                  # Login, Register, ForgotPassword, Profile, Addresses
│   │   ├── catalog/               # Home, ProductList, Filters, ProductDetail (Specs & Variants)
│   │   ├── cart/                  # CartDrawer, CartPage, CouponInput
│   │   ├── checkout/              # CheckoutPage, AddressStep, RazorpayButton
│   │   ├── orders/                # OrderHistory, OrderDetail, Timeline, InvoicePrint
│   │   └── admin/                 # DashboardKPIs, ProductManager, OrderManager, InventoryAlerts
│   └── components/                # Shared UI primitives (Button, Modal, Badge, Skeleton)
```

---

## 5. Middleware & Request Pipeline

```mermaid
flowchart LR
    Req["Incoming HTTP Request"] --> Raw["Raw Body Capture\n(/api/webhooks/razorpay only)"]
    Raw --> Sec["Helmet + CORS + MongoSanitize"]
    Sec --> JSON["express.json (10kb/1mb limit)"]
    JSON --> Rate["Rate Limiter"]
    Rate --> Auth["authenticate & authorize"]
    Auth --> Val["Zod Schema Validator"]
    Val --> Ctrl["Module Controller -> Service"]
    Ctrl --> Err["Centralized Error Handler"]
```

---

## 6. Security, Scalability & Observability

- **Authentication:** Short-lived JWT Access Token (15m) in memory/header + `HttpOnly`, `Secure`, `SameSite=Strict` Refresh Token cookie with rotation.
- **Webhook Raw Body:** `/api/webhooks/razorpay` uses `express.raw({ type: "application/json" })` before `express.json()` so HMAC-SHA256 signature verification runs against the exact byte payload sent by Razorpay.
- **Health Checks:** `GET /api/health` checks Express liveness and `mongoose.connection.readyState === 1`.
- **Stateless Scaling:** No server-side session state; Express instances can scale horizontally behind Nginx/ALB while `node-cron` can be isolated to a single worker instance or distributed lock in production.
