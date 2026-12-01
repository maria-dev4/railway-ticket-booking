import mongoose from "mongoose";

const stopSchema = new mongoose.Schema(
  {
    station: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Station",
      required: true
    },
    arrivalTime: {
      type: String,
      required: true
    },
    departureTime: {
      type: String,
      required: true
    },
    distanceKm: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Route name is required"],
      trim: true,
      maxlength: 100
    },
    train: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Train",
      required: true
    },
    stops: {
      type: [stopSchema],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length >= 2;
        },
        message: "A route needs at least two stops"
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

routeSchema.index({ train: 1 });

export const Route = mongoose.model("Route", routeSchema);
