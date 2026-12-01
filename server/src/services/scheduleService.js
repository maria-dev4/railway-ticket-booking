import { Booking } from "../models/Booking.js";
import { Schedule } from "../models/Schedule.js";
import { SeatLock } from "../models/SeatLock.js";
import { AppError } from "../utils/AppError.js";
import { seatAvailability } from "../utils/booking.js";
import { calculateFare, findStopIndex } from "../utils/seat.js";
import { minutesBetween } from "../utils/time.js";

export async function loadSchedule(scheduleId) {
  const schedule = await Schedule.findById(scheduleId)
    .populate("train")
    .populate({
      path: "route",
      populate: { path: "stops.station", select: "name code city" }
    });

  if (!schedule || !schedule.train || !schedule.route) {
    throw new AppError("Schedule not found", 404);
  }

  return schedule;
}

export function resolveJourney(route, fromStationId, toStationId) {
  const fromIndex = findStopIndex(route, fromStationId);
  const toIndex = findStopIndex(route, toStationId);

  if (fromIndex === -1 || toIndex === -1) {
    throw new AppError("This train does not serve the selected stations", 400);
  }

  if (fromIndex >= toIndex) {
    throw new AppError(
      "Arrival station must come after the departure station on this route",
      400
    );
  }

  const fromStop = route.stops[fromIndex];
  const toStop = route.stops[toIndex];

  return {
    fromIndex,
    toIndex,
    fromStop,
    toStop,
    departureTime: fromStop.departureTime,
    arrivalTime: toStop.arrivalTime,
    duration: minutesBetween(fromStop.departureTime, toStop.arrivalTime),
    distanceKm: toStop.distanceKm - fromStop.distanceKm
  };
}

export async function loadInventory(scheduleIds) {
  const ids = Array.isArray(scheduleIds) ? scheduleIds : [scheduleIds];
  const [bookings, locks] = await Promise.all([
    Booking.find({ schedule: { $in: ids }, status: "confirmed" })
      .select("schedule classCode seats fromIndex toIndex")
      .lean(),
    SeatLock.find({
      schedule: { $in: ids },
      status: { $in: ["active", "processing"] },
      expiresAt: { $gt: new Date() }
    })
      .select("schedule classCode seat fromIndex toIndex expiresAt")
      .lean()
  ]);

  return { bookings, locks };
}

export function buildClasses(
  schedule,
  journey,
  inventory,
  includeSeats = false
) {
  const now = new Date();

  return schedule.train.classes.map((travelClass) => {
    const seats = seatAvailability(
      travelClass,
      schedule._id,
      journey.fromIndex,
      journey.toIndex,
      inventory.bookings,
      inventory.locks,
      now
    );

    const availableSeats = seats.filter(
      (seat) => seat.status === "available"
    ).length;

    return {
      code: travelClass.code,
      name: travelClass.name,
      coach: travelClass.coach,
      seatCount: travelClass.seatCount,
      baseFare: travelClass.baseFare,
      fare: calculateFare(
        travelClass.baseFare,
        schedule.route,
        journey.fromIndex,
        journey.toIndex
      ),
      availableSeats,
      seats: includeSeats ? seats : undefined
    };
  });
}
