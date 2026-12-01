import { generateSeatLabels } from "./seat.js";

export function seatAvailability(
  trainClass,
  scheduleId,
  bookings,
  locks,
  now = new Date()
) {
  const bookedSeats = new Set();
  const lockedSeats = new Set();

  for (const booking of bookings) {
    if (
      booking.schedule.toString() === scheduleId.toString() &&
      booking.classCode === trainClass.code
    ) {
      booking.seats.forEach((seat) => bookedSeats.add(seat));
    }
  }

  for (const lock of locks) {
    if (
      lock.schedule.toString() === scheduleId.toString() &&
      lock.classCode === trainClass.code &&
      lock.expiresAt > now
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
