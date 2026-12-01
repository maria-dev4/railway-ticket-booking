import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDatabase } from "../config/db.js";
import { Booking } from "../models/Booking.js";
import { Route } from "../models/Route.js";
import { Schedule } from "../models/Schedule.js";
import { SeatLock } from "../models/SeatLock.js";
import { Station } from "../models/Station.js";
import { Train } from "../models/Train.js";
import { User } from "../models/User.js";
import { todayInDhaka } from "../utils/time.js";

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function classes(entries) {
  return entries.map(([code, name, baseFare, seatCount, coach]) => ({
    code,
    name,
    baseFare,
    seatCount,
    coach
  }));
}

async function seed() {
  await connectDatabase();

  await Promise.all([
    Booking.deleteMany({}),
    SeatLock.deleteMany({}),
    Schedule.deleteMany({}),
    Route.deleteMany({}),
    Train.deleteMany({}),
    Station.deleteMany({})
  ]);

  await Promise.all([SeatLock.syncIndexes(), Booking.syncIndexes()]);

  const stationRows = [
    ["Dhaka Kamalapur", "DHKA", "Dhaka"],
    ["Chattogram", "CTG", "Chattogram"],
    ["Cumilla", "CMLA", "Cumilla"],
    ["Feni", "FENI", "Feni"],
    ["Sylhet", "SYL", "Sylhet"],
    ["Srimangal", "SMGL", "Moulvibazar"],
    ["Brahmanbaria", "BMR", "Brahmanbaria"],
    ["Rajshahi", "RJSH", "Rajshahi"],
    ["Bogura", "BGR", "Bogura"],
    ["Khulna", "KLNA", "Khulna"],
    ["Jashore", "JSR", "Jashore"],
    ["Cox's Bazar", "CXB", "Cox's Bazar"],
    ["Rangpur", "RNG", "Rangpur"]
  ];

  const stations = await Station.insertMany(
    stationRows.map(([name, code, city]) => ({ name, code, city }))
  );
  const station = Object.fromEntries(
    stations.map((item) => [item.code, item._id])
  );

  const trains = await Train.insertMany([
    {
      name: "Subarna Express",
      number: "701",
      type: "Intercity",
      classes: classes([
        ["AC_B", "AC Berth", 1250, 32, "A"],
        ["AC_S", "AC Seat", 800, 48, "B"],
        ["SNIGDHA", "Snigdha", 550, 48, "C"],
        ["S_CHAIR", "Shovan Chair", 350, 60, "D"]
      ])
    },
    {
      name: "Mohanagar Provati",
      number: "703",
      type: "Intercity",
      classes: classes([
        ["AC_S", "AC Seat", 780, 48, "A"],
        ["SNIGDHA", "Snigdha", 520, 48, "B"],
        ["S_CHAIR", "Shovan Chair", 330, 72, "C"]
      ])
    },
    {
      name: "Sundarban Express",
      number: "725",
      type: "Intercity",
      classes: classes([
        ["AC_B", "AC Berth", 1180, 24, "A"],
        ["AC_S", "AC Seat", 760, 40, "B"],
        ["SNIGDHA", "Snigdha", 500, 48, "C"],
        ["S_CHAIR", "Shovan Chair", 320, 60, "D"]
      ])
    },
    {
      name: "Sylhet Express",
      number: "735",
      type: "Express",
      classes: classes([
        ["AC_B", "AC Berth", 1120, 24, "A"],
        ["AC_S", "AC Seat", 720, 32, "B"],
        ["SNIGDHA", "Snigdha", 480, 48, "C"],
        ["S_CHAIR", "Shovan Chair", 310, 60, "D"]
      ])
    },
    {
      name: "Cox's Bazar Express",
      number: "781",
      type: "Intercity",
      classes: classes([
        ["AC_B", "AC Berth", 1600, 32, "A"],
        ["AC_S", "AC Seat", 1050, 48, "B"],
        ["SNIGDHA", "Snigdha", 700, 48, "C"],
        ["S_CHAIR", "Shovan Chair", 450, 60, "D"]
      ])
    },
    {
      name: "Padma Express",
      number: "759",
      type: "Intercity",
      classes: classes([
        ["AC_B", "AC Berth", 1150, 24, "A"],
        ["AC_S", "AC Seat", 740, 40, "B"],
        ["SNIGDHA", "Snigdha", 490, 48, "C"],
        ["S_CHAIR", "Shovan Chair", 315, 60, "D"]
      ])
    }
  ]);
  const train = Object.fromEntries(trains.map((item) => [item.number, item]));

  const routes = await Route.insertMany([
    {
      name: "Dhaka to Chattogram via Cumilla",
      train: train["701"]._id,
      stops: [
        ["DHKA", "16:25", "16:30", 0],
        ["CMLA", "18:05", "18:07", 110],
        ["FENI", "19:10", "19:12", 190],
        ["CTG", "20:30", "20:35", 320]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    },
    {
      name: "Dhaka to Chattogram morning service",
      train: train["703"]._id,
      stops: [
        ["DHKA", "07:40", "07:45", 0],
        ["CMLA", "09:20", "09:23", 110],
        ["FENI", "10:30", "10:32", 190],
        ["CTG", "11:50", "11:55", 320]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    },
    {
      name: "Dhaka to Rajshahi via Bogura",
      train: train["725"]._id,
      stops: [
        ["DHKA", "08:15", "08:20", 0],
        ["BGR", "12:10", "12:15", 190],
        ["RJSH", "15:30", "15:35", 320]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    },
    {
      name: "Dhaka to Sylhet overnight",
      train: train["735"]._id,
      stops: [
        ["DHKA", "21:25", "21:30", 0],
        ["CMLA", "23:15", "23:18", 110],
        ["BMR", "00:20", "00:23", 160],
        ["SMGL", "02:05", "02:08", 250],
        ["SYL", "03:45", "03:50", 310]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    },
    {
      name: "Dhaka to Cox's Bazar",
      train: train["781"]._id,
      stops: [
        ["DHKA", "06:25", "06:30", 0],
        ["CMLA", "08:20", "08:23", 110],
        ["CTG", "10:50", "10:55", 320],
        ["CXB", "14:20", "14:25", 470]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    },
    {
      name: "Dhaka to Khulna via Jashore",
      train: train["759"]._id,
      stops: [
        ["DHKA", "22:10", "22:15", 0],
        ["JSR", "03:15", "03:20", 260],
        ["KLNA", "04:45", "04:50", 320]
      ].map(([code, arrivalTime, departureTime, distanceKm]) => ({
        station: station[code],
        arrivalTime,
        departureTime,
        distanceKm
      }))
    }
  ]);

  const baseDate = todayInDhaka();
  const schedules = [];

  for (const route of routes) {
    for (let offset = 0; offset < 10; offset += 1) {
      schedules.push({
        train: route.train,
        route: route._id,
        date: addDays(baseDate, offset),
        status: "active"
      });
    }
  }

  const createdSchedules = await Schedule.insertMany(schedules);
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existingAdmin = await User.findOne({ email });

  if (existingAdmin) {
    existingAdmin.name = env.ADMIN_NAME;
    existingAdmin.password = env.ADMIN_PASSWORD;
    existingAdmin.role = "admin";
    await existingAdmin.save();
  } else {
    await User.create({
      name: env.ADMIN_NAME,
      email,
      password: env.ADMIN_PASSWORD,
      role: "admin"
    });
  }

  console.log("Seed complete");
  console.log(`Stations: ${stations.length}`);
  console.log(`Trains: ${trains.length}`);
  console.log(`Routes: ${routes.length}`);
  console.log(`Schedules: ${createdSchedules.length}`);
  console.log(`Admin: ${email}`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
