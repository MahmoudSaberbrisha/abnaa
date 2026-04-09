import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  Plus, Search, FileText, Calendar, Clock, MapPin, Users,
  Printer, Eye, Edit, Trash2, CheckCircle2, Brain,
  ClipboardList, Filter, Download, Share2, Loader2,
  BarChart3, RefreshCw, AlertTriangle, Circle
} from "lucide-react"
import { MeetingFormDialog } from "@/components/meetings/MeetingFormDialog"
import { MeetingPrintView } from "@/components/meetings/MeetingPrintView"
import { MeetingAIPanel } from "@/components/meetings/MeetingAIPanel"
import { DecisionTrackingSheet } from "@/components/meetings/DecisionTrackingSheet"
import { MeetingDetailSheet } from "@/components/meetings/MeetingDetailSheet"
import { useMeetingsData, type Meeting, type MeetingDecision } from "@/hooks/useMeetingsData"

const statusColors: Record<string, string> = {
  "مسودة": "bg-muted text-muted-foreground",
  "منعقد": "bg-info/10 text-info",
  "معتمد": "bg-success/10 text-success",
}

const statusOptions = ["الكل", "مسودة", "منعقد", "معتمد"]

export default function MeetingMinutes() {
  const { meetings, isLoading, createMeeting, updateMeeting, deleteMeeting } = useMeetingsData()
  const [showForm, setShowForm] = useState(false)
  const [editMeeting, setEditMeeting] = useState<Meeting | null>(null)
  const [viewMeeting, setViewMeeting] = useState<Meeting | null>(null)
  const [printMeeting, setPrintMeeting] = useState<Meeting | null>(null)
  const [trackingMeeting, setTrackingMeeting] = useState<Meeting | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("الكل")
  const [showAI, setShowAI] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const filtered = meetings.filter(m => {
    const matchSearch = m.subject.includes(searchQuery) || m.code.includes(searchQuery) || m.unit.includes(searchQuery)
    const matchStatus = statusFilter === "الكل" || m.status === statusFilter
    return matchSearch && matchStatus
  })

  const handleSave = (meetingData: any) => {
    if (editMeeting) {
      updateMeeting.mutate({ id: editMeeting.id, ...meetingData })
    } else {
      createMeeting.mutate(meetingData)
    }
    setShowForm(false)
    setEditMeeting(null)
  }

  const handleDelete = () => {
    if (deleteId) {
      deleteMeeting.mutate(deleteId)
      setDeleteId(null)
    }
  }

  const handleStatusChange = (meeting: Meeting, newStatus: string) => {
    updateMeeting.mutate({ id: meeting.id, status: newStatus } as any)
  }

  const handleUpdateDecisions = (meetingId: string, decisions: MeetingDecision[]) => {
    updateMeeting.mutate({ id: meetingId, decisions } as any)
  }

  const handleCreateFollowUp = (meeting: Meeting) => {
    const pendingDecisions = meeting.decisions.filter(d => d.status !== "منفذ")
    const now = new Date()
    const followUpData: any = {
      code: `ABNA-MOM-${now.getFullYear()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}`,
      unit: meeting.unit,
      meeting_type: "اجتماع متابعة",
      subject: `متابعة قرارات: ${meeting.subject}`,
      location: meeting.location || "",
      date: now.toISOString().split("T")[0],
      time_from: "10:00",
      time_to: "11:00",
      agenda: `متابعة تنفيذ القرارات والتوصيات الصادرة من الاجتماع السابق (${meeting.code})`,
      opening_notes: `افتتح الاجتماع بمتابعة تنفيذ القرارات والتوصيات الصادرة من الاجتماع المنعقد بتاريخ ${meeting.date} (${meeting.code})`,
      closing_notes: "",
      agenda_items: [],
      decisions: pendingDecisions.map(d => ({
        ...d,
        id: crypto.randomUUID(),
        subject: `(متابعة) ${d.subject}`,
      })),
      attendees: meeting.attendees,
      status: "مسودة",
      notes: `اجتماع متابعة للمحضر رقم ${meeting.code}`,
    }

    createMeeting.mutate(followUpData, {
      onSuccess: () => {
        toast.success("تم إنشاء اجتماع المتابعة بنجاح", {
          description: `تم نقل ${pendingDecisions.length} قرارات معلقة`
        })
      }
    })
  }

  const handleExportCSV = () => {
    const headers = ["كود المحضر", "الموضوع", "الوحدة", "التاريخ", "الحالة", "عدد القرارات", "عدد الحاضرين"]
    const rows = filtered.map(m => [
      m.code, m.subject, m.unit, m.date, m.status, m.decisions.length, m.attendees.length
    ])
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `محاضر_الاجتماعات_${new Date().toISOString().split("T")[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  // Calculate decision stats
  const allDecisions = meetings.flatMap(m => m.decisions || [])
  const completedDecisions = allDecisions.filter(d => d.status === "منفذ").length
  const overdueDecisions = allDecisions.filter(d => d.status === "متأخر").length
  const progressPercent = allDecisions.length > 0 ? Math.round((completedDecisions / allDecisions.length) * 100) : 0

  const getDecisionProgress = (meeting: Meeting) => {
    const total = meeting.decisions.length
    if (total === 0) return null
    const done = meeting.decisions.filter(d => d.status === "منفذ").length
    const overdue = meeting.decisions.filter(d => d.status === "متأخر").length
    return { total, done, overdue, percent: Math.round((done / total) * 100) }
  }

  const stats = [
    { label: "إجمالي المحاضر", value: meetings.length, icon: FileText, color: "text-primary" },
    { label: "مسودة", value: meetings.filter(m => m.status === "مسودة").length, icon: Edit, color: "text-muted-foreground", filter: "مسودة" },
    { label: "منعقد", value: meetings.filter(m => m.status === "منعقد").length, icon: Clock, color: "text-info", filter: "منعقد" },
    { label: "معتمد", value: meetings.filter(m => m.status === "معتمد").length, icon: CheckCircle2, color: "text-success", filter: "معتمد" },
    { label: "نسبة تنفيذ القرارات", value: `${progressPercent}%`, icon: BarChart3, color: "text-primary", isProgress: true },
  ]

  return (
    <Layout title="محاضر الاجتماعات" subtitle="عقد وتوثيق وإدارة اجتماعات الوحدات والإدارات">
      <div className="space-y-5 max-w-[1400px] mx-auto" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {stats.map((stat, i) => {
            const colorMap = ["green", "gold", "blue", "gold", "green"]
            return (
              <div key={i} className={cn("kpi-card", colorMap[i], "cursor-pointer")}
                onClick={() => {
                  if ((stat as any).filter) setStatusFilter((stat as any).filter)
                  else if (stat.label === "إجمالي المحاضر") setStatusFilter("الكل")
                }}>
                <div className="flex flex-col items-center text-center gap-2">
                  <div className="kpi-icon">
                    <stat.icon className="h-5.5 w-5.5" />
                  </div>
                  <p className="kpi-value">{stat.value}</p>
                  <p className="kpi-label">{stat.label}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* AI Panel */}
        <MeetingAIPanel open={showAI} onClose={() => setShowAI(false)} />

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
              <Input
                placeholder="بحث في المحاضر..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="ps-3 pe-10 rounded-lg"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] rounded-lg">
                <Filter className="h-3.5 w-3.5 ms-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowAI(!showAI)} className="gap-2 rounded-lg font-bold">
              <Brain className="h-4 w-4 text-primary" />
              مساعد AI
            </Button>
            <Button variant="outline" onClick={handleExportCSV} className="gap-2 rounded-lg font-bold">
              <Download className="h-4 w-4" />
              تصدير
            </Button>
            <Button onClick={() => { setEditMeeting(null); setShowForm(true) }} className="gap-2 rounded-lg font-bold">
              <Plus className="h-4 w-4" />
              عقد اجتماع جديد
            </Button>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Meetings List */}
        {!isLoading && (
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <Card className="rounded-xl border-border/60">
                <CardContent className="p-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground font-medium">لا توجد محاضر اجتماعات</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">ابدأ بعقد اجتماع جديد</p>
                </CardContent>
              </Card>
            ) : (
              filtered.map(meeting => {
                const progress = getDecisionProgress(meeting)
                return (
                  <Card key={meeting.id} className="rounded-xl border-border/60 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setViewMeeting(meeting)}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <ClipboardList className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="text-sm font-bold text-foreground truncate">{meeting.subject}</h3>
                              <Badge className={cn("text-[10px] font-bold border-0 rounded-md", statusColors[meeting.status] || "bg-muted")}>
                                {meeting.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground font-medium mb-2">{meeting.unit}</p>
                            <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                              <span className="flex items-center gap-1"><FileText className="h-3 w-3 text-primary" />{meeting.code}</span>
                              <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-blue-500" />{meeting.date}</span>
                              <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-amber-500" />{meeting.time_from || "--"} - {meeting.time_to || "--"}</span>
                              {meeting.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-red-400" />{meeting.location}</span>}
                              <span className="flex items-center gap-1"><Users className="h-3 w-3 text-emerald-500" />{meeting.attendees.length} حاضرين</span>
                              <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-purple-500" />{meeting.decisions.length} قرارات</span>
                            </div>
                            {/* Decision Progress Bar */}
                            {progress && (
                              <div className="mt-2.5 flex items-center gap-3">
                                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full transition-all duration-500"
                                    style={{ width: `${progress.percent}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">
                                  {progress.done}/{progress.total} منفذ
                                </span>
                                {progress.overdue > 0 && (
                                  <Badge variant="destructive" className="text-[9px] h-4 px-1.5">
                                    {progress.overdue} متأخر
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                          {meeting.status === "مسودة" && (
                            <Button variant="ghost" size="sm" className="h-8 rounded-lg text-xs font-bold text-info"
                              onClick={() => handleStatusChange(meeting, "منعقد")}>
                              تأكيد الانعقاد
                            </Button>
                          )}
                          {meeting.status === "منعقد" && (
                            <Button variant="ghost" size="sm" className="h-8 rounded-lg text-xs font-bold text-success"
                              onClick={() => handleStatusChange(meeting, "معتمد")}>
                              اعتماد
                            </Button>
                          )}
                          <RowActionsMenu
                            onView={() => setViewMeeting(meeting)}
                            onEdit={() => { setEditMeeting(meeting); setShowForm(true) }}
                            onPrint={() => setPrintMeeting(meeting)}
                            onDelete={() => setDeleteId(meeting.id)}
                            extraActions={[
                              ...(meeting.decisions.length > 0 ? [{
                                label: "متابعة القرارات",
                                icon: <BarChart3 className="h-3.5 w-3.5" />,
                                onClick: () => setTrackingMeeting(meeting)
                              }] : []),
                              ...(meeting.status === "معتمد" && meeting.decisions.some(d => d.status !== "منفذ") ? [{
                                label: "اجتماع متابعة",
                                icon: <RefreshCw className="h-3.5 w-3.5" />,
                                onClick: () => handleCreateFollowUp(meeting)
                              }] : []),
                            ]}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        )}
      </div>

      {/* Form Dialog */}
      <MeetingFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        meeting={editMeeting}
        onSave={handleSave}
      />

      {/* Print View */}
      {printMeeting && (
        <MeetingPrintView
          open={!!printMeeting}
          onOpenChange={() => setPrintMeeting(null)}
          meeting={printMeeting}
          onSendForApproval={(m) => {
            handleStatusChange(m, "معتمد")
            setPrintMeeting(null)
          }}
        />
      )}

      {/* Detail Sheet */}
      {viewMeeting && (
        <MeetingDetailSheet
          open={!!viewMeeting}
          onOpenChange={() => setViewMeeting(null)}
          meeting={viewMeeting}
          onEdit={() => { setEditMeeting(viewMeeting); setShowForm(true); setViewMeeting(null) }}
          onPrint={() => { setPrintMeeting(viewMeeting); setViewMeeting(null) }}
          onTrackDecisions={() => { setTrackingMeeting(viewMeeting); setViewMeeting(null) }}
        />
      )}

      {/* Decision Tracking Sheet */}
      {trackingMeeting && (
        <DecisionTrackingSheet
          open={!!trackingMeeting}
          onOpenChange={() => setTrackingMeeting(null)}
          meeting={trackingMeeting}
          onUpdateDecisions={handleUpdateDecisions}
        />
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="حذف محضر الاجتماع"
        description="هل أنت متأكد من حذف هذا المحضر؟ لا يمكن التراجع عن هذا الإجراء."
        onConfirm={handleDelete}
      />
    </Layout>
  )
}
