import mongoose from "mongoose";

const passengerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },
    seat: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    }
  },
  { _id: false }
);

const fareSchema = new mongoose.Schema(
  {
    perSeat: {
      type: Number,
      required: true,
      min: 0
    },
    seatCount: {
      type: Number,
      required: true,
      min: 1
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    serviceCharge: {
      type: Number,
      default: 0,
      min: 0
    },
    total: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: "BDT"
    }
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ["card", "bkash", "nagad"],
      required: true
    },
    transactionId: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ["paid", "refunded"],
      default: "paid"
    },
    paidAt: {
      type: Date,
      required: true
    },
    refundedAt: Date
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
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
    trainName: {
      type: String,
      required: true
    },
    trainNumber: {
      type: String,
      required: true
    },
    trainType: {
      type: String,
      required: true
    },
    routeName: {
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
    fromStationName: {
      type: String,
      required: true
    },
    toStationName: {
      type: String,
      required: true
    },
    fromStationCode: {
      type: String,
      required: true
    },
    toStationCode: {
      type: String,
      required: true
    },
    date: {
      type: String,
      required: true
    },
    departureTime: {
      type: String,
      required: true
    },
    arrivalTime: {
      type: String,
      required: true
    },
    classCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    className: {
      type: String,
      required: true
    },
    coach: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    seats: {
      type: [String],
      required: true
    },
    passengers: {
      type: [passengerSchema],
      required: true
    },
    contactPhone: {
      type: String,
      required: true
    },
    fare: {
      type: fareSchema,
      required: true
    },
    payment: {
      type: paymentSchema,
      required: true
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed"
    },
    cancelledAt: Date
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ schedule: 1, status: 1 });
bookingSchema.index(
  { schedule: 1, classCode: 1, seats: 1 },
  { unique: true, partialFilterExpression: { status: "confirmed" } }
);
bookingSchema.index({ createdAt: -1 });

export const Booking = mongoose.model("Booking", bookingSchema);
