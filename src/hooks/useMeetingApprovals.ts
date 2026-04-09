import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MeetingApproval {
  id: string;
  meeting_id: string;
  attendee_name: string;
  attendee_phone: string | null;
  token: string;
  status: string;
  comments: string | null;
  responded_at: string | null;
  created_at: string;
  signature_data: string | null;
}

export interface ApprovalHistoryEntry {
  id: string;
  approval_id: string;
  meeting_id: string;
  attendee_name: string;
  status: string;
  comments: string | null;
  responded_at: string | null;
  archived_at: string;
}

export function useMeetingApprovals(meetingId?: string) {
  const queryClient = useQueryClient();

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ["meeting_approvals", meetingId],
    enabled: !!meetingId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("meeting_approvals")
        .select("*")
        .eq("meeting_id", meetingId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as MeetingApproval[];
    },
  });

  const createApprovals = useMutation({
    mutationFn: async (items: { meeting_id: string; attendee_name: string; attendee_phone: string; token: string }[]) => {
      const { data, error } = await (supabase as any)
        .from("meeting_approvals")
        .upsert(items, { onConflict: "meeting_id,attendee_name" })
        .select();
      if (error) throw error;
      return (data || []) as MeetingApproval[];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting_approvals", meetingId] });
    },
  });

  return { approvals, isLoading, createApprovals };
}

export function useApprovalHistory(meetingId?: string) {
  return useQuery({
    queryKey: ["meeting_approval_history", meetingId],
    enabled: !!meetingId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("meeting_approval_history")
        .select("*")
        .eq("meeting_id", meetingId!)
        .order("archived_at", { ascending: false });
      if (error) throw error;
      return (data || []) as ApprovalHistoryEntry[];
    },
  });
}

export function useApprovalByToken(token?: string) {
  return useQuery({
    queryKey: ["meeting_approval_token", token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("meeting_approvals")
        .select("*, meetings(*)")
        .eq("token", token!)
        .single();
      if (error) throw error;
      return data as MeetingApproval & { meetings: any };
    },
  });
}

export async function submitApprovalResponse(token: string, status: string, comments?: string, signatureData?: string | null) {
  const { error } = await (supabase as any)
    .from("meeting_approvals")
    .update({
      status,
      comments: comments || null,
      responded_at: new Date().toISOString(),
      signature_data: signatureData || null,
    })
    .eq("token", token);
  if (error) throw error;
}

export async function resetApproval(approvalId: string) {
  // First, fetch the approval to archive it
  const { data: approval, error: fetchError } = await (supabase as any)
    .from("meeting_approvals")
    .select("*")
    .eq("id", approvalId)
    .single();
  if (fetchError) throw fetchError;

  // Archive if it has a response
  if (approval && approval.responded_at) {
    const { error: archiveError } = await (supabase as any)
      .from("meeting_approval_history")
      .insert({
        approval_id: approval.id,
        meeting_id: approval.meeting_id,
        attendee_name: approval.attendee_name,
        attendee_phone: approval.attendee_phone,
        status: approval.status,
        comments: approval.comments,
        signature_data: approval.signature_data,
        responded_at: approval.responded_at,
      });
    if (archiveError) throw archiveError;
  }

  // Delete the approval
  const { error } = await (supabase as any)
    .from("meeting_approvals")
    .delete()
    .eq("id", approvalId);
  if (error) throw error;
}
