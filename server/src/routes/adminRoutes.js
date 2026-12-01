import { Router } from "express";
import {
  createRoute,
  createSchedule,
  createStation,
  createTrain,
  deleteRoute,
  deleteSchedule,
  deleteStation,
  deleteTrain,
  listRoutes,
  listSchedules,
  listStations,
  listTrains,
  updateRoute,
  updateSchedule,
  updateStation,
  updateTrain
} from "../controllers/adminController.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  idParamsSchema,
  routeSchema,
  scheduleSchema,
  scheduleUpdateSchema,
  stationSchema,
  trainSchema
} from "../validation/schemas.js";

const router = Router();

router.use(protect, requireAdmin);

router.get("/trains", listTrains);
router.post("/trains", validate(trainSchema), createTrain);
router.put(
  "/trains/:id",
  validate(idParamsSchema, "params"),
  validate(trainSchema),
  updateTrain
);
router.delete("/trains/:id", validate(idParamsSchema, "params"), deleteTrain);

router.get("/stations", listStations);
router.post("/stations", validate(stationSchema), createStation);
router.put(
  "/stations/:id",
  validate(idParamsSchema, "params"),
  validate(stationSchema),
  updateStation
);
router.delete(
  "/stations/:id",
  validate(idParamsSchema, "params"),
  deleteStation
);

router.get("/routes", listRoutes);
router.post("/routes", validate(routeSchema), createRoute);
router.put(
  "/routes/:id",
  validate(idParamsSchema, "params"),
  validate(routeSchema),
  updateRoute
);
router.delete("/routes/:id", validate(idParamsSchema, "params"), deleteRoute);

router.get("/schedules", listSchedules);
router.post("/schedules", validate(scheduleSchema), createSchedule);
router.put(
  "/schedules/:id",
  validate(idParamsSchema, "params"),
  validate(scheduleUpdateSchema),
  updateSchedule
);
router.delete(
  "/schedules/:id",
  validate(idParamsSchema, "params"),
  deleteSchedule
);

export default router;
