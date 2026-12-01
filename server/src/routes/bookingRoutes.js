import { Router } from "express";
import {
  cancelBooking,
  confirmBooking,
  createLock,
  getBooking,
  getLock,
  myBookings
} from "../controllers/bookingController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  bookingQuerySchema,
  confirmBookingSchema,
  idParamsSchema,
  lockGroupParamsSchema,
  lockSchema
} from "../validation/schemas.js";

const router = Router();

router.use(protect);
router.post("/locks", validate(lockSchema), createLock);
router.get(
  "/locks/:lockGroup",
  validate(lockGroupParamsSchema, "params"),
  getLock
);
router.post("/confirm", validate(confirmBookingSchema), confirmBooking);
router.get("/my", validate(bookingQuerySchema, "query"), myBookings);
router.get("/:id", validate(idParamsSchema, "params"), getBooking);
router.post("/:id/cancel", validate(idParamsSchema, "params"), cancelBooking);

export default router;
