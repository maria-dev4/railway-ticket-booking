export function generateSeatLabels(trainClass) {
  const seats = [];
  const width = trainClass.seatCount >= 100 ? 3 : 2;

  for (let index = 1; index <= trainClass.seatCount; index += 1) {
    seats.push(`${trainClass.coach}-${String(index).padStart(width, "0")}`);
  }

  return seats;
}

export function findStopIndex(route, stationId) {
  return route.stops.findIndex((stop) => {
    const value = stop.station?._id ?? stop.station;
    return value?.toString() === stationId.toString();
  });
}

export function isIntervalOverlap(firstFrom, firstTo, secondFrom, secondTo) {
  return firstFrom < secondTo && firstTo > secondFrom;
}

export function calculateFare(baseFare, route, fromIndex, toIndex) {
  const startDistance = route.stops[fromIndex]?.distanceKm ?? 0;
  const endDistance = route.stops[toIndex]?.distanceKm ?? 0;
  const totalDistance =
    (route.stops.at(-1)?.distanceKm ?? 0) - (route.stops[0]?.distanceKm ?? 0);
  const segmentDistance = endDistance - startDistance;

  if (totalDistance <= 0 || segmentDistance <= 0) {
    return Math.round(baseFare);
  }

  const rawFare = (baseFare * segmentDistance) / totalDistance;
  return Math.max(20, Math.round(rawFare / 10) * 10);
}

export function routeTiming(route, fromIndex, toIndex) {
  return {
    departureTime: route.stops[fromIndex].departureTime,
    arrivalTime: route.stops[toIndex].arrivalTime
  };
}
