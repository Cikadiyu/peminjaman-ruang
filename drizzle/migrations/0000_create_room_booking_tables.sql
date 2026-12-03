CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  building text NOT NULL DEFAULT 'Kantor Komdigi',
  floor text NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  facilities text[] NOT NULL DEFAULT ARRAY[]::text[],
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in employees can view active rooms"
  ON public.rooms FOR SELECT TO authenticated
  USING (is_active);

INSERT INTO public.rooms (name, building, floor, capacity, facilities, description)
VALUES
  ('Ruang Digital 01', 'Kantor Komdigi', 'Lantai 3', 10, ARRAY['Layar interaktif', 'Konferensi video', 'Whiteboard'], 'Ruang rapat untuk koordinasi tim dan diskusi hybrid.'),
  ('Ruang Rapat 02', 'Kantor Komdigi', 'Lantai 3', 8, ARRAY['Layar presentasi', 'Video conference', 'Koneksi Wi-Fi'], 'Ruang rapat untuk pertemuan internal.'),
  ('Ruang Kolaborasi 01', 'Kantor Komdigi', 'Lantai 2', 6, ARRAY['Whiteboard', 'Koneksi Wi-Fi'], 'Ruang kecil untuk kerja bersama dan diskusi.'),
  ('Ruang Rapat Utama', 'Kantor Komdigi', 'Lantai 2', 16, ARRAY['Kamera konferensi', 'Layar presentasi', 'Mikrofon'], 'Ruang rapat berkapasitas sedang untuk pertemuan lintas unit.'),
  ('Auditorium Digital', 'Kantor Komdigi', 'Lantai 1', 80, ARRAY['Panggung', 'Proyektor', 'Sound system'], 'Ruang acara untuk sosialisasi dan pertemuan besar.');

CREATE TABLE public.room_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  booking_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  attendees integer NOT NULL DEFAULT 1 CHECK (attendees > 0),
  status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT room_bookings_valid_interval CHECK (start_time < end_time),
  CONSTRAINT room_bookings_no_active_overlap
    EXCLUDE USING gist (
      room_id WITH =,
      tsrange(booking_date + start_time, booking_date + end_time, '[)') WITH &&
    ) WHERE (status = 'booked')
);
GRANT SELECT, INSERT, UPDATE ON public.room_bookings TO authenticated;
GRANT ALL ON public.room_bookings TO service_role;
ALTER TABLE public.room_bookings ENABLE ROW LEVEL SECURITY;
CREATE INDEX room_bookings_date_room_idx ON public.room_bookings (booking_date, room_id);
CREATE INDEX room_bookings_user_date_idx ON public.room_bookings (user_id, booking_date DESC);
CREATE POLICY "Signed-in employees can view bookings for the shared calendar"
  ON public.room_bookings FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Employees can create bookings for themselves"
  ON public.room_bookings FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Employees can update their own bookings"
  ON public.room_bookings FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);