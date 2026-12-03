import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { publicUser } from "../utils/publicUser.js";
import { signToken } from "../utils/jwt.js";

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ email });

  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const user = await User.create({ name, email, password, role: "user" });
  const token = signToken(user);

  res.status(201).json({
    success: true,
    data: { token, user: publicUser(user) }
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new AppError("Incorrect email or password", 401);
  }

  if (!user.password) {
    throw new AppError(
      "This account uses Google sign-in. Continue with Google instead.",
      400
    );
  }

  if (!(await user.comparePassword(password))) {
    throw new AppError("Incorrect email or password", 401);
  }

  const token = signToken(user);

  res.json({
    success: true,
    data: { token, user: publicUser(user) }
  });
});

export const googleAuth = asyncHandler(async (req, res) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError("Google sign-in is not configured", 503);
  }

  const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  let payload;

  try {
    const ticket = await client.verifyIdToken({
      idToken: req.body.credential,
      audience: env.GOOGLE_CLIENT_ID
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(
      "Google sign-in could not be verified. Please try again.",
      401
    );
  }

  if (!payload?.email || payload.email_verified !== true) {
    throw new AppError("Your Google account email is not verified", 401);
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ googleId: payload.sub });

  if (!user) {
    user = await User.findOne({ email });

    if (user) {
      user.googleId = payload.sub;

      if (!user.authProvider) {
        user.authProvider = "local";
      }

      await user.save();
    } else {
      const rawName = (payload.name ?? "").trim();
      const emailName = email.split("@")[0].trim();
      const name = (
        rawName.length >= 2 ? rawName : emailName.length >= 2 ? emailName : "RailTix traveller"
      ).slice(0, 60);

      user = await User.create({
        name,
        email,
        googleId: payload.sub,
        authProvider: "google",
        role: "user"
      });
    }
  }

  const token = signToken(user);

  res.json({
    success: true,
    data: { token, user: publicUser(user) }
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: publicUser(req.user) }
  });
});
