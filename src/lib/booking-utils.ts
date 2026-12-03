export interface BookingInterval {
  room_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: "booked" | "cancelled";
}

export function hasRoomBookingConflict(
  bookings: BookingInterval[],
  candidate: Pick<BookingInterval, "room_id" | "booking_date" | "start_time" | "end_time">,
): boolean {
  return bookings.some(
    (booking) =>
      booking.status === "booked" &&
      booking.room_id === candidate.room_id &&
      booking.booking_date === candidate.booking_date &&
      booking.start_time < candidate.end_time &&
      candidate.start_time < booking.end_time,
  );
}