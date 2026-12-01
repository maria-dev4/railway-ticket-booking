import { Booking } from "../models/Booking.js";
import { Route } from "../models/Route.js";
import { Schedule } from "../models/Schedule.js";
import { Station } from "../models/Station.js";
import { Train } from "../models/Train.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { todayInDhaka } from "../utils/time.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function ensureStationsExist(stops) {
  const stationIds = stops.map((stop) => stop.station);
  const count = await Station.countDocuments({ _id: { $in: stationIds } });

  if (count !== new Set(stationIds).size) {
    throw new AppError("One or more route stations could not be found", 422);
  }
}

export const stats = asyncHandler(async (req, res) => {
  const today = todayInDhaka();
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);

  const [
    totalBookings,
    confirmedBookings,
    cancelledBookings,
    totalUsers,
    totalTrains,
    totalSchedules,
    todayBookings,
    upcomingSchedules,
    revenueResult,
    recentBookings,
    chartRows
  ] = await Promise.all([
    Booking.countDocuments(),
    Booking.countDocuments({ status: "confirmed" }),
    Booking.countDocuments({ status: "cancelled" }),
    User.countDocuments({ role: "user" }),
    Train.countDocuments(),
    Schedule.countDocuments(),
    Booking.countDocuments({ date: today, status: "confirmed" }),
    Schedule.countDocuments({ date: { $gte: today }, status: "active" }),
    Booking.aggregate([
      { $match: { status: "confirmed" } },
      { $group: { _id: null, total: { $sum: "$fare.total" } } }
    ]),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("user", "name email")
      .lean(),
    Booking.aggregate([
      {
        $match: {
          status: "confirmed",
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Dhaka"
            }
          },
          bookings: { $sum: 1 },
          revenue: { $sum: "$fare.total" }
        }
      }
    ])
  ]);

  const chartMap = new Map(chartRows.map((row) => [row._id, row]));
  const chart = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(day);
    chart.push({
      date: key,
      bookings: chartMap.get(key)?.bookings || 0,
      revenue: chartMap.get(key)?.revenue || 0
    });
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        totalUsers,
        totalTrains,
        totalSchedules,
        todayBookings,
        upcomingSchedules,
        totalRevenue: revenueResult[0]?.total || 0
      },
      chart,
      recentBookings
    }
  });
});

export const listTrains = asyncHandler(async (req, res) => {
  const trains = await Train.find().sort({ name: 1 }).lean();
  res.json({ success: true, data: { trains } });
});

export const createTrain = asyncHandler(async (req, res) => {
  const train = await Train.create(req.body);
  res.status(201).json({ success: true, data: { train } });
});

export const updateTrain = asyncHandler(async (req, res) => {
  const train = await Train.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  if (!train) {
    throw new AppError("Train not found", 404);
  }

  res.json({ success: true, data: { train } });
});

export const deleteTrain = asyncHandler(async (req, res) => {
  const train = await Train.findById(req.params.id);

  if (!train) {
    throw new AppError("Train not found", 404);
  }

  if (await Route.exists({ train: train._id })) {
    throw new AppError(
      "This train has routes attached. Remove those routes first.",
      409
    );
  }

  await train.deleteOne();
  res.json({ success: true, data: { message: "Train deleted" } });
});

export const listStations = asyncHandler(async (req, res) => {
  const stations = await Station.find().sort({ name: 1 }).lean();
  res.json({ success: true, data: { stations } });
});

export const createStation = asyncHandler(async (req, res) => {
  const station = await Station.create(req.body);
  res.status(201).json({ success: true, data: { station } });
});

export const updateStation = asyncHandler(async (req, res) => {
  const station = await Station.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  if (!station) {
    throw new AppError("Station not found", 404);
  }

  res.json({ success: true, data: { station } });
});

export const deleteStation = asyncHandler(async (req, res) => {
  const station = await Station.findById(req.params.id);

  if (!station) {
    throw new AppError("Station not found", 404);
  }

  if (await Route.exists({ "stops.station": station._id })) {
    throw new AppError(
      "This station is used by a route. Remove it from the route first.",
      409
    );
  }

  await station.deleteOne();
  res.json({ success: true, data: { message: "Station deleted" } });
});

export const listRoutes = asyncHandler(async (req, res) => {
  const routes = await Route.find()
    .populate("train", "name number type")
    .populate("stops.station", "name code city")
    .sort({ name: 1 })
    .lean();

  res.json({ success: true, data: { routes } });
});

export const createRoute = asyncHandler(async (req, res) => {
  const train = await Train.findById(req.body.train);

  if (!train) {
    throw new AppError("Train not found", 404);
  }

  await ensureStationsExist(req.body.stops);
  const route = await Route.create(req.body);
  const populated = await Route.findById(route._id)
    .populate("train", "name number type")
    .populate("stops.station", "name code city")
    .lean();

  res.status(201).json({ success: true, data: { route: populated } });
});

export const updateRoute = asyncHandler(async (req, res) => {
  const train = await Train.findById(req.body.train);

  if (!train) {
    throw new AppError("Train not found", 404);
  }

  await ensureStationsExist(req.body.stops);
  const route = await Route.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  })
    .populate("train", "name number type")
    .populate("stops.station", "name code city");

  if (!route) {
    throw new AppError("Route not found", 404);
  }

  await Schedule.updateMany({ route: route._id }, { train: route.train._id });

  res.json({ success: true, data: { route } });
});

export const deleteRoute = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.params.id);

  if (!route) {
    throw new AppError("Route not found", 404);
  }

  if (await Schedule.exists({ route: route._id })) {
    throw new AppError(
      "This route has schedules attached. Remove those schedules first.",
      409
    );
  }

  await route.deleteOne();
  res.json({ success: true, data: { message: "Route deleted" } });
});

export const listSchedules = asyncHandler(async (req, res) => {
  const schedules = await Schedule.find()
    .populate("train", "name number type")
    .populate({
      path: "route",
      select: "name isActive",
      populate: { path: "stops.station", select: "name code" }
    })
    .sort({ date: 1 })
    .lean();

  res.json({ success: true, data: { schedules } });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const route = await Route.findById(req.body.route).populate("train");

  if (!route || !route.train) {
    throw new AppError("Route not found", 404);
  }

  if (req.body.date < todayInDhaka()) {
    throw new AppError("Schedules cannot be created in the past", 422);
  }

  const schedule = await Schedule.create({
    train: route.train._id,
    route: route._id,
    date: req.body.date,
    status: req.body.status || "active"
  });

  res.status(201).json({ success: true, data: { schedule } });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);

  if (!schedule) {
    throw new AppError("Schedule not found", 404);
  }

  const routeChanged =
    req.body.route && req.body.route.toString() !== schedule.route.toString();
  const dateChanged = req.body.date && req.body.date !== schedule.date;

  if (await Booking.exists({ schedule: schedule._id })) {
    if (routeChanged || dateChanged) {
      throw new AppError(
        "This schedule has bookings. Only its operating status can be changed.",
        409
      );
    }
  }

  if (req.body.date && req.body.date < todayInDhaka()) {
    throw new AppError("Schedules cannot be moved into the past", 422);
  }

  if (req.body.route) {
    const route = await Route.findById(req.body.route).populate("train");

    if (!route || !route.train) {
      throw new AppError("Route not found", 404);
    }

    schedule.route = route._id;
    schedule.train = route.train._id;
  }

  if (req.body.date) {
    schedule.date = req.body.date;
  }

  if (req.body.status) {
    schedule.status = req.body.status;
  }

  await schedule.save();
  res.json({ success: true, data: { schedule } });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);

  if (!schedule) {
    throw new AppError("Schedule not found", 404);
  }

  if (await Booking.exists({ schedule: schedule._id })) {
    throw new AppError(
      "This schedule has bookings attached and cannot be deleted.",
      409
    );
  }

  await schedule.deleteOne();
  res.json({ success: true, data: { message: "Schedule deleted" } });
});

export const listBookings = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.validatedQuery;
  const query = {};

  if (status !== "all") {
    query.status = status;
  }

  if (search) {
    const matcher = new RegExp(escapeRegex(search), "i");
    query.$or = [
      { pnr: matcher },
      { trainName: matcher },
      { trainNumber: matcher },
      { fromStationName: matcher },
      { toStationName: matcher }
    ];
  }

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email")
      .lean(),
    Booking.countDocuments(query)
  ]);

  res.json({
    success: true,
    data: {
      bookings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit))
      }
    }
  });
});

export const adminCancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.status === "cancelled") {
    throw new AppError("This booking has already been cancelled", 409);
  }

  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  booking.payment.status = "refunded";
  await booking.save();

  res.json({ success: true, data: { booking } });
});
