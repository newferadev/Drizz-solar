import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, corsOrigins } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error.js";
import { apiLimiter } from "./middlewares/rateLimit.js";
import { serializeDecimals } from "./middlewares/serialize.js";
import authRoutes from "./modules/auth.routes.js";
import publicRoutes from "./modules/public.routes.js";
import customerRoutes from "./modules/customer.routes.js";
import adminRoutes from "./modules/admin/index.js";
import paymentRoutes from "./modules/payments.routes.js";
import documentRoutes from "./modules/documents.routes.js";
import uploadRoutes from "./modules/uploads.routes.js";
import notificationRoutes from "./modules/notifications.routes.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : false,
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || corsOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  }),
);
app.use(compression());
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      (req as unknown as { rawBody?: Buffer }).rawBody = Buffer.from(buffer);
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(serializeDecimals);
app.use("/api", apiLimiter);

app.get("/api/health", (_req, res) => {
  res.json({
    data: {
      status: "ok",
      service: "drizz-solar-api",
      time: new Date().toISOString(),
      environment: env.NODE_ENV,
    },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(env.API_PORT, "127.0.0.1", () => {
  console.log(`Drizz Solar API listening on http://127.0.0.1:${env.API_PORT}`);
});

export default app;
