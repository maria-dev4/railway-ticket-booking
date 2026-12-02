import mongoose from "mongoose";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";

async function start() {
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    console.log(`RailTix API running on http://localhost:${env.PORT}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (!process.env.VERCEL) {
  start().catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });
}

export default app;
