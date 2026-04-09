import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import {
  FileText, Calendar, Clock, MapPin, Users, CheckCircle2,
  Printer, Edit, ClipboardList, BarChart3, CircleDot, 
  AlertCircle, Timer, CircleCheck, CirclePause, BookOpen,
  MessageSquareText, StickyNote, GanttChart, MessageCircle,
  ShieldCheck, Loader2, RefreshCw, Send, History
} from "lucide-react"
import { WhatsAppApprovalDialog } from "./WhatsAppApprovalDialog"
import { cn } from "@/lib/utils"
import type { Meeting } from "@/hooks/useMeetingsData"
import { useMeetingApprovals, useApprovalHistory, resetApproval } from "@/hooks/useMeetingApprovals"
import { toast } from "@/components/ui/sonner"

const statusConfig: Record<string, { bg: string; text: string; icon: any }> = {
  "مسودة": { bg: "bg-muted", text: "text-muted-foreground", icon: FileText },
  "منعقد": { bg: "bg-info/10", text: "text-info", icon: Clock },
  "معتمد": { bg: "bg-success/10", text: "text-success", icon: CheckCircle2 },
}

const decisionStatusConfig: Record<string, { color: string; bg: string; icon: any }> = {
  "قيد التنفيذ": { color: "text-info", bg: "bg-info/8", icon: Timer },
  "منفذ": { color: "text-success", bg: "bg-success/8", icon: CircleCheck },
  "متأخر": { color: "text-destructive", bg: "bg-destructive/8", icon: AlertCircle },
  "معلق": { color: "text-muted-foreground", bg: "bg-muted", icon: CirclePause },
  "بانتظار": { color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950/20", icon: CircleDot },
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  meeting: Meeting
  onEdit?: () => void
  onPrint?: () => void
  onTrackDecisions?: () => void
}

export function MeetingDetailSheet({ open, onOpenChange, meeting, onEdit, onPrint, onTrackDecisions }: Props) {
  const queryClient = useQueryClient()
  const [showWhatsAppApproval, setShowWhatsAppApproval] = useState(false)
  const { approvals, isLoading: approvalsLoading } = useMeetingApprovals(meeting.id)
  const { data: approvalHistory = [] } = useApprovalHistory(meeting.id)
  const formatDate = (d: string) => {
    if (!d) return ""
    const date = new Date(d)
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    return `${days[date.getDay()]} ${date.toLocaleDateString("ar-SA")}`
  }

  const doneCount = meeting.decisions.filter(d => d.status === "منفذ").length
  const overdueCount = meeting.decisions.filter(d => d.status === "متأخر").length
  const pendingCount = meeting.decisions.length - doneCount
  const progressPercent = meeting.decisions.length > 0 ? Math.round((doneCount / meeting.decisions.length) * 100) : 0
  const statusCfg = statusConfig[meeting.status] || statusConfig["مسودة"]
  const StatusIcon = statusCfg.icon

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full sm:max-w-[580px] p-0 border-e border-border/40" dir="rtl">
        {/* Hero Header */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-bl from-primary/8 via-primary/3 to-transparent" />
          <div className="relative p-6 pb-4">
            <SheetHeader className="space-y-0 mb-4">
              <div className="grid grid-cols-[auto_1fr] items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary/10 grid place-items-center flex-shrink-0 mt-0.5">
                  <ClipboardList className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <SheetTitle className="text-[15px] font-extrabold text-foreground leading-snug mb-1.5">
                    {meeting.subject}
                  </SheetTitle>
                    <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono font-medium">{meeting.code}</span>
                    <Badge className={cn("text-[10px] font-bold border-0 rounded-md gap-1", statusCfg.bg, statusCfg.text)}>
                      <StatusIcon className="h-3 w-3" />
                      {meeting.status}
                    </Badge>
                  </div>
                </div>
              </div>
            </SheetHeader>

            {/* Action Buttons */}
            <div className="grid grid-flow-col auto-cols-max gap-2" dir="rtl">
              {onPrint && (
                <Button variant="default" size="sm" onClick={onPrint} className="gap-1.5 text-xs rounded-lg shadow-sm font-bold">
                  <Printer className="h-3.5 w-3.5" /> معاينة وطباعة
                </Button>
              )}
              {onEdit && (
                <Button variant="outline" size="sm" onClick={onEdit} className="gap-1.5 text-xs rounded-lg font-bold">
                  <Edit className="h-3.5 w-3.5" /> تعديل
                </Button>
              )}
              {onTrackDecisions && meeting.decisions.length > 0 && (
                <Button variant="outline" size="sm" onClick={onTrackDecisions} className="gap-1.5 text-xs rounded-lg font-bold">
                  <BarChart3 className="h-3.5 w-3.5 text-primary" /> متابعة القرارات
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setShowWhatsAppApproval(true)} className="gap-1.5 text-xs rounded-lg font-bold border-green-200 text-green-700 hover:bg-green-50">
                <MessageCircle className="h-3.5 w-3.5" /> إرسال للاعتماد
              </Button>
            </div>
          </div>
          <div className="h-px bg-gradient-to-l from-transparent via-border to-transparent" />
        </div>

        <ScrollArea className="h-[calc(100vh-200px)]">
          <div className="p-6 space-y-6">
            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <InfoCard icon={Calendar} label="التاريخ" value={formatDate(meeting.date)} color="blue" />
              <InfoCard icon={Clock} label="الوقت" value={`${meeting.time_from || "--"} - ${meeting.time_to || "--"}`} color="amber" />
              <InfoCard icon={MapPin} label="المكان" value={meeting.location || "غير محدد"} color="red" />
              <InfoCard icon={FileText} label="الوحدة" value={meeting.unit} color="green" />
              {meeting.meeting_type && (
                <InfoCard icon={ClipboardList} label="نوع الاجتماع" value={meeting.meeting_type} className="col-span-2" color="purple" />
              )}
            </div>

            {/* Agenda */}
            {meeting.agenda && (
              <SectionBlock icon={BookOpen} title="جدول الأعمال">
                <p className="text-[13px] text-muted-foreground leading-[1.8] whitespace-pre-wrap">{meeting.agenda}</p>
              </SectionBlock>
            )}

            {/* Opening Notes */}
            {meeting.opening_notes && (
              <SectionBlock icon={MessageSquareText} title="افتتاح الاجتماع">
                <p className="text-[13px] text-muted-foreground leading-[1.8] whitespace-pre-wrap">{meeting.opening_notes}</p>
              </SectionBlock>
            )}

            {/* Agenda Items */}
            {meeting.agenda_items && meeting.agenda_items.length > 0 && (
              <SectionBlock icon={GanttChart} title="بنود النقاش">
                <div className="space-y-2">
                  {meeting.agenda_items.map((item: any, i: number) => (
                    <div key={i} className="bg-muted/30 border border-border/40 rounded-xl p-3.5">
                      <p className="text-[13px] font-bold text-foreground mb-1">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-primary/10 text-primary text-[10px] font-extrabold ms-0 me-2">
                          {i + 1}
                        </span>
                        {item.title || item.subject || item}
                      </p>
                      {item.discussion && <p className="text-xs text-muted-foreground leading-relaxed mt-1 pe-7">{item.discussion}</p>}
                    </div>
                  ))}
                </div>
              </SectionBlock>
            )}

            {/* Decisions */}
            {meeting.decisions.length > 0 && (
              <SectionBlock icon={CheckCircle2} title={`القرارات والتوصيات (${meeting.decisions.length})`}
                badge={
                <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                    {overdueCount > 0 && (
                      <Badge variant="destructive" className="text-[9px] h-5 px-2 rounded-md">
                        {overdueCount} متأخر
                      </Badge>
                    )}
                    <span className="text-[11px] font-extrabold text-primary">{progressPercent}%</span>
                  </div>
                }
              >
                {/* Progress Summary */}
                <div className="bg-muted/30 border border-border/40 rounded-xl p-4 mb-3" dir="rtl">
                  <div className="grid grid-cols-[1fr_auto] items-center mb-2.5">
                    <span className="text-[11px] font-bold text-muted-foreground">نسبة التنفيذ</span>
                    <span className="text-xs font-extrabold text-foreground">{doneCount} / {meeting.decisions.length} منفذ</span>
                  </div>
                  <Progress value={progressPercent} className="h-2 rounded-full" />
                  <div className="grid grid-flow-col auto-cols-max gap-4 mt-3" dir="rtl">
                    <MiniStat label="منفذ" value={doneCount} color="text-success" />
                    <MiniStat label="معلق" value={pendingCount} color="text-amber-600" />
                    {overdueCount > 0 && <MiniStat label="متأخر" value={overdueCount} color="text-destructive" />}
                  </div>
                </div>

                {/* Decision Cards */}
                <div className="space-y-2.5">
                  {meeting.decisions.map((d, i) => {
                    const cfg = decisionStatusConfig[d.status || "بانتظار"] || decisionStatusConfig["بانتظار"]
                    const DecIcon = cfg.icon
                    return (
                      <div key={d.id || i} className={cn(
                        "border rounded-xl p-4 transition-colors",
                        "border-border/50 hover:border-border"
                      )}>
                        <div className="grid grid-cols-[auto_1fr] gap-3 items-start" dir="rtl">
                          <div className={cn("w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 mt-0.5", cfg.bg)}>
                            <DecIcon className={cn("h-4 w-4", cfg.color)} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-foreground leading-snug mb-2">{d.subject}</p>
                            <div className="grid grid-flow-col auto-cols-max gap-x-4 gap-y-1.5 items-center" dir="rtl">
                              {d.responsible && (
                                <span className="text-[11px] text-muted-foreground grid grid-flow-col auto-cols-max gap-1 items-center">
                                  <Users className="h-3 w-3" />
                                  {d.responsible}
                                </span>
                              )}
                              {d.implementationDate && (
                                <span className="text-[11px] text-muted-foreground grid grid-flow-col auto-cols-max gap-1 items-center">
                                  <Calendar className="h-3 w-3" />
                                  {d.implementationDate}
                                </span>
                              )}
                              <Badge className={cn("text-[10px] font-bold border-0 rounded-md h-5 px-2", cfg.bg, cfg.color)}>
                                {d.status || "بانتظار"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </SectionBlock>
            )}

            {/* Attendees */}
            {meeting.attendees.length > 0 && (
              <SectionBlock icon={Users} title={`الحاضرون (${meeting.attendees.length})`}>
                <div className="grid gap-2">
                  {meeting.attendees.map((att: any, i: number) => (
                    <div key={i} className="grid grid-cols-[auto_1fr] items-center gap-3 bg-muted/30 border border-border/40 rounded-xl px-4 py-3" dir="rtl">
                      <div className="w-8 h-8 rounded-full bg-primary/10 grid place-items-center flex-shrink-0">
                        <span className="text-xs font-extrabold text-primary">
                          {(att.name || `${i + 1}`).charAt(0)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-foreground truncate">{att.name || `حاضر ${i + 1}`}</p>
                        {(att.role || att.job_title) && (
                          <p className="text-[11px] text-muted-foreground truncate">{att.role || att.job_title}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionBlock>
            )}

            {/* Approval Tracking */}
            {approvals.length > 0 && (
              <SectionBlock icon={ShieldCheck} title={`حالة الاعتمادات (${meeting.attendees.length})`}
                badge={
                  <span className="text-[11px] font-extrabold text-primary">
                    {approvals.filter(a => a.status === "موافق").length}/{meeting.attendees.length}
                  </span>
                }
              >
                <div className="bg-muted/30 border border-border/40 rounded-xl p-4 mb-3">
                  <div className="grid grid-cols-[1fr_auto] items-center mb-2.5">
                    <span className="text-[11px] font-bold text-muted-foreground">نسبة الاعتماد</span>
                    <span className="text-xs font-extrabold text-foreground">
                      {approvals.filter(a => a.status === "موافق").length} / {meeting.attendees.length} موافق
                    </span>
                  </div>
                  <Progress
                    value={meeting.attendees.length > 0 ? Math.round((approvals.filter(a => a.status === "موافق").length / meeting.attendees.length) * 100) : 0}
                    className="h-2 rounded-full"
                  />
                </div>
                <div className="space-y-2">
                  {meeting.attendees.map((att, idx) => {
                    const approval = approvals.find(a => a.attendee_name === att.name)
                    const status = approval?.status || "لم يُرسل"
                    return (
                      <div key={idx} className="border border-border/50 rounded-xl p-3">
                        <div className="flex items-center gap-2">
                          {status === "موافق" ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                          ) : status === "ملاحظات" ? (
                            <MessageSquareText className="h-4 w-4 text-amber-600 flex-shrink-0" />
                          ) : status === "لم يُرسل" ? (
                            <AlertCircle className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
                          ) : (
                            <CircleDot className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          )}
                          <span className="text-[13px] font-bold text-foreground flex-1">{att.name}</span>
                          <Badge className={cn("text-[10px] font-bold border-0 rounded-md h-5 px-2",
                            status === "موافق" ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400" :
                            status === "ملاحظات" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400" :
                            status === "لم يُرسل" ? "bg-muted/50 text-muted-foreground/60" :
                            "bg-muted text-muted-foreground"
                          )}>
                            {status}
                          </Badge>
                        </div>
                        {approval?.comments && (
                          <div className="mt-2 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/40 dark:border-amber-800/20 rounded-lg p-2 text-[11px] text-muted-foreground flex items-start justify-between gap-2">
                            <span>💬 {approval.comments}</span>
                            {att.phone && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 shrink-0 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-950/20"
                                onClick={() => {
                                  let phone = att.phone!.replace(/[\s\-\(\)]/g, "")
                                  if (phone.startsWith("05")) phone = "966" + phone.substring(1)
                                  if (!phone.startsWith("966")) phone = "966" + phone
                                  const msg = `السلام عليكم ${att.name}\nبخصوص ملاحظاتكم على محضر "${meeting.subject}":\n"${approval.comments}"\n\nنود إفادتكم بأن...`
                                  window.open(`whatsapp://send?phone=${phone}&text=${encodeURIComponent(msg)}`, "_self")
                                }}
                                title="رد عبر واتساب"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        )}
                        {approval?.responded_at && (
                          <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(approval.responded_at).toLocaleString("ar-SA")}
                          </p>
                        )}
                        {/* Resend button for "ملاحظات" status */}
                        {status === "ملاحظات" && (
                          <div className="mt-2 pt-2 border-t border-border/30">
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full h-8 text-[11px] font-bold rounded-lg grid grid-flow-col auto-cols-max items-center gap-1.5 justify-center text-primary hover:text-primary"
                              onClick={async () => {
                                if (!approval) return
                                try {
                                  await resetApproval(approval.id)
                                  queryClient.invalidateQueries({ queryKey: ["meeting_approvals", meeting.id] })
                                  queryClient.invalidateQueries({ queryKey: ["meeting_approval_history", meeting.id] })
                                  toast.success(`تم أرشفة الرد وإعادة تعيين اعتماد ${att.name}`)
                                  setShowWhatsAppApproval(true)
                                } catch {
                                  toast.error("حدث خطأ أثناء إعادة التعيين")
                                }
                              }}
                            >
                              <RefreshCw className="h-3 w-3" />
                              إعادة إرسال للاعتماد بعد معالجة الملاحظات
                            </Button>
                          </div>
                        )}
                        {/* Previous responses history */}
                        {(() => {
                          const history = approvalHistory.filter(h => h.attendee_name === att.name)
                          if (history.length === 0) return null
                          return (
                            <div className="mt-2 pt-2 border-t border-border/30">
                              <p className="text-[10px] font-bold text-muted-foreground mb-1.5 flex items-center gap-1">
                                <History className="h-3 w-3" /> سجل الردود السابقة ({history.length})
                              </p>
                              <div className="space-y-1.5">
                                {history.map(h => (
                                  <div key={h.id} className="bg-muted/30 border border-border/30 rounded-lg p-2 text-[10px]">
                                    <div className="flex items-center justify-between gap-2">
                                      <Badge className={cn("text-[9px] font-bold border-0 rounded h-4 px-1.5",
                                        h.status === "موافق" ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400" :
                                        h.status === "ملاحظات" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400" :
                                        "bg-muted text-muted-foreground"
                                      )}>
                                        {h.status}
                                      </Badge>
                                      <span className="text-muted-foreground/70">
                                        {h.responded_at ? new Date(h.responded_at).toLocaleString("ar-SA") : ""}
                                      </span>
                                    </div>
                                    {h.comments && (
                                      <p className="mt-1 text-muted-foreground">💬 {h.comments}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        })()}
                      </div>
                    )
                  })}
                </div>
              </SectionBlock>
            )}

            {/* Closing Notes */}
            {meeting.closing_notes && (
              <SectionBlock icon={MessageSquareText} title="ختام الاجتماع">
                <p className="text-[13px] text-muted-foreground leading-[1.8] whitespace-pre-wrap">{meeting.closing_notes}</p>
              </SectionBlock>
            )}

            {/* Notes */}
            {meeting.notes && (
              <SectionBlock icon={StickyNote} title="ملاحظات">
                <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/40 dark:border-amber-800/20 rounded-xl p-4">
                  <p className="text-[13px] text-muted-foreground leading-[1.8] whitespace-pre-wrap">{meeting.notes}</p>
                </div>
              </SectionBlock>
            )}

            <div className="h-6" />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>

    <WhatsAppApprovalDialog
      open={showWhatsAppApproval}
      onOpenChange={setShowWhatsAppApproval}
      meeting={meeting}
    />
    </>
  )
}

const infoCardColors: Record<string, { iconBg: string; iconColor: string; border: string }> = {
  blue: { iconBg: "bg-blue-100 dark:bg-blue-950/30", iconColor: "text-blue-600 dark:text-blue-400", border: "border-blue-200/50 dark:border-blue-800/30" },
  amber: { iconBg: "bg-amber-100 dark:bg-amber-950/30", iconColor: "text-amber-600 dark:text-amber-400", border: "border-amber-200/50 dark:border-amber-800/30" },
  red: { iconBg: "bg-red-100 dark:bg-red-950/30", iconColor: "text-red-500 dark:text-red-400", border: "border-red-200/50 dark:border-red-800/30" },
  green: { iconBg: "bg-emerald-100 dark:bg-emerald-950/30", iconColor: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-200/50 dark:border-emerald-800/30" },
  purple: { iconBg: "bg-purple-100 dark:bg-purple-950/30", iconColor: "text-purple-600 dark:text-purple-400", border: "border-purple-200/50 dark:border-purple-800/30" },
}

function InfoCard({ icon: Icon, label, value, className, color = "green" }: { icon: any; label: string; value: string; className?: string; color?: string }) {
  const c = infoCardColors[color] || infoCardColors.green
  return (
    <div className={cn("grid grid-cols-[auto_1fr] items-center gap-3 bg-muted/30 border rounded-xl px-4 py-3", c.border, className)} dir="rtl">
      <div className={cn("w-9 h-9 rounded-xl grid place-items-center flex-shrink-0 shadow-sm", c.iconBg)}>
        <Icon className={cn("h-4.5 w-4.5", c.iconColor)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-muted-foreground font-medium mb-0.5">{label}</p>
        <p className="text-[13px] font-bold text-foreground truncate">{value}</p>
      </div>
    </div>
  )
}

function SectionBlock({ icon: Icon, title, children, badge }: { icon: any; title: string; children: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div>
      <div className="grid grid-cols-[1fr_auto] items-center mb-3" dir="rtl">
        <div className="grid grid-flow-col auto-cols-max items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/10 grid place-items-center">
            <Icon className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="text-sm font-extrabold text-foreground">{title}</h3>
        </div>
        {badge}
      </div>
      {children}
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="grid grid-flow-col auto-cols-max items-center gap-1.5" dir="rtl">
      <div className={cn("w-2 h-2 rounded-full", color.replace("text-", "bg-"))} />
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className={cn("text-[11px] font-extrabold", color)}>{value}</span>
    </div>
  )
}
