export type UserRole = "user" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Station {
  _id: string;
  name: string;
  code: string;
  city: string;
}

export interface StationRef {
  id: string;
  name: string;
  code: string;
  city?: string;
}

export interface TravelClass {
  code: string;
  name: string;
  coach: string;
  seatCount: number;
  baseFare: number;
}

export interface TrainClassSummary extends TravelClass {
  fare: number;
  availableSeats: number;
}

export interface TrainSummary {
  id: string;
  name: string;
  number: string;
  type: string;
}

export interface TrainSearchResult {
  scheduleId: string;
  date: string;
  train: TrainSummary;
  route: { id: string; name: string };
  from: StationRef;
  to: StationRef;
  departureTime: string;
  arrivalTime: string;
  duration: number;
  distanceKm: number;
  classes: TrainClassSummary[];
  availableSeats: number;
}

export interface SearchResponse {
  date: string;
  from: string;
  to: string;
  trains: TrainSearchResult[];
}

export type SeatStatus = "available" | "locked" | "booked";

export interface Seat {
  number: string;
  status: SeatStatus;
}

export interface ScheduleSummary {
  id: string;
  date: string;
  status: string;
  train: TrainSummary;
  route: {
    id: string;
    name: string;
    from: { id: string; name: string; code: string };
    to: { id: string; name: string; code: string };
    departureTime: string;
    arrivalTime: string;
  };
}

export interface SeatCounts {
  total: number;
  available: number;
  locked: number;
  booked: number;
}

export interface LockSummary {
  lockGroup: string;
  expiresAt: string;
  schedule: ScheduleSummary;
  class: TravelClass;
  seats: string[];
  seatCount: number;
  maxSeats: number;
}

export interface SeatMapResponse {
  schedule: ScheduleSummary;
  class: TravelClass;
  seats: Seat[];
  counts: SeatCounts;
  maxSeats: number;
  lock: LockSummary | null;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface BookingPassenger {
  name: string;
  age: number;
  seat: string;
}

export interface Fare {
  perSeat: number;
  seatCount: number;
  subtotal: number;
  serviceCharge: number;
  total: number;
  currency: string;
}

export interface Payment {
  method: string;
  transactionId: string;
  status: string;
  paidAt: string;
  refundedAt?: string;
}

export interface Booking {
  _id: string;
  pnr: string;
  trainName: string;
  trainNumber: string;
  trainType: string;
  routeName: string;
  fromStationCode: string;
  toStationCode: string;
  fromStationName: string;
  toStationName: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  classCode: string;
  className: string;
  coach: string;
  seats: string[];
  passengers: BookingPassenger[];
  contactPhone: string;
  fare: Fare;
  payment: Payment;
  status: "confirmed" | "cancelled";
  cancelledAt?: string;
  createdAt: string;
}

export interface BookingConfirmResponse {
  booking: Booking;
}

export interface MyBookingsResponse {
  count: number;
  bookings: Booking[];
}

export interface BookingPnrResponse {
  booking: Booking;
}

export interface CancelBookingResponse {
  booking: Booking;
}
