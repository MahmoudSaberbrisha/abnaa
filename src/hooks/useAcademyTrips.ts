import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type AcademyDailyTrip = {
  id: string; route_id: string | null; route_name: string; academy: string;
  driver: string; vehicle: string; date: string; trip_type: string; period: string;
  students_boarded: number; students_expected: number; absent_students: any[];
  departure_time: string; arrival_time: string; on_time_status: string;
  odometer_start: number; odometer_end: number; distance_km: number;
  status: string; review_status: string; reviewed_by: string; notes: string;
  created_at: string;
};

export type AcademyAttendance = {
  id: string; trip_id: string | null; date: string; student_name: string;
  id_number: string; route_id: string | null; route_name: string; classification: string;
  bus_status: string; bus_time: string | null; bus_driver: string; bus_notes: string;
  arrival_status: string; arrival_time: string | null; supervisor: string;
  received_by: string; arrival_notes: string; created_at: string;
};

export type AcademyTransportInvoice = {
  id: string; invoice_number: string; company_name: string;
  period_from: string | null; period_to: string | null;
  total_trips: number; total_students: number; unit_price: number;
  total_amount: number; vat_amount: number; grand_total: number;
  status: string; submission_date: string | null; approval_date: string | null;
  payment_date: string | null; routes: string[]; notes: string; claim_status: string;
  created_at: string; updated_at: string;
};

const TRIPS_KEY = ["academy_daily_trips"];
const ATTENDANCE_KEY = ["academy_attendance"];
const TRANSPORT_INVOICES_KEY = ["academy_transport_invoices"];

export function useAcademyTrips() {
  const qc = useQueryClient();

  const tripsQuery = useQuery({
    queryKey: TRIPS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_daily_trips").select("*").order("date", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyDailyTrip[];
    },
  });

  const createTrip = useMutation({
    mutationFn: async (trip: Partial<AcademyDailyTrip>) => {
      const { data, error } = await supabase.from("academy_daily_trips").insert(trip as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRIPS_KEY }); toast.success("تم تسجيل الرحلة"); },
    onError: () => toast.error("فشل تسجيل الرحلة"),
  });

  const updateTrip = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademyDailyTrip> & { id: string }) => {
      const { error } = await supabase.from("academy_daily_trips").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRIPS_KEY }); toast.success("تم تحديث الرحلة"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const deleteTrip = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_daily_trips").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRIPS_KEY }); toast.success("تم حذف الرحلة"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { trips: tripsQuery.data || [], isLoading: tripsQuery.isLoading, createTrip, updateTrip, deleteTrip, refetch: tripsQuery.refetch };
}

export function useAcademyAttendance() {
  const qc = useQueryClient();

  const attendanceQuery = useQuery({
    queryKey: ATTENDANCE_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_attendance").select("*").order("date", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyAttendance[];
    },
  });

  const createAttendance = useMutation({
    mutationFn: async (record: Partial<AcademyAttendance>) => {
      const { data, error } = await supabase.from("academy_attendance").insert(record as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ATTENDANCE_KEY }); toast.success("تم تسجيل الحضور"); },
    onError: () => toast.error("فشل التسجيل"),
  });

  const updateAttendance = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademyAttendance> & { id: string }) => {
      const { error } = await supabase.from("academy_attendance").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ATTENDANCE_KEY }); toast.success("تم تحديث الحضور"); },
    onError: () => toast.error("فشل التحديث"),
  });

  return { attendance: attendanceQuery.data || [], isLoading: attendanceQuery.isLoading, createAttendance, updateAttendance, refetch: attendanceQuery.refetch };
}

export function useAcademyTransportInvoices() {
  const qc = useQueryClient();

  const invoicesQuery = useQuery({
    queryKey: TRANSPORT_INVOICES_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_transport_invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyTransportInvoice[];
    },
  });

  const createInvoice = useMutation({
    mutationFn: async (inv: Partial<AcademyTransportInvoice>) => {
      const { data, error } = await supabase.from("academy_transport_invoices").insert(inv as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRANSPORT_INVOICES_KEY }); toast.success("تم إنشاء الفاتورة"); },
    onError: () => toast.error("فشل إنشاء الفاتورة"),
  });

  const updateInvoice = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademyTransportInvoice> & { id: string }) => {
      const { error } = await supabase.from("academy_transport_invoices").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRANSPORT_INVOICES_KEY }); toast.success("تم تحديث الفاتورة"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const deleteInvoice = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_transport_invoices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: TRANSPORT_INVOICES_KEY }); toast.success("تم حذف الفاتورة"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { invoices: invoicesQuery.data || [], isLoading: invoicesQuery.isLoading, createInvoice, updateInvoice, deleteInvoice, refetch: invoicesQuery.refetch };
}
