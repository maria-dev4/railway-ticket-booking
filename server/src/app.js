import cors from "cors";
import express from "express";
import { ensureDatabase } from "./middleware/database.js";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import { stationRouter, trainRouter } from "./routes/catalogRoutes.js";
import {
  scheduleSeatRouter,
  seatLockRouter
} from "./routes/seatRoutes.js";
import { errorHandler, notFound } from "./middleware/error.js";

const app = express();
const allowedOrigins = env.CLIENT_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("This origin is not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== "test") {
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

app.get("/api/health", (req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});
app.use(ensureDatabase);
app.use("/api/auth", authRoutes);
app.use("/api/stations", stationRouter);
app.use("/api/trains", trainRouter);
app.use("/api/schedules", scheduleSeatRouter);
app.use("/api/seat-locks", seatLockRouter);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
