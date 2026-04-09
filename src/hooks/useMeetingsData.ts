import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export interface MeetingDecision {
  id: string;
  subject: string;
  decisions: string;
  implementationDate: string;
  responsible: string;
  status?: string;
}

export interface MeetingAttendee {
  name: string;
  role: string;
  department?: string;
  phone?: string;
  signature?: string;
}

export interface MeetingAgendaItem {
  id: string;
  title: string;
  discussion: string;
  recommendation: string;
  duration: string;
}

export interface Meeting {
  id: string;
  code: string;
  unit: string;
  meeting_type: string;
  subject: string;
  location: string | null;
  date: string;
  time_from: string | null;
  time_to: string | null;
  agenda: string | null;
  opening_notes: string | null;
  closing_notes: string | null;
  agenda_items: MeetingAgendaItem[];
  decisions: MeetingDecision[];
  attendees: MeetingAttendee[];
  status: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export function useMeetingsData() {
  const queryClient = useQueryClient();

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ["meetings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("meetings")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((m: any) => ({
        ...m,
        agenda_items: (m.agenda_items || []) as MeetingAgendaItem[],
        decisions: (m.decisions || []) as MeetingDecision[],
        attendees: (m.attendees || []) as MeetingAttendee[],
      })) as Meeting[];
    },
  });

  const createMeeting = useMutation({
    mutationFn: async (meeting: Omit<Meeting, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase.from("meetings").insert({
        code: meeting.code,
        unit: meeting.unit,
        meeting_type: meeting.meeting_type,
        subject: meeting.subject,
        location: meeting.location,
        date: meeting.date,
        time_from: meeting.time_from,
        time_to: meeting.time_to,
        agenda: meeting.agenda,
        opening_notes: meeting.opening_notes,
        closing_notes: meeting.closing_notes,
        agenda_items: meeting.agenda_items as any,
        decisions: meeting.decisions as any,
        attendees: meeting.attendees as any,
        status: meeting.status,
        notes: meeting.notes,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      toast.success("تم إنشاء محضر الاجتماع بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء إنشاء المحضر"),
  });

  const updateMeeting = useMutation({
    mutationFn: async ({ id, ...meeting }: Partial<Meeting> & { id: string }) => {
      const updateData: any = { ...meeting, updated_at: new Date().toISOString() };
      if (meeting.decisions) updateData.decisions = meeting.decisions as any;
      if (meeting.attendees) updateData.attendees = meeting.attendees as any;
      if (meeting.agenda_items) updateData.agenda_items = meeting.agenda_items as any;
      const { error } = await supabase.from("meetings").update(updateData).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      toast.success("تم تحديث المحضر بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  });

  const deleteMeeting = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("meetings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      toast.success("تم حذف المحضر");
    },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  });

  return { meetings, isLoading, createMeeting, updateMeeting, deleteMeeting };
}
