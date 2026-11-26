import { getDBStatus } from "../config/db.js";
import { env } from "../config/env.js";
import { sendSuccess } from "../utils/apiResponse.js";

export function getHealth(req, res) {
  const dbStatus = getDBStatus();
  return sendSuccess(res, {
    message: "Fastoo API is running",
    data: {
      service: "fastoo-backend",
      environment: env.NODE_ENV,
      database: dbStatus,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
}
