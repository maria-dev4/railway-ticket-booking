import mongoose from "mongoose";
import { Booking } from "../models/Booking.js";
import { SeatLock } from "../models/SeatLock.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { seatAvailability } from "../utils/booking.js";
import { generatePnr, generateTransactionId } from "../utils/pnr.js";
import { calculateFare, generateSeatLabels } from "../utils/seat.js";
import { isDepartureInFuture } from "../utils/time.js";
import {
  loadInventory,
  loadSchedule,
  resolveJourney
} from "../services/scheduleService.js";

function seatSort(first, second) {
  return first.localeCompare(second, undefined, { numeric: true });
}

async function findOwnedLocks(lockGroup, userId) {
  const now = new Date();
  const locks = await SeatLock.find({
    lockGroup,
    user: userId,
    status: "active",
    expiresAt: { $gt: now }
  }).sort({ seat: 1 });

  if (!locks.length) {
    throw new AppError(
      "This seat hold has expired. Please choose your seats again.",
      410
    );
  }

  const first = locks[0];
  const consistent = locks.every(
    (lock) =>
      lock.schedule.toString() === first.schedule.toString() &&
      lock.classCode === first.classCode &&
      lock.fromIndex === first.fromIndex &&
      lock.toIndex === first.toIndex
  );

  if (!consistent) {
    throw new AppError("The seat hold is invalid", 409);
  }

  return locks;
}

async function buildLockResponse(locks) {
  const first = locks[0];
  const schedule = await loadSchedule(first.schedule);
  const journey = resolveJourney(
    schedule.route,
    first.fromStation,
    first.toStation
  );
  const travelClass = schedule.train.classes.find(
    (item) => item.code === first.classCode
  );

  if (!travelClass) {
    throw new AppError("The selected class is no longer available", 409);
  }

  const fare = calculateFare(
    travelClass.baseFare,
    schedule.route,
    journey.fromIndex,
    journey.toIndex
  );
  const seats = locks.map((lock) => lock.seat).sort(seatSort);

  return {
    lockGroup: first.lockGroup,
    expiresAt: first.expiresAt,
    scheduleId: schedule._id,
    date: schedule.date,
    train: {
      id: schedule.train._id,
      name: schedule.train.name,
      number: schedule.train.number,
      type: schedule.train.type
    },
    routeName: schedule.route.name,
    from: {
      id: first.fromStation,
      name: journey.fromStop.station.name,
      code: journey.fromStop.station.code
    },
    to: {
      id: first.toStation,
      name: journey.toStop.station.name,
      code: journey.toStop.station.code
    },
    departureTime: journey.departureTime,
    arrivalTime: journey.arrivalTime,
    duration: journey.duration,
    class: {
      code: travelClass.code,
      name: travelClass.name,
      coach: travelClass.coach
    },
    seats,
    farePerSeat: fare,
    totalFare: fare * seats.length
  };
}

export const createLock = asyncHandler(async (req, res) => {
  const { scheduleId, classCode, fromStationId, toStationId, seats } = req.body;

  await SeatLock.deleteMany({ expiresAt: { $lte: new Date() } });

  const schedule = await loadSchedule(scheduleId);

  if (schedule.status !== "active" || !schedule.train.isActive) {
    throw new AppError("This train is not open for booking", 409);
  }

  const journey = resolveJourney(schedule.route, fromStationId, toStationId);

  if (!isDepartureInFuture(schedule.date, journey.departureTime)) {
    throw new AppError("This train has already departed", 409);
  }

  const travelClass = schedule.train.classes.find(
    (item) => item.code === classCode
  );

  if (!travelClass) {
    throw new AppError("That travel class does not exist on this train", 404);
  }

  const validSeats = new Set(generateSeatLabels(travelClass));
  const invalidSeats = seats.filter((seat) => !validSeats.has(seat));

  if (invalidSeats.length) {
    throw new AppError("One or more selected seats are invalid", 422);
  }

  const inventory = await loadInventory(schedule._id);
  const currentSeats = seatAvailability(
    travelClass,
    schedule._id,
    journey.fromIndex,
    journey.toIndex,
    inventory.bookings,
    inventory.locks
  );
  const statusBySeat = new Map(
    currentSeats.map((seat) => [seat.number, seat.status])
  );
  const unavailableSeats = seats.filter(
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
  const minutes = Number(process.env.SEAT_LOCK_MINUTES) || 10;
  const expiresAt = new Date(Date.now() + minutes * 60 * 1000);

  const docs = seats.map((seat) => ({
    lockGroup,
    user: req.user._id,
    schedule: schedule._id,
    train: schedule.train._id,
    classCode,
    seat,
    fromStation: fromStationId,
    toStation: toStationId,
    fromIndex: journey.fromIndex,
    toIndex: journey.toIndex,
    expiresAt
  }));

  try {
    await SeatLock.insertMany(docs, { ordered: true });
  } catch (error) {
    await SeatLock.deleteMany({ lockGroup });
    if (error.code === 11000) {
      throw new AppError(
        "Another passenger just selected one of these seats. Please choose again.",
        409
      );
    }
    throw error;
  }

  const locks = await findOwnedLocks(lockGroup, req.user._id);
  const data = await buildLockResponse(locks);

  res.status(201).json({ success: true, data });
});

export const getLock = asyncHandler(async (req, res) => {
  const locks = await findOwnedLocks(req.params.lockGroup, req.user._id);
  const data = await buildLockResponse(locks);

  res.json({ success: true, data });
});

export const confirmBooking = asyncHandler(async (req, res) => {
  const { lockGroup, contactPhone, paymentMethod, passengers } = req.body;
  const locks = await findOwnedLocks(lockGroup, req.user._id);
  const first = locks[0];

  if (locks.length !== passengers.length) {
    throw new AppError(
      "Passenger details must match the number of held seats",
      422
    );
  }

  const heldSeats = locks.map((lock) => lock.seat).sort(seatSort);
  const passengerSeats = passengers
    .map((passenger) => passenger.seat)
    .sort(seatSort);

  if (heldSeats.join("|") !== passengerSeats.join("|")) {
    throw new AppError("Passenger seats do not match the held seats", 422);
  }

  const schedule = await loadSchedule(first.schedule);

  if (schedule.status !== "active" || !schedule.train.isActive) {
    throw new AppError("This train is not open for booking", 409);
  }

  const journey = resolveJourney(
    schedule.route,
    first.fromStation,
    first.toStation
  );

  if (!isDepartureInFuture(schedule.date, journey.departureTime)) {
    throw new AppError("This train has already departed", 409);
  }

  const travelClass = schedule.train.classes.find(
    (item) => item.code === first.classCode
  );

  if (!travelClass) {
    throw new AppError("The selected class is no longer available", 409);
  }

  const conflictingBookings = await Booking.find({
    schedule: schedule._id,
    classCode: first.classCode,
    status: "confirmed",
    fromIndex: { $lt: journey.toIndex },
    toIndex: { $gt: journey.fromIndex },
    seats: { $in: heldSeats }
  }).lean();

  const conflictingSeat = conflictingBookings.flatMap((booking) => booking.seats);

  if (conflictingSeat.length) {
    throw new AppError(
      "One of these seats was just booked by another passenger",
      409
    );
  }

  const claim = await SeatLock.updateMany(
    {
      _id: { $in: locks.map((lock) => lock._id) },
      status: "active",
      expiresAt: { $gt: new Date() }
    },
    { $set: { status: "processing" } }
  );

  if (claim.modifiedCount !== locks.length) {
    throw new AppError("This seat hold is being processed or has expired", 409);
  }

  const farePerSeat = calculateFare(
    travelClass.baseFare,
    schedule.route,
    journey.fromIndex,
    journey.toIndex
  );

  let booking;

  try {
    let pnr = generatePnr();

    while (await Booking.exists({ pnr })) {
      pnr = generatePnr();
    }

    booking = await Booking.create({
      pnr,
      user: req.user._id,
      schedule: schedule._id,
      train: schedule.train._id,
      trainName: schedule.train.name,
      trainNumber: schedule.train.number,
      routeName: schedule.route.name,
      fromStation: first.fromStation,
      toStation: first.toStation,
      fromStationName: journey.fromStop.station.name,
      toStationName: journey.toStop.station.name,
      fromStationCode: journey.fromStop.station.code,
      toStationCode: journey.toStop.station.code,
      fromIndex: journey.fromIndex,
      toIndex: journey.toIndex,
      date: schedule.date,
      departureTime: journey.departureTime,
      arrivalTime: journey.arrivalTime,
      classCode: travelClass.code,
      className: travelClass.name,
      seats: heldSeats,
      passengers: passengers.sort((a, b) => seatSort(a.seat, b.seat)),
      contactPhone,
      farePerSeat,
      totalFare: farePerSeat * heldSeats.length,
      payment: {
        method: paymentMethod,
        transactionId: generateTransactionId(),
        status: "paid"
      },
      status: "confirmed"
    });
  } catch (error) {
    await SeatLock.updateMany(
      { _id: { $in: locks.map((lock) => lock._id) } },
      { $set: { status: "active" } }
    );
    throw error;
  }

  await SeatLock.deleteMany({
    _id: { $in: locks.map((lock) => lock._id) }
  });

  res.status(201).json({
    success: true,
    data: { booking }
  });
});

export const myBookings = asyncHandler(async (req, res) => {
  const query = { user: req.user._id };

  if (req.validatedQuery.status !== "all") {
    query.status = req.validatedQuery.status;
  }

  const bookings = await Booking.find(query).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    data: { bookings }
  });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(
    "user",
    "name email"
  );

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  const isOwner = booking.user?._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new AppError("You do not have access to this booking", 403);
  }

  res.json({ success: true, data: { booking } });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new AppError("You do not have access to this booking", 403);
  }

  if (booking.status === "cancelled") {
    throw new AppError("This booking has already been cancelled", 409);
  }

  if (!isDepartureInFuture(booking.date, booking.departureTime)) {
    throw new AppError("Tickets cannot be cancelled after departure", 409);
  }

  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  booking.payment.status = "refunded";
  await booking.save();

  res.json({
    success: true,
    data: { booking }
  });
});
