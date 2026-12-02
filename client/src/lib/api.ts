import type {
  AuthResult,
  BookingConfirmResponse,
  CancelBookingResponse,
  LockSummary,
  MyBookingsResponse,
  BookingPnrResponse,
  SeatMapResponse,
  SearchResponse,
  Station,
  User
} from "@/lib/types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

const TOKEN_KEY = "railtix.token";
const UNAUTHORIZED_EVENT = "railtix:unauthorized";

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status = 0, details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export function subscribeToUnauthorized(listener: () => void): () => void {
  window.addEventListener(UNAUTHORIZED_EVENT, listener);
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, listener);
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

interface Envelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  details?: unknown;
}

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers();

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body:
        options.body === undefined
          ? undefined
          : JSON.stringify(options.body),
      signal: options.signal,
      cache: "no-store"
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server. Check your connection and try again."
    );
  }

  const text = await response.text();
  let payload: Envelope<T> | null = null;

  if (text) {
    try {
      payload = JSON.parse(text) as Envelope<T>;
    } catch {
      payload = null;
    }
  }

  if (!response.ok || payload?.success === false) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    throw new ApiError(
      payload?.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload?.details ?? null
    );
  }

  return payload?.data as T;
}

export function login(payload: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  return request<AuthResult>("/auth/login", {
    method: "POST",
    body: payload
  });
}

export function register(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  return request<AuthResult>("/auth/register", {
    method: "POST",
    body: payload
  });
}

export function getMe(): Promise<{ user: User }> {
  return request<{ user: User }>("/auth/me");
}

let stationCache: Station[] | null = null;
let stationRequest: Promise<Station[]> | null = null;

export function listStations(): Promise<Station[]> {
  if (stationCache) {
    return Promise.resolve(stationCache);
  }

  if (!stationRequest) {
    stationRequest = request<{ stations: Station[] }>("/stations")
      .then((data) => {
        stationCache = data.stations;
        return data.stations;
      })
      .catch((error) => {
        stationRequest = null;
        throw error;
      });
  }

  return stationRequest;
}

export function searchTrains(
  from: string,
  to: string,
  date: string,
  signal?: AbortSignal
): Promise<SearchResponse> {
  const params = new URLSearchParams({ from, to, date });

  return request<SearchResponse>(`/trains/search?${params.toString()}`, {
    signal
  });
}

export function getSeatMap(
  scheduleId: string,
  classCode: string,
  signal?: AbortSignal
): Promise<SeatMapResponse> {
  const params = new URLSearchParams({ classCode });

  return request<SeatMapResponse>(
    `/schedules/${scheduleId}/seats?${params.toString()}`,
    { signal }
  );
}

export function lockSeats(payload: {
  scheduleId: string;
  classCode: string;
  seats: string[];
}): Promise<{ lock: LockSummary }> {
  return request<{ lock: LockSummary }>("/seat-locks", {
    method: "POST",
    body: payload
  });
}

export function getCurrentLock(): Promise<{ lock: LockSummary | null }> {
  return request<{ lock: LockSummary | null }>("/seat-locks/current");
}

export function releaseCurrentLock(): Promise<{
  released: number;
  lockGroup: string;
}> {
  return request<{ released: number; lockGroup: string }>(
    "/seat-locks/current",
    { method: "DELETE" }
  );
}

export interface ConfirmBookingPayload {
  lockGroup: string;
  contactPhone: string;
  paymentMethod: "card" | "bkash" | "nagad";
  passengers: Array<{
    name: string;
    age: number;
    seat: string;
  }>;
}

export function confirmBooking(
  payload: ConfirmBookingPayload
): Promise<BookingConfirmResponse> {
  return request<BookingConfirmResponse>("/bookings/confirm", {
    method: "POST",
    body: payload
  });
}

export function myBookings(status: "all" | "confirmed" | "cancelled"): Promise<
  MyBookingsResponse
> {
  const params = new URLSearchParams({ status });

  return request<MyBookingsResponse>(`/bookings/my?${params.toString()}`);
}

export function getBookingByPnr(pnr: string): Promise<BookingPnrResponse> {
  return request<BookingPnrResponse>(`/bookings/pnr/${encodeURIComponent(pnr)}`);
}

export function cancelBooking(bookingId: string): Promise<CancelBookingResponse> {
  return request<CancelBookingResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    { method: "POST" }
  );
}
