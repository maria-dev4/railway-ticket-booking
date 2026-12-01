import mongoose from "mongoose";
import { env } from "../config/env.js";
import { Booking } from "../models/Booking.js";
import { SeatLock } from "../models/SeatLock.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { seatAvailability } from "../utils/booking.js";
import { generateSeatLabels } from "../utils/seat.js";
import { isDepartureInFuture } from "../utils/time.js";
import { loadInventory, loadSchedule } from "../services/scheduleService.js";

const MAX_SEATS = 6;

function sortSeats(first, second) {
  return first.localeCompare(second, undefined, { numeric: true });
}

function classSummary(travelClass) {
  return {
    code: travelClass.code,
    name: travelClass.name,
    coach: travelClass.coach,
    seatCount: travelClass.seatCount,
    baseFare: travelClass.baseFare
  };
}

function scheduleSummary(schedule) {
  const firstStop = schedule.route.stops[0];
  const lastStop = schedule.route.stops.at(-1);

  return {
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
      from: {
        id: firstStop.station._id,
        name: firstStop.station.name,
        code: firstStop.station.code
      },
      to: {
        id: lastStop.station._id,
        name: lastStop.station.name,
        code: lastStop.station.code
      },
      departureTime: firstStop.departureTime,
      arrivalTime: lastStop.arrivalTime
    }
  };
}

async function clearExpiredLocks() {
  await SeatLock.deleteMany({ expiresAt: { $lte: new Date() } });
}

function findTravelClass(schedule, classCode) {
  const travelClass = schedule.train.classes.find(
    (item) => item.code === classCode
  );

  if (!travelClass) {
    throw new AppError("That travel class does not exist on this train", 404);
  }

  return travelClass;
}

async function lockSummary(locks, existingSchedule = null) {
  const first = locks[0];
  const schedule = existingSchedule || (await loadSchedule(first.schedule));
  const travelClass = findTravelClass(schedule, first.classCode);

  return {
    lockGroup: first.lockGroup,
    expiresAt: first.expiresAt,
    schedule: scheduleSummary(schedule),
    class: classSummary(travelClass),
    seats: locks.map((lock) => lock.seat).sort(sortSeats),
    seatCount: locks.length,
    maxSeats: MAX_SEATS
  };
}

async function activeLocksForUser(userId, now = new Date()) {
  return SeatLock.find({
    user: userId,
    status: "active",
    expiresAt: { $gt: now }
  }).sort({ createdAt: 1, seat: 1 });
}

export const getSeatMap = asyncHandler(async (req, res) => {
  await clearExpiredLocks();

  const schedule = await loadSchedule(req.params.id);

  if (
    schedule.status !== "active" ||
    !schedule.route.isActive ||
    !schedule.train.isActive
  ) {
    throw new AppError("This schedule is not available", 404);
  }

  const travelClass = findTravelClass(schedule, req.validatedQuery.classCode);
  const inventory = await loadInventory(schedule._id);
  const seats = seatAvailability(
    travelClass,
    schedule._id,
    inventory.bookings,
    inventory.locks
  );
  const counts = seats.reduce(
    (result, seat) => {
      result.total += 1;
      result[seat.status] += 1;
      return result;
    },
    { total: 0, available: 0, locked: 0, booked: 0 }
  );
  const ownLocks = await SeatLock.find({
    user: req.user._id,
    schedule: schedule._id,
    classCode: travelClass.code,
    status: "active",
    expiresAt: { $gt: new Date() }
  }).sort({ seat: 1 });
  const lock = ownLocks.length
    ? await lockSummary(ownLocks, schedule)
    : null;

  res.json({
    success: true,
    data: {
      schedule: scheduleSummary(schedule),
      class: classSummary(travelClass),
      seats,
      counts,
      maxSeats: MAX_SEATS,
      lock
    }
  });
});

export const lockSeats = asyncHandler(async (req, res) => {
  await clearExpiredLocks();

  const { scheduleId, classCode, seats: requestedSeats } = req.body;
  const now = new Date();
  const schedule = await loadSchedule(scheduleId);

  if (
    schedule.status !== "active" ||
    !schedule.route.isActive ||
    !schedule.train.isActive
  ) {
    throw new AppError("This train is not open for booking", 409);
  }

  const firstStop = schedule.route.stops[0];

  if (!isDepartureInFuture(schedule.date, firstStop.departureTime)) {
    throw new AppError("This train has already departed", 409);
  }

  const travelClass = findTravelClass(schedule, classCode);
  const validSeats = new Set(generateSeatLabels(travelClass));
  const invalidSeats = requestedSeats.filter((seat) => !validSeats.has(seat));

  if (invalidSeats.length) {
    throw new AppError("One or more selected seats are invalid", 422, {
      seats: invalidSeats
    });
  }

  const existingLocks = await activeLocksForUser(req.user._id, now);

  if (existingLocks.length) {
    throw new AppError(
      "You already have seats on hold. Release them before holding different seats.",
      409,
      {
        lockGroup: existingLocks[0].lockGroup,
        expiresAt: existingLocks[0].expiresAt
      }
    );
  }

  const inventory = await loadInventory(schedule._id);
  const currentSeats = seatAvailability(
    travelClass,
    schedule._id,
    inventory.bookings,
    inventory.locks,
    now
  );
  const statusBySeat = new Map(
    currentSeats.map((seat) => [seat.number, seat.status])
  );
  const unavailableSeats = requestedSeats.filter(
    (seat) => statusBySeat.get(seat) !== "available"
  );

  if (unavailableSeats.length) {
    throw new AppError(
      `${unavailableSeats.join(", ")} ${
        unavailableSeats.length === 1 ? "is" : "are"
      } no longer available`,
      409,
      { seats: unavailableSeats }
    );
  }

  const lockGroup = new mongoose.Types.ObjectId();
  const expiresAt = new Date(
    now.getTime() + env.SEAT_LOCK_MINUTES * 60 * 1000
  );
  const docs = requestedSeats.map((seat) => ({
    lockGroup,
    user: req.user._id,
    schedule: schedule._id,
    train: schedule.train._id,
    classCode: travelClass.code,
    seat,
    status: "active",
    expiresAt
  }));

  try {
    await SeatLock.insertMany(docs, { ordered: true });
  } catch (error) {
    await SeatLock.deleteMany({ lockGroup });

    if (error.code === 11000) {
      const activeSeats = await SeatLock.find({
        schedule: schedule._id,
        classCode: travelClass.code,
        seat: { $in: requestedSeats },
        status: { $in: ["active", "processing"] },
        expiresAt: { $gt: now }
      })
        .select("seat")
        .lean();
      const bookedSeats = await Booking.find({
        schedule: schedule._id,
        classCode: travelClass.code,
        status: "confirmed",
        seats: { $in: requestedSeats }
      })
        .select("seats")
        .lean();
      const conflicts = [
        ...new Set([
          ...activeSeats.map((item) => item.seat),
          ...bookedSeats.flatMap((item) => item.seats)
        ])
      ].sort(sortSeats);

      throw new AppError(
        `${conflicts.join(", ") || "One or more selected seats"} ${
          conflicts.length === 1 ? "is" : "are"
        } already locked or booked`,
        409,
        { seats: conflicts.length ? conflicts : requestedSeats }
      );
    }

    throw error;
  }

  const locks = await SeatLock.find({
    lockGroup,
    user: req.user._id,
    status: "active",
    expiresAt: { $gt: new Date() }
  }).sort({ seat: 1 });

  res.status(201).json({
    success: true,
    data: { lock: await lockSummary(locks, schedule) }
  });
});

export const getCurrentLock = asyncHandler(async (req, res) => {
  await clearExpiredLocks();

  const locks = await activeLocksForUser(req.user._id);

  if (!locks.length) {
    return res.json({ success: true, data: { lock: null } });
  }

  const lockGroup = locks[0].lockGroup;
  const groupLocks = locks.filter(
    (lock) => lock.lockGroup.toString() === lockGroup.toString()
  );

  res.json({
    success: true,
    data: { lock: await lockSummary(groupLocks) }
  });
});

export const releaseCurrentLock = asyncHandler(async (req, res) => {
  await clearExpiredLocks();

  const locks = await activeLocksForUser(req.user._id);

  if (!locks.length) {
    throw new AppError("You do not have an active seat lock", 404);
  }

  const lockGroup = locks[0].lockGroup;

  await SeatLock.deleteMany({
    _id: { $in: locks.map((lock) => lock._id) }
  });

  res.json({
    success: true,
    data: {
      released: locks.length,
      lockGroup
    }
  });
});
