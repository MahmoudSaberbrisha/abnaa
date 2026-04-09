import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type AcademyRoute = {
  id: string; route_name: string; academy: string; driver: string; driver_phone: string;
  vehicle: string; vehicle_plate: string; pickup_stops: any[]; total_students: number;
  distance_km: number; estimated_duration: number; start_time: string; end_time: string;
  supervisor: string; supervisor_phone: string; company_name: string; contract_number: string;
  price_per_trip: number; status: string; is_active: boolean; notes: string;
  created_at: string; updated_at: string;
};

export type AcademyStudentLink = {
  id: string; student_name: string; id_number: string; education_level: string;
  grade: string; classification: string; neighborhood: string;
  route_id: string | null; route_name: string; bus_id: string; bus_name: string;
  pickup_stop: string; parent_phone: string; status: string;
  created_at: string; updated_at: string;
};

const ROUTES_KEY = ["academy_routes"];
const STUDENTS_KEY = ["academy_student_links"];

export function useAcademyRoutes() {
  const qc = useQueryClient();

  const routesQuery = useQuery({
    queryKey: ROUTES_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_routes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyRoute[];
    },
  });

  const createRoute = useMutation({
    mutationFn: async (route: Partial<AcademyRoute>) => {
      const { data, error } = await supabase.from("academy_routes").insert(route as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ROUTES_KEY }); toast.success("تم إنشاء المسار بنجاح"); },
    onError: () => toast.error("فشل إنشاء المسار"),
  });

  const updateRoute = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademyRoute> & { id: string }) => {
      const { error } = await supabase.from("academy_routes").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ROUTES_KEY }); toast.success("تم تحديث المسار"); },
    onError: () => toast.error("فشل تحديث المسار"),
  });

  const deleteRoute = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_routes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ROUTES_KEY }); toast.success("تم حذف المسار"); },
    onError: () => toast.error("فشل حذف المسار"),
  });

  return { routes: routesQuery.data || [], isLoading: routesQuery.isLoading, createRoute, updateRoute, deleteRoute, refetch: routesQuery.refetch };
}

export function useAcademyStudents() {
  const qc = useQueryClient();

  const studentsQuery = useQuery({
    queryKey: STUDENTS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_student_links").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyStudentLink[];
    },
  });

  const createStudent = useMutation({
    mutationFn: async (student: Partial<AcademyStudentLink>) => {
      const { data, error } = await supabase.from("academy_student_links").insert(student as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: STUDENTS_KEY }); toast.success("تم ربط الطالب بالمسار"); },
    onError: () => toast.error("فشل ربط الطالب"),
  });

  const updateStudent = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademyStudentLink> & { id: string }) => {
      const { error } = await supabase.from("academy_student_links").update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: STUDENTS_KEY }); toast.success("تم تحديث بيانات الطالب"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const deleteStudent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_student_links").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: STUDENTS_KEY }); toast.success("تم حذف الربط"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { students: studentsQuery.data || [], isLoading: studentsQuery.isLoading, createStudent, updateStudent, deleteStudent, refetch: studentsQuery.refetch };
}
