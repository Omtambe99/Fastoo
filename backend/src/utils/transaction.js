import mongoose from "mongoose";

/**
 * Runs a callback inside a MongoDB ACID transaction when connected to a Replica Set.
 * Falls back to non-transactional execution in standalone local dev if transactions are unsupported.
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const isStandaloneError =
      err?.code === 20 ||
      err?.message?.includes("Transaction numbers are only allowed on a replica set");
    if (isStandaloneError) {
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
