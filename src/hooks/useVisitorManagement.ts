import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

// ==================== Types ====================
export interface Visitor {
  id: string;
  visitor_number: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  id_type?: string | null;
  id_number?: string | null;
  organization?: string | null;
  job_title?: string | null;
  visitor_type: string;
  photo_url?: string | null;
  business_card_url?: string | null;
  is_vip: boolean;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Visit {
  id: string;
  visitor_id: string;
  visit_number: string;
  visit_date: string;
  visit_time?: string | null;
  purpose: string;
  host_name: string;
  host_department?: string | null;
  host_phone?: string | null;
  facility: string;
  companion_count: number;
  companion_details?: any;
  vehicle_plate?: string | null;
  badge_number?: string | null;
  arrival_time?: string | null;
  departure_time?: string | null;
  visit_start_time?: string | null;
  visit_end_time?: string | null;
  status: string;
  needs_tour: boolean;
  visit_sections?: any;
  escort_employee?: string | null;
  escort_department?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  visitor?: Visitor | null;
}

export interface Tour {
  id: string;
  visit_id: string;
  tour_number: string;
  tour_date: string;
  start_time?: string | null;
  duration_minutes: number;
  escort_employee?: string | null;
  responsible_department: string;
  sections_to_visit?: any;
  status: string;
  qr_code?: string | null;
  enable_reminder: boolean;
  reminder_sent: boolean;
  confirmation_sent: boolean;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  visit?: Visit & { visitor?: Visitor | null };
}

export interface TourStep {
  id: string;
  tour_id: string;
  step_id: string;
  step_label: string;
  step_order: number;
  status: string;
  completed_at?: string | null;
  skipped: boolean;
  skip_reason?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface VisitResult {
  id: string;
  visit_id: string;
  visit_result: string;
  interest_level?: string | null;
  wants_donation: boolean;
  wants_partnership: boolean;
  wants_volunteer: boolean;
  donation_amount?: number | null;
  partnership_type?: string | null;
  follow_up_date?: string | null;
  follow_up_notes?: string | null;
  closure_notes?: string | null;
  closed_by?: string | null;
  closed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisitFeedback {
  id: string;
  visit_id: string;
  feedback_number: string;
  overall_rating: number;
  reception_rating: number;
  organization_rating: number;
  presentation_rating: number;
  programs_rating: number;
  team_rating: number;
  best_aspect?: string | null;
  suggestions?: string | null;
  status: string;
  submitted_at?: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  visit?: Visit & { visitor?: Visitor | null };
}

export interface VisitorInteraction {
  id: string;
  visitor_id: string;
  visit_id?: string | null;
  interaction_type: string;
  channel: string;
  subject?: string | null;
  content?: string | null;
  performed_by?: string | null;
  interaction_date: string;
  follow_up_required: boolean;
  follow_up_date?: string | null;
  follow_up_status: string;
  attachments?: any;
  created_at: string;
  updated_at: string;
}

// Legacy compat type used across pages
export interface VisitorFull {
  id: string; // visit id
  visitor_id: string;
  visitor_number: string;
  visit_number: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  id_type?: string | null;
  id_number?: string | null;
  organization?: string | null;
  job_title?: string | null;
  visitor_type: string;
  purpose: string;
  host_name: string;
  host_department?: string | null;
  host_phone?: string | null;
  facility: string;
  visit_date: string;
  visit_time?: string | null;
  arrival_time?: string | null;
  departure_time?: string | null;
  visit_start_time?: string | null;
  visit_end_time?: string | null;
  status: string;
  badge_number?: string | null;
  vehicle_plate?: string | null;
  photo_url?: string | null;
  business_card_url?: string | null;
  companion_count: number;
  companion_details?: any;
  needs_tour: boolean;
  visit_sections?: any;
  escort_employee?: string | null;
  escort_department?: string | null;
  visit_result?: string | null;
  interest_level?: string | null;
  wants_donation: boolean;
  wants_partnership: boolean;
  wants_volunteer: boolean;
  closure_notes?: string | null;
  is_vip: boolean;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

// Helper to flatten visit+visitor+result into VisitorFull
function flattenVisit(visit: any): VisitorFull {
  const v = visit.visitor || {};
  const result = visit.visit_results?.[0] || {};
  return {
    id: visit.id,
    visitor_id: visit.visitor_id,
    visitor_number: v.visitor_number || "",
    visit_number: visit.visit_number || "",
    name: v.name || "",
    phone: v.phone,
    email: v.email,
    id_type: v.id_type,
    id_number: v.id_number,
    organization: v.organization,
    job_title: v.job_title,
    visitor_type: v.visitor_type || "زائر تعريفي",
    purpose: visit.purpose,
    host_name: visit.host_name,
    host_department: visit.host_department,
    host_phone: visit.host_phone,
    facility: visit.facility,
    visit_date: visit.visit_date,
    visit_time: visit.visit_time,
    arrival_time: visit.arrival_time,
    departure_time: visit.departure_time,
    visit_start_time: visit.visit_start_time,
    visit_end_time: visit.visit_end_time,
    status: visit.status,
    badge_number: visit.badge_number,
    vehicle_plate: visit.vehicle_plate,
    photo_url: v.photo_url,
    business_card_url: v.business_card_url,
    companion_count: visit.companion_count || 0,
    companion_details: visit.companion_details,
    needs_tour: visit.needs_tour || false,
    visit_sections: visit.visit_sections,
    escort_employee: visit.escort_employee,
    escort_department: visit.escort_department,
    visit_result: result.visit_result || null,
    interest_level: result.interest_level || null,
    wants_donation: result.wants_donation || false,
    wants_partnership: result.wants_partnership || false,
    wants_volunteer: result.wants_volunteer || false,
    closure_notes: result.closure_notes || null,
    is_vip: v.is_vip || false,
    notes: visit.notes,
    created_by: visit.created_by,
    created_at: visit.created_at,
    updated_at: visit.updated_at,
  };
}

// ==================== Visitors (base) ====================
export function useVisitors() {
  return useQuery({
    queryKey: ["visitors-base"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitors")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Visitor[];
    },
  });
}

// ==================== Visits (joined) ====================
export function useAllVisitors() {
  return useQuery({
    queryKey: ["visitors-full"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visits")
        .select("*, visitor:visitors(*), visit_results(*)")
        .order("visit_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(flattenVisit);
    },
  });
}

const invalidateAll = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["visitors-full"] });
  qc.invalidateQueries({ queryKey: ["visitors-base"] });
  qc.invalidateQueries({ queryKey: ["visits"] });
};

export function useCreateVisitorFull() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      name: string; purpose: string; host_name: string;
      phone?: string; email?: string; organization?: string; job_title?: string;
      visitor_type?: string; host_department?: string; host_phone?: string;
      facility?: string; visit_date?: string; visit_time?: string;
      vehicle_plate?: string; companion_count?: number; companion_details?: any;
      needs_tour?: boolean; visit_sections?: any; notes?: string;
    }) => {
      // Generate visitor number
      const { count: vCount } = await supabase.from("visitors").select("*", { count: "exact", head: true });
      const visitorNumber = `زو-${String((vCount || 0) + 1).padStart(4, "0")}`;

      // VIP check
      const vipKeywords = ["أمير", "وزير", "مدير عام", "رئيس مجلس", "رجل أعمال", "سفير", "محافظ"];
      const isVip = vipKeywords.some(k => input.job_title?.includes(k) || input.name?.includes(k))
        || input.visitor_type === "وفد رسمي";

      // 1. Insert visitor
      const { data: visitor, error: vErr } = await supabase
        .from("visitors")
        .insert({
          visitor_number: visitorNumber,
          name: input.name,
          phone: input.phone,
          email: input.email,
          organization: input.organization,
          job_title: input.job_title,
          visitor_type: input.visitor_type || "زائر تعريفي",
          purpose: input.purpose,
          host_name: input.host_name,
          host_department: input.host_department,
          host_phone: input.host_phone,
          facility: input.facility || "المبنى الرئيسي",
          visit_date: input.visit_date || new Date().toISOString().split("T")[0],
          visit_time: input.visit_time,
          companion_count: input.companion_count || 0,
          companion_details: input.companion_details || [],
          needs_tour: input.needs_tour || false,
          visit_sections: input.visit_sections || [],
          vehicle_plate: input.vehicle_plate,
          is_vip: isVip,
          notes: input.notes,
          status: "مسجل",
        } as any)
        .select()
        .single();
      if (vErr) throw vErr;

      // 2. Generate visit number
      const { count: visitCount } = await supabase.from("visits").select("*", { count: "exact", head: true });
      const visitNumber = `زي-${String((visitCount || 0) + 1).padStart(4, "0")}`;

      // 3. Insert visit
      const { data: visit, error: viErr } = await supabase
        .from("visits")
        .insert({
          visitor_id: visitor.id,
          visit_number: visitNumber,
          visit_date: input.visit_date || new Date().toISOString().split("T")[0],
          visit_time: input.visit_time,
          purpose: input.purpose,
          host_name: input.host_name,
          host_department: input.host_department,
          host_phone: input.host_phone,
          facility: input.facility || "المبنى الرئيسي",
          companion_count: input.companion_count || 0,
          companion_details: input.companion_details || [],
          vehicle_plate: input.vehicle_plate,
          needs_tour: input.needs_tour || false,
          visit_sections: input.visit_sections || [],
          notes: input.notes,
          status: "مسجل",
        } as any)
        .select()
        .single();
      if (viErr) throw viErr;

      return { visitor, visit, isVip, visitorNumber };
    },
    onSuccess: (result) => {
      invalidateAll(queryClient);
      toast.success(`تم تسجيل الزائر بنجاح - رقم الزائر: ${result.visitorNumber}`);
      if (result.isVip) {
        toast.warning("⚠️ تنبيه VIP: تم تسجيل زائر مهم - يرجى إبلاغ الإدارة");
      }
    },
    onError: (error) => toast.error("فشل تسجيل الزائر", { description: error.message }),
  });
}

export function useUpdateVisitStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Visit>) => {
      const { data, error } = await supabase
        .from("visits")
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success("تم تحديث الزيارة");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

// Compat alias
export const useUpdateVisitorFull = useUpdateVisitStatus;

export function useEditVisitorFull() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ visitId, visitorId, ...input }: {
      visitId: string;
      visitorId: string;
      name?: string; phone?: string; email?: string; organization?: string; job_title?: string;
      visitor_type?: string; purpose?: string; host_name?: string; host_department?: string;
      host_phone?: string; facility?: string; visit_date?: string; visit_time?: string;
      vehicle_plate?: string; companion_count?: number; companion_details?: any;
      needs_tour?: boolean; visit_sections?: any; notes?: string;
    }) => {
      const now = new Date().toISOString();

      // Update visitors table (personal info)
      const visitorFields: any = {};
      if (input.name !== undefined) visitorFields.name = input.name;
      if (input.phone !== undefined) visitorFields.phone = input.phone;
      if (input.email !== undefined) visitorFields.email = input.email;
      if (input.organization !== undefined) visitorFields.organization = input.organization;
      if (input.job_title !== undefined) visitorFields.job_title = input.job_title;
      if (input.visitor_type !== undefined) visitorFields.visitor_type = input.visitor_type;
      if (input.purpose !== undefined) visitorFields.purpose = input.purpose;
      if (input.host_name !== undefined) visitorFields.host_name = input.host_name;
      if (input.host_department !== undefined) visitorFields.host_department = input.host_department;
      if (input.host_phone !== undefined) visitorFields.host_phone = input.host_phone;
      if (input.facility !== undefined) visitorFields.facility = input.facility;
      if (input.visit_date !== undefined) visitorFields.visit_date = input.visit_date;
      if (input.visit_time !== undefined) visitorFields.visit_time = input.visit_time;
      if (input.vehicle_plate !== undefined) visitorFields.vehicle_plate = input.vehicle_plate;
      if (input.companion_count !== undefined) visitorFields.companion_count = input.companion_count;
      if (input.companion_details !== undefined) visitorFields.companion_details = input.companion_details;
      if (input.needs_tour !== undefined) visitorFields.needs_tour = input.needs_tour;
      if (input.visit_sections !== undefined) visitorFields.visit_sections = input.visit_sections;
      if (input.notes !== undefined) visitorFields.notes = input.notes;
      visitorFields.updated_at = now;

      const { error: vErr } = await supabase
        .from("visitors")
        .update(visitorFields as any)
        .eq("id", visitorId);
      if (vErr) throw vErr;

      // Update visits table (visit-specific info)
      const visitFields: any = { updated_at: now };
      if (input.purpose !== undefined) visitFields.purpose = input.purpose;
      if (input.host_name !== undefined) visitFields.host_name = input.host_name;
      if (input.host_department !== undefined) visitFields.host_department = input.host_department;
      if (input.host_phone !== undefined) visitFields.host_phone = input.host_phone;
      if (input.facility !== undefined) visitFields.facility = input.facility;
      if (input.visit_date !== undefined) visitFields.visit_date = input.visit_date;
      if (input.visit_time !== undefined) visitFields.visit_time = input.visit_time;
      if (input.companion_count !== undefined) visitFields.companion_count = input.companion_count;
      if (input.companion_details !== undefined) visitFields.companion_details = input.companion_details;
      if (input.vehicle_plate !== undefined) visitFields.vehicle_plate = input.vehicle_plate;
      if (input.needs_tour !== undefined) visitFields.needs_tour = input.needs_tour;
      if (input.visit_sections !== undefined) visitFields.visit_sections = input.visit_sections;
      if (input.notes !== undefined) visitFields.notes = input.notes;

      const { error: viErr } = await supabase
        .from("visits")
        .update(visitFields as any)
        .eq("id", visitId);
      if (viErr) throw viErr;
    },
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success("تم تحديث بيانات الزائر بنجاح");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

export function useStartVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, escort_employee }: { id: string; escort_employee?: string }) => {
      const now = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
      const badgeNumber = `V-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      const { data, error } = await supabase
        .from("visits")
        .update({
          status: "داخل المبنى",
          arrival_time: now,
          visit_start_time: now,
          badge_number: badgeNumber,
          escort_employee,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success("تم بدء الزيارة");
    },
    onError: (error) => toast.error("فشل بدء الزيارة", { description: error.message }),
  });
}

export function useCloseVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, visit_result, interest_level, wants_donation, wants_partnership, wants_volunteer, closure_notes }: {
      id: string;
      visit_result?: string;
      interest_level?: string;
      wants_donation?: boolean;
      wants_partnership?: boolean;
      wants_volunteer?: boolean;
      closure_notes?: string;
    }) => {
      const now = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
      
      // Update visit status
      const { error: vErr } = await supabase
        .from("visits")
        .update({
          status: "غادر",
          departure_time: now,
          visit_end_time: now,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", id);
      if (vErr) throw vErr;

      // Create visit result
      if (visit_result) {
        const { error: rErr } = await supabase
          .from("visit_results")
          .insert({
            visit_id: id,
            visit_result,
            interest_level: interest_level || "متوسط",
            wants_donation: wants_donation || false,
            wants_partnership: wants_partnership || false,
            wants_volunteer: wants_volunteer || false,
            closure_notes,
          } as any);
        if (rErr) throw rErr;
      }

      return { id };
    },
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success("تم إغلاق الزيارة");
    },
    onError: (error) => toast.error("فشل إغلاق الزيارة", { description: error.message }),
  });
}

export function useDeleteVisitorFull() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (visitId: string) => {
      // Delete visit (cascades to results, feedback, etc.)
      const { error } = await supabase.from("visits").delete().eq("id", visitId);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success("تم حذف سجل الزيارة");
    },
    onError: (error) => toast.error("فشل الحذف", { description: error.message }),
  });
}

// ==================== Tours (replaces visit_schedules) ====================
export function useTours() {
  return useQuery({
    queryKey: ["tours"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tours")
        .select("*, visit:visits(*, visitor:visitors(*))")
        .order("tour_date", { ascending: false });
      if (error) throw error;
      return data as Tour[];
    },
  });
}

// Compat alias
export const useVisitSchedules = useTours;

export function useCreateTour() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      visit_id: string;
      tour_date: string;
      start_time?: string;
      duration_minutes?: number;
      escort_employee?: string;
      responsible_department?: string;
      sections_to_visit?: any;
      enable_reminder?: boolean;
      notes?: string;
    }) => {
      const { count } = await supabase.from("tours").select("*", { count: "exact", head: true });
      const tourNumber = `جو-${String((count || 0) + 1).padStart(4, "0")}`;
      const { data, error } = await supabase
        .from("tours")
        .insert({
          tour_number: tourNumber,
          visit_id: input.visit_id,
          tour_date: input.tour_date,
          start_time: input.start_time,
          duration_minutes: input.duration_minutes || 30,
          escort_employee: input.escort_employee,
          responsible_department: input.responsible_department || "العلاقات العامة",
          sections_to_visit: input.sections_to_visit || [],
          enable_reminder: input.enable_reminder ?? true,
          notes: input.notes,
          status: "مجدولة",
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tours"] });
      toast.success("تم جدولة الجولة بنجاح");
    },
    onError: (error) => toast.error("فشل الجدولة", { description: error.message }),
  });
}

// Compat alias
export const useCreateSchedule = useCreateTour;

export function useUpdateTour() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Tour>) => {
      const { data, error } = await supabase
        .from("tours")
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tours"] });
      toast.success("تم تحديث الجولة");
    },
    onError: (error) => toast.error("فشل التحديث", { description: error.message }),
  });
}

// Compat alias  
export const useUpdateSchedule = useUpdateTour;

// ==================== Tour Progress ====================
export function useTourProgress(tourId?: string) {
  return useQuery({
    queryKey: ["tour-progress", tourId],
    enabled: !!tourId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tour_progress")
        .select("*")
        .eq("tour_id", tourId!)
        .order("step_order", { ascending: true });
      if (error) throw error;
      return data as TourStep[];
    },
  });
}

export function useCreateTourSteps() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (steps: { tour_id: string; step_id: string; step_label: string; step_order: number }[]) => {
      const { data, error } = await supabase
        .from("tour_progress")
        .insert(steps as any)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tour-progress"] });
    },
  });
}

export function useUpdateTourStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<TourStep>) => {
      const { data, error } = await supabase
        .from("tour_progress")
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tour-progress"] });
    },
  });
}

// ==================== Visit Feedback (replaces visit_evaluations) ====================
export function useVisitFeedback() {
  return useQuery({
    queryKey: ["visit-feedback"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visit_feedback")
        .select("*, visit:visits(*, visitor:visitors(*))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as VisitFeedback[];
    },
  });
}

// Compat alias
export const useVisitEvaluations = useVisitFeedback;

export function useCreateFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      visit_id: string;
      overall_rating?: number;
      reception_rating?: number;
      organization_rating?: number;
      presentation_rating?: number;
      programs_rating?: number;
      team_rating?: number;
      facility_rating?: number;
      communication_rating?: number;
      best_aspect?: string;
      best_aspect_choice?: string;
      interest_areas?: string[];
      support_likelihood?: string;
      nps_score?: number;
      suggestions?: string;
    }) => {
      const { count } = await supabase.from("visit_feedback").select("*", { count: "exact", head: true });
      const feedbackNumber = `تق-${String((count || 0) + 1).padStart(4, "0")}`;
      const { data, error } = await supabase
        .from("visit_feedback")
        .insert({
          feedback_number: feedbackNumber,
          visit_id: input.visit_id,
          overall_rating: input.overall_rating || 0,
          reception_rating: input.reception_rating || 0,
          organization_rating: input.organization_rating || 0,
          presentation_rating: input.presentation_rating || 0,
          programs_rating: input.programs_rating || 0,
          team_rating: input.team_rating || 0,
          facility_rating: input.facility_rating || 0,
          communication_rating: input.communication_rating || 0,
          best_aspect: input.best_aspect,
          best_aspect_choice: input.best_aspect_choice,
          interest_areas: input.interest_areas || [],
          support_likelihood: input.support_likelihood,
          nps_score: input.nps_score,
          suggestions: input.suggestions,
          status: "مقدم",
          submitted_at: new Date().toISOString(),
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visit-feedback"] });
      toast.success("تم حفظ التقييم بنجاح");
    },
    onError: (error) => toast.error("فشل حفظ التقييم", { description: error.message }),
  });
}

// Compat alias
export const useCreateEvaluation = useCreateFeedback;

// ==================== Visitor Interactions ====================
export function useVisitorInteractions(visitorId?: string) {
  return useQuery({
    queryKey: ["visitor-interactions", visitorId],
    queryFn: async () => {
      let query = supabase
        .from("visitor_interactions")
        .select("*")
        .order("interaction_date", { ascending: false });
      if (visitorId) query = query.eq("visitor_id", visitorId);
      const { data, error } = await query;
      if (error) throw error;
      return data as VisitorInteraction[];
    },
  });
}

export function useCreateInteraction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<VisitorInteraction> & { visitor_id: string }) => {
      const { data, error } = await supabase
        .from("visitor_interactions")
        .insert({
          visitor_id: input.visitor_id,
          visit_id: input.visit_id,
          interaction_type: input.interaction_type || "ملاحظة",
          channel: input.channel || "شخصي",
          subject: input.subject,
          content: input.content,
          performed_by: input.performed_by,
          follow_up_required: input.follow_up_required || false,
          follow_up_date: input.follow_up_date,
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitor-interactions"] });
      toast.success("تم حفظ التواصل");
    },
    onError: (error) => toast.error("فشل الحفظ", { description: error.message }),
  });
}

// ==================== Visit Results ====================
export function useVisitResults() {
  return useQuery({
    queryKey: ["visit-results"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visit_results")
        .select("*, visit:visits(*, visitor:visitors(*))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as (VisitResult & { visit?: Visit & { visitor?: Visitor } })[];
    },
  });
}

// Legacy compat - VisitEvaluation type mapped to VisitFeedback
export type VisitEvaluation = VisitFeedback;
export type VisitSchedule = Tour;
