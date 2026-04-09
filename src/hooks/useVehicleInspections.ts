import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type VehicleInspection = {
  id: string;
  inspection_number: string;
  report_id: string | null;
  vehicle_name: string;
  plate_number: string | null;
  inspector: string;
  inspection_date: string;
  fault_type: string | null;
  fault_description: string | null;
  required_parts: string | null;
  recommendation: string | null;
  estimated_cost: number | null;
  status: string;
  notes: string | null;
  attachments: any;
  created_at: string;
  updated_at: string;
};

const QK = ["vehicle_inspections"];

export function useVehicleInspections() {
  return useQuery({
    queryKey: QK,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicle_inspections")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as VehicleInspection[];
    },
  });
}

export function useCreateInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ins: {
      inspection_number: string;
      vehicle_name: string;
      plate_number?: string;
      inspector: string;
      inspection_date?: string;
      fault_type?: string;
      fault_description?: string;
      required_parts?: string;
      recommendation?: string;
      estimated_cost?: number;
      notes?: string;
      report_id?: string;
    }) => {
      const { data, error } = await supabase.from("vehicle_inspections").insert(ins).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم تسجيل الفحص بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ في تسجيل الفحص"),
  });
}

export function useUpdateInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<VehicleInspection> & { id: string }) => {
      const { data, error } = await supabase.from("vehicle_inspections").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم تحديث الفحص"); },
    onError: (e: any) => toast.error(e.message || "خطأ في التحديث"),
  });
}

export function useDeleteInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vehicle_inspections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم حذف الفحص"); },
    onError: (e: any) => toast.error(e.message || "خطأ في الحذف"),
  });
}
