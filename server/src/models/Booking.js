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
      required: true
    }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: true,
      unique: true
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
    fromIndex: {
      type: Number,
      required: true
    },
    toIndex: {
      type: Number,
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
      required: true
    },
    className: {
      type: String,
      required: true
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
    farePerSeat: {
      type: Number,
      required: true
    },
    totalFare: {
      type: Number,
      required: true
    },
    payment: {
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
      }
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
bookingSchema.index({ createdAt: -1 });

export const Booking = mongoose.model("Booking", bookingSchema);
