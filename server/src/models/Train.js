import mongoose from "mongoose";

const trainClassSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    baseFare: {
      type: Number,
      required: true,
      min: 1
    },
    seatCount: {
      type: Number,
      required: true,
      min: 4,
      max: 120
    },
    coach: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    }
  },
  { _id: false }
);

const trainSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Train name is required"],
      trim: true,
      maxlength: 80
    },
    number: {
      type: String,
      required: [true, "Train number is required"],
      unique: true,
      trim: true,
      maxlength: 10
    },
    type: {
      type: String,
      enum: ["Intercity", "Express", "Mail", "Commuter"],
      default: "Intercity"
    },
    classes: {
      type: [trainClassSchema],
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: "At least one travel class is required"
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const Train = mongoose.model("Train", trainSchema);
