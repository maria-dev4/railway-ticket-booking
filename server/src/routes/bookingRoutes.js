import { Router } from "express";
import {
  cancelBooking,
  confirmBooking,
  getBookingByPnr,
  myBookings
} from "../controllers/bookingController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  bookingQuerySchema,
  confirmBookingSchema,
  idParamsSchema,
  pnrParamsSchema
} from "../validation/schemas.js";

const router = Router();

router.use(protect);
router.post("/confirm", validate(confirmBookingSchema), confirmBooking);
router.get("/my", validate(bookingQuerySchema, "query"), myBookings);
router.get(
  "/pnr/:pnr",
  validate(pnrParamsSchema, "params"),
  getBookingByPnr
);
router.post("/:id/cancel", validate(idParamsSchema, "params"), cancelBooking);

export default router;
