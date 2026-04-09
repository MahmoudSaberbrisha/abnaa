import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export type AcademyTransportTicket = {
  id: string; ticket_number: string; title: string; description: string;
  category: string; priority: string; status: string; academy: string;
  route_name: string; reporter: string; assignee: string;
  sla_hours: number; response_time: string | null; resolution_time: string | null;
  escalation_level: number; corrective_action: string; notes: string;
  created_at: string; resolved_at: string | null; updated_at: string;
};

export type AcademyMealTicket = {
  id: string; ticket_number: string; title: string; description: string;
  category: string; ticket_type: string; priority: string; status: string;
  academy: string; supplier: string; meal_date: string | null;
  reporter: string; assignee: string; sla_hours: number;
  response_time: string | null; resolution_time: string | null;
  corrective_action: string; escalation_level: number; notes: string;
  created_at: string; resolved_at: string | null; updated_at: string;
};

export type AcademyVisitor = {
  id: string; date: string; visitor_name: string; id_number: string;
  phone: string; organization: string; purpose: string; academy: string;
  host_name: string; host_title: string; entry_time: string; exit_time: string;
  vehicle_plate: string; status: string; badge_number: string;
  approval_stage: string; approved_by: string; notes: string;
  created_at: string; updated_at: string;
};

const TRANSPORT_TICKETS_KEY = ["academy_transport_tickets"];
const MEAL_TICKETS_KEY = ["academy_meal_tickets"];
const VISITORS_KEY = ["academy_visitors"];

function useCRUD<T extends { id: string }>(table: string, key: string[], successMsg: string) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(table as any).select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as T[];
    },
  });

  const create = useMutation({
    mutationFn: async (item: Partial<T>) => {
      const { data, error } = await supabase.from(table as any).insert(item as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success(`تم إنشاء ${successMsg}`); },
    onError: () => toast.error("فشل الإنشاء"),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<T> & { id: string }) => {
      const { error } = await supabase.from(table as any).update(updates as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم التحديث"); },
    onError: () => toast.error("فشل التحديث"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم الحذف"); },
    onError: () => toast.error("فشل الحذف"),
  });

  return { data: query.data || [], isLoading: query.isLoading, create, update, remove, refetch: query.refetch };
}

export function useAcademyTransportTickets() {
  const crud = useCRUD<AcademyTransportTicket>("academy_transport_tickets", TRANSPORT_TICKETS_KEY, "البلاغ");
  return { tickets: crud.data, ...crud };
}

export function useAcademyMealTickets() {
  const crud = useCRUD<AcademyMealTicket>("academy_meal_tickets", MEAL_TICKETS_KEY, "البلاغ");
  return { tickets: crud.data, ...crud };
}

export function useAcademyVisitors() {
  const crud = useCRUD<AcademyVisitor>("academy_visitors", VISITORS_KEY, "الزائر");
  return { visitors: crud.data, ...crud };
}
