import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type MaintenanceReport = {
  id: string;
  report_number: string;
  vehicle_name: string;
  plate_number: string | null;
  driver: string | null;
  report_date: string;
  issue_type: string;
  issue_description: string;
  priority: string;
  status: string;
  source: string | null;
  notes: string | null;
  attachments: any;
  created_at: string;
  updated_at: string;
  vehicle_id: string | null;
  created_by: string | null;
};

const QUERY_KEY = ["vehicle_maintenance_reports"];

export function useMaintenanceReports() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicle_maintenance_reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as MaintenanceReport[];
    },
  });
}

export function useCreateMaintenanceReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (report: {
      report_number: string;
      vehicle_name: string;
      plate_number?: string;
      driver?: string;
      issue_type: string;
      issue_description: string;
      priority: string;
      source?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from("vehicle_maintenance_reports")
        .insert(report)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("تم تقديم بلاغ الصيانة بنجاح");
    },
    onError: (e: any) => toast.error(e.message || "خطأ في تقديم البلاغ"),
  });
}

export function useUpdateMaintenanceReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MaintenanceReport> & { id: string }) => {
      const { data, error } = await supabase
        .from("vehicle_maintenance_reports")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("تم تحديث البلاغ بنجاح");
    },
    onError: (e: any) => toast.error(e.message || "خطأ في تحديث البلاغ"),
  });
}

export function useDeleteMaintenanceReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vehicle_maintenance_reports")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("تم حذف البلاغ");
    },
    onError: (e: any) => toast.error(e.message || "خطأ في حذف البلاغ"),
  });
}
