import { Booking } from "../models/Booking.js";
import { SeatLock } from "../models/SeatLock.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generatePnr, generateTransactionId } from "../utils/pnr.js";
import { calculateFare } from "../utils/seat.js";
import { isDepartureInFuture } from "../utils/time.js";
import { loadSchedule } from "../services/scheduleService.js";

const LOCK_STATUS = {
  active: "active",
  processing: "processing"
};

function seatSort(first, second) {
  return first.localeCompare(second, undefined, { numeric: true });
}

function sameScheduleAndClass(locks, first) {
  return locks.every(
    (lock) =>
      lock.schedule.toString() === first.schedule.toString() &&
      lock.classCode === first.classCode
  );
}

async function findLockGroupForConfirmation(lockGroup, userId) {
  const locks = await SeatLock.find({ lockGroup, user: userId }).sort({
    seat: 1
  });

  if (!locks.length) {
    throw new AppError(
      "This seat hold has expired or is no longer available. Please choose your seats again.",
      410
    );
  }

  const first = locks[0];

  if (!sameScheduleAndClass(locks, first)) {
    throw new AppError("This seat hold is invalid", 409);
  }

  if (locks.some((lock) => lock.status !== LOCK_STATUS.active)) {
    throw new AppError("This seat hold is already being confirmed", 409);
  }

  const now = new Date();

  if (locks.some((lock) => lock.expiresAt.getTime() <= now.getTime())) {
    throw new AppError(
      "This seat hold has expired. Please choose your seats again.",
      410
    );
  }

  return locks;
}

async function claimLocks(locks, userId) {
  const claimed = [];
  const now = new Date();

  try {
    for (const lock of locks) {
      const claimedLock = await SeatLock.findOneAndUpdate(
        {
          _id: lock._id,
          user: userId,
          status: LOCK_STATUS.active,
          expiresAt: { $gt: now }
        },
        { $set: { status: LOCK_STATUS.processing } },
        { new: true }
      );

      if (!claimedLock) {
        throw new AppError(
          "This seat hold is being confirmed or has expired. Please try again.",
          409
        );
      }

      claimed.push(claimedLock);
    }
  } catch (error) {
    await restoreClaimedLocks(claimed);
    throw error;
  }

  return claimed;
}

async function restoreClaimedLocks(claimed) {
  if (!claimed.length) {
    return;
  }

  await SeatLock.updateMany(
    {
      _id: { $in: claimed.map((lock) => lock._id) },
      status: LOCK_STATUS.processing
    },
    { $set: { status: LOCK_STATUS.active } }
  );
}

async function deleteClaimedLocks(claimed) {
  if (!claimed.length) {
    return;
  }

  await SeatLock.deleteMany({
    _id: { $in: claimed.map((lock) => lock._id) }
  });
}

async function createBookingRecord(payload) {
  let lastError = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Booking.create({
        ...payload,
        pnr: generatePnr()
      });
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.pnr) {
        lastError = error;
        continue;
      }

      if (error.code === 11000) {
        throw new AppError(
          "One of these seats was just booked by another passenger",
          409
        );
      }

      throw error;
    }
  }

  throw lastError;
}

export const confirmBooking = asyncHandler(async (req, res) => {
  const { lockGroup, contactPhone, paymentMethod, passengers } = req.body;
  const locks = await findLockGroupForConfirmation(
    lockGroup,
    req.user._id
  );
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

  if (
    schedule.status !== "active" ||
    !schedule.route.isActive ||
    !schedule.train.isActive
  ) {
    throw new AppError("This train is not open for booking", 409);
  }

  const stops = schedule.route.stops;
  const fromStop = stops[0];
  const toStop = stops.at(-1);

  if (!isDepartureInFuture(schedule.date, fromStop.departureTime)) {
    throw new AppError("This train has already departed", 409);
  }

  const travelClass = schedule.train.classes.find(
    (item) => item.code === first.classCode
  );

  if (!travelClass) {
    throw new AppError("The selected class is no longer available", 409);
  }

  const claimed = await claimLocks(locks, req.user._id);
  const existingBooking = await Booking.exists({
    schedule: schedule._id,
    classCode: travelClass.code,
    status: "confirmed",
    seats: { $in: heldSeats }
  });

  if (existingBooking) {
    await deleteClaimedLocks(claimed);
    throw new AppError(
      "One of these seats was just booked by another passenger",
      409
    );
  }

  const farePerSeat = calculateFare(
    travelClass.baseFare,
    schedule.route,
    0,
    stops.length - 1
  );
  const subtotal = farePerSeat * heldSeats.length;
  const serviceCharge = 0;
  const paidAt = new Date();

  let booking;

  try {
    booking = await createBookingRecord({
      user: req.user._id,
      schedule: schedule._id,
      train: schedule.train._id,
      trainName: schedule.train.name,
      trainNumber: schedule.train.number,
      trainType: schedule.train.type,
      routeName: schedule.route.name,
      fromStation: fromStop.station._id,
      toStation: toStop.station._id,
      fromStationName: fromStop.station.name,
      toStationName: toStop.station.name,
      fromStationCode: fromStop.station.code,
      toStationCode: toStop.station.code,
      date: schedule.date,
      departureTime: fromStop.departureTime,
      arrivalTime: toStop.arrivalTime,
      classCode: travelClass.code,
      className: travelClass.name,
      coach: travelClass.coach,
      seats: heldSeats,
      passengers: [...passengers].sort((firstPassenger, secondPassenger) =>
        seatSort(firstPassenger.seat, secondPassenger.seat)
      ),
      contactPhone,
      fare: {
        perSeat: farePerSeat,
        seatCount: heldSeats.length,
        subtotal,
        serviceCharge,
        total: subtotal + serviceCharge,
        currency: "BDT"
      },
      payment: {
        method: paymentMethod,
        transactionId: generateTransactionId(),
        status: "paid",
        paidAt
      },
      status: "confirmed"
    });
  } catch (error) {
    if (error.statusCode === 409) {
      await deleteClaimedLocks(claimed);
    } else {
      await restoreClaimedLocks(claimed);
    }

    throw error;
  }

  await deleteClaimedLocks(claimed);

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
    data: {
      count: bookings.length,
      bookings
    }
  });
});

export const getBookingByPnr = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ pnr: req.params.pnr }).populate(
    "user",
    "name email"
  );

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  const ownerId = booking.user?._id ?? booking.user;
  const isOwner = ownerId?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new AppError("You do not have access to this ticket", 403);
  }

  res.json({
    success: true,
    data: { booking }
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user._id,
    status: "confirmed"
  });

  if (!booking) {
    const existing = await Booking.findById(req.params.id)
      .select("user status")
      .lean();

    if (!existing) {
      throw new AppError("Booking not found", 404);
    }

    if (existing.user.toString() !== req.user._id.toString()) {
      throw new AppError("You do not have access to this booking", 403);
    }

    throw new AppError("This booking has already been cancelled", 409);
  }

  if (!isDepartureInFuture(booking.date, booking.departureTime)) {
    throw new AppError("Tickets cannot be cancelled after departure", 409);
  }

  const cancelledAt = new Date();
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: "confirmed" },
    {
      $set: {
        status: "cancelled",
        cancelledAt,
        "payment.status": "refunded",
        "payment.refundedAt": cancelledAt
      }
    },
    { new: true }
  );

  if (!cancelled) {
    throw new AppError("This booking has already been cancelled", 409);
  }

  res.json({
    success: true,
    data: { booking: cancelled }
  });
});
