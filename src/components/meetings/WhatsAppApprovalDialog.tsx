import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Edit, Undo2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  MessageCircle, Send, Users, Phone, CheckCircle2,
  Copy, FileText, Calendar,
  ChevronDown, ChevronUp, Loader2, CircleDot, MessageSquareText,
  User, RotateCcw
} from "lucide-react"
import type { Meeting } from "@/hooks/useMeetingsData"
import { useMeetingApprovals, resetApproval } from "@/hooks/useMeetingApprovals"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  meeting: Meeting
  onUpdatePhones?: (attendees: Meeting["attendees"]) => void
}

const generateToken = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
  let result = ""
  for (let i = 0; i < 32; i++) result += chars.charAt(Math.floor(Math.random() * chars.length))
  return result
}

const PUBLISHED_URL = "https://fixet-track.lovable.app"

// --- Attendee Card Sub-Component ---
function AttendeeCard({
  att,
  index,
  approval,
  sending,
  resetting,
  onToggle,
  onPhoneChange,
  onSend,
  onReset,
  meetingSubject,
}: {
  att: { name: string; role?: string; phone: string; selected: boolean }
  index: number
  approval: any
  sending: boolean
  resetting: boolean
  onToggle: () => void
  onPhoneChange: (phone: string) => void
  onSend: () => void
  onReset: () => void
  meetingSubject: string
}) {
  const [showReply, setShowReply] = useState(false)
  const [replyText, setReplyText] = useState("")

  const getDefaultReply = () =>
    `بسم الله الرحمن الرحيم\nالسلام عليكم\n\n*${att.name}* حفظه الله\nبخصوص ملاحظاتكم على محضر "${meetingSubject}":\n📌 "${approval?.comments || ""}"\n\nنفيدكم بأنه تم معالجة الملاحظات.\n\nمع خالص التقدير`

  const handleOpenReply = () => {
    if (!replyText) setReplyText(getDefaultReply().replace(/\*/g, ""))
    setShowReply(true)
  }

  const handleSendReply = () => {
    const phone = att.phone.replace(/[\s\-\(\)]/g, "")
    const formatted = phone.startsWith("05") ? "966" + phone.substring(1) : phone.startsWith("966") ? phone : "966" + phone
    const msg = replyText.replace(/\n/g, "\n")
    window.open(`whatsapp://send?phone=${formatted.replace("+", "")}&text=${encodeURIComponent(msg)}`, "_self")
    setShowReply(false)
  }
  const statusBadge = (status: string) => {
    const map: Record<string, { icon: React.ReactNode; cls: string }> = {
      "موافق": { icon: <CheckCircle2 className="h-3 w-3" />, cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
      "ملاحظات": { icon: <MessageSquareText className="h-3 w-3" />, cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    }
    const s = map[status] || { icon: <CircleDot className="h-3 w-3" />, cls: "bg-muted text-muted-foreground" }
    return (
      <Badge className={cn("text-[9px] h-5 px-1.5 border-0 rounded-md grid grid-flow-col auto-cols-max items-center gap-0.5", s.cls)}>
        {s.icon} {status}
      </Badge>
    )
  }

  return (
    <div
      dir="rtl"
      className={cn(
        "border rounded-xl p-4 transition-all duration-200",
        att.selected
          ? "border-green-300 bg-gradient-to-l from-green-50/60 to-white shadow-sm dark:border-green-700/40 dark:from-green-950/20 dark:to-background"
          : "border-border/40 bg-card hover:border-border"
      )}
    >
      {/* Row 1: Checkbox + Name/Role + Badge + Send */}
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3" dir="rtl">
        <Checkbox
          checked={att.selected}
          onCheckedChange={onToggle}
          className="mt-1 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600 h-5 w-5 rounded-md"
        />
        <div className="grid gap-0.5 min-w-0">
          <div className="grid grid-flow-col auto-cols-max items-center gap-2">
            <p className="text-[13px] font-extrabold text-foreground leading-tight">{att.name || `مشارك ${index + 1}`}</p>
            {approval && statusBadge(approval.status)}
          </div>
          {att.role && (
            <p className="text-[11px] text-muted-foreground font-medium truncate">{att.role}</p>
          )}
        </div>
        {approval ? (
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl transition-colors hover:bg-destructive/10"
            onClick={onReset}
            disabled={resetting}
            title="إلغاء الاعتماد وإعادة الإرسال"
          >
            {resetting
              ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              : <RotateCcw className="h-4 w-4 text-destructive" />
            }
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-9 w-9 rounded-xl transition-colors",
              att.phone ? "hover:bg-green-100 dark:hover:bg-green-900/20" : ""
            )}
            onClick={onSend}
            disabled={!att.phone || sending}
            title="إرسال فردي"
          >
            {sending
              ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              : <Send className={cn("h-4 w-4", att.phone ? "text-green-600" : "text-muted-foreground/40")} />
            }
          </Button>
        )}
      </div>

      {/* Row 2: Phone input */}
      <div className="grid grid-cols-[auto_1fr] items-center gap-2 mt-3 pe-12" dir="rtl">
        <Phone className="h-4 w-4 text-muted-foreground/60" />
        <Input
          placeholder="05xxxxxxxx"
          value={att.phone}
          onChange={e => onPhoneChange(e.target.value)}
          className="h-9 rounded-lg text-xs bg-muted/30 border-border/40 focus:bg-background"
          dir="ltr"
        />
      </div>

      {/* Row 3: Approval comments + reply button */}
      {approval?.comments && (
        <div className="mt-3 bg-amber-50/60 dark:bg-amber-950/15 border border-amber-200/50 dark:border-amber-800/30 rounded-lg p-2.5" dir="rtl">
          <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
            💬 {approval.comments}
          </p>
          {att.phone && !showReply && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 h-7 px-2.5 text-[10px] font-bold text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 rounded-lg grid grid-flow-col auto-cols-max items-center gap-1"
              onClick={handleOpenReply}
            >
              <MessageCircle className="h-3 w-3" /> رد عبر واتساب
            </Button>
          )}
          {showReply && (
            <div className="mt-2 grid gap-2">
              <Textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                rows={5}
                className="rounded-lg text-xs bg-background border-border/40 focus:bg-background resize-none leading-[1.8]"
                dir="rtl"
                placeholder="اكتب ردك هنا..."
              />
              <div className="grid grid-flow-col auto-cols-max items-center gap-2 justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-[10px] font-bold text-muted-foreground rounded-lg"
                  onClick={() => setShowReply(false)}
                >
                  إلغاء
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-[10px] font-bold text-muted-foreground rounded-lg"
                  onClick={() => setReplyText(getDefaultReply().replace(/\*/g, ""))}
                >
                  <Undo2 className="h-3 w-3 ml-1" /> إعادة تعيين
                </Button>
                <Button
                  size="sm"
                  className="h-7 px-3 text-[10px] font-bold rounded-lg bg-green-600 hover:bg-green-700 text-white grid grid-flow-col auto-cols-max items-center gap-1"
                  onClick={handleSendReply}
                >
                  <Send className="h-3 w-3" /> إرسال الرد
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// --- Main Dialog ---
export function WhatsAppApprovalDialog({ open, onOpenChange, meeting, onUpdatePhones }: Props) {
  const queryClient = useQueryClient()
  const [attendees, setAttendees] = useState(
    meeting.attendees.map(a => ({
      ...a,
      phone: (a as any).phone || "",
      selected: true,
    }))
  )
  const [showPreview, setShowPreview] = useState(false)
  const [isEditingMessage, setIsEditingMessage] = useState(false)
  const [customMessageTemplate, setCustomMessageTemplate] = useState("")
  const [customNote, setCustomNote] = useState("")
  const [sending, setSending] = useState(false)
  const [resettingIndex, setResettingIndex] = useState<number | null>(null)

  const { approvals, createApprovals } = useMeetingApprovals(meeting.id)

  const selectedCount = attendees.filter(a => a.selected && a.phone).length
  const totalWithPhone = attendees.filter(a => a.phone).length

  const getApprovalStatus = (name: string) => approvals.find(a => a.attendee_name === name)

  const updatePhone = (index: number, phone: string) => {
    const updated = [...attendees]
    updated[index] = { ...updated[index], phone }
    setAttendees(updated)
  }

  const toggleSelect = (index: number) => {
    const updated = [...attendees]
    updated[index] = { ...updated[index], selected: !updated[index].selected }
    setAttendees(updated)
  }

  const toggleAll = () => {
    const allSelected = attendees.every(a => a.selected)
    setAttendees(attendees.map(a => ({ ...a, selected: !allSelected })))
  }

  const formatDate = (d: string) => {
    if (!d) return ""
    const date = new Date(d)
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    return `${days[date.getDay()]} ${date.toLocaleDateString("ar-SA")}`
  }

  const formatPhoneForWhatsApp = (phone: string) => {
    let cleaned = phone.replace(/[\s\-\(\)]/g, "")
    if (cleaned.startsWith("05")) cleaned = "966" + cleaned.substring(1)
    if (!cleaned.startsWith("+") && !cleaned.startsWith("966")) cleaned = "966" + cleaned
    cleaned = cleaned.replace("+", "")
    return cleaned
  }

  const generateDefaultMessage = (attendeeName: string, approvalLink?: string) => {
    let msg = `بسم الله الرحمن الرحيم\n`
    msg += `السلام عليكم ورحمة الله وبركاته\n\n`
    msg += `*${attendeeName}* حفظه الله\n`
    msg += `نأمل التكرم باعتماد محضر الاجتماع:\n`
    msg += `📌 *${meeting.subject}*\n`
    msg += `📄 ${meeting.code}  📅 ${formatDate(meeting.date)}\n`
    if (meeting.decisions.length > 0) {
      msg += `✅ عدد القرارات: ${meeting.decisions.length}\n`
    }
    if (customNote) {
      msg += `💬 ${customNote}\n`
    }
    if (approvalLink) {
      msg += `\n🔗 *للاعتماد إلكترونياً:*\n${approvalLink}\n`
    }
    msg += `\nمع خالص التقدير والاحترام\n`
    msg += `🏛️ *جمعية أبناء الخيرية*`
    return msg
  }

  const generateApprovalMessage = (attendeeName: string, approvalLink?: string) => {
    if (customMessageTemplate) {
      // Replace placeholders in custom template
      let msg = customMessageTemplate
        .replace(/\{الاسم\}/g, `*${attendeeName}*`)
        .replace(/\{الموضوع\}/g, `*${meeting.subject}*`)
        .replace(/\{الرمز\}/g, meeting.code)
        .replace(/\{التاريخ\}/g, formatDate(meeting.date))
        .replace(/\{القرارات\}/g, String(meeting.decisions.length))
      if (approvalLink) {
        msg += `\n\n🔗 *للاعتماد إلكترونياً:*\n${approvalLink}`
      }
      return msg
    }
    return generateDefaultMessage(attendeeName, approvalLink)
  }

  const handleStartEditing = () => {
    if (!customMessageTemplate) {
      setCustomMessageTemplate(generateDefaultMessage("{الاسم}", "").replace(/\*/g, ""))
    }
    setIsEditingMessage(true)
    setShowPreview(true)
  }

  const handleResetMessage = () => {
    setCustomMessageTemplate("")
    setIsEditingMessage(false)
  }

  const handleSendToAll = async () => {
    const selected = attendees.filter(a => a.selected && a.phone)
    if (selected.length === 0) { toast.error("لا يوجد مشاركون محددون بأرقام جوال"); return }
    setSending(true)
    try {
      const approvalItems = selected.map(att => ({
        meeting_id: meeting.id, attendee_name: att.name,
        attendee_phone: formatPhoneForWhatsApp(att.phone), token: generateToken(),
      }))
      const created = await createApprovals.mutateAsync(approvalItems)
      selected.forEach((att, i) => {
        const approval = created.find((a: any) => a.attendee_name === att.name)
        const approvalLink = approval ? `${PUBLISHED_URL}/approve/${approval.token}` : undefined
        const msg = generateApprovalMessage(att.name, approvalLink)
        const phone = formatPhoneForWhatsApp(att.phone)
        setTimeout(() => { window.open(`whatsapp://send?phone=${phone}&text=${encodeURIComponent(msg)}`, "_self") }, i * 1500)
      })
      toast.success(`تم إنشاء روابط الاعتماد وإرسالها إلى ${selected.length} مشاركين`)
    } catch { toast.error("حدث خطأ أثناء إنشاء روابط الاعتماد") }
    finally { setSending(false) }
  }

  const handleSendToOne = async (index: number) => {
    const att = attendees[index]
    if (!att.phone) { toast.error("يرجى إدخال رقم الجوال أولاً"); return }
    setSending(true)
    try {
      const token = generateToken()
      await createApprovals.mutateAsync([{
        meeting_id: meeting.id, attendee_name: att.name,
        attendee_phone: formatPhoneForWhatsApp(att.phone), token,
      }])
      const approvalLink = `${PUBLISHED_URL}/approve/${token}`
      const msg = generateApprovalMessage(att.name, approvalLink)
      const phone = formatPhoneForWhatsApp(att.phone)
      window.open(`whatsapp://send?phone=${phone}&text=${encodeURIComponent(msg)}`, "_self")
      toast.success(`تم إنشاء رابط اعتماد لـ ${att.name}`)
    } catch { toast.error("حدث خطأ") }
    finally { setSending(false) }
  }

  const handleCopyMessage = () => {
    const msg = generateApprovalMessage("المشارك الكريم", `${PUBLISHED_URL}/approve/XXXXX`)
    navigator.clipboard.writeText(msg.replace(/\*/g, ""))
    toast.success("تم نسخ نص الاعتماد")
  }

  const handleSavePhones = () => {
    if (onUpdatePhones) {
      const updated = attendees.map(({ selected, ...rest }) => rest)
      onUpdatePhones(updated as Meeting["attendees"])
      toast.success("تم حفظ أرقام الجوال")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0 overflow-hidden" dir="rtl">
        {/* ========= HEADER ========= */}
        <div className="bg-gradient-to-l from-[#78a832] to-[#5a8c1f] px-6 py-5" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-white text-[15px] font-extrabold grid grid-flow-col auto-cols-max items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-white/15 grid place-items-center">
                <MessageCircle className="h-4.5 w-4.5" />
              </div>
              إرسال المحضر للاعتماد عبر واتساب
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-flow-col auto-cols-max items-center gap-4 mt-3">
            {[
              { icon: FileText, text: meeting.code },
              { icon: Calendar, text: meeting.date },
              { icon: Users, text: `${meeting.attendees.length} مشارك` },
            ].map((item, idx) => (
              <span key={idx} className="grid grid-flow-col auto-cols-max items-center gap-1.5 text-white/80 text-[11px] font-medium">
                <item.icon className="h-3 w-3" /> {item.text}
              </span>
            ))}
          </div>
        </div>

        {/* ========= BODY ========= */}
        <ScrollArea className="max-h-[calc(90vh-200px)]">
          <div className="grid gap-5 p-5" dir="rtl">

            {/* Approval Status Summary */}
            {approvals.length > 0 && (
              <div className="bg-muted/30 border border-border/40 rounded-xl p-4" dir="rtl">
                <h4 className="text-xs font-extrabold text-foreground mb-3 grid grid-flow-col auto-cols-max items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> حالة الاعتمادات
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "موافق", count: approvals.filter(a => a.status === "موافق").length, dotCls: "bg-green-500", textCls: "text-green-700 dark:text-green-400" },
                    { label: "ملاحظات", count: approvals.filter(a => a.status === "ملاحظات").length, dotCls: "bg-amber-500", textCls: "text-amber-700 dark:text-amber-400" },
                    { label: "بانتظار", count: approvals.filter(a => a.status === "بانتظار").length, dotCls: "bg-muted-foreground", textCls: "text-muted-foreground" },
                  ].map((s, idx) => (
                    <div key={idx} className="grid grid-flow-col auto-cols-max items-center gap-1.5 text-[11px] font-bold">
                      <div className={cn("w-2 h-2 rounded-full", s.dotCls)} />
                      <span className={s.textCls}>{s.count} {s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Note */}
            <div className="grid gap-2" dir="rtl">
              <label className="text-xs font-extrabold text-foreground">
                ملاحظة مرفقة (اختياري)
              </label>
              <Textarea
                value={customNote}
                onChange={e => setCustomNote(e.target.value)}
                placeholder="أضف ملاحظة تظهر في رسالة الاعتماد..."
                rows={3}
                className="rounded-xl text-xs bg-muted/20 border-border/40 focus:bg-background resize-none"
              />
            </div>

            {/* Attendees Section */}
            <div className="grid gap-3" dir="rtl">
              {/* Section header */}
              <div className="grid grid-cols-[1fr_auto] items-center">
                <h4 className="text-sm font-extrabold text-foreground grid grid-flow-col auto-cols-max items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-primary/10 grid place-items-center">
                    <Users className="h-3.5 w-3.5 text-primary" />
                  </div>
                  المشاركون ({attendees.length})
                </h4>
                <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                  <Button variant="ghost" size="sm" className="text-[10px] h-7 px-2.5 font-bold text-muted-foreground hover:text-foreground rounded-lg" onClick={toggleAll}>
                    تحديد/إلغاء الكل
                  </Button>
                  {onUpdatePhones && totalWithPhone > 0 && (
                    <Button variant="ghost" size="sm" className="text-[10px] h-7 px-2.5 font-bold text-primary rounded-lg" onClick={handleSavePhones}>
                      حفظ الأرقام
                    </Button>
                  )}
                </div>
              </div>

              {/* Attendee cards */}
              <div className="grid gap-2.5">
                {attendees.map((att, i) => (
                  <AttendeeCard
                    meetingSubject={meeting.subject}
                    key={i}
                    att={att}
                    index={i}
                    approval={getApprovalStatus(att.name)}
                    sending={sending}
                    resetting={resettingIndex === i}
                    onToggle={() => toggleSelect(i)}
                    onPhoneChange={(phone) => updatePhone(i, phone)}
                    onSend={() => handleSendToOne(i)}
                    onReset={async () => {
                      const approval = getApprovalStatus(att.name)
                      if (!approval) return
                      setResettingIndex(i)
                      try {
                        await resetApproval(approval.id)
                        queryClient.invalidateQueries({ queryKey: ["meeting_approvals", meeting.id] })
                        toast.success(`تم إلغاء اعتماد ${att.name}`)
                      } catch { toast.error("حدث خطأ أثناء إلغاء الاعتماد") }
                      finally { setResettingIndex(null) }
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Message Preview / Edit */}
            <div dir="rtl">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="flex-1 grid grid-cols-[1fr_auto] items-center text-xs font-bold text-muted-foreground h-10 rounded-xl hover:bg-muted/40"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  <span className="grid grid-flow-col auto-cols-max items-center gap-1.5 justify-self-start">
                    <FileText className="h-3.5 w-3.5" /> {isEditingMessage ? "تعديل نص الرسالة" : "معاينة نص الرسالة"}
                  </span>
                  {showPreview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
                {!isEditingMessage ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 text-[10px] font-bold rounded-lg grid grid-flow-col auto-cols-max items-center gap-1"
                    onClick={handleStartEditing}
                  >
                    <Edit className="h-3 w-3" /> تعديل
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 text-[10px] font-bold rounded-lg grid grid-flow-col auto-cols-max items-center gap-1 text-destructive hover:text-destructive"
                    onClick={handleResetMessage}
                  >
                    <Undo2 className="h-3 w-3" /> إعادة تعيين
                  </Button>
                )}
              </div>
              {showPreview && (
                isEditingMessage ? (
                  <div className="mt-2 grid gap-2">
                    <Textarea
                      value={customMessageTemplate}
                      onChange={e => setCustomMessageTemplate(e.target.value)}
                      rows={10}
                      className="rounded-xl text-xs bg-muted/20 border-border/40 focus:bg-background resize-none leading-[1.9]"
                      dir="rtl"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      💡 المتغيرات المتاحة: <code className="bg-muted px-1 rounded">{"{الاسم}"}</code> <code className="bg-muted px-1 rounded">{"{الموضوع}"}</code> <code className="bg-muted px-1 rounded">{"{الرمز}"}</code> <code className="bg-muted px-1 rounded">{"{التاريخ}"}</code> <code className="bg-muted px-1 rounded">{"{القرارات}"}</code>
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 bg-muted/20 border border-border/30 rounded-xl p-4 text-xs text-muted-foreground leading-[1.9] whitespace-pre-wrap max-h-[300px] overflow-y-auto" dir="rtl">
                    {generateApprovalMessage("المشارك الكريم", `${PUBLISHED_URL}/approve/XXXXX`).replace(/\*/g, "")}
                  </div>
                )
              )}
            </div>
          </div>
        </ScrollArea>

        {/* ========= FOOTER ========= */}
        <div className="border-t border-border/50 px-5 py-3.5 bg-muted/10" dir="rtl">
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2.5">
            <div className="text-[11px] text-muted-foreground font-medium">
              {selectedCount > 0 ? (
                <span className="text-green-600 font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> {selectedCount} مشارك جاهز للإرسال
                </span>
              ) : (
                <span>أدخل أرقام الجوال وحدد المشاركين</span>
              )}
            </div>
            <Button variant="outline" size="sm" className="grid grid-flow-col auto-cols-max items-center gap-1.5 text-xs font-bold rounded-xl h-9 px-3" onClick={handleCopyMessage}>
              <Copy className="h-3.5 w-3.5" /> نسخ النص
            </Button>
            <Button
              size="sm"
              className="grid grid-flow-col auto-cols-max items-center gap-1.5 text-xs font-bold rounded-xl h-9 px-4 bg-green-600 hover:bg-green-700 text-white shadow-sm"
              onClick={handleSendToAll}
              disabled={selectedCount === 0 || sending}
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              إرسال للجميع ({selectedCount})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
