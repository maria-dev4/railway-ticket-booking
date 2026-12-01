import mongoose from "mongoose";

const seatLockSchema = new mongoose.Schema(
  {
    lockGroup: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true
    },
    train: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Train",
      required: true
    },
    classCode: {
      type: String,
      required: true
    },
    seat: {
      type: String,
      required: true
    },
    fromStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Station",
      required: true
    },
    toStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Station",
      required: true
    },
    fromIndex: {
      type: Number,
      required: true
    },
    toIndex: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ["active", "processing"],
      default: "active"
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  { timestamps: true }
);

seatLockSchema.index({ schedule: 1, classCode: 1, seat: 1 }, { unique: true });
seatLockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
seatLockSchema.index({ user: 1 });

export const SeatLock = mongoose.model("SeatLock", seatLockSchema);
