import { z } from "zod";
import { isValidDateString } from "../utils/time.js";

const objectId = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid identifier");

const dateString = z
  .string()
  .trim()
  .refine(isValidDateString, "Use a valid date in YYYY-MM-DD format");

const timeString = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time");

const phone = z
  .string()
  .trim()
  .regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Use a valid Bangladeshi mobile number");

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/\d/, "Password must include a number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required")
});

export const stationSchema = z.object({
  name: z.string().trim().min(2, "Station name is too short").max(80),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{2,8}$/, "Use 2 to 8 letters or numbers")
    .transform((value) => value.toUpperCase()),
  city: z.string().trim().min(2, "City is too short").max(60)
});

const travelClassSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Class code is too short")
    .max(8)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2, "Class name is required").max(40),
  baseFare: z.coerce.number().min(20, "Fare is too low").max(100000),
  seatCount: z.coerce
    .number()
    .int("Seat count must be a whole number")
    .min(4)
    .max(120),
  coach: z
    .string()
    .trim()
    .min(1, "Coach is required")
    .max(4)
    .transform((value) => value.toUpperCase())
});

export const trainSchema = z
  .object({
    name: z.string().trim().min(2, "Train name is too short").max(80),
    number: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,10}$/, "Use a valid train number")
      .transform((value) => value.toUpperCase()),
    type: z.enum(["Intercity", "Express", "Mail", "Commuter"]),
    classes: z.array(travelClassSchema).min(1).max(6),
    isActive: z.boolean().optional()
  })
  .superRefine((value, context) => {
    const codes = new Set();
    const coaches = new Set();

    value.classes.forEach((item, index) => {
      if (codes.has(item.code)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["classes", index, "code"],
          message: "Class codes must be unique"
        });
      }
      if (coaches.has(item.coach)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["classes", index, "coach"],
          message: "Coach codes must be unique"
        });
      }
      codes.add(item.code);
      coaches.add(item.coach);
    });
  });

const routeStopSchema = z.object({
  station: objectId,
  arrivalTime: timeString,
  departureTime: timeString,
  distanceKm: z.coerce.number().min(0).max(5000)
});

export const routeSchema = z
  .object({
    name: z.string().trim().min(2, "Route name is too short").max(100),
    train: objectId,
    stops: z.array(routeStopSchema).min(2).max(20),
    isActive: z.boolean().optional()
  })
  .superRefine((value, context) => {
    const stations = new Set();

    value.stops.forEach((stop, index) => {
      if (stations.has(stop.station)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stops", index, "station"],
          message: "A station can only appear once on a route"
        });
      }
      stations.add(stop.station);

      if (index === 0 && stop.distanceKm !== 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stops", index, "distanceKm"],
          message: "The first stop must start at 0 km"
        });
      }

      if (index > 0 && stop.distanceKm <= value.stops[index - 1].distanceKm) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stops", index, "distanceKm"],
          message: "Distances must increase along the route"
        });
      }
    });
  });

export const scheduleSchema = z.object({
  route: objectId,
  date: dateString,
  status: z.enum(["active", "cancelled"]).optional()
});

export const scheduleUpdateSchema = z.object({
  route: objectId.optional(),
  date: dateString.optional(),
  status: z.enum(["active", "cancelled"]).optional()
});

export const searchSchema = z
  .object({
    from: objectId,
    to: objectId,
    date: dateString
  })
  .refine((value) => value.from !== value.to, {
    message: "Departure and arrival stations must be different",
    path: ["to"]
  });

export const scheduleParamsSchema = z.object({
  id: objectId
});

export const scheduleAvailabilityQuerySchema = z
  .object({
    from: objectId,
    to: objectId
  })
  .refine((value) => value.from !== value.to, {
    message: "Departure and arrival stations must be different",
    path: ["to"]
  });

export const idParamsSchema = z.object({
  id: objectId
});

const classCode = z
  .string()
  .trim()
  .min(2, "Class code is too short")
  .max(8)
  .transform((value) => value.toUpperCase());

const seatNumber = z
  .string()
  .trim()
  .min(1)
  .max(10)
  .transform((value) => value.toUpperCase());

export const seatMapQuerySchema = z.object({
  classCode
});

export const seatLockRequestSchema = z
  .object({
    scheduleId: objectId,
    classCode,
    seats: z
      .array(seatNumber)
      .min(1, "Select at least one seat")
      .max(6, "You can hold up to six seats")
  })
  .refine((value) => new Set(value.seats).size === value.seats.length, {
    message: "Seat selections must be unique",
    path: ["seats"]
  });

export const lockSchema = z
  .object({
    scheduleId: objectId,
    classCode: z
      .string()
      .trim()
      .min(2)
      .max(8)
      .transform((value) => value.toUpperCase()),
    fromStationId: objectId,
    toStationId: objectId,
    seats: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(10)
          .transform((value) => value.toUpperCase())
      )
      .min(1, "Select at least one seat")
      .max(6, "You can book up to six seats")
  })
  .refine((value) => value.fromStationId !== value.toStationId, {
    message: "Departure and arrival stations must be different",
    path: ["toStationId"]
  })
  .refine((value) => new Set(value.seats).size === value.seats.length, {
    message: "Seat selections must be unique",
    path: ["seats"]
  });

export const confirmBookingSchema = z.object({
  lockGroup: objectId,
  contactPhone: phone,
  paymentMethod: z.enum(["card", "bkash", "nagad"]),
  passengers: z
    .array(
      z.object({
        name: z.string().trim().min(2, "Passenger name is too short").max(60),
        age: z.coerce
          .number()
          .int("Age must be a whole number")
          .min(1)
          .max(120),
        seat: z
          .string()
          .trim()
          .min(1)
          .max(10)
          .transform((value) => value.toUpperCase())
      })
    )
    .min(1)
    .max(6)
    .refine(
      (items) => new Set(items.map((item) => item.seat)).size === items.length,
      { message: "Each passenger needs a unique seat" }
    )
});

export const lockGroupParamsSchema = z.object({
  lockGroup: objectId
});

export const adminBookingQuerySchema = z.object({
  status: z.enum(["confirmed", "cancelled", "all"]).optional().default("all"),
  search: z.string().trim().max(80).optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(5).max(50).optional().default(10)
});

export const bookingQuerySchema = z.object({
  status: z.enum(["confirmed", "cancelled", "all"]).optional().default("all")
});
