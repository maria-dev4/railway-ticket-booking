import mongoose from "mongoose";

const stationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Station name is required"],
      trim: true,
      maxlength: 80
    },
    code: {
      type: String,
      required: [true, "Station code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 8
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
      maxlength: 60
    }
  },
  { timestamps: true }
);

stationSchema.index({ name: 1 });

export const Station = mongoose.model("Station", stationSchema);
