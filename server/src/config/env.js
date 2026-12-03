import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine(
      (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "MONGODB_URI must be a MongoDB connection string"
    ),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().min(1).default("7d"),
  CLIENT_URL: z.string().min(1).default("http://localhost:3000"),
  SEAT_LOCK_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  ADMIN_NAME: z.string().trim().min(2).default("RailTix Admin"),
  ADMIN_EMAIL: z.string().trim().email().default("admin@railtix.com"),
  ADMIN_PASSWORD: z.string().min(8).default("Admin@123"),
  GOOGLE_CLIENT_ID: z.string().trim().optional()
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment configuration:\n${details}`);
}

export const env = result.data;
