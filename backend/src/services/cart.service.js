import { Cart, Coupon, Product } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

const FREE_SHIPPING_THRESHOLD = 999;
const FLAT_SHIPPING_FEE = 99;

export async function calculateCartSummary(items, couponCode = null) {
  if (!items || items.length === 0) {
    return {
      enrichedItems: [],
      pricing: { subtotal: 0, discount: 0, taxTotal: 0, shippingFee: 0, grandTotal: 0 },
      couponCode: null
    };
  }

  const productIds = items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds }, isActive: true }).lean();
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let subtotal = 0;
  let taxTotal = 0;
  const enrichedItems = [];

  for (const item of items) {
    const product = productMap.get(item.productId.toString());
    if (!product) {
      throw new AppError(`Product ${item.sku} is no longer available`, 400, "PRODUCT_UNAVAILABLE");
    }

    const lineTotal = product.price * item.quantity;
    // Price is GST-inclusive; compute embedded GST component for invoice clarity
    const gstRate = product.gstRatePercent ?? 18;
    const lineTax = Math.round((lineTotal - lineTotal / (1 + gstRate / 100)) * 100) / 100;

    subtotal += lineTotal;
    taxTotal += lineTax;

    enrichedItems.push({
      productId: product._id,
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || null,
      unitPrice: product.price,
      mrp: product.mrp,
      quantity: item.quantity,
      availableStock: product.quantity,
      gstRatePercent: gstRate,
      taxAmount: lineTax,
      lineTotal
    });
  }

  let discount = 0;
  let validCouponCode = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true }).lean();
    const now = new Date();
    if (
      coupon &&
      coupon.validFrom <= now &&
      coupon.validUntil >= now &&
      subtotal >= coupon.minOrderAmount &&
      (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit)
    ) {
      validCouponCode = coupon.code;
      if (coupon.discountType === "PERCENT") {
        discount = Math.round((subtotal * coupon.value) / 100);
        if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
      } else {
        discount = Math.min(subtotal, coupon.value);
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const grandTotal = discountedSubtotal + shippingFee;

  return {
    enrichedItems,
    pricing: {
      subtotal,
      discount,
      taxTotal: Math.round(taxTotal * 100) / 100,
      shippingFee,
      grandTotal
    },
    couponCode: validCouponCode
  };
}

export async function getCart(userId) {
  const cart = await Cart.findOne({ userId }).lean();
  if (!cart) {
    return { items: [], pricing: { subtotal: 0, discount: 0, taxTotal: 0, shippingFee: 0, grandTotal: 0 }, couponCode: null };
  }
  const summary = await calculateCartSummary(cart.items, cart.couponCode);
  return { items: summary.enrichedItems, pricing: summary.pricing, couponCode: summary.couponCode };
}

export async function addOrUpdateCartItem(userId, { productId, quantity }) {
  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  if (product.quantity < quantity) {
    throw new AppError(`Only ${product.quantity} unit(s) available in stock`, 409, "INSUFFICIENT_STOCK");
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
  }

  const idx = cart.items.findIndex((i) => i.productId.toString() === productId);
  if (idx >= 0) {
    const newQty = Math.min(10, cart.items[idx].quantity + quantity);
    if (product.quantity < newQty) {
      throw new AppError(`Only ${product.quantity} unit(s) available in stock`, 409, "INSUFFICIENT_STOCK");
    }
    cart.items[idx].quantity = newQty;
  } else {
    cart.items.push({ productId: product._id, sku: product.sku, quantity });
  }

  await cart.save();
  return getCart(userId);
}

export async function setCartItemQuantity(userId, sku, quantity) {
  const cart = await Cart.findOne({ userId });
  if (!cart) throw new AppError("Cart not found", 404, "CART_NOT_FOUND");

  const idx = cart.items.findIndex((i) => i.sku === sku.toUpperCase());
  if (idx === -1) throw new AppError("Item not in cart", 404, "ITEM_NOT_FOUND");

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
  } else {
    const product = await Product.findById(cart.items[idx].productId).lean();
    if (!product || product.quantity < quantity) {
      throw new AppError("Requested quantity exceeds available stock", 409, "INSUFFICIENT_STOCK");
    }
    cart.items[idx].quantity = quantity;
  }

  await cart.save();
  return getCart(userId);
}

export async function removeCartItem(userId, sku) {
  await Cart.updateOne(
    { userId },
    { $pull: { items: { sku: sku.toUpperCase() } } }
  );
  return getCart(userId);
}

export async function mergeGuestCart(userId, guestItems = []) {
  for (const item of guestItems) {
    try {
      await addOrUpdateCartItem(userId, item);
    } catch {
      // Skip unavailable or out-of-stock guest items gracefully during login merge
    }
  }
  return getCart(userId);
}

export async function applyCoupon(userId, code) {
  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0) {
    throw new AppError("Cart is empty", 400, "EMPTY_CART");
  }

  const summary = await calculateCartSummary(cart.items, code);
  if (!summary.couponCode) {
    throw new AppError("Invalid, expired, or ineligible coupon code", 400, "INVALID_COUPON");
  }

  cart.couponCode = summary.couponCode;
  await cart.save();
  return { items: summary.enrichedItems, pricing: summary.pricing, couponCode: summary.couponCode };
}
