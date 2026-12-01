import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDatabase } from "../config/db.js";
import { User } from "../models/User.js";

async function seedAdmin() {
  await connectDatabase();

  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  let admin = existing;

  if (existing) {
    existing.name = env.ADMIN_NAME;
    existing.password = env.ADMIN_PASSWORD;
    existing.role = "admin";
    await existing.save();
  } else {
    admin = await User.create({
      name: env.ADMIN_NAME,
      email,
      password: env.ADMIN_PASSWORD,
      role: "admin"
    });
  }

  console.log(
    existing
      ? `Admin account updated: ${admin.email}`
      : `Admin account created: ${admin.email}`
  );
}

seedAdmin()
  .catch((error) => {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
