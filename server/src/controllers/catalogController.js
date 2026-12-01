import { Schedule } from "../models/Schedule.js";
import { Station } from "../models/Station.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  buildClasses,
  loadInventory,
  loadSchedule,
  resolveJourney
} from "../services/scheduleService.js";
import { findStopIndex } from "../utils/seat.js";

export const listStations = asyncHandler(async (req, res) => {
  const stations = await Station.find().sort({ name: 1 }).lean();

  res.json({
    success: true,
    data: { stations }
  });
});

export const searchTrains = asyncHandler(async (req, res) => {
  const { from, to, date } = req.validatedQuery;
  const schedules = await Schedule.find({ date, status: "active" })
    .populate("train")
    .populate({
      path: "route",
      populate: { path: "stops.station", select: "name code city" }
    })
    .sort({ createdAt: 1 });

  const usable = schedules.filter(
    (schedule) =>
      schedule.train?.isActive &&
      schedule.route?.isActive &&
      findStopIndex(schedule.route, from) !== -1 &&
      findStopIndex(schedule.route, to) !== -1
  );

  const inventory = await loadInventory(usable.map((schedule) => schedule._id));
  const results = [];

  for (const schedule of usable) {
    let journey;

    try {
      journey = resolveJourney(schedule.route, from, to);
    } catch {
      continue;
    }

    if (journey.fromIndex >= journey.toIndex) {
      continue;
    }

    const classes = buildClasses(schedule, journey, inventory);
    const availableSeats = classes.reduce(
      (total, item) => total + item.availableSeats,
      0
    );

    results.push({
      scheduleId: schedule._id,
      date: schedule.date,
      train: {
        id: schedule.train._id,
        name: schedule.train.name,
        number: schedule.train.number,
        type: schedule.train.type
      },
      route: {
        id: schedule.route._id,
        name: schedule.route.name
      },
      from: {
        id: journey.fromStop.station._id,
        name: journey.fromStop.station.name,
        code: journey.fromStop.station.code,
        city: journey.fromStop.station.city
      },
      to: {
        id: journey.toStop.station._id,
        name: journey.toStop.station.name,
        code: journey.toStop.station.code,
        city: journey.toStop.station.city
      },
      departureTime: journey.departureTime,
      arrivalTime: journey.arrivalTime,
      duration: journey.duration,
      distanceKm: journey.distanceKm,
      classes,
      availableSeats
    });
  }

  results.sort((first, second) =>
    first.departureTime.localeCompare(second.departureTime)
  );

  res.json({
    success: true,
    data: { date, from, to, trains: results }
  });
});

export const getSchedule = asyncHandler(async (req, res) => {
  const schedule = await loadSchedule(req.params.id);

  if (schedule.status !== "active") {
    throw new AppError("This schedule is no longer available", 404);
  }

  const journey = resolveJourney(
    schedule.route,
    req.validatedQuery.from,
    req.validatedQuery.to
  );
  const inventory = await loadInventory(schedule._id);
  const classes = buildClasses(schedule, journey, inventory, true);

  res.json({
    success: true,
    data: {
      schedule: {
        id: schedule._id,
        date: schedule.date,
        status: schedule.status,
        train: {
          id: schedule.train._id,
          name: schedule.train.name,
          number: schedule.train.number,
          type: schedule.train.type
        },
        route: {
          id: schedule.route._id,
          name: schedule.route.name,
          stops: schedule.route.stops.map((stop) => ({
            id: stop.station._id,
            name: stop.station.name,
            code: stop.station.code,
            city: stop.station.city,
            arrivalTime: stop.arrivalTime,
            departureTime: stop.departureTime,
            distanceKm: stop.distanceKm
          }))
        }
      },
      from: {
        id: journey.fromStop.station._id,
        name: journey.fromStop.station.name,
        code: journey.fromStop.station.code,
        city: journey.fromStop.station.city,
        departureTime: journey.departureTime
      },
      to: {
        id: journey.toStop.station._id,
        name: journey.toStop.station.name,
        code: journey.toStop.station.code,
        city: journey.toStop.station.city,
        arrivalTime: journey.arrivalTime
      },
      duration: journey.duration,
      distanceKm: journey.distanceKm,
      classes
    }
  });
});
