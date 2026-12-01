import { Booking } from "../models/Booking.js";
import { SeatLock } from "../models/SeatLock.js";
import { generateSeatLabels, isIntervalOverlap } from "./seat.js";

export function seatAvailability(
  trainClass,
  scheduleId,
  fromIndex,
  toIndex,
  bookings,
  locks,
  now = new Date()
) {
  const bookedSeats = new Set();
  const lockedSeats = new Set();

  for (const booking of bookings) {
    if (
      booking.schedule.toString() === scheduleId.toString() &&
      booking.classCode === trainClass.code &&
      isIntervalOverlap(fromIndex, toIndex, booking.fromIndex, booking.toIndex)
    ) {
      booking.seats.forEach((seat) => bookedSeats.add(seat));
    }
  }

  for (const lock of locks) {
    if (
      lock.classCode === trainClass.code &&
      lock.expiresAt > now &&
      lock.schedule.toString() === scheduleId.toString()
    ) {
      lockedSeats.add(lock.seat);
    }
  }

  return generateSeatLabels(trainClass).map((number) => {
    let status = "available";

    if (bookedSeats.has(number)) {
      status = "booked";
    } else if (lockedSeats.has(number)) {
      status = "locked";
    }

    return { number, status };
  });
}

export async function getScheduleInventory(scheduleId) {
  const [bookings, locks] = await Promise.all([
    Booking.find({ schedule: scheduleId, status: "confirmed" }).lean(),
    SeatLock.find({
      schedule: scheduleId,
      status: { $in: ["active", "processing"] },
      expiresAt: { $gt: new Date() }
    }).lean()
  ]);

  return { bookings, locks };
}
