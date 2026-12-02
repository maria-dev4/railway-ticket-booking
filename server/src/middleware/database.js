import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";

let connecting = null;

export async function ensureDatabase(req, res, next) {
  try {
    if (mongoose.connection.readyState === 1) {
      return next();
    }

    if (!connecting) {
      connecting = connectDatabase().finally(() => {
        connecting = null;
      });
    }

    await connecting;
    return next();
  } catch (error) {
    return next(error);
  }
}
