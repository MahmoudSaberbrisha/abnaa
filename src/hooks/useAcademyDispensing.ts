import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import type { Json } from "@/integrations/supabase/types";

export type AcademyMealDispensing = {
  id: string; date: string; academy: string; meal_type: string;
  status: string; workflow_step: number; prepared_by: string;
  supervised_by: string; total_students: number; total_dispensed: number;
  total_remaining: number; coverage_percent: number; notes: string;
  classes: Json; created_at: string; updated_at: string;
};

const KEY = ["academy_meal_dispensing"];

export function useAcademyDispensing() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_meal_dispensing").select("*").order("date", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyMealDispensing[];
    },
  });

  const create = useMutation({
    mutationFn: async (rec: Partial<AcademyMealDispensing>) => {
      const { data, error } = await supabase.from("academy_meal_dispensing").insert(rec as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم إنشاء سجل الصرف"); },
    onError: () => toast.error("فشل الإنشاء"),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...u }: Partial<AcademyMealDispensing> & { id: string }) => {
      const { error } = await supabase.from("academy_meal_dispensing").update(u as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_meal_dispensing").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { records: query.data || [], isLoading: query.isLoading, createRecord: create, updateRecord: update, deleteRecord: remove, refetch: query.refetch };
}
