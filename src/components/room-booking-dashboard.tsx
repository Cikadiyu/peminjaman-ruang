import { useMemo, useState, type FormEvent } from "react";
import {
  addDays,
  addWeeks,
  format,
  isToday,
  startOfWeek,
} from "date-fns";
import {
  Armchair,
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  DoorOpen,
  Info,
  MapPin,
  Monitor,
  Plus,
  Users,
  Video,
  Wifi,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hasRoomBookingConflict, type BookingInterval } from "@/lib/booking-utils";

type ViewName = "calendar" | "rooms" | "mine";

interface Room {
  id: string;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  facilities: string[];
  description: string;
}

interface Booking extends BookingInterval {
  id: string;
  title: string;
  attendees: number;
}

const START_HOUR = 8;
const END_HOUR = 18;

const initialRooms: Room[] = [
  {
    id: "room-digital-01",
    name: "Ruang Digital 01",
    building: "Kantor Komdigi",
    floor: "Lantai 3",
    capacity: 10,
    facilities: ["Layar interaktif", "Konferensi video", "Whiteboard"],
    description: "Ruang rapat untuk koordinasi tim dan diskusi hybrid.",
  },
  {
    id: "room-meeting-02",
    name: "Ruang Rapat 02",
    building: "Kantor Komdigi",
    floor: "Lantai 3",
    capacity: 8,
    facilities: ["Layar presentasi", "Video conference", "Wi-Fi"],
    description: "Ruang rapat untuk pertemuan internal.",
  },
  {
    id: "room-collab-01",
    name: "Ruang Kolaborasi 01",
    building: "Kantor Komdigi",
    floor: "Lantai 2",
    capacity: 6,
    facilities: ["Whiteboard", "Wi-Fi"],
    description: "Ruang kecil untuk kerja bersama dan diskusi.",
  },
  {
    id: "room-main",
    name: "Ruang Rapat Utama",
    building: "Kantor Komdigi",
    floor: "Lantai 2",
    capacity: 16,
    facilities: ["Kamera konferensi", "Layar presentasi", "Mikrofon"],
    description: "Ruang rapat untuk pertemuan lintas unit.",
  },
  {
    id: "room-auditorium",
    name: "Auditorium Digital",
    building: "Kantor Komdigi",
    floor: "Lantai 1",
    capacity: 80,
    facilities: ["Panggung", "Proyektor", "Sound system"],
    description: "Ruang acara untuk sosialisasi dan pertemuan besar.",
  },
];

function localDateValue(date: Date) {
  return format(date, "yyyy-MM-dd");
}

function formatDayName(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date).replace(".", "");
}

function formatDayDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short" }).format(date);
}

function formatWeekRange(start: Date, end: Date) {
  const monthYear = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${monthYear.format(end)}`;
  }
  return `${formatDayDate(start)} – ${monthYear.format(end)}`;
}

function formatTime(time: string) {
  return time.slice(0, 5);
}

function RoomIcon({ room }: { room: Room }) {
  if (room.name.includes("Auditorium")) return <Video aria-hidden="true" />;
  if (room.name.includes("Digital")) return <Monitor aria-hidden="true" />;
  return <Armchair aria-hidden="true" />;
}

function BookingForm({
  rooms,
  onClose,
  onSubmit,
}: {
  rooms: Room[];
  onClose: () => void;
  onSubmit: (booking: Omit<Booking, "id" | "status">) => boolean;
}) {
  const today = localDateValue(new Date());
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");
  const [bookingDate, setBookingDate] = useState(today);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [title, setTitle] = useState("");
  const [attendees, setAttendees] = useState(2);
  const [error, setError] = useState("");
  const selectedRoom = rooms.find((room) => room.id === roomId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRoom || !title.trim()) {
      setError("Lengkapi nama kegiatan dan pilihan ruang.");
      return;
    }
    if (startTime >= endTime) {
      setError("Waktu selesai harus setelah waktu mulai.");
      return;
    }
    if (attendees > selectedRoom.capacity) {
      setError(`Kapasitas ${selectedRoom.name} maksimal ${selectedRoom.capacity} orang.`);
      return;
    }
    const saved = onSubmit({
      room_id: roomId,
      booking_date: bookingDate,
      start_time: startTime,
      end_time: endTime,
      title: title.trim(),
      attendees,
    });
    if (!saved) {
      setError("Waktu tersebut sudah dipakai. Pilih jam lain atau ruang lain.");
      return;
    }
    onClose();
  }

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Ajukan peminjaman ruang</DialogTitle>
        <DialogDescription>Isi jadwal kegiatan dan pilih ruang yang sesuai.</DialogDescription>
      </DialogHeader>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="booking-title">Nama kegiatan</Label>
          <Input
            id="booking-title"
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Contoh: Rapat koordinasi mingguan"
            required
            value={title}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="booking-room">Ruang</Label>
          <Select onValueChange={setRoomId} value={roomId}>
            <SelectTrigger id="booking-room">
              <SelectValue placeholder="Pilih ruang" />
            </SelectTrigger>
            <SelectContent>
              {rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>
                  {room.name} · {room.capacity} orang
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="booking-date">Tanggal</Label>
            <Input
              id="booking-date"
              min={today}
              onChange={(event) => setBookingDate(event.target.value)}
              required
              type="date"
              value={bookingDate}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-attendees">Jumlah peserta</Label>
            <Input
              id="booking-attendees"
              max={selectedRoom?.capacity ?? 80}
              min={1}
              onChange={(event) => setAttendees(Number(event.target.value))}
              required
              type="number"
              value={attendees}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-start">Waktu mulai</Label>
            <Input
              id="booking-start"
              onChange={(event) => setStartTime(event.target.value)}
              required
              type="time"
              value={startTime}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-end">Waktu selesai</Label>
            <Input
              id="booking-end"
              onChange={(event) => setEndTime(event.target.value)}
              required
              type="time"
              value={endTime}
            />
          </div>
        </div>
        {error ? (
          <p aria-live="polite" className="rounded-sm bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">
            <CalendarPlus aria-hidden="true" />
            Simpan pengajuan
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function RoomBookingDashboard() {
  const [view, setView] = useState<ViewName>("calendar");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedRoom, setSelectedRoom] = useState("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const rooms = initialRooms;
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);
  const weekEnd = addDays(weekStart, 6);
  const visibleBookings = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.status === "booked" &&
          booking.booking_date >= localDateValue(weekStart) &&
          booking.booking_date <= localDateValue(weekEnd) &&
          (selectedRoom === "all" || booking.room_id === selectedRoom),
      ),
    [bookings, selectedRoom, weekEnd, weekStart],
  );
  const todayBookings = visibleBookings.filter((booking) => booking.booking_date === localDateValue(new Date()));
  const hourLabels = Array.from({ length: END_HOUR - START_HOUR }, (_, index) => START_HOUR + index);
  const selectedRoomName = rooms.find((room) => room.id === selectedRoom)?.name;

  function handleBookingSubmit(draft: Omit<Booking, "id" | "status">) {
    if (hasRoomBookingConflict(bookings, draft)) return false;
    const booking: Booking = { ...draft, id: `booking-${Date.now()}`, status: "booked" };
    setBookings((previous) => [...previous, booking]);
    setNotice("Peminjaman berhasil ditambahkan ke jadwal.");
    return true;
  }

  function cancelBooking(bookingId: string) {
    setBookings((previous) =>
      previous.map((booking) => (booking.id === bookingId ? { ...booking, status: "cancelled" } : booking)),
    );
    setNotice("Peminjaman dibatalkan dan slot kembali tersedia.");
  }

  function openBookingDialog() {
    setNotice("");
    setBookingDialogOpen(true);
  }

  const navItems: { id: ViewName; label: string; icon: typeof CalendarDays }[] = [
    { id: "calendar", label: "Jadwal ruangan", icon: CalendarDays },
    { id: "rooms", label: "Daftar ruang", icon: Building2 },
    { id: "mine", label: "Peminjaman saya", icon: ClipboardList },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-24 items-center gap-3 border-b border-sidebar-border px-6">
          <div className="flex size-11 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Building2 className="size-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[15px] font-bold leading-tight tracking-[0.04em]">KOMDIGI</p>
            <p className="mt-1 text-[11px] text-sidebar-foreground/70">PORTAL RUANG</p>
          </div>
        </div>
        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.08em] text-sidebar-foreground/55">
            LAYANAN INTERNAL
          </p>
          <nav aria-label="Navigasi utama" className="space-y-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <Button
                aria-current={view === id ? "page" : undefined}
                className={`h-11 w-full justify-start gap-3 px-3 text-sm ${
                  view === id
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
                key={id}
                onClick={() => setView(id)}
                variant="ghost"
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </Button>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="border-t border-sidebar-border px-3 pt-4">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 size-4 shrink-0 text-sidebar-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium">Layanan pegawai</p>
                <p className="mt-1 text-xs leading-relaxed text-sidebar-foreground/65">
                  Gunakan akun kantor untuk mengajukan ruang.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-sidebar-border px-3 pt-4">
            <div className="flex size-9 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold">
              RK
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">Ruang Komdigi</p>
              <p className="mt-0.5 text-[11px] text-sidebar-foreground/60">Akses pegawai</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
          <div className="mx-auto flex min-h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex size-9 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <Building2 className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-[0.04em]">KOMDIGI</p>
                <p className="text-[10px] text-muted-foreground">PORTAL RUANG</p>
              </div>
            </div>
            <p className="hidden text-xs font-medium text-muted-foreground lg:block">
              Kementerian Komunikasi dan Digital
            </p>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:inline-flex">
                <span className="size-2 rounded-full bg-success" />
                Portal internal
              </span>
              <Button className="h-9 gap-2 px-3" onClick={openBookingDialog} size="sm">
                <Plus aria-hidden="true" />
                <span className="hidden sm:inline">Peminjaman baru</span>
                <span className="sm:hidden">Ajukan</span>
              </Button>
            </div>
          </div>
          <nav aria-label="Navigasi utama" className="flex gap-1 overflow-x-auto border-t border-border px-3 py-2 lg:hidden">
            {navItems.map(({ id, label, icon: Icon }) => (
              <Button
                aria-current={view === id ? "page" : undefined}
                className={`h-9 shrink-0 gap-2 px-3 text-xs ${view === id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground"}`}
                key={id}
                onClick={() => setView(id)}
                variant="ghost"
              >
                <Icon aria-hidden="true" />
                {label}
              </Button>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-primary">
                <span className="h-px w-5 bg-primary" />
                SISTEM PEMINJAMAN RUANG INTERNAL
              </p>
              <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
                {view === "calendar" ? "Peminjaman Ruangan" : view === "rooms" ? "Daftar Ruang" : "Peminjaman Saya"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {view === "calendar"
                  ? "Lihat ketersediaan ruang dan atur jadwal pertemuan kantor."
                  : view === "rooms"
                    ? "Pilih ruang berdasarkan kapasitas dan fasilitas yang dibutuhkan."
                    : "Pantau jadwal peminjaman ruang yang telah Anda ajukan."}
              </p>
            </div>
            <div className="hidden items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:flex">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              <span>Kantor Komdigi · WIB</span>
            </div>
          </div>

          {notice ? (
            <div aria-live="polite" className="mb-5 flex items-center gap-2 rounded-sm border border-success/30 bg-success/10 px-4 py-3 text-sm text-foreground">
              <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
              {notice}
            </div>
          ) : null}

          <section aria-label="Ringkasan peminjaman" className="mb-6 grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-3">
            <div className="bg-card px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">Ruang tersedia</p>
                <DoorOpen aria-hidden="true" className="size-4 text-primary" />
              </div>
              <p className="mt-3 text-2xl font-semibold">{rooms.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">Ruang dalam daftar awal</p>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">Peminjaman hari ini</p>
                <CalendarDays aria-hidden="true" className="size-4 text-info" />
              </div>
              <p className="mt-3 text-2xl font-semibold">{todayBookings.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">Tercatat di kalender ruang</p>
            </div>
            <div className="bg-card px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">Kapasitas total</p>
                <Users aria-hidden="true" className="size-4 text-success" />
              </div>
              <p className="mt-3 text-2xl font-semibold">{rooms.reduce((sum, room) => sum + room.capacity, 0)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Tempat duduk dari semua ruang</p>
            </div>
          </section>

          {view === "calendar" ? (
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
              <section aria-label="Kalender ruang" className="min-w-0 overflow-hidden rounded-sm border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <Button
                        aria-label="Minggu sebelumnya"
                        className="size-9"
                        onClick={() => setWeekStart((date) => addWeeks(date, -1))}
                        size="icon"
                        variant="outline"
                      >
                        <ChevronLeft aria-hidden="true" />
                      </Button>
                      <Button
                        aria-label="Minggu berikutnya"
                        className="size-9"
                        onClick={() => setWeekStart((date) => addWeeks(date, 1))}
                        size="icon"
                        variant="outline"
                      >
                        <ChevronRight aria-hidden="true" />
                      </Button>
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{formatWeekRange(weekStart, weekEnd)}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">Minggu kerja · WIB</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select onValueChange={setSelectedRoom} value={selectedRoom}>
                      <SelectTrigger aria-label="Filter ruang" className="h-9 w-[175px] text-xs">
                        <SelectValue placeholder="Semua ruang" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua ruang</SelectItem>
                        {rooms.map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            {room.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button className="h-9 gap-2" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))} variant="outline">
                      Hari ini
                    </Button>
                  </div>
                </div>
                {selectedRoomName ? (
                  <div className="border-b border-border bg-secondary/45 px-5 py-2 text-xs text-secondary-foreground">
                    Menampilkan jadwal: <span className="font-semibold">{selectedRoomName}</span>
                  </div>
                ) : null}
                <div className="overflow-x-auto">
                  <div className="min-w-[780px]">
                    <div className="grid grid-cols-[54px_repeat(7,minmax(88px,1fr))] border-b border-border">
                      <div className="flex items-end justify-center border-r border-border pb-3 text-[10px] text-muted-foreground">WIB</div>
                      {days.map((day) => (
                        <div className={`border-r border-border px-2 py-3 text-center last:border-r-0 ${isToday(day) ? "bg-secondary/45" : ""}`} key={localDateValue(day)}>
                          <p className="text-[10px] font-semibold uppercase text-muted-foreground">{formatDayName(day)}</p>
                          <p className={`mt-1 text-sm font-semibold ${isToday(day) ? "text-primary" : "text-foreground"}`}>
                            {formatDayDate(day)}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-[54px_repeat(7,minmax(88px,1fr))]">
                      <div className="border-r border-border">
                        {hourLabels.map((hour) => (
                          <div className="h-14 border-b border-dashed border-border/80 pr-2 pt-1 text-right text-[10px] tabular-nums text-muted-foreground" key={hour}>
                            {String(hour).padStart(2, "0")}:00
                          </div>
                        ))}
                      </div>
                      {days.map((day) => {
                        const dayBookings = visibleBookings.filter((booking) => booking.booking_date === localDateValue(day));
                        return (
                          <div className={`relative h-[560px] border-r border-border last:border-r-0 ${isToday(day) ? "bg-secondary/15" : ""}`} key={localDateValue(day)}>
                            {hourLabels.map((hour) => (
                              <div className="h-14 border-b border-dashed border-border/80" key={hour} />
                            ))}
                            {dayBookings.map((booking) => {
                              const room = rooms.find((item) => item.id === booking.room_id);
                              const [startHour = START_HOUR, startMinute = 0] = booking.start_time.split(":").map(Number);
                              const [endHour = startHour + 1, endMinute = 0] = booking.end_time.split(":").map(Number);
                              const top = (startHour - START_HOUR + startMinute / 60) * 56;
                              const height = Math.max((endHour - startHour + (endMinute - startMinute) / 60) * 56, 32);
                              return (
                                <div
                                  className="absolute inset-x-1 z-10 overflow-hidden rounded-sm border-l-[3px] border-primary bg-primary/10 px-2 py-1.5 text-left text-foreground shadow-sm"
                                  key={booking.id}
                                  style={{ top: `${top}px`, height: `${height}px` }}
                                  title={`${booking.title} · ${formatTime(booking.start_time)}–${formatTime(booking.end_time)}`}
                                >
                                  <p className="truncate text-[10px] font-semibold">{booking.title}</p>
                                  <p className="mt-0.5 truncate text-[9px] text-muted-foreground">{room?.name}</p>
                                  <p className="mt-1 text-[9px] tabular-nums text-muted-foreground">
                                    {formatTime(booking.start_time)}–{formatTime(booking.end_time)}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/45 px-4 py-3 sm:px-5">
                  <p className="text-[11px] text-muted-foreground">Jam kantor: 08.00–18.00 WIB</p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="size-2 rounded-full bg-success" />
                    Slot tersedia
                    <span className="ml-2 size-2 rounded-full bg-primary" />
                    Sudah dipesan
                  </div>
                </div>
              </section>

              <aside className="space-y-6">
                <section aria-label="Peminjaman hari ini" className="rounded-sm border border-border bg-card">
                  <div className="flex items-center justify-between border-b border-border px-4 py-4">
                    <div>
                      <h2 className="text-sm font-semibold">Peminjaman hari ini</h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
                      </p>
                    </div>
                    <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                  </div>
                  <div className="p-4">
                    {todayBookings.length ? (
                      <ul className="space-y-3">
                        {todayBookings.map((booking) => {
                          const room = rooms.find((item) => item.id === booking.room_id);
                          return (
                            <li className="border-l-2 border-primary pl-3" key={booking.id}>
                              <p className="text-sm font-medium">{booking.title}</p>
                              <p className="mt-1 text-xs text-muted-foreground">{room?.name}</p>
                              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                                {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <div className="py-5 text-center">
                        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <Clock3 className="size-4" aria-hidden="true" />
                        </div>
                        <p className="mt-3 text-sm font-medium">Belum ada jadwal</p>
                        <p className="mx-auto mt-1 max-w-[200px] text-xs leading-relaxed text-muted-foreground">
                          Ruang yang tersedia dapat diajukan untuk kegiatan hari ini.
                        </p>
                      </div>
                    )}
                    <Button className="mt-4 w-full gap-2" onClick={openBookingDialog} variant="outline">
                      <Plus aria-hidden="true" />
                      Ajukan peminjaman
                    </Button>
                  </div>
                </section>

                <section aria-label="Ruang pilihan" className="border-y border-border py-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold">Ruang pilihan</h2>
                      <p className="mt-1 text-xs text-muted-foreground">Fasilitas untuk rapat dan koordinasi</p>
                    </div>
                    <Button aria-label="Lihat daftar ruang" className="size-8" onClick={() => setView("rooms")} size="icon" variant="ghost">
                      <ChevronRight aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {rooms.slice(0, 3).map((room) => (
                      <button
                        className="flex w-full items-center gap-3 border-b border-border/70 pb-3 text-left last:border-0 last:pb-0"
                        key={room.id}
                        onClick={() => {
                          setSelectedRoom(room.id);
                          setView("calendar");
                        }}
                        type="button"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-secondary text-secondary-foreground">
                          <RoomIcon room={room} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium">{room.name}</span>
                          <span className="mt-1 block text-[11px] text-muted-foreground">
                            {room.capacity} orang · {room.floor}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <div className="flex items-start gap-3 border-l-2 border-info bg-info/10 px-4 py-3">
                  <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Nama dan fasilitas ruang yang tampil merupakan data awal dan dapat disesuaikan dengan daftar kantor.
                  </p>
                </div>
              </aside>
            </div>
          ) : null}

          {view === "rooms" ? (
            <section aria-label="Daftar ruang kantor">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <p className="text-sm text-muted-foreground">{rooms.length} ruang pada daftar awal</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Building2 aria-hidden="true" className="size-4" />
                  Kantor Komdigi
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {rooms.map((room) => (
                  <article className="flex min-h-[220px] flex-col border border-border bg-card" key={room.id}>
                    <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-secondary text-secondary-foreground">
                          <RoomIcon room={room} />
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-sm font-semibold">{room.name}</h2>
                          <p className="mt-1 text-xs text-muted-foreground">{room.building} · {room.floor}</p>
                        </div>
                      </div>
                      <span aria-label="Tersedia" className="mt-1 size-2 shrink-0 rounded-full bg-success" title="Tersedia" />
                    </div>
                    <div className="flex-1 px-5 py-4">
                      <p className="text-sm leading-relaxed text-muted-foreground">{room.description}</p>
                      <div className="mt-4 flex items-center gap-2 text-xs font-medium">
                        <Users aria-hidden="true" className="size-4 text-primary" />
                        Maksimal {room.capacity} orang
                      </div>
                      <ul aria-label="Fasilitas" className="mt-3 flex flex-wrap gap-2">
                        {room.facilities.map((facility) => (
                          <li className="rounded-sm bg-muted px-2 py-1 text-[10px] text-muted-foreground" key={facility}>
                            {facility}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="border-t border-border px-5 py-3">
                      <Button
                        className="w-full"
                        onClick={() => {
                          setSelectedRoom(room.id);
                          setView("calendar");
                          openBookingDialog();
                        }}
                        variant="outline"
                      >
                        Lihat jadwal ruang
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {view === "mine" ? (
            <section aria-label="Daftar peminjaman saya" className="border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold">Riwayat peminjaman</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Jadwal yang sudah Anda ajukan</p>
                </div>
                <Button className="gap-2" onClick={openBookingDialog}>
                  <Plus aria-hidden="true" />
                  Peminjaman baru
                </Button>
              </div>
              {bookings.length ? (
                <ul className="divide-y divide-border">
                  {bookings.map((booking) => {
                    const room = rooms.find((item) => item.id === booking.room_id);
                    const cancelled = booking.status === "cancelled";
                    return (
                      <li className="flex flex-wrap items-center justify-between gap-4 px-5 py-4" key={booking.id}>
                        <div className="flex min-w-0 items-start gap-3">
                          <div className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm ${cancelled ? "bg-muted text-muted-foreground" : "bg-secondary text-secondary-foreground"}`}>
                            <CalendarDays aria-hidden="true" className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{booking.title}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{room?.name} · {booking.attendees} peserta</p>
                            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                              {new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${booking.booking_date}T12:00:00`))} · {formatTime(booking.start_time)}–{formatTime(booking.end_time)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-sm px-2.5 py-1 text-xs font-medium ${cancelled ? "bg-muted text-muted-foreground" : "bg-success/10 text-success"}`}>
                            {cancelled ? "Dibatalkan" : "Terjadwal"}
                          </span>
                          {!cancelled ? (
                            <Button
                              aria-label={`Batalkan ${booking.title}`}
                              onClick={() => cancelBooking(booking.id)}
                              size="sm"
                              variant="outline"
                            >
                              Batalkan
                            </Button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <ClipboardList aria-hidden="true" className="size-5" />
                  </div>
                  <h2 className="mt-4 text-sm font-semibold">Belum ada peminjaman</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                    Pengajuan ruang yang Anda buat akan muncul di sini.
                  </p>
                  <Button className="mt-5 gap-2" onClick={openBookingDialog}>
                    <Plus aria-hidden="true" />
                    Ajukan ruang pertama
                  </Button>
                </div>
              )}
            </section>
          ) : null}

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border py-5 text-xs text-muted-foreground">
            <p>Ruang Komdigi · Layanan internal pegawai</p>
            <p>Data ruang awal dapat disesuaikan dengan kondisi kantor.</p>
          </footer>
        </main>
      </div>

      <Dialog onOpenChange={setBookingDialogOpen} open={bookingDialogOpen}>
        {bookingDialogOpen ? (
          <BookingForm
            onClose={() => setBookingDialogOpen(false)}
            onSubmit={handleBookingSubmit}
            rooms={rooms}
          />
        ) : null}
      </Dialog>
    </div>
  );
}