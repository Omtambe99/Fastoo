import { Order, Product } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { runInTransaction } from "../utils/transaction.js";

const sessionOpt = (session) => (session ? { session } : {});

export async function reserveStock(items, session) {
  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.productId, isActive: true, quantity: { $gte: item.quantity } },
      { $inc: { quantity: -item.quantity, reservedQuantity: item.quantity } },
      { new: true, ...sessionOpt(session) }
    );
    if (!updated) {
      throw new AppError(
        `Insufficient stock for ${item.name || item.sku}`,
        409,
        "INSUFFICIENT_STOCK",
        [{ productId: item.productId, sku: item.sku, requested: item.quantity }]
      );
    }
  }
}

export async function commitReservedStock(items, session) {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId, reservedQuantity: { $gte: item.quantity } },
      { $inc: { reservedQuantity: -item.quantity } },
      sessionOpt(session)
    );
  }
}

export async function releaseReservedStock(items, session) {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId, reservedQuantity: { $gte: item.quantity } },
      { $inc: { quantity: item.quantity, reservedQuantity: -item.quantity } },
      sessionOpt(session)
    );
  }
}

export async function restockInventory(items, session) {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.productId },
      { $inc: { quantity: item.quantity } },
      sessionOpt(session)
    );
  }
}

/**
 * Releases stock for PENDING_PAYMENT / PAYMENT_FAILED orders whose 15m TTL expired.
 */
export async function expireStaleOrders() {
  const expiredOrders = await Order.find({
    orderStatus: { $in: ["PENDING_PAYMENT", "PAYMENT_FAILED"] },
    expiresAt: { $lt: new Date() }
  }).limit(50);

  let expiredCount = 0;
  for (const order of expiredOrders) {
    await runInTransaction(async (session) => {
      const fresh = await Order.findOneAndUpdate(
        { _id: order._id, orderStatus: { $in: ["PENDING_PAYMENT", "PAYMENT_FAILED"] } },
        {
          $set: { orderStatus: "CANCELLED", expiresAt: null },
          $push: {
            statusHistory: {
              status: "CANCELLED",
              role: "system",
              note: "Payment reservation window expired"
            }
          }
        },
        { new: true, ...sessionOpt(session) }
      );
      if (fresh) {
        await releaseReservedStock(fresh.items, session);
        expiredCount += 1;
      }
    });
  }
  return expiredCount;
}
