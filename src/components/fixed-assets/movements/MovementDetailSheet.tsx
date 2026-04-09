import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Users, RefreshCw, ArrowUpDown, Scissors, Merge, CheckCircle2, XCircle, Clock, PlayCircle, Printer, FileDown, Edit2, Paperclip, FileText, Image, File, Download, Eye } from "lucide-react"
import { useState, useCallback } from "react"
import { toast } from "@/components/ui/sonner"
import type { AssetMovement } from "@/utils/assetExtendedHelpers"
import { getMovementStatusColor } from "@/utils/assetExtendedHelpers"
import { buildPrintHTML } from "@/components/PrintFormView"

const typeIcons: Record<string, any> = {
  "نقل موقع": MapPin, "تغيير عهدة": Users, "إعادة تصنيف": RefreshCw,
  "تحسين (CapEx)": ArrowUpDown, "تجزئة": Scissors, "دمج": Merge,
}

const priorityColors: Record<string, string> = {
  "عاجل": "bg-destructive text-destructive-foreground",
  "عالي": "bg-warning text-warning-foreground",
  "عادي": "bg-muted text-muted-foreground",
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return <Image className="h-4 w-4 text-blue-500" />
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface Props {
  movement: AssetMovement | null
  open: boolean
  onClose: () => void
  onApprove: (id: string, comment: string) => void
  onReject: (id: string, comment: string) => void
  onExecute: (id: string) => void
  onEdit?: (movement: AssetMovement) => void
}

export function MovementDetailSheet({ movement, open, onClose, onApprove, onReject, onExecute, onEdit }: Props) {
  const [comment, setComment] = useState("")

  const Icon = movement ? (typeIcons[movement.type] || ArrowUpDown) : ArrowUpDown
  const canApprove = movement?.status === "معلق"
  const canExecute = movement?.status === "معتمد"

  const handlePrint = useCallback(() => {
    if (!movement) return
    const attachmentsHTML = movement.attachments?.length ? `
      <h3 style="margin-top:20px;font-size:14px">المرفقات (${movement.attachments.length})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
        <tr style="background:#f5f5f5"><th style="padding:6px;border:1px solid #ddd">اسم الملف</th><th style="padding:6px;border:1px solid #ddd">النوع</th><th style="padding:6px;border:1px solid #ddd">الرابط</th></tr>
        ${movement.attachments.map(a => `<tr><td style="padding:4px;border:1px solid #ddd">${a.name}</td><td style="padding:4px;border:1px solid #ddd">${a.type}</td><td style="padding:4px;border:1px solid #ddd"><a href="${a.url}" target="_blank">عرض</a></td></tr>`).join("")}
      </table>
    ` : ""

    const contentHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">رقم الحركة</td><td style="padding:6px;border:1px solid #ddd">${movement.id}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">نوع الحركة</td><td style="padding:6px;border:1px solid #ddd">${movement.type}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${movement.assetName} (${movement.assetId})</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">من</td><td style="padding:6px;border:1px solid #ddd">${movement.fromValue}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">إلى</td><td style="padding:6px;border:1px solid #ddd">${movement.toValue}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">السبب</td><td style="padding:6px;border:1px solid #ddd">${movement.reason}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">مقدم الطلب</td><td style="padding:6px;border:1px solid #ddd">${movement.requestedBy}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التاريخ</td><td style="padding:6px;border:1px solid #ddd">${movement.requestDate}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${movement.status}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">المعتمد</td><td style="padding:6px;border:1px solid #ddd">${movement.approvedBy || "—"}</td></tr>
        ${movement.executedBy ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">المنفذ</td><td style="padding:6px;border:1px solid #ddd">${movement.executedBy} (${movement.executedDate})</td></tr>` : ""}
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">ملاحظات</td><td style="padding:6px;border:1px solid #ddd">${movement.notes}</td></tr>
      </table>
      ${movement.approvalHistory?.length ? `
        <h3 style="margin-top:20px;font-size:14px">سجل الاعتمادات</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
          <tr style="background:#f5f5f5"><th style="padding:6px;border:1px solid #ddd">الدور</th><th style="padding:6px;border:1px solid #ddd">الاسم</th><th style="padding:6px;border:1px solid #ddd">التاريخ</th><th style="padding:6px;border:1px solid #ddd">الإجراء</th><th style="padding:6px;border:1px solid #ddd">التعليق</th></tr>
          ${movement.approvalHistory.map(h => `<tr><td style="padding:4px;border:1px solid #ddd">${h.role}</td><td style="padding:4px;border:1px solid #ddd">${h.name}</td><td style="padding:4px;border:1px solid #ddd">${h.date}</td><td style="padding:4px;border:1px solid #ddd">${h.action}</td><td style="padding:4px;border:1px solid #ddd">${h.comment}</td></tr>`).join("")}
        </table>
      ` : ""}
      ${attachmentsHTML}
    `
    const html = buildPrintHTML(`طلب حركة - ${movement.id}`, movement.id, contentHTML)
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [movement])

  if (!movement) return null

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" />
            تفاصيل الحركة {movement.id}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-5 mt-4">
          {/* Status & Priority */}
          <div className="flex gap-2 flex-wrap">
            <Badge className={getMovementStatusColor(movement.status)}>{movement.status}</Badge>
            <Badge className={priorityColors[movement.priority]}>{movement.priority}</Badge>
            <Badge variant="outline" className="gap-1"><Icon className="h-3 w-3" /> {movement.type}</Badge>
          </div>

          {/* Asset Info */}
          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">الأصل</span>
                <span className="font-medium">{movement.assetName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">كود الأصل</span>
                <span className="font-mono text-primary">{movement.assetId}</span>
              </div>
            </CardContent>
          </Card>

          {/* From → To */}
          <Card>
            <CardContent className="p-4 space-y-3 text-sm">
              <div>
                <div className="text-xs text-muted-foreground mb-1">من</div>
                <div className="p-2 rounded bg-destructive/5 border border-destructive/20 text-sm">{movement.fromValue}</div>
              </div>
              <div className="flex justify-center">
                <ArrowUpDown className="h-4 w-4 text-muted-foreground rotate-180" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">إلى</div>
                <div className="p-2 rounded bg-success/5 border border-success/20 text-sm">{movement.toValue}</div>
              </div>
            </CardContent>
          </Card>

          {/* Details */}
          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">سبب الحركة</span></div>
              <p className="text-sm">{movement.reason}</p>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">مقدم الطلب</span>
                <span>{movement.requestedBy}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">تاريخ الطلب</span>
                <span>{movement.requestDate}</span>
              </div>
              {movement.approvedBy && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">المعتمد</span>
                  <span>{movement.approvedBy}</span>
                </div>
              )}
              {movement.executedBy && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">المنفذ</span>
                    <span>{movement.executedBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">تاريخ التنفيذ</span>
                    <span>{movement.executedDate}</span>
                  </div>
                </>
              )}
              {movement.notes && (
                <>
                  <Separator />
                  <div className="text-muted-foreground text-xs">ملاحظات</div>
                  <p className="text-sm">{movement.notes}</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Attachments */}
          {movement.attachments && movement.attachments.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-medium mb-3 flex items-center gap-1">
                  <Paperclip className="h-4 w-4 text-primary" />
                  المرفقات ({movement.attachments.length})
                </div>
                <div className="space-y-2">
                  {movement.attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 text-sm">
                      {getFileIcon(att.type)}
                      <span className="flex-1 truncate text-xs">{att.name}</span>
                      <span className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => window.open(att.url, "_blank")}>
                        <Eye className="h-3.5 w-3.5 text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" asChild>
                        <a href={att.url} download={att.name}>
                          <Download className="h-3.5 w-3.5 text-muted-foreground" />
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Approval History */}
          {movement.approvalHistory && movement.approvalHistory.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-medium mb-3">سجل الاعتمادات</div>
                <div className="space-y-3">
                  {movement.approvalHistory.map((h, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm">
                      <div className={`mt-0.5 rounded-full p-1 ${h.action === "اعتماد" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                        {h.action === "اعتماد" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <span className="font-medium">{h.name}</span>
                          <span className="text-xs text-muted-foreground">{h.date}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">{h.role} — {h.action}</div>
                        {h.comment && <p className="text-xs mt-1">{h.comment}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Edit History */}
          {movement.editHistory && movement.editHistory.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-medium mb-3 flex items-center gap-1">
                  <Edit2 className="h-4 w-4 text-muted-foreground" />
                  سجل التعديلات ({movement.editHistory.length})
                </div>
                <div className="space-y-3">
                  {movement.editHistory.map((edit, i) => (
                    <div key={i} className="p-2 rounded bg-muted/50 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>{edit.editedBy}</span>
                        <span>{edit.date}</span>
                      </div>
                      {edit.changes.map((c, j) => (
                        <div key={j} className="flex items-center gap-1 flex-wrap">
                          <span className="font-medium">{
                            { toValue: "إلى", fromValue: "من", priority: "الأولوية", reason: "السبب", notes: "ملاحظات" }[c.field] || c.field
                          }:</span>
                          <span className="line-through text-destructive/70">{c.oldValue.substring(0, 25)}</span>
                          <span>→</span>
                          <span className="text-success">{c.newValue.substring(0, 25)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Approval Actions */}
          {(canApprove || canExecute) && (
            <Card className="border-primary/30">
              <CardContent className="p-4 space-y-3">
                <div className="text-sm font-medium">
                  {canApprove ? "إجراء الاعتماد" : "تنفيذ الحركة"}
                </div>
                {canApprove && (
                  <>
                    <Textarea
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder="تعليق الاعتماد (اختياري)..."
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <Button className="flex-1 bg-success hover:bg-success/90 text-success-foreground" onClick={() => { onApprove(movement.id, comment); setComment(""); onClose() }}>
                        <CheckCircle2 className="h-4 w-4 ml-1" /> اعتماد
                      </Button>
                      <Button variant="destructive" className="flex-1" onClick={() => { onReject(movement.id, comment); setComment(""); onClose() }}>
                        <XCircle className="h-4 w-4 ml-1" /> رفض
                      </Button>
                    </div>
                  </>
                )}
                {canExecute && (
                  <Button className="w-full" onClick={() => { onExecute(movement.id); onClose() }}>
                    <PlayCircle className="h-4 w-4 ml-1" /> تنفيذ الحركة
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Print & Edit */}
          <div className="flex gap-2">
            {movement.status === "معلق" && onEdit && (
              <Button variant="outline" className="flex-1" onClick={() => onEdit(movement)}>
                <Edit2 className="h-4 w-4 ml-1" /> تعديل
              </Button>
            )}
            <Button variant="outline" className="flex-1" onClick={handlePrint}>
              <Printer className="h-4 w-4 ml-1" /> طباعة
            </Button>
            <Button variant="outline" onClick={onClose}>إغلاق</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
