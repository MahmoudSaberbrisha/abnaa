import { useState, useEffect, useRef } from "react"
import { supabase } from "@/integrations/supabase/client"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  Send, MessageSquare, History, AlertTriangle, CheckCircle, Play, Pause,
  Wrench, Clock, User, Loader2
} from "lucide-react"

interface Comment {
  id: string
  operation_id: string
  comment_type: string
  content: string
  author: string
  is_internal: boolean
  metadata: Record<string, unknown> | null
  created_at: string
}

interface MaintenanceCommentsPanelProps {
  operationId: string
}

const eventIcons: Record<string, React.ReactNode> = {
  "status_change": <History className="h-3.5 w-3.5" />,
  "started": <Play className="h-3.5 w-3.5 text-primary" />,
  "completed": <CheckCircle className="h-3.5 w-3.5 text-success" />,
  "suspended": <Pause className="h-3.5 w-3.5 text-warning" />,
  "resumed": <Play className="h-3.5 w-3.5 text-primary" />,
  "comment": <MessageSquare className="h-3.5 w-3.5 text-info" />,
  "internal_note": <AlertTriangle className="h-3.5 w-3.5 text-warning" />,
}

export function MaintenanceCommentsPanel({ operationId }: MaintenanceCommentsPanelProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState("")
  const [sending, setSending] = useState(false)
  const [activeTab, setActiveTab] = useState("all")
  const scrollRef = useRef<HTMLDivElement>(null)

  const fetchComments = async () => {
    const { data } = await supabase
      .from("maintenance_operation_comments")
      .select("*")
      .eq("operation_id", operationId)
      .order("created_at", { ascending: true })
    setComments((data as Comment[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchComments()
    const channel = supabase
      .channel(`maint-comments-${operationId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "maintenance_operation_comments",
        filter: `operation_id=eq.${operationId}`,
      }, () => fetchComments())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [operationId])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [comments])

  const handleSend = async () => {
    if (!newComment.trim()) return
    setSending(true)
    await supabase.from("maintenance_operation_comments").insert({
      operation_id: operationId,
      comment_type: "comment",
      content: newComment.trim(),
      author: "المستخدم",
      is_internal: false,
    })
    setNewComment("")
    setSending(false)
    await fetchComments()
  }

  const filtered = comments.filter(c => {
    if (activeTab === "comments") return c.comment_type === "comment"
    if (activeTab === "events") return c.comment_type !== "comment"
    return true
  })

  const formatTime = (date: string) => {
    const d = new Date(date)
    return `${d.toLocaleDateString("ar-SA")} ${d.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}`
  }

  return (
    <div className="border border-border/50 rounded-lg overflow-hidden bg-card">
      <div className="p-3 border-b border-border/50 flex items-center justify-between bg-muted/20">
        <h4 className="text-sm font-bold flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          التعليقات وسجل الأحداث
        </h4>
        <Badge variant="secondary" className="text-[10px]">
          {comments.length} سجل
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="px-3 pt-2">
        <TabsList className="grid grid-cols-3 h-7">
          <TabsTrigger value="all" className="text-[10px] h-6">الكل ({comments.length})</TabsTrigger>
          <TabsTrigger value="comments" className="text-[10px] h-6">تعليقات ({comments.filter(c => c.comment_type === "comment").length})</TabsTrigger>
          <TabsTrigger value="events" className="text-[10px] h-6">أحداث ({comments.filter(c => c.comment_type !== "comment").length})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div ref={scrollRef} className="max-h-[240px] overflow-y-auto p-3 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-xs text-muted-foreground py-6">لا توجد سجلات بعد</p>
        ) : (
          filtered.map(c => (
            <div
              key={c.id}
              className={cn(
                "p-2.5 rounded-lg border text-sm",
                c.comment_type === "comment"
                  ? "bg-background border-border/40"
                  : "bg-muted/30 border-border/20"
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="shrink-0">
                  {eventIcons[c.comment_type] || <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                </span>
                <span className="font-medium text-xs">{c.author}</span>
                {c.comment_type !== "comment" && (
                  <Badge variant="outline" className="text-[9px] h-4 px-1.5">
                    {c.comment_type === "status_change" ? "تغيير حالة" :
                     c.comment_type === "started" ? "بدء تنفيذ" :
                     c.comment_type === "completed" ? "إكمال" :
                     c.comment_type === "suspended" ? "تعليق" :
                     c.comment_type === "resumed" ? "استئناف" :
                     c.comment_type === "created" ? "إنشاء" : c.comment_type}
                  </Badge>
                )}
                <span className="text-[10px] text-muted-foreground mr-auto">{formatTime(c.created_at)}</span>
              </div>
              <p className="text-xs text-muted-foreground pr-5 whitespace-pre-wrap">{c.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Comment input */}
      <div className="p-3 border-t border-border/50 bg-muted/10">
        <div className="flex gap-2">
          <Textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="أضف تعليقاً أو ملاحظة..."
            rows={2}
            className="text-sm resize-none flex-1"
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
          />
          <Button
            size="icon"
            className="shrink-0 self-end h-9 w-9"
            disabled={!newComment.trim() || sending}
            onClick={handleSend}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  )
}
