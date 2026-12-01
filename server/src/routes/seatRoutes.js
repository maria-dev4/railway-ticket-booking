import { Router } from "express";
import {
  getCurrentLock,
  getSeatMap,
  lockSeats,
  releaseCurrentLock
} from "../controllers/seatController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  idParamsSchema,
  seatLockRequestSchema,
  seatMapQuerySchema
} from "../validation/schemas.js";

export const scheduleSeatRouter = Router();
scheduleSeatRouter.get(
  "/:id/seats",
  protect,
  validate(idParamsSchema, "params"),
  validate(seatMapQuerySchema, "query"),
  getSeatMap
);

export const seatLockRouter = Router();
seatLockRouter.use(protect);
seatLockRouter.post(
  "/",
  validate(seatLockRequestSchema),
  lockSeats
);
seatLockRouter.get("/current", getCurrentLock);
seatLockRouter.delete("/current", releaseCurrentLock);
