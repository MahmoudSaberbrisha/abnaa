import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type WorkOrder = {
  id: string;
  work_order_number: string;
  report_id: string | null;
  inspection_id: string | null;
  vehicle_name: string;
  plate_number: string | null;
  maintenance_type: string;
  workshop: string | null;
  workshop_type: string | null;
  assigned_technician: string | null;
  start_date: string | null;
  expected_end_date: string | null;
  actual_end_date: string | null;
  estimated_cost: number | null;
  actual_cost: number | null;
  progress: number | null;
  status: string;
  approved_by: string | null;
  approval_date: string | null;
  work_performed: string | null;
  parts_used: any;
  closure_result: string | null;
  closure_notes: string | null;
  attachments: any;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const QK = ["vehicle_work_orders"];

export function useWorkOrders() {
  return useQuery({
    queryKey: QK,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicle_work_orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as WorkOrder[];
    },
  });
}

export function useCreateWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (wo: {
      work_order_number: string;
      vehicle_name: string;
      plate_number?: string;
      maintenance_type?: string;
      workshop?: string;
      workshop_type?: string;
      assigned_technician?: string;
      start_date?: string;
      expected_end_date?: string;
      estimated_cost?: number;
      notes?: string;
      report_id?: string;
      inspection_id?: string;
    }) => {
      const { data, error } = await supabase.from("vehicle_work_orders").insert(wo).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم إصدار أمر العمل بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ في إصدار أمر العمل"),
  });
}

export function useUpdateWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WorkOrder> & { id: string }) => {
      const { data, error } = await supabase
        .from("vehicle_work_orders")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم تحديث أمر العمل"); },
    onError: (e: any) => toast.error(e.message || "خطأ في التحديث"),
  });
}

export function useDeleteWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vehicle_work_orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم حذف أمر العمل"); },
    onError: (e: any) => toast.error(e.message || "خطأ في الحذف"),
  });
}
