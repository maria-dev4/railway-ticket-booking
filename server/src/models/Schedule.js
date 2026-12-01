import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
  {
    train: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Train",
      required: true
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Route",
      required: true
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },
    status: {
      type: String,
      enum: ["active", "cancelled"],
      default: "active"
    }
  },
  { timestamps: true }
);

scheduleSchema.index({ route: 1, date: 1 }, { unique: true });
scheduleSchema.index({ train: 1, date: 1 });
scheduleSchema.index({ date: 1 });

export const Schedule = mongoose.model("Schedule", scheduleSchema);
