import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Something went wrong";
  let details = error.details || null;

  if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    message = Object.values(error.errors)[0]?.message || "Validation failed";
  }

  if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "Invalid identifier";
  }

  if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyPattern || {})[0] || "value";
    const labels = {
      email: "An account with this email already exists",
      code: "This station code is already in use",
      number: "This train number is already in use",
      pnr: "A booking conflict occurred. Please try again."
    };
    message = labels[field] || "This record already exists";
  }

  if (statusCode >= 500) {
    console.error(error);

    if (env.NODE_ENV === "production") {
      message = "Something went wrong";
      details = null;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    details
  });
}
