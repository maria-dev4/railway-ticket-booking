import { Router } from "express";
import { listStations, searchTrains } from "../controllers/catalogController.js";
import { validate } from "../middleware/validate.js";
import { searchSchema } from "../validation/schemas.js";

export const stationRouter = Router();
stationRouter.get("/", listStations);

export const trainRouter = Router();
trainRouter.get("/search", validate(searchSchema, "query"), searchTrains);
