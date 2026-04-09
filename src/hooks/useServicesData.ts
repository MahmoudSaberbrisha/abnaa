import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import type { Json } from "@/integrations/supabase/types";

// ==================== Types ====================
export interface MeetingRoom {
  id: string;
  name: string;
  name_en?: string | null;
  facility: string;
  floor: number;
  capacity: number;
  equipment: Json;
  amenities: Json;
  status: string;
  image_url?: string | null;
  notes?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoomBooking {
  id: string;
  booking_number: string;
  room_id: string;
  room?: MeetingRoom | null;
  title: string;
  organizer: string;
  organizer_department?: string | null;
  organizer_phone?: string | null;
  organizer_email?: string | null;
  booking_date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  meeting_type?: string | null;
  requirements?: Json;
  status: string;
  hospitality_needs?: string | null;
  hospitality_status?: string | null;
  setup_requirements?: string | null;
  is_recurring?: boolean;
  recurrence_pattern?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Visitor {
  id: string;
  visitor_number: string;
  name: string;
  id_type?: string | null;
  id_number?: string | null;
  organization?: string | null;
  purpose: string;
  host_name: string;
  host_department?: string | null;
  host_phone?: string | null;
  facility: string;
  visit_date: string;
  arrival_time?: string | null;
  departure_time?: string | null;
  status: string;
  badge_number?: string | null;
  vehicle_plate?: string | null;
  photo_url?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface HospitalityRequest {
  id: string;
  request_number: string;
  booking_id?: string | null;
  booking?: RoomBooking | null;
  request_type: string;
  items: Json;
  quantity_persons: number;
  delivery_date: string;
  delivery_time?: string | null;
  delivery_location?: string | null;
  special_instructions?: string | null;
  status: string;
  assigned_to?: string | null;
  estimated_cost: number;
  actual_cost: number;
  rating?: number | null;
  feedback?: string | null;
  completed_at?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

// ==================== Rooms ====================
export function useMeetingRooms() {
  return useQuery({
    queryKey: ["meeting-rooms"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meeting_rooms")
        .select("*")
        .eq("is_active", true)
        .order("facility", { ascending: true })
        .order("floor", { ascending: true });
      
      if (error) throw error;
      return data as MeetingRoom[];
    },
  });
}

export function useCreateRoom() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (room: {
      name: string;
      name_en?: string;
      facility: string;
      floor: number;
      capacity: number;
      equipment?: Json;
      amenities?: Json;
      status?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from("meeting_rooms")
        .insert({
          name: room.name,
          name_en: room.name_en,
          facility: room.facility,
          floor: room.floor,
          capacity: room.capacity,
          equipment: room.equipment || [],
          amenities: room.amenities || [],
          status: room.status || "متاح",
          notes: room.notes,
          is_active: true,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم إضافة القاعة بنجاح");
    },
    onError: (error) => {
      toast.error("فشل إضافة القاعة", { description: error.message });
    },
  });
}

export function useUpdateRoom() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      name: string;
      facility: string;
      floor: number;
      capacity: number;
      equipment: Json;
      amenities: Json;
      status: string;
      notes: string;
      is_active: boolean;
    }>) => {
      const { data, error } = await supabase
        .from("meeting_rooms")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم تحديث القاعة");
    },
    onError: (error) => {
      toast.error("فشل تحديث القاعة", { description: error.message });
    },
  });
}

// ==================== Bookings ====================
export function useRoomBookings() {
  return useQuery({
    queryKey: ["room-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("room_bookings")
        .select(`*, room:meeting_rooms(*)`)
        .order("booking_date", { ascending: false })
        .order("start_time", { ascending: true });
      
      if (error) throw error;
      return data as RoomBooking[];
    },
  });
}

export function useCheckBookingConflict() {
  return async (roomId: string, bookingDate: string, startTime: string, endTime: string, excludeId?: string) => {
    const { data, error } = await supabase
      .from("room_bookings")
      .select("id, booking_number, title, start_time, end_time")
      .eq("room_id", roomId)
      .eq("booking_date", bookingDate)
      .neq("status", "ملغى");

    if (error) throw error;

    const conflicts = (data || []).filter(b => {
      if (excludeId && b.id === excludeId) return false;
      // Check time overlap
      return b.start_time < endTime && b.end_time > startTime;
    });

    return conflicts;
  };
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  const checkConflict = useCheckBookingConflict();
  
  return useMutation({
    mutationFn: async (booking: {
      room_id: string;
      title: string;
      organizer: string;
      organizer_department?: string;
      organizer_phone?: string;
      organizer_email?: string;
      booking_date: string;
      start_time: string;
      end_time: string;
      attendees: number;
      meeting_type?: string;
      requirements?: Json;
      hospitality_needs?: string;
      setup_requirements?: string;
      is_recurring?: boolean;
      recurrence_pattern?: string;
    }) => {
      // Check for conflicts
      const conflicts = await checkConflict(
        booking.room_id,
        booking.booking_date,
        booking.start_time,
        booking.end_time
      );

      if (conflicts.length > 0) {
        const conflictInfo = conflicts.map(c => `${c.title} (${c.start_time}-${c.end_time})`).join("، ");
        throw new Error(`يوجد تعارض مع حجوزات قائمة: ${conflictInfo}`);
      }

      // Generate booking number
      const { count } = await supabase
        .from("room_bookings")
        .select("*", { count: "exact", head: true });
      
      const bookingNumber = `حج-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("room_bookings")
        .insert({
          booking_number: bookingNumber,
          room_id: booking.room_id,
          title: booking.title,
          organizer: booking.organizer,
          organizer_department: booking.organizer_department,
          organizer_phone: booking.organizer_phone,
          organizer_email: booking.organizer_email,
          booking_date: booking.booking_date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          attendees: booking.attendees,
          meeting_type: booking.meeting_type || "اجتماع عمل",
          requirements: booking.requirements || [],
          hospitality_needs: booking.hospitality_needs,
          setup_requirements: booking.setup_requirements,
          is_recurring: booking.is_recurring || false,
          recurrence_pattern: booking.recurrence_pattern,
          status: "مبدئي",
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم إنشاء الحجز بنجاح");
    },
    onError: (error) => {
      toast.error("فشل إنشاء الحجز", { description: error.message });
    },
  });
}

export function useUpdateBooking() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      title: string;
      organizer: string;
      organizer_department: string;
      organizer_phone: string;
      organizer_email: string;
      booking_date: string;
      start_time: string;
      end_time: string;
      attendees: number;
      meeting_type: string;
      status: string;
      hospitality_needs: string;
      setup_requirements: string;
      requirements: Json;
      is_recurring: boolean;
      recurrence_pattern: string;
    }>) => {
      const { data, error } = await supabase
        .from("room_bookings")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(`*, room:meeting_rooms(*)`)
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم تحديث الحجز");
    },
    onError: (error) => {
      toast.error("فشل تحديث الحجز", { description: error.message });
    },
  });
}

export function useRescheduleBooking() {
  const queryClient = useQueryClient();
  const checkConflict = useCheckBookingConflict();

  return useMutation({
    mutationFn: async ({ id, room_id, booking_date, start_time, end_time }: {
      id: string;
      room_id: string;
      booking_date: string;
      start_time: string;
      end_time: string;
    }) => {
      // Check for conflicts excluding current booking
      const conflicts = await checkConflict(room_id, booking_date, start_time, end_time, id);
      if (conflicts.length > 0) {
        const conflictInfo = conflicts.map(c => `${c.title} (${c.start_time}-${c.end_time})`).join("، ");
        throw new Error(`يوجد تعارض مع حجوزات قائمة: ${conflictInfo}`);
      }

      const { data, error } = await supabase
        .from("room_bookings")
        .update({
          room_id,
          booking_date,
          start_time,
          end_time,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select(`*, room:meeting_rooms(*)`)
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم تغيير موعد الحجز بنجاح");
    },
    onError: (error) => {
      toast.error("فشل تغيير الموعد", { description: error.message });
    },
  });
}

export function useDeleteBooking() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("room_bookings")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["room-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      toast.success("تم حذف الحجز");
    },
    onError: (error) => {
      toast.error("فشل حذف الحجز", { description: error.message });
    },
  });
}

// ==================== Visitors ====================
export function useVisitors() {
  return useQuery({
    queryKey: ["visitors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitors")
        .select("*")
        .order("visit_date", { ascending: false })
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Visitor[];
    },
  });
}

export function useCreateVisitor() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (visitor: {
      name: string;
      id_type?: string;
      id_number?: string;
      organization?: string;
      purpose: string;
      host_name: string;
      host_department?: string;
      host_phone?: string;
      facility: string;
      visit_date?: string;
      vehicle_plate?: string;
      notes?: string;
    }) => {
      // Generate visitor number
      const { count } = await supabase
        .from("visitors")
        .select("*", { count: "exact", head: true });
      
      const visitorNumber = `زو-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("visitors")
        .insert({
          visitor_number: visitorNumber,
          name: visitor.name,
          id_type: visitor.id_type || "هوية وطنية",
          id_number: visitor.id_number,
          organization: visitor.organization,
          purpose: visitor.purpose,
          host_name: visitor.host_name,
          host_department: visitor.host_department,
          host_phone: visitor.host_phone,
          facility: visitor.facility,
          visit_date: visitor.visit_date || new Date().toISOString().split("T")[0],
          vehicle_plate: visitor.vehicle_plate,
          notes: visitor.notes,
          status: "مسجل",
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      toast.success("تم تسجيل الزائر بنجاح");
    },
    onError: (error) => {
      toast.error("فشل تسجيل الزائر", { description: error.message });
    },
  });
}

export function useUpdateVisitor() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      name: string;
      organization: string;
      purpose: string;
      host_name: string;
      status: string;
      arrival_time: string;
      departure_time: string;
      badge_number: string;
      notes: string;
    }>) => {
      const { data, error } = await supabase
        .from("visitors")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
    },
    onError: (error) => {
      toast.error("فشل تحديث بيانات الزائر", { description: error.message });
    },
  });
}

export function useCheckinVisitor() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const badgeNumber = `V-${String(Math.floor(Math.random() * 9000) + 1000)}`;
      const arrivalTime = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
      
      const { data, error } = await supabase
        .from("visitors")
        .update({
          status: "داخل المبنى",
          arrival_time: arrivalTime,
          badge_number: badgeNumber,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      toast.success("تم تسجيل دخول الزائر");
    },
    onError: (error) => {
      toast.error("فشل تسجيل الدخول", { description: error.message });
    },
  });
}

export function useCheckoutVisitor() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const departureTime = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
      
      const { data, error } = await supabase
        .from("visitors")
        .update({
          status: "غادر",
          departure_time: departureTime,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      toast.success("تم تسجيل مغادرة الزائر");
    },
    onError: (error) => {
      toast.error("فشل تسجيل المغادرة", { description: error.message });
    },
  });
}

export function useDeleteVisitor() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("visitors")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      toast.success("تم حذف سجل الزائر");
    },
    onError: (error) => {
      toast.error("فشل حذف الزائر", { description: error.message });
    },
  });
}

// ==================== Hospitality Requests ====================
export function useHospitalityRequests() {
  return useQuery({
    queryKey: ["hospitality-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hospitality_requests")
        .select(`*, booking:room_bookings(*)`)
        .order("delivery_date", { ascending: false })
        .order("delivery_time", { ascending: true });
      
      if (error) throw error;
      return data as HospitalityRequest[];
    },
  });
}

export function useCreateHospitalityRequest() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (request: {
      booking_id?: string;
      request_type: string;
      items: Json;
      quantity_persons: number;
      delivery_date: string;
      delivery_time?: string;
      delivery_location?: string;
      special_instructions?: string;
      estimated_cost?: number;
    }) => {
      // Generate request number
      const { count } = await supabase
        .from("hospitality_requests")
        .select("*", { count: "exact", head: true });
      
      const requestNumber = `ض-${String((count || 0) + 1).padStart(4, "0")}`;
      
      const { data, error } = await supabase
        .from("hospitality_requests")
        .insert({
          request_number: requestNumber,
          booking_id: request.booking_id,
          request_type: request.request_type,
          items: request.items,
          quantity_persons: request.quantity_persons,
          delivery_date: request.delivery_date,
          delivery_time: request.delivery_time,
          delivery_location: request.delivery_location,
          special_instructions: request.special_instructions,
          estimated_cost: request.estimated_cost || 0,
          status: "جديد",
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hospitality-requests"] });
      toast.success("تم إنشاء طلب الضيافة");
    },
    onError: (error) => {
      toast.error("فشل إنشاء طلب الضيافة", { description: error.message });
    },
  });
}

export function useUpdateHospitalityRequest() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      status: string;
      assigned_to: string;
      actual_cost: number;
      rating: number;
      feedback: string;
      completed_at: string;
      request_type: string;
      quantity_persons: number;
      delivery_date: string;
      delivery_time: string;
      delivery_location: string;
      estimated_cost: number;
      special_instructions: string;
    }>) => {
      const { data, error } = await supabase
        .from("hospitality_requests")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hospitality-requests"] });
      toast.success("تم تحديث طلب الضيافة");
    },
    onError: (error) => {
      toast.error("فشل تحديث طلب الضيافة", { description: error.message });
    },
  });
}

// ==================== AI Integration ====================
export function useServicesAI() {
  return useMutation({
    mutationFn: async (params: {
      type: "suggest_hospitality" | "optimize_booking" | "predict_visitors" | "analyze_usage";
      context: Record<string, unknown>;
    }) => {
      const { data, error } = await supabase.functions.invoke("services-ai", {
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

// ==================== Service Requests ====================
export interface ServiceRequest {
  id: string;
  request_number: string;
  request_type: string;
  title: string;
  description?: string | null;
  department?: string | null;
  requested_by: string;
  requester_phone?: string | null;
  priority?: string | null;
  category?: string | null;
  items: Json;
  quantity: number;
  estimated_cost: number;
  delivery_location?: string | null;
  needed_date?: string | null;
  status: string;
  assigned_to?: string | null;
  approved_by?: string | null;
  approval_date?: string | null;
  completed_at?: string | null;
  attachments: Json;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export function useServiceRequests() {
  return useQuery({
    queryKey: ["service-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServiceRequest[];
    },
  });
}

export function useCreateServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (req: {
      request_type: string;
      title: string;
      description?: string;
      department?: string;
      requested_by: string;
      requester_phone?: string;
      priority?: string;
      category?: string;
      items?: Json;
      quantity?: number;
      estimated_cost?: number;
      delivery_location?: string;
      needed_date?: string;
      notes?: string;
    }) => {
      const { count } = await supabase
        .from("service_requests")
        .select("*", { count: "exact", head: true });
      const requestNumber = `خد-${String((count || 0) + 1).padStart(4, "0")}`;
      const { data, error } = await supabase
        .from("service_requests")
        .insert({
          request_number: requestNumber,
          request_type: req.request_type,
          title: req.title,
          description: req.description,
          department: req.department,
          requested_by: req.requested_by,
          requester_phone: req.requester_phone,
          priority: req.priority || "عادية",
          category: req.category || "خدمات عامة",
          items: req.items || [],
          quantity: req.quantity || 1,
          estimated_cost: req.estimated_cost || 0,
          delivery_location: req.delivery_location,
          needed_date: req.needed_date,
          notes: req.notes,
          status: "جديد",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      toast.success("تم إنشاء الطلب بنجاح");
    },
    onError: (error) => {
      toast.error("فشل إنشاء الطلب", { description: error.message });
    },
  });
}

export function useUpdateServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<{
      status: string;
      assigned_to: string;
      approved_by: string;
      notes: string;
      priority: string;
    }>) => {
      const { data, error } = await supabase
        .from("service_requests")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      toast.success("تم تحديث الطلب");
    },
    onError: (error) => {
      toast.error("فشل تحديث الطلب", { description: error.message });
    },
  });
}

export function useDeleteServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      toast.success("تم حذف الطلب");
    },
    onError: (error) => {
      toast.error("فشل حذف الطلب", { description: error.message });
    },
  });
}

// ==================== Stats ====================
export function useServicesStats() {
  const { data: rooms } = useMeetingRooms();
  const { data: bookings } = useRoomBookings();
  const { data: visitors } = useVisitors();
  const { data: hospitalityRequests } = useHospitalityRequests();
  
  const today = new Date().toISOString().split("T")[0];
  
  return {
    availableRooms: rooms?.filter(r => r.status === "متاح").length || 0,
    totalRooms: rooms?.length || 0,
    todayBookings: bookings?.filter(b => b.booking_date === today).length || 0,
    upcomingBookings: bookings?.filter(b => b.status === "مؤكد" || b.status === "مبدئي").length || 0,
    visitorsInside: visitors?.filter(v => v.status === "داخل المبنى").length || 0,
    todayVisitors: visitors?.filter(v => v.visit_date === today).length || 0,
    totalVisitors: visitors?.length || 0,
    pendingHospitality: hospitalityRequests?.filter(r => r.status === "جديد" || r.status === "قيد التحضير").length || 0,
  };
}
