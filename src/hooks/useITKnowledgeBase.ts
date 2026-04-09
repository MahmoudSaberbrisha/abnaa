import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

export interface KBArticle {
  id: string
  articleNumber: string
  title: string
  content: string | null
  category: string
  tags: string[]
  relatedTicketId: string | null
  author: string | null
  status: string
  viewsCount: number
  helpfulCount: number
  solutionSummary: string | null
  deviceCategory: string | null
  attachments: any[] | null
  createdAt: string
  updatedAt: string
}

function mapRow(r: Record<string, unknown>): KBArticle {
  return {
    id: r.id as string,
    articleNumber: r.article_number as string,
    title: r.title as string,
    content: r.content as string | null,
    category: r.category as string,
    tags: (r.tags as string[]) || [],
    relatedTicketId: r.related_ticket_id as string | null,
    author: r.author as string | null,
    status: r.status as string,
    viewsCount: (r.views_count as number) || 0,
    helpfulCount: (r.helpful_count as number) || 0,
    solutionSummary: r.solution_summary as string | null,
    deviceCategory: r.device_category as string | null,
    attachments: (r.attachments as any[]) || [],
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

const KEY = ["it-knowledge-base"]

export function useKBArticles() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("it_knowledge_base").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(r => mapRow(r as unknown as Record<string, unknown>))
    },
  })
}

export function useCreateKBArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (article: Record<string, unknown>) => {
      const { data, error } = await supabase.from("it_knowledge_base").insert(article as any).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم إنشاء المقال بنجاح") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useUpdateKBArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; [key: string]: unknown }) => {
      const { error } = await supabase.from("it_knowledge_base").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم تحديث المقال") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}

export function useDeleteKBArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_knowledge_base").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success("تم حذف المقال") },
    onError: (e) => toast.error(`خطأ: ${e.message}`),
  })
}
