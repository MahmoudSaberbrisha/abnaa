-- Add missing columns to room_bookings if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'organizer_department') THEN
    ALTER TABLE public.room_bookings ADD COLUMN organizer_department text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'organizer_phone') THEN
    ALTER TABLE public.room_bookings ADD COLUMN organizer_phone text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'organizer_email') THEN
    ALTER TABLE public.room_bookings ADD COLUMN organizer_email text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'meeting_type') THEN
    ALTER TABLE public.room_bookings ADD COLUMN meeting_type text DEFAULT 'اجتماع عمل';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'requirements') THEN
    ALTER TABLE public.room_bookings ADD COLUMN requirements jsonb DEFAULT '[]'::jsonb;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'setup_requirements') THEN
    ALTER TABLE public.room_bookings ADD COLUMN setup_requirements text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'is_recurring') THEN
    ALTER TABLE public.room_bookings ADD COLUMN is_recurring boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'room_bookings' AND column_name = 'recurrence_pattern') THEN
    ALTER TABLE public.room_bookings ADD COLUMN recurrence_pattern text;
  END IF;
END $$;