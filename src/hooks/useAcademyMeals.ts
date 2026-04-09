import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type AcademyMealNeed = {
  id: string; request_number: string; date: string; academy: string;
  meal_type: string; meal_description: string; students_count: number;
  reserve_percent: number; total_quantity: number; supplier: string;
  status: string; requested_by: string; approved_by: string; notes: string;
  created_at: string; updated_at: string;
};

export type AcademyMealDelivery = {
  id: string; date: string; academy: string; supplier: string;
  meal_type: string; expected_qty: number; received_qty: number;
  delivery_time: string; expected_time: string; temperature: string;
  quality_check: string; packaging: string; haccp_compliant: boolean;
  inspector: string; received_by: string; status: string;
  items: string; notes: string; workflow_stage: string;
  created_at: string; updated_at: string;
};

export type AcademyMealInvoice = {
  id: string; invoice_number: string; supplier: string;
  period_from: string | null; period_to: string | null;
  total_days: number; total_meals: number; unit_price: number;
  total_amount: number; vat_amount: number; grand_total: number;
  status: string; submission_date: string | null; approval_date: string | null;
  academies: string[]; notes: string;
  created_at: string; updated_at: string;
};

const NEEDS_KEY = ["academy_meal_needs"];
const DELIVERIES_KEY = ["academy_meal_deliveries"];
const MEAL_INVOICES_KEY = ["academy_meal_invoices"];

export function useAcademyMealNeeds() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: NEEDS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_meal_needs").select("*").order("date", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyMealNeed[];
    },
  });

  const create = useMutation({
    mutationFn: async (need: Partial<AcademyMealNeed>) => {
      const { data, error } = await supabase.from("academy_meal_needs").insert(need as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: NEEDS_KEY }); toast.success("تم إنشاء طلب الاحتياج"); },
    onError: () => toast.error("فشل الإنشاء"),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...u }: Partial<AcademyMealNeed> & { id: string }) => {
      const { error } = await supabase.from("academy_meal_needs").update(u as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: NEEDS_KEY }); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_meal_needs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: NEEDS_KEY }); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { needs: query.data || [], isLoading: query.isLoading, createNeed: create, updateNeed: update, deleteNeed: remove, refetch: query.refetch };
}

export function useAcademyMealDeliveries() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: DELIVERIES_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_meal_deliveries").select("*").order("date", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyMealDelivery[];
    },
  });

  const create = useMutation({
    mutationFn: async (d: Partial<AcademyMealDelivery>) => {
      const { data, error } = await supabase.from("academy_meal_deliveries").insert(d as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: DELIVERIES_KEY }); toast.success("تم تسجيل الاستلام"); },
    onError: () => toast.error("فشل التسجيل"),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...u }: Partial<AcademyMealDelivery> & { id: string }) => {
      const { error } = await supabase.from("academy_meal_deliveries").update(u as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: DELIVERIES_KEY }); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_meal_deliveries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: DELIVERIES_KEY }); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { deliveries: query.data || [], isLoading: query.isLoading, createDelivery: create, updateDelivery: update, deleteDelivery: remove, refetch: query.refetch };
}

export function useAcademyMealInvoices() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: MEAL_INVOICES_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("academy_meal_invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AcademyMealInvoice[];
    },
  });

  const create = useMutation({
    mutationFn: async (inv: Partial<AcademyMealInvoice>) => {
      const { data, error } = await supabase.from("academy_meal_invoices").insert(inv as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: MEAL_INVOICES_KEY }); toast.success("تم إنشاء الفاتورة"); },
    onError: () => toast.error("فشل الإنشاء"),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...u }: Partial<AcademyMealInvoice> & { id: string }) => {
      const { error } = await supabase.from("academy_meal_invoices").update(u as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: MEAL_INVOICES_KEY }); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academy_meal_invoices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: MEAL_INVOICES_KEY }); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { invoices: query.data || [], isLoading: query.isLoading, createInvoice: create, updateInvoice: update, deleteInvoice: remove, refetch: query.refetch };
}
