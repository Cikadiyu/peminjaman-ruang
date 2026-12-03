import { describe, expect, it } from "vitest";

import { hasRoomBookingConflict, type BookingInterval } from "@/lib/booking-utils";

const existingBookings: BookingInterval[] = [
  {
    room_id: "room-a",
    booking_date: "2026-12-03",
    start_time: "09:00",
    end_time: "10:00",
    status: "booked",
  },
];

describe("room booking conflicts", () => {
  it("rejects an overlapping booking for the same room and date", () => {
    expect(
      hasRoomBookingConflict(existingBookings, {
        room_id: "room-a",
        booking_date: "2026-12-03",
        start_time: "09:30",
        end_time: "10:30",
      }),
    ).toBe(true);
  });

  it("allows the same time in a different room", () => {
    expect(
      hasRoomBookingConflict(existingBookings, {
        room_id: "room-b",
        booking_date: "2026-12-03",
        start_time: "09:30",
        end_time: "10:30",
      }),
    ).toBe(false);
  });

  it("allows a booking that starts when the existing one ends", () => {
    expect(
      hasRoomBookingConflict(existingBookings, {
        room_id: "room-a",
        booking_date: "2026-12-03",
        start_time: "10:00",
        end_time: "11:00",
      }),
    ).toBe(false);
  });

  it("allows a slot previously released by cancellation", () => {
    const cancelled = existingBookings.map((booking) => ({ ...booking, status: "cancelled" as const }));

    expect(
      hasRoomBookingConflict(cancelled, {
        room_id: "room-a",
        booking_date: "2026-12-03",
        start_time: "09:30",
        end_time: "10:30",
      }),
    ).toBe(false);
  });
});