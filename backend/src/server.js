import mongoose from "mongoose";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { expireStaleOrders } from "./services/inventory.service.js";

async function startServer() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.log(`[SERVER] Fastoo backend listening on http://localhost:${env.PORT}`);
    console.log(`[SERVER] Health check: http://localhost:${env.PORT}/api/v1/health`);
  });

  // Release expired 15m PENDING_PAYMENT stock reservations every 2 minutes
  const cleanupTimer = setInterval(async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      const count = await expireStaleOrders();
      if (count > 0) console.log(`[CRON] Released stock for ${count} expired order(s)`);
    } catch (err) {
      console.error("[CRON] Failed to expire stale orders:", err.message);
    }
  }, 2 * 60 * 1000);

  const shutdown = (signal) => {
    console.log(`[SERVER] ${signal} received. Shutting down gracefully...`);
    clearInterval(cleanupTimer);
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer();
