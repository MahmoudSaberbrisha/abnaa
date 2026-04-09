import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ShieldCheck, Wrench, Brain, Printer, Edit2, CheckCircle2, PlayCircle, XCircle, Paperclip, Eye, Download, FileText, Image, File, Clock, DollarSign, AlertTriangle } from "lucide-react"
import { useCallback } from "react"
import { toast } from "@/components/ui/sonner"
import type { MaintenanceRecord } from "@/utils/assetHelpers"
import { getMaintenanceStatusColor, getPriorityColor, formatCurrency } from "@/utils/assetHelpers"
import { buildPrintHTML } from "@/components/PrintFormView"

const typeIcons: Record<string, any> = { "وقائية": ShieldCheck, "علاجية": Wrench, "تنبؤية": Brain }

function getFileIcon(type: string) {
  if (type?.startsWith("image/")) return <Image className="h-4 w-4 text-blue-500" />
  if (type?.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  return <File className="h-4 w-4 text-muted-foreground" />
}
function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface Props {
  record: MaintenanceRecord | null
  open: boolean
  onClose: () => void
  onEdit?: (r: MaintenanceRecord) => void
  onStart?: (r: MaintenanceRecord) => void
  onComplete?: (r: MaintenanceRecord) => void
  onCancel?: (r: MaintenanceRecord) => void
}

export function MaintenanceDetailSheet({ record, open, onClose, onEdit, onStart, onComplete, onCancel }: Props) {
  const handlePrint = useCallback(() => {
    if (!record) return
    const partsHTML = record.partsUsed?.length ? `
      <h3 style="margin-top:16px;font-size:14px">قطع الغيار والمواد</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
        <tr style="background:#f5f5f5"><th style="padding:6px;border:1px solid #ddd">القطعة</th><th style="padding:6px;border:1px solid #ddd">الكمية</th><th style="padding:6px;border:1px solid #ddd">التكلفة</th></tr>
        ${record.partsUsed.map(p => `<tr><td style="padding:4px;border:1px solid #ddd">${p.name}</td><td style="padding:4px;border:1px solid #ddd">${p.quantity}</td><td style="padding:4px;border:1px solid #ddd">${formatCurrency(p.cost)}</td></tr>`).join("")}
      </table>
    ` : ""
    const contentHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">رقم الطلب</td><td style="padding:6px;border:1px solid #ddd">${record.id}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">النوع</td><td style="padding:6px;border:1px solid #ddd">${record.type}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${record.assetName} (${record.assetId})</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الوصف</td><td style="padding:6px;border:1px solid #ddd">${record.description}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الأولوية</td><td style="padding:6px;border:1px solid #ddd">${record.priority}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التاريخ المجدول</td><td style="padding:6px;border:1px solid #ddd">${record.scheduledDate}</td></tr>
        ${record.completedDate ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">تاريخ الإنجاز</td><td style="padding:6px;border:1px solid #ddd">${record.completedDate}</td></tr>` : ""}
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الفني</td><td style="padding:6px;border:1px solid #ddd">${record.technician}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التكلفة الفعلية</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(record.cost)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التكلفة التقديرية</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(record.estimatedCost || 0)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${record.status}</td></tr>
        ${record.rootCause ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">السبب الجذري</td><td style="padding:6px;border:1px solid #ddd">${record.rootCause}</td></tr>` : ""}
        ${record.actionTaken ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الإجراء المتخذ</td><td style="padding:6px;border:1px solid #ddd">${record.actionTaken}</td></tr>` : ""}
      </table>
      ${partsHTML}
    `
    const html = buildPrintHTML(`طلب صيانة - ${record.id}`, record.id, contentHTML)
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [record])

  if (!record) return null
  const Icon = typeIcons[record.type] || Wrench
  const totalPartsCost = record.partsUsed?.reduce((s, p) => s + p.cost * p.quantity, 0) || 0

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2"><Icon className="h-5 w-5 text-primary" /> تفاصيل طلب الصيانة {record.id}</SheetTitle>
        </SheetHeader>
        <div className="space-y-5 mt-4">
          {/* Status */}
          <div className="flex gap-2 flex-wrap">
            <Badge className={getMaintenanceStatusColor(record.status)}>{record.status}</Badge>
            <Badge className={getPriorityColor(record.priority)}>{record.priority}</Badge>
            <Badge variant="outline" className="gap-1"><Icon className="h-3 w-3" /> {record.type}</Badge>
          </div>

          {/* Asset */}
          <Card><CardContent className="p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">الأصل</span><span className="font-medium">{record.assetName}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">كود الأصل</span><span className="font-mono text-primary">{record.assetId}</span></div>
            {record.requestedBy && <div className="flex justify-between"><span className="text-muted-foreground">مقدم الطلب</span><span>{record.requestedBy}</span></div>}
          </CardContent></Card>

          {/* Description */}
          <Card><CardContent className="p-4 space-y-2 text-sm">
            <div className="text-muted-foreground text-xs">وصف العمل</div>
            <p>{record.description}</p>
            {record.rootCause && (<><Separator /><div className="text-muted-foreground text-xs">السبب الجذري (RCA)</div><p className="text-destructive/80">{record.rootCause}</p></>)}
            {record.actionTaken && (<><Separator /><div className="text-muted-foreground text-xs">الإجراء المتخذ</div><p className="text-success">{record.actionTaken}</p></>)}
          </CardContent></Card>

          {/* Dates & Cost */}
          <Card><CardContent className="p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">التاريخ المجدول</span><span>{record.scheduledDate}</span></div>
            {record.completedDate && <div className="flex justify-between"><span className="text-muted-foreground">تاريخ الإنجاز</span><span className="text-success">{record.completedDate}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">الفني/المقاول</span><span>{record.technician}</span></div>
            <Separator />
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2 rounded bg-muted/50 text-center">
                <div className="text-xs text-muted-foreground">تكلفة تقديرية</div>
                <div className="font-bold">{formatCurrency(record.estimatedCost || 0)}</div>
              </div>
              <div className="p-2 rounded bg-muted/50 text-center">
                <div className="text-xs text-muted-foreground">تكلفة فعلية</div>
                <div className="font-bold">{formatCurrency(record.cost)}</div>
              </div>
            </div>
            {record.downtime != null && (
              <div className="flex justify-between"><span className="text-muted-foreground">وقت التوقف</span><span>{record.downtime} ساعة</span></div>
            )}
            {record.mttr != null && (
              <div className="flex justify-between"><span className="text-muted-foreground">MTTR</span><span>{record.mttr} ساعة</span></div>
            )}
          </CardContent></Card>

          {/* AI Prediction */}
          {record.aiPrediction && (
            <Card className="border-primary/30">
              <CardContent className="p-4 space-y-3">
                <div className="text-sm font-medium flex items-center gap-1"><Brain className="h-4 w-4 text-primary" /> تحليل الذكاء الاصطناعي</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center">
                    <div className="text-xs text-muted-foreground">درجة الخطورة</div>
                    <div className={`text-2xl font-bold ${record.aiPrediction.riskScore >= 80 ? "text-destructive" : record.aiPrediction.riskScore >= 50 ? "text-warning" : "text-success"}`}>{record.aiPrediction.riskScore}%</div>
                    <Progress value={record.aiPrediction.riskScore} className="h-1.5 mt-1" />
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-muted-foreground">احتمالية العطل</div>
                    <div className={`text-2xl font-bold ${record.aiPrediction.failureProbability >= 70 ? "text-destructive" : "text-warning"}`}>{record.aiPrediction.failureProbability}%</div>
                    <Progress value={record.aiPrediction.failureProbability} className="h-1.5 mt-1" />
                  </div>
                </div>
                <div className="p-2 rounded bg-primary/5 border border-primary/20 text-sm">
                  <div className="text-xs text-muted-foreground mb-1">التوصية</div>
                  <p>{record.aiPrediction.recommendedAction}</p>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">الوقت المتوقع للفشل (TTF)</span>
                  <span className="font-medium">{record.aiPrediction.estimatedTTF} يوم</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Parts */}
          {record.partsUsed && record.partsUsed.length > 0 && (
            <Card><CardContent className="p-4">
              <div className="text-sm font-medium mb-3">قطع الغيار والمواد ({record.partsUsed.length})</div>
              <div className="space-y-2">
                {record.partsUsed.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-sm p-2 rounded bg-muted/30">
                    <span>{p.name}</span>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span>×{p.quantity}</span>
                      <span className="font-medium text-foreground">{formatCurrency(p.cost * p.quantity)}</span>
                    </div>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between font-medium text-sm">
                  <span>إجمالي القطع</span>
                  <span>{formatCurrency(totalPartsCost)}</span>
                </div>
              </div>
            </CardContent></Card>
          )}

          {/* Attachments */}
          {record.attachments && record.attachments.length > 0 && (
            <Card><CardContent className="p-4">
              <div className="text-sm font-medium mb-3 flex items-center gap-1"><Paperclip className="h-4 w-4 text-primary" /> المرفقات ({record.attachments.length})</div>
              <div className="space-y-2">
                {record.attachments.map((att, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 text-sm">
                    {getFileIcon(att.type)}
                    <span className="flex-1 truncate text-xs">{att.name}</span>
                    <span className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => window.open(att.url, "_blank")}><Eye className="h-3.5 w-3.5 text-primary" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" asChild><a href={att.url} download={att.name}><Download className="h-3.5 w-3.5 text-muted-foreground" /></a></Button>
                  </div>
                ))}
              </div>
            </CardContent></Card>
          )}

          {/* Notes */}
          {record.notes && (
            <Card><CardContent className="p-4 text-sm">
              <div className="text-muted-foreground text-xs mb-1">ملاحظات</div>
              <p>{record.notes}</p>
            </CardContent></Card>
          )}

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            {record.status !== "مكتملة" && record.status !== "ملغاة" && onEdit && (
              <Button variant="outline" className="flex-1" onClick={() => onEdit(record)}><Edit2 className="h-4 w-4 ml-1" /> تعديل</Button>
            )}
            {record.status === "مجدولة" && onStart && (
              <Button className="flex-1" onClick={() => { onStart(record); onClose() }}><PlayCircle className="h-4 w-4 ml-1" /> بدء التنفيذ</Button>
            )}
            {record.status === "قيد التنفيذ" && onComplete && (
              <Button className="flex-1 bg-success hover:bg-success/90 text-success-foreground" onClick={() => { onComplete(record); onClose() }}><CheckCircle2 className="h-4 w-4 ml-1" /> إتمام</Button>
            )}
            {(record.status === "مجدولة" || record.status === "متأخرة") && onCancel && (
              <Button variant="destructive" size="sm" onClick={() => { onCancel(record); onClose() }}>إلغاء</Button>
            )}
            <Button variant="outline" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            <Button variant="outline" onClick={onClose}>إغلاق</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
