import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import type { Json } from "@/integrations/supabase/types";

async function requireAuthenticatedUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("يجب تسجيل الدخول أولاً لإكمال العملية");
  }
  return data.user.id;
}

// ==================== Types ====================
export interface EventRequest {
  id: string;
  request_number: string;
  title: string;
  event_type: string;
  description?: string | null;
  objective?: string | null;
  target_audience?: string | null;
  expected_attendees: number;
  event_date: string;
  start_time?: string | null;
  end_time?: string | null;
  duration_days: number;
  venue_type: string;
  preferred_venue?: string | null;
  requires_transportation: boolean;
  requires_hospitality: boolean;
  requires_accommodation: boolean;
  requires_equipment: boolean;
  special_requirements?: string | null;
  estimated_budget: number;
  department?: string | null;
  requested_by: string;
  requester_phone?: string | null;
  requester_email?: string | null;
  status: string;
  priority: string;
  approval_status: string;
  approved_by?: string | null;
  approval_date?: string | null;
  rejection_reason?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventPlan {
  id: string;
  plan_number: string;
  event_request_id?: string | null;
  event_request?: EventRequest | null;
  title: string;
  event_date: string;
  venue?: string | null;
  venue_address?: string | null;
  coordinator_name?: string | null;
  coordinator_phone?: string | null;
  schedule: Json;
  team_members: Json;
  resources: Json;
  cost_items: Json;
  estimated_total: number;
  approved_budget: number;
  risks: Json;
  contingency_plans?: string | null;
  status: string;
  approval_status: string;
  approved_by?: string | null;
  approval_date?: string | null;
  notes?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventBooking {
  id: string;
  booking_number: string;
  event_request_id?: string | null;
  event_plan_id?: string | null;
  booking_type: string;
  item_name: string;
  provider_vendor?: string | null;
  provider_contact?: string | null;
  room_id?: string | null;
  booking_date: string;
  check_in_date?: string | null;
  check_out_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  currency: string;
  pickup_location?: string | null;
  dropoff_location?: string | null;
  vehicle_type?: string | null;
  passengers?: number | null;
  room_type?: string | null;
  meal_plan?: string | null;
  guests: Json;
  confirmation_number?: string | null;
  payment_status: string;
  payment_method?: string | null;
  invoice_number?: string | null;
  status: string;
  notes?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventOperation {
  id: string;
  operation_number: string;
  event_request_id?: string | null;
  event_plan_id?: string | null;
  operation_type: string;
  title: string;
  description?: string | null;
  scheduled_date: string;
  scheduled_time?: string | null;
  actual_start_time?: string | null;
  actual_end_time?: string | null;
  location?: string | null;
  assigned_to?: string | null;
  team_members: Json;
  equipment_list: Json;
  materials_list: Json;
  status: string;
  progress_percentage: number;
  notes?: string | null;
  issues: Json;
  checklist: Json;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventEvaluation {
  id: string;
  evaluation_number: string;
  event_request_id?: string | null;
  event_plan_id?: string | null;
  actual_costs: Json;
  total_actual_cost: number;
  budget_variance: number;
  variance_percentage: number;
  variance_reasons?: string | null;
  actual_attendees?: number | null;
  attendees_variance?: number | null;
  overall_rating?: number | null;
  objective_achieved?: boolean | null;
  objective_achievement_notes?: string | null;
  vendor_evaluations: Json;
  attendee_satisfaction_score?: number | null;
  feedback_summary?: string | null;
  lessons_learned: Json;
  improvement_suggestions: Json;
  recommendations?: string | null;
  final_report_url?: string | null;
  photo_gallery: Json;
  status: string;
  submitted_by?: string | null;
  submitted_at?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventCorrespondence {
  id: string;
  reference_number: string;
  event_request_id?: string | null;
  correspondence_type: string;
  subject: string;
  recipient_type?: string | null;
  recipient_name?: string | null;
  recipient_organization?: string | null;
  recipient_email?: string | null;
  recipient_phone?: string | null;
  content?: string | null;
  sent_date?: string | null;
  sent_by?: string | null;
  received_date?: string | null;
  received_from?: string | null;
  status: string;
  requires_response: boolean;
  response_deadline?: string | null;
  response_received: boolean;
  response_date?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventPurchase {
  id: string;
  purchase_number: string;
  event_request_id?: string | null;
  event_plan_id?: string | null;
  category: string;
  description?: string | null;
  vendor?: string | null;
  amount: number;
  invoice_number?: string | null;
  invoice_date?: string | null;
  requested_by?: string | null;
  approved_by?: string | null;
  approval_date?: string | null;
  status: string;
  budget_code?: string | null;
  notes?: string | null;
  attachments: Json;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

// ==================== Event Requests ====================
export function useEventRequests() {
  return useQuery({
    queryKey: ["event-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventRequest[];
    },
  });
}

export function useCreateEventRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: {
      title: string;
      event_type?: string;
      description?: string;
      objective?: string;
      expected_attendees?: number;
      event_date: string;
      start_time?: string;
      end_time?: string;
      venue_type?: string;
      preferred_venue?: string;
      requires_transportation?: boolean;
      requires_hospitality?: boolean;
      requires_accommodation?: boolean;
      requires_equipment?: boolean;
      special_requirements?: string;
      estimated_budget?: number;
      department?: string;
      requested_by: string;
      requester_phone?: string;
      requester_email?: string;
      priority?: string;
    }) => {
      const { count } = await supabase.from("event_requests").select("*", { count: "exact", head: true });
      const requestNumber = `EV-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_requests")
        .insert({
          request_number: requestNumber,
          title: request.title,
          event_type: request.event_type || "لقاء",
          description: request.description,
          objective: request.objective,
          expected_attendees: request.expected_attendees || 10,
          event_date: request.event_date,
          start_time: request.start_time,
          end_time: request.end_time,
          venue_type: request.venue_type || "داخلي",
          preferred_venue: request.preferred_venue,
          requires_transportation: request.requires_transportation || false,
          requires_hospitality: request.requires_hospitality || false,
          requires_accommodation: request.requires_accommodation || false,
          requires_equipment: request.requires_equipment || false,
          special_requirements: request.special_requirements,
          estimated_budget: request.estimated_budget || 0,
          department: request.department,
          requested_by: request.requested_by,
          requester_phone: request.requester_phone,
          requester_email: request.requester_email,
          priority: request.priority || "عادية",
          status: "مسودة",
          approval_status: "بانتظار",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-requests"] });
      toast.success("تم إنشاء طلب الفعالية بنجاح");
    },
    onError: (error) => toast.error("فشل إنشاء الطلب", { description: error.message }),
  });
}

export function useUpdateEventRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventRequest>) => {
      const { data, error } = await supabase
        .from("event_requests")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-requests"] });
      toast.success("تم تحديث الطلب");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-requests"] });
      toast.success("تم حذف الطلب");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}

// ==================== Event Plans ====================
export function useEventPlans() {
  return useQuery({
    queryKey: ["event-plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_plans")
        .select("*, event_request:event_requests(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventPlan[];
    },
  });
}

export function useCreateEventPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (plan: {
      event_request_id?: string;
      title: string;
      event_date: string;
      venue?: string;
      venue_address?: string;
      coordinator_name?: string;
      coordinator_phone?: string;
      schedule?: Json;
      team_members?: Json;
      resources?: Json;
      cost_items?: Json;
      estimated_total?: number;
      risks?: Json;
      contingency_plans?: string;
      notes?: string;
    }) => {
      const { count } = await supabase.from("event_plans").select("*", { count: "exact", head: true });
      const planNumber = `PL-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_plans")
        .insert({
          plan_number: planNumber,
          event_request_id: plan.event_request_id,
          title: plan.title,
          event_date: plan.event_date,
          venue: plan.venue,
          venue_address: plan.venue_address,
          coordinator_name: plan.coordinator_name,
          coordinator_phone: plan.coordinator_phone,
          schedule: plan.schedule || [],
          team_members: plan.team_members || [],
          resources: plan.resources || [],
          cost_items: plan.cost_items || [],
          estimated_total: plan.estimated_total || 0,
          risks: plan.risks || [],
          contingency_plans: plan.contingency_plans,
          notes: plan.notes,
          status: "مسودة",
          approval_status: "بانتظار",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-plans"] });
      toast.success("تم إنشاء خطة التشغيل");
    },
    onError: (error) => toast.error("فشل إنشاء الخطة", { description: error.message }),
  });
}

export function useUpdateEventPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventPlan>) => {
      const { data, error } = await supabase
        .from("event_plans")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-plans"] });
      toast.success("تم تحديث الخطة");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_plans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-plans"] });
      toast.success("تم حذف الخطة");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}


export function useEventBookings() {
  return useQuery({
    queryKey: ["event-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_bookings")
        .select("*")
        .order("booking_date", { ascending: false });
      if (error) throw error;
      return data as EventBooking[];
    },
  });
}

export function useCreateEventBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (booking: {
      event_request_id?: string;
      event_plan_id?: string;
      booking_type: string;
      item_name: string;
      provider_vendor?: string;
      room_id?: string;
      booking_date: string;
      check_in_date?: string;
      check_out_date?: string;
      start_time?: string;
      end_time?: string;
      quantity?: number;
      unit_cost?: number;
      total_cost?: number;
      pickup_location?: string;
      dropoff_location?: string;
      vehicle_type?: string;
      passengers?: number;
      room_type?: string;
      notes?: string;
    }) => {
      const { count } = await supabase.from("event_bookings").select("*", { count: "exact", head: true });
      const bookingNumber = `BK-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_bookings")
        .insert({
          booking_number: bookingNumber,
          event_request_id: booking.event_request_id,
          event_plan_id: booking.event_plan_id,
          booking_type: booking.booking_type,
          item_name: booking.item_name,
          provider_vendor: booking.provider_vendor,
          room_id: booking.room_id,
          booking_date: booking.booking_date,
          check_in_date: booking.check_in_date,
          check_out_date: booking.check_out_date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          quantity: booking.quantity || 1,
          unit_cost: booking.unit_cost || 0,
          total_cost: booking.total_cost || 0,
          pickup_location: booking.pickup_location,
          dropoff_location: booking.dropoff_location,
          vehicle_type: booking.vehicle_type,
          passengers: booking.passengers,
          room_type: booking.room_type,
          notes: booking.notes,
          status: "مبدئي",
          payment_status: "غير مدفوع",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-bookings"] });
      toast.success("تم إنشاء الحجز");
    },
    onError: (error) => toast.error("فشل إنشاء الحجز", { description: error.message }),
  });
}

export function useUpdateEventBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventBooking>) => {
      const { data, error } = await supabase
        .from("event_bookings")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-bookings"] });
      toast.success("تم تحديث الحجز");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_bookings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-bookings"] });
      toast.success("تم حذف الحجز");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}

// ==================== Event Operations ====================
export function useEventOperations() {
  return useQuery({
    queryKey: ["event-operations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_operations")
        .select("*, event_request:event_requests(title, request_number)")
        .order("scheduled_date", { ascending: true });
      if (error) throw error;
      return data as EventOperation[];
    },
  });
}

export function useCreateEventOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (operation: {
      event_request_id?: string;
      event_plan_id?: string;
      operation_type: string;
      title: string;
      description?: string;
      scheduled_date: string;
      scheduled_time?: string;
      location?: string;
      assigned_to?: string;
      team_members?: Json;
      equipment_list?: Json;
      materials_list?: Json;
      checklist?: Json;
      notes?: string;
    }) => {
      const { count } = await supabase.from("event_operations").select("*", { count: "exact", head: true });
      const operationNumber = `OP-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_operations")
        .insert({
          operation_number: operationNumber,
          event_request_id: operation.event_request_id,
          event_plan_id: operation.event_plan_id,
          operation_type: operation.operation_type,
          title: operation.title,
          description: operation.description,
          scheduled_date: operation.scheduled_date,
          scheduled_time: operation.scheduled_time,
          location: operation.location,
          assigned_to: operation.assigned_to,
          team_members: operation.team_members || [],
          equipment_list: operation.equipment_list || [],
          materials_list: operation.materials_list || [],
          checklist: operation.checklist || [],
          notes: operation.notes,
          status: "مجدولة",
          progress_percentage: 0,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-operations"] });
      toast.success("تم إنشاء العملية");
    },
    onError: (error) => toast.error("فشل إنشاء العملية", { description: error.message }),
  });
}

export function useUpdateEventOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventOperation>) => {
      const { data, error } = await supabase
        .from("event_operations")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-operations"] });
      toast.success("تم تحديث العملية");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventOperation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_operations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-operations"] });
      toast.success("تم حذف العملية");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}


export function useEventEvaluations() {
  return useQuery({
    queryKey: ["event-evaluations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_evaluations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventEvaluation[];
    },
  });
}

export function useCreateEventEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (evaluation: Partial<EventEvaluation>) => {
      const { count } = await supabase.from("event_evaluations").select("*", { count: "exact", head: true });
      const evaluationNumber = `EVL-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_evaluations")
        .insert({ ...evaluation, evaluation_number: evaluationNumber })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-evaluations"] });
      toast.success("تم إنشاء التقييم");
    },
    onError: (error) => toast.error("فشل إنشاء التقييم", { description: error.message }),
  });
}

export function useUpdateEventEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventEvaluation>) => {
      const { data, error } = await supabase
        .from("event_evaluations")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-evaluations"] });
      toast.success("تم تحديث التقييم");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("event_evaluations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-evaluations"] });
      toast.success("تم حذف التقييم");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}

// ==================== Event Correspondence ====================
export function useEventCorrespondence() {
  return useQuery({
    queryKey: ["event-correspondence"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_correspondence")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventCorrespondence[];
    },
  });
}

export function useCreateEventCorrespondence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (correspondence: {
      event_request_id?: string;
      correspondence_type: string;
      subject: string;
      recipient_type?: string;
      recipient_name?: string;
      recipient_organization?: string;
      recipient_email?: string;
      recipient_phone?: string;
      content?: string;
      sent_by?: string;
      requires_response?: boolean;
      response_deadline?: string;
    }) => {
      const { count } = await supabase.from("event_correspondence").select("*", { count: "exact", head: true });
      const referenceNumber = `COR-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("event_correspondence")
        .insert({
          reference_number: referenceNumber,
          event_request_id: correspondence.event_request_id,
          correspondence_type: correspondence.correspondence_type,
          subject: correspondence.subject,
          recipient_type: correspondence.recipient_type,
          recipient_name: correspondence.recipient_name,
          recipient_organization: correspondence.recipient_organization,
          recipient_email: correspondence.recipient_email,
          recipient_phone: correspondence.recipient_phone,
          content: correspondence.content,
          sent_by: correspondence.sent_by,
          requires_response: correspondence.requires_response || false,
          response_deadline: correspondence.response_deadline,
          status: "مسودة",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-correspondence"] });
      toast.success("تم إنشاء المراسلة");
    },
    onError: (error) => toast.error("فشل إنشاء المراسلة", { description: error.message }),
  });
}

export function useUpdateEventCorrespondence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventCorrespondence>) => {
      const { data, error } = await supabase
        .from("event_correspondence")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-correspondence"] });
      toast.success("تم تحديث المراسلة");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

// ==================== Event Purchases ====================
export function useEventPurchases() {
  return useQuery({
    queryKey: ["event-purchases"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_purchases")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventPurchase[];
    },
  });
}

export function useCreateEventPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (purchase: {
      event_request_id?: string;
      event_plan_id?: string;
      category: string;
      description?: string;
      vendor?: string;
      amount: number;
      invoice_number?: string;
      invoice_date?: string;
      requested_by?: string;
      budget_code?: string;
      notes?: string;
    }) => {
      const userId = await requireAuthenticatedUserId();
      const { count } = await supabase.from("event_purchases").select("*", { count: "exact", head: true });
      const purchaseNumber = `EP-${String((count || 0) + 1).padStart(4, "0")}`;

      const { data, error } = await supabase
        .from("event_purchases")
        .insert({
          purchase_number: purchaseNumber,
          event_request_id: purchase.event_request_id,
          event_plan_id: purchase.event_plan_id,
          category: purchase.category,
          description: purchase.description,
          vendor: purchase.vendor,
          amount: purchase.amount,
          invoice_number: purchase.invoice_number,
          invoice_date: purchase.invoice_date,
          requested_by: purchase.requested_by,
          budget_code: purchase.budget_code,
          notes: purchase.notes,
          status: "مسودة",
          created_by: userId,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-purchases"] });
      toast.success("تم إنشاء طلب الشراء");
    },
    onError: (error) => toast.error("فشل إنشاء طلب الشراء", { description: error.message }),
  });
}

export function useUpdateEventPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<EventPurchase>) => {
      await requireAuthenticatedUserId();
      const { data, error } = await supabase
        .from("event_purchases")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-purchases"] });
      toast.success("تم تحديث طلب الشراء");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useDeleteEventPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await requireAuthenticatedUserId();
      const { error } = await supabase.from("event_purchases").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-purchases"] });
      toast.success("تم حذف طلب الشراء");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}

// ==================== Events Stats ====================
export function useEventsStats() {
  const { data: requests } = useEventRequests();
  const { data: plans } = useEventPlans();
  const { data: bookings } = useEventBookings();
  const { data: operations } = useEventOperations();
  const { data: evaluations } = useEventEvaluations();
  const { data: purchases } = useEventPurchases();

  const today = new Date().toISOString().split("T")[0];
  
  return {
    totalRequests: requests?.length || 0,
    pendingRequests: requests?.filter(r => r.approval_status === "بانتظار").length || 0,
    approvedRequests: requests?.filter(r => r.approval_status === "معتمد").length || 0,
    upcomingEvents: requests?.filter(r => r.event_date >= today && r.status === "مؤكد").length || 0,
    totalPlans: plans?.length || 0,
    pendingPlans: plans?.filter(p => p.approval_status === "بانتظار").length || 0,
    totalBookings: bookings?.length || 0,
    confirmedBookings: bookings?.filter(b => b.status === "مؤكد").length || 0,
    pendingBookings: bookings?.filter(b => b.status === "مبدئي").length || 0,
    activeOperations: operations?.filter(o => o.status === "قيد التنفيذ").length || 0,
    completedOperations: operations?.filter(o => o.status === "مكتملة").length || 0,
    totalEvaluations: evaluations?.length || 0,
    totalEstimatedBudget: requests?.reduce((sum, r) => sum + (r.estimated_budget || 0), 0) || 0,
    totalActualCost: evaluations?.reduce((sum, e) => sum + (e.total_actual_cost || 0), 0) || 0,
    totalPurchases: purchases?.length || 0,
    totalPurchaseAmount: purchases?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0,
    approvedPurchases: purchases?.filter(p => p.status === "معتمد" || p.status === "مصروف").length || 0,
  };
}

// ==================== AI Integration ====================
export function useEventsAI() {
  return useMutation({
    mutationFn: async (params: {
      type: "generate_plan" | "estimate_cost" | "suggest_vendors" | "analyze_event" | "lessons_learned";
      context: Record<string, unknown>;
    }) => {
      const { data, error } = await supabase.functions.invoke("events-ai", {
        body: params,
      });
      if (error) throw error;
      return data;
    },
    onError: (error) => {
      toast.error("فشل الحصول على اقتراحات الذكاء الاصطناعي", { description: error.message });
    },
  });
}
