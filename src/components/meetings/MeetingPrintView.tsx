import { useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { useMeetingApprovals } from "@/hooks/useMeetingApprovals"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Printer, X, Download, Share2, Mail, MessageCircle, Copy, Send, FileText, CheckCircle2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { WhatsAppApprovalDialog } from "./WhatsAppApprovalDialog"
import type { Meeting } from "@/hooks/useMeetingsData"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  meeting: Meeting
  onSendForApproval?: (meeting: Meeting) => void
}

export function MeetingPrintView({ open, onOpenChange, meeting, onSendForApproval }: Props) {
  const [showWhatsAppApproval, setShowWhatsAppApproval] = useState(false)
  const { approvals } = useMeetingApprovals(meeting.id)

  const formatDate = (d: string) => {
    if (!d) return ""
    const date = new Date(d)
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    return `${days[date.getDay()]} ${date.getDate().toString().padStart(2, '0')} / ${(date.getMonth() + 1).toString().padStart(2, '0')} / ${date.getFullYear()}`
  }

  // Dynamic sizing based on content
  const totalItems = meeting.decisions.length + meeting.attendees.length
  const isCompact = totalItems > 12
  const isVeryCompact = totalItems > 18
  const fs = isVeryCompact ? 10 : isCompact ? 11 : 12.5
  const cp = isVeryCompact ? 4 : isCompact ? 5 : 7
  const sm = isVeryCompact ? 8 : isCompact ? 10 : 14

  const getPrintStyles = () => `
    @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap');
    @page { size: A4; margin: ${isVeryCompact ? '10mm 12mm' : '12mm 15mm'}; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Tajawal', sans-serif; direction: rtl; color: #2E2E2E; 
      font-size: ${fs}px; line-height: ${isVeryCompact ? 1.35 : isCompact ? 1.45 : 1.6};
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }
    .page-container { max-width: 210mm; margin: 0 auto; }
    .doc-footer { 
      margin-top: ${isCompact ? 6 : 16}px; padding-top: ${isCompact ? 4 : 8}px;
      border-top: 2px solid #96BE3C;
      display: flex; justify-content: space-between; font-size: 8px; color: #999;
    }
    .doc-footer .brand { color: #6F8F2A; font-weight: 800; font-size: 9px; }
    @media print { body { padding: 0; } .page-container { max-width: 100%; } }
  `


  const generatePrintHTML = () => {
    const content = document.getElementById("meeting-print-content")
    if (!content) return ""
    return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>محضر اجتماع - ${meeting.code}</title><style>${getPrintStyles()}</style></head><body><div class="page-container">${content.innerHTML}<div class="doc-footer"><span class="brand">جمعية أبناء الخيرية</span><span>تم التوليد بتاريخ ${new Date().toLocaleDateString("ar-SA")} | ${meeting.code}</span></div></div></body></html>`
  }

  const handlePrint = () => {
    const html = generatePrintHTML()
    const win = window.open("", "_blank")
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 600)
  }

  const handleDownloadPDF = () => {
    const html = generatePrintHTML()
    const win = window.open("", "_blank")
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(() => { win.print() }, 600)
    toast.success("يتم تحميل المحضر كملف PDF")
  }

  const getMeetingSummaryText = () => {
    let text = `📋 *محضر اجتماع*\n━━━━━━━━━━━━━━━\n📌 *الموضوع:* ${meeting.subject}\n🏢 *الوحدة:* ${meeting.unit}\n📅 *التاريخ:* ${formatDate(meeting.date)}\n🕐 *الوقت:* ${meeting.time_from || "--"} - ${meeting.time_to || "--"}\n`
    if (meeting.location) text += `📍 *المكان:* ${meeting.location}\n`
    text += `📄 *الكود:* ${meeting.code}\n\n`
    if (meeting.decisions.length > 0) {
      text += `✅ *القرارات والتوصيات:*\n━━━━━━━━━━━━━━━\n`
      meeting.decisions.forEach((d, i) => {
        text += `\n${i + 1}. *${d.subject}*\n   ${d.decisions}\n   📅 موعد التنفيذ: ${d.implementationDate || "غير محدد"}\n   👤 المسؤول: ${d.responsible || "غير محدد"}\n`
      })
    }
    if (meeting.attendees.length > 0) text += `\n👥 *الحاضرون:* ${meeting.attendees.map(a => a.name).join("، ")}\n`
    text += `\n━━━━━━━━━━━━━━━\n🏛️ جمعية أبناء الخيرية`
    return text
  }

  const handleShareWhatsApp = () => { window.open(`whatsapp://send?text=${encodeURIComponent(getMeetingSummaryText())}`, "_self"); toast.success("تم فتح واتساب للمشاركة") }
  const handleShareEmail = () => { window.open(`mailto:?subject=${encodeURIComponent(`محضر اجتماع: ${meeting.subject} - ${meeting.code}`)}&body=${encodeURIComponent(getMeetingSummaryText().replace(/\*/g, ""))}`, "_blank"); toast.success("تم فتح البريد الإلكتروني") }
  const handleCopyText = () => { navigator.clipboard.writeText(getMeetingSummaryText().replace(/\*/g, "")); toast.success("تم نسخ محتوى المحضر") }
  const handleSendForApproval = () => { onSendForApproval?.(meeting); toast.success("تم إرسال المحضر للاعتماد بنجاح", { description: "سيتم إشعار المسؤولين المعنيين" }) }

  // Shared cell style helpers
  const labelStyle = { width: 100, padding: `${cp}px 8px`, background: "#f8f9f5", fontWeight: 700 as const, fontSize: fs - 1, color: "#6F8F2A", borderLeft: "1px solid #eee", display: "flex" as const, alignItems: "center" as const, flexShrink: 0 }
  const valStyle = { flex: 1, padding: `${cp}px 8px`, fontSize: fs }
  const thStyle = (bg: string) => ({ background: bg, color: "white", padding: `${cp}px 6px`, fontSize: fs - 1, fontWeight: 700 as const, textAlign: "center" as const, whiteSpace: "nowrap" as const })
  const tdStyle = { border: "1px solid #eee", padding: `${cp}px 6px`, fontSize: fs - 1, verticalAlign: "top" as const, lineHeight: 1.5 }

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-0" dir="rtl">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/60 bg-muted/30 sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">معاينة محضر الاجتماع</h3>
            <Badge variant="outline" className="text-[10px] font-bold rounded-md">{meeting.status}</Badge>
          </div>
          <div className="flex items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 rounded-lg font-bold text-xs"><Share2 className="h-3.5 w-3.5" /> مشاركة</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={() => setShowWhatsAppApproval(true)} className="gap-2 text-xs font-bold cursor-pointer"><Send className="h-3.5 w-3.5 text-green-600" /> إرسال للاعتماد عبر واتساب</DropdownMenuItem>
                <DropdownMenuItem onClick={handleShareWhatsApp} className="gap-2 text-xs font-bold cursor-pointer"><MessageCircle className="h-3.5 w-3.5 text-green-600" /> مشاركة عامة واتساب</DropdownMenuItem>
                <DropdownMenuItem onClick={handleShareEmail} className="gap-2 text-xs font-bold cursor-pointer"><Mail className="h-3.5 w-3.5 text-blue-600" /> إرسال بالبريد</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleCopyText} className="gap-2 text-xs font-bold cursor-pointer"><Copy className="h-3.5 w-3.5" /> نسخ المحتوى</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" onClick={handleDownloadPDF} className="gap-1.5 rounded-lg font-bold text-xs"><Download className="h-3.5 w-3.5" /> تحميل</Button>
            <Button size="sm" onClick={handlePrint} className="gap-1.5 rounded-lg font-bold text-xs"><Printer className="h-3.5 w-3.5" /> طباعة</Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => onOpenChange(false)}><X className="h-4 w-4" /></Button>
          </div>
        </div>

        {/* Print Content */}
        <div id="meeting-print-content" className="p-6 bg-white" style={{ fontFamily: "'Tajawal', sans-serif", color: "#2E2E2E", fontSize: fs, lineHeight: isVeryCompact ? 1.25 : isCompact ? 1.35 : 1.6 }}>
          
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 10, marginBottom: sm, borderBottom: "3px solid #96BE3C" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src="/lovable-uploads/419b1936-0ebf-4c4d-bdc5-35f8dc5813d9.png" alt="شعار" style={{ width: 50, height: 50, objectFit: "contain" }} />
              <div style={{ fontSize: 10, color: "#6F8F2A", fontWeight: 700, lineHeight: 1.4 }}>جمعية أبناء<br />الخيرية</div>
            </div>
            <div style={{ textAlign: "center", flex: 1 }}>
              <h1 style={{ fontSize: 22, fontWeight: 900, color: "#6F8F2A" }}>محضر اجتماع</h1>
              <p style={{ fontSize: 11, fontWeight: 700, color: "#96BE3C", marginTop: 2 }}>{meeting.unit}</p>
            </div>
            <div style={{ textAlign: "left" }}>
              <span style={{ fontSize: 10, fontWeight: 800, color: "#6F8F2A", background: "#96BE3C15", padding: "3px 10px", borderRadius: 6, fontFamily: "'Courier New', monospace" }}>{meeting.code}</span>
            </div>
          </div>

          {/* Info Grid */}
          <div style={{ border: "1px solid #ddd", borderRadius: 5, overflow: "hidden", marginBottom: sm }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
              <div style={{ display: "flex", borderBottom: "1px solid #eee", borderLeft: "1px solid #eee" }}>
                <div style={labelStyle}>نوع الاجتماع</div>
                <div style={valStyle}>{meeting.meeting_type}</div>
              </div>
              <div style={{ display: "flex", borderBottom: "1px solid #eee" }}>
                <div style={labelStyle}>التاريخ والوقت</div>
                <div style={valStyle}>{formatDate(meeting.date)} | {meeting.time_from || "--"} — {meeting.time_to || "--"}</div>
              </div>
              <div style={{ display: "flex", borderBottom: "1px solid #eee", gridColumn: "1 / -1" }}>
                <div style={labelStyle}>الموضوع</div>
                <div style={{ ...valStyle, fontWeight: 700 }}>{meeting.subject}</div>
              </div>
              {meeting.location && (
                <div style={{ display: "flex", gridColumn: "1 / -1" }}>
                  <div style={labelStyle}>المكان</div>
                  <div style={valStyle}>{meeting.location}</div>
                </div>
              )}
            </div>
          </div>

          {/* Opening Notes */}
          {meeting.opening_notes && (
            <div style={{ fontSize: fs - 0.5, lineHeight: 1.7, padding: `${cp}px 12px`, background: "#fafbf8", borderRadius: 5, marginBottom: sm, border: "1px solid #eee", textAlign: "justify" }}>
              {meeting.opening_notes}
            </div>
          )}

          {/* Decisions */}
          {meeting.decisions.length > 0 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: `${cp}px 10px`, margin: `${sm}px 0 ${sm - 2}px`, background: "linear-gradient(90deg, #96BE3C18, transparent)", borderRight: "4px solid #96BE3C", borderRadius: "0 5px 5px 0" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#96BE3C", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900 }}>✓</div>
                <h3 style={{ fontSize: 13, fontWeight: 900, color: "#6F8F2A" }}>القرارات والتوصيات</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: sm, border: "1px solid #ddd", borderRadius: 5, overflow: "hidden" }}>
                <thead>
                  <tr>
                     <th style={{ ...thStyle("#6F8F2A"), width: 28 }}>م</th>
                    <th style={thStyle("#6F8F2A")}>الموضوع</th>
                    <th style={thStyle("#6F8F2A")}>القرارات / التوصيات</th>
                    <th style={{ ...thStyle("#6F8F2A"), width: 80 }}>موعد التنفيذ</th>
                    <th style={{ ...thStyle("#6F8F2A"), width: 100 }}>مسؤول التنفيذ</th>
                  </tr>
                </thead>
                <tbody>
                  {meeting.decisions.map((d, i) => (
                    <tr key={d.id} style={{ background: i % 2 === 1 ? "#fafbf8" : "white" }}>
                      <td style={{ ...tdStyle, textAlign: "center", fontWeight: 800, color: "#6F8F2A", width: 20 }}>{i + 1}</td>
                      <td style={{ ...tdStyle, fontWeight: 700 }}>{d.subject}</td>
                      <td style={tdStyle}>{d.decisions}</td>
                      <td style={{ ...tdStyle, textAlign: "center", fontSize: fs - 2.5, width: 60 }}>{d.implementationDate || "—"}</td>
                      <td style={{ ...tdStyle, textAlign: "center", fontWeight: 600, fontSize: fs - 2.5, width: 80 }}>{d.responsible || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {/* Closing Notes */}
          {meeting.closing_notes && (
            <div style={{ fontSize: fs - 0.5, lineHeight: 1.7, padding: `${cp}px 12px`, background: "#fafbf8", borderRadius: 5, marginBottom: sm, border: "1px solid #eee", textAlign: "justify" }}>
              <strong style={{ color: "#6F8F2A" }}>ختام الاجتماع: </strong>{meeting.closing_notes}
            </div>
          )}


          {/* Attendees */}
          {meeting.attendees.length > 0 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: `${cp}px 10px`, margin: `${sm}px 0 ${sm - 2}px`, background: "linear-gradient(90deg, #E6B41E18, transparent)", borderRight: "4px solid #E6B41E", borderRadius: "0 5px 5px 0" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#E6B41E", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900 }}>✎</div>
                <h3 style={{ fontSize: 13, fontWeight: 900, color: "#C49A0A" }}>اعتماد المحضر</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #ddd", borderRadius: 5, overflow: "hidden" }}>
                <thead>
                  <tr>
                    <th style={{ ...thStyle("#E6B41E"), width: 20 }}>م</th>
                    <th style={thStyle("#E6B41E")}>الاسم</th>
                    <th style={thStyle("#E6B41E")}>الوظيفة / الصفة</th>
                    <th style={{ ...thStyle("#E6B41E"), width: 180 }}>التوقيع</th>
                  </tr>
                </thead>
                <tbody>
                  {meeting.attendees.map((a, i) => {
                    const approval = approvals.find((ap: any) => ap.attendee_name === a.name)
                    const sig = approval?.signature_data || (approval as any)?.signature_data
                    return (
                      <tr key={i}>
                        <td style={{ ...tdStyle, textAlign: "center", fontWeight: 700, width: 20 }}>{i + 1}</td>
                        <td style={{ ...tdStyle, fontWeight: 700 }}>{a.name}</td>
                        <td style={{ ...tdStyle, textAlign: "center" }}>{a.role}</td>
                        <td style={{ ...tdStyle, height: 45, width: 180, textAlign: "center", verticalAlign: "middle" }}>
                          {sig ? (
                            <img src={sig} alt="توقيع" style={{ maxHeight: 40, maxWidth: 160, objectFit: "contain", margin: "0 auto" }} />
                          ) : null}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* WhatsApp Approval Dialog */}
    <WhatsAppApprovalDialog
      open={showWhatsAppApproval}
      onOpenChange={setShowWhatsAppApproval}
      meeting={meeting}
    />
    </>
  )
}
