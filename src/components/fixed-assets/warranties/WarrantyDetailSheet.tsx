import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { ShieldCheck, Wrench, FileText as SLAIcon, Printer, Edit2, Calendar, DollarSign, Phone, Clock, RefreshCw, Paperclip, Eye, Download, FileText, Image, File } from "lucide-react"
import { useCallback } from "react"
import { toast } from "@/components/ui/sonner"
import type { WarrantyContract } from "@/utils/assetExtendedHelpers"
import { getWarrantyStatusColor } from "@/utils/assetExtendedHelpers"
import { formatCurrency } from "@/utils/assetHelpers"
import { buildPrintHTML } from "@/components/PrintFormView"

const typeIcons: Record<string, any> = {
  "ضمان مصنع": ShieldCheck,
  "عقد صيانة": Wrench,
  "SLA": SLAIcon,
}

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

function daysRemaining(endDate: string): number {
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

interface Props {
  warranty: WarrantyContract | null
  open: boolean
  onClose: () => void
  onEdit?: (w: WarrantyContract) => void
  onRenew?: (w: WarrantyContract) => void
  onCancel?: (w: WarrantyContract) => void
}

export function WarrantyDetailSheet({ warranty, open, onClose, onEdit, onRenew, onCancel }: Props) {
  const handlePrint = useCallback(() => {
    if (!warranty) return
    const attachmentsHTML = warranty.attachments?.length ? `
      <h3 style="margin-top:20px;font-size:14px">المرفقات (${warranty.attachments.length})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
        <tr style="background:#f5f5f5"><th style="padding:6px;border:1px solid #ddd">الملف</th><th style="padding:6px;border:1px solid #ddd">الرابط</th></tr>
        ${warranty.attachments.map(a => `<tr><td style="padding:4px;border:1px solid #ddd">${a.name}</td><td style="padding:4px;border:1px solid #ddd"><a href="${a.url}" target="_blank">عرض</a></td></tr>`).join("")}
      </table>
    ` : ""
    const contentHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">رقم العقد</td><td style="padding:6px;border:1px solid #ddd">${warranty.contractNumber || warranty.id}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">النوع</td><td style="padding:6px;border:1px solid #ddd">${warranty.type}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${warranty.assetName} (${warranty.assetId})</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">مزود الخدمة</td><td style="padding:6px;border:1px solid #ddd">${warranty.provider}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">فترة التغطية</td><td style="padding:6px;border:1px solid #ddd">${warranty.startDate} — ${warranty.endDate}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">نطاق التغطية</td><td style="padding:6px;border:1px solid #ddd">${warranty.coverage}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التكلفة</td><td style="padding:6px;border:1px solid #ddd">${warranty.cost > 0 ? formatCurrency(warranty.cost) : "مجاني"}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التواصل</td><td style="padding:6px;border:1px solid #ddd">${warranty.contactInfo}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${warranty.status}</td></tr>
        ${warranty.slaResponseTime ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">وقت الاستجابة</td><td style="padding:6px;border:1px solid #ddd">${warranty.slaResponseTime}</td></tr>` : ""}
        ${warranty.slaResolutionTime ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">وقت الحل</td><td style="padding:6px;border:1px solid #ddd">${warranty.slaResolutionTime}</td></tr>` : ""}
        ${warranty.notes ? `<tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">ملاحظات</td><td style="padding:6px;border:1px solid #ddd">${warranty.notes}</td></tr>` : ""}
      </table>
      ${warranty.renewalHistory?.length ? `
        <h3 style="margin-top:20px;font-size:14px">سجل التجديد</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px">
          <tr style="background:#f5f5f5"><th style="padding:6px;border:1px solid #ddd">التاريخ</th><th style="padding:6px;border:1px solid #ddd">الإجراء</th><th style="padding:6px;border:1px solid #ddd">بواسطة</th><th style="padding:6px;border:1px solid #ddd">ملاحظات</th></tr>
          ${warranty.renewalHistory.map(r => `<tr><td style="padding:4px;border:1px solid #ddd">${r.date}</td><td style="padding:4px;border:1px solid #ddd">${r.action}</td><td style="padding:4px;border:1px solid #ddd">${r.by}</td><td style="padding:4px;border:1px solid #ddd">${r.notes}</td></tr>`).join("")}
        </table>
      ` : ""}
      ${attachmentsHTML}
    `
    const html = buildPrintHTML(`عقد/ضمان - ${warranty.contractNumber || warranty.id}`, warranty.id, contentHTML)
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [warranty])

  if (!warranty) return null

  const Icon = typeIcons[warranty.type] || ShieldCheck
  const days = daysRemaining(warranty.endDate)

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" />
            تفاصيل {warranty.type}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-5 mt-4">
          {/* Status */}
          <div className="flex gap-2 flex-wrap">
            <Badge className={getWarrantyStatusColor(warranty.status)}>{warranty.status}</Badge>
            <Badge variant="outline" className="gap-1"><Icon className="h-3 w-3" /> {warranty.type}</Badge>
            {warranty.autoRenew && <Badge variant="outline" className="gap-1 text-success border-success/30"><RefreshCw className="h-3 w-3" /> تجديد تلقائي</Badge>}
            {days > 0 && days <= 90 && (
              <Badge className="bg-warning/10 text-warning border-warning/30">متبقي {days} يوم</Badge>
            )}
          </div>

          {/* Asset & Provider */}
          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">الأصل</span><span className="font-medium">{warranty.assetName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">كود الأصل</span><span className="font-mono text-primary">{warranty.assetId}</span></div>
              <Separator />
              <div className="flex justify-between"><span className="text-muted-foreground">مزود الخدمة</span><span className="font-medium">{warranty.provider}</span></div>
              {warranty.contractNumber && <div className="flex justify-between"><span className="text-muted-foreground">رقم العقد</span><span className="font-mono">{warranty.contractNumber}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">التواصل</span><span className="text-xs">{warranty.contactInfo}</span></div>
            </CardContent>
          </Card>

          {/* Dates & Cost */}
          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">بداية التغطية</span><span>{warranty.startDate}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">نهاية التغطية</span><span className={days <= 90 && days > 0 ? "text-warning font-medium" : days <= 0 ? "text-destructive font-medium" : ""}>{warranty.endDate}</span></div>
              {warranty.renewalDate && <div className="flex justify-between"><span className="text-muted-foreground">تاريخ التجديد</span><span>{warranty.renewalDate}</span></div>}
              <Separator />
              <div className="flex justify-between"><span className="text-muted-foreground">التكلفة</span><span className="font-bold">{warranty.cost > 0 ? formatCurrency(warranty.cost) : "مجاني (ضمان مصنع)"}</span></div>
            </CardContent>
          </Card>

          {/* Coverage */}
          <Card>
            <CardContent className="p-4 space-y-2 text-sm">
              <div className="text-muted-foreground text-xs">نطاق التغطية</div>
              <p>{warranty.coverage}</p>
              {(warranty.slaResponseTime || warranty.slaResolutionTime) && (
                <>
                  <Separator />
                  <div className="grid grid-cols-2 gap-3">
                    {warranty.slaResponseTime && (
                      <div className="p-2 rounded bg-primary/5 border border-primary/20 text-center">
                        <div className="text-xs text-muted-foreground">وقت الاستجابة</div>
                        <div className="font-bold text-primary">{warranty.slaResponseTime}</div>
                      </div>
                    )}
                    {warranty.slaResolutionTime && (
                      <div className="p-2 rounded bg-success/5 border border-success/20 text-center">
                        <div className="text-xs text-muted-foreground">وقت الحل</div>
                        <div className="font-bold text-success">{warranty.slaResolutionTime}</div>
                      </div>
                    )}
                  </div>
                </>
              )}
              {warranty.notes && (
                <>
                  <Separator />
                  <div className="text-muted-foreground text-xs">ملاحظات</div>
                  <p className="text-sm">{warranty.notes}</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Attachments */}
          {warranty.attachments && warranty.attachments.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-medium mb-3 flex items-center gap-1">
                  <Paperclip className="h-4 w-4 text-primary" /> المرفقات ({warranty.attachments.length})
                </div>
                <div className="space-y-2">
                  {warranty.attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 text-sm">
                      {getFileIcon(att.type)}
                      <span className="flex-1 truncate text-xs">{att.name}</span>
                      <span className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => window.open(att.url, "_blank")}><Eye className="h-3.5 w-3.5 text-primary" /></Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" asChild><a href={att.url} download={att.name}><Download className="h-3.5 w-3.5 text-muted-foreground" /></a></Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Renewal History */}
          {warranty.renewalHistory && warranty.renewalHistory.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <div className="text-sm font-medium mb-3 flex items-center gap-1">
                  <RefreshCw className="h-4 w-4 text-muted-foreground" /> سجل التجديد ({warranty.renewalHistory.length})
                </div>
                <div className="space-y-2">
                  {warranty.renewalHistory.map((r, i) => (
                    <div key={i} className="p-2 rounded bg-muted/50 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground"><span>{r.by}</span><span>{r.date}</span></div>
                      <div className="font-medium">{r.action}</div>
                      {r.notes && <p className="text-muted-foreground">{r.notes}</p>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            {warranty.status !== "ملغى" && onEdit && (
              <Button variant="outline" className="flex-1" onClick={() => onEdit(warranty)}>
                <Edit2 className="h-4 w-4 ml-1" /> تعديل
              </Button>
            )}
            {(warranty.status === "قريب الانتهاء" || warranty.status === "منتهي") && onRenew && (
              <Button className="flex-1 bg-success hover:bg-success/90 text-success-foreground" onClick={() => onRenew(warranty)}>
                <RefreshCw className="h-4 w-4 ml-1" /> تجديد
              </Button>
            )}
            {warranty.status === "ساري" && onCancel && (
              <Button variant="destructive" size="sm" onClick={() => onCancel(warranty)}>إلغاء العقد</Button>
            )}
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 ml-1" /> طباعة
            </Button>
            <Button variant="outline" onClick={onClose}>إغلاق</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
