import { createFileRoute } from "@tanstack/react-router";
import { RoomBookingDashboard } from "@/components/room-booking-dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ruang Komdigi — Peminjaman Ruangan" },
      {
        name: "description",
        content: "Lihat jadwal, fasilitas, dan ajukan peminjaman ruangan internal Komdigi.",
      },
      { property: "og:title", content: "Ruang Komdigi — Peminjaman Ruangan" },
      {
        property: "og:description",
        content: "Lihat jadwal, fasilitas, dan ajukan peminjaman ruangan internal Komdigi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <RoomBookingDashboard />;
}
