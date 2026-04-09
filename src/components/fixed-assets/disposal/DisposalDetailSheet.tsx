import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { type DisposalRecord, formatCurrency } from "@/utils/assetHelpers"
import { Printer, Edit, CheckCircle2, XCircle, Trash2, Eye, Download, FileText, Image, DollarSign, AlertTriangle } from "lucide-react"
import { buildPrintHTML } from "@/components/PrintFormView"

const getMethodColor = (m: string) => {
  switch (m) {
    case "بيع": return "bg-success text-success-foreground"
    case "إعدام": return "bg-destructive text-destructive-foreground"
    case "تبرع": return "bg-info text-info-foreground"
    case "إرجاع للمورد": return "bg-warning text-warning-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

const getStatusColor = (s: string) => {
  switch (s) {
    case "مكتمل": return "bg-success text-success-foreground"
    case "معتمد": return "bg-info text-info-foreground"
    case "معلق": return "bg-warning text-warning-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

const getPriorityColor = (p: string) => {
  switch (p) {
    case "عالية": return "bg-destructive text-destructive-foreground"
    case "متوسطة": return "bg-warning text-warning-foreground"
    case "منخفضة": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

interface Props {
  record: DisposalRecord | null
  open: boolean
  onClose: () => void
  onEdit: (r: DisposalRecord) => void
  onApprove: (r: DisposalRecord) => void
  onReject: (r: DisposalRecord) => void
  onComplete: (r: DisposalRecord) => void
}

export function DisposalDetailSheet({ record, open, onClose, onEdit, onApprove, onReject, onComplete }: Props) {
  if (!record) return null

  const handlePrint = () => {
    const content = `
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:8px;border:1px solid #ddd;width:30%;font-weight:bold;background:#f9f9f9">رقم الطلب</td><td style="padding:8px;border:1px solid #ddd">${record.id}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الأصل</td><td style="padding:8px;border:1px solid #ddd">${record.assetName} (${record.assetId})</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الفئة</td><td style="padding:8px;border:1px solid #ddd">${record.assetCategory || '—'}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">طريقة الاستبعاد</td><td style="padding:8px;border:1px solid #ddd">${record.method}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">السبب</td><td style="padding:8px;border:1px solid #ddd">${record.reason}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الأولوية</td><td style="padding:8px;border:1px solid #ddd">${record.priority}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">مقدم الطلب</td><td style="padding:8px;border:1px solid #ddd">${record.requestedBy}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">تاريخ الطلب</td><td style="padding:8px;border:1px solid #ddd">${record.requestDate}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">القيمة الدفترية</td><td style="padding:8px;border:1px solid #ddd">${formatCurrency(record.bookValue)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">قيمة الاستبعاد</td><td style="padding:8px;border:1px solid #ddd">${formatCurrency(record.disposalValue)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الربح/الخسارة</td><td style="padding:8px;border:1px solid #ddd;color:${record.gainLoss >= 0 ? 'green' : 'red'}">${record.gainLoss >= 0 ? '+' : ''}${formatCurrency(record.gainLoss)}</td></tr>
        ${record.buyerName ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">المشتري</td><td style="padding:8px;border:1px solid #ddd">${record.buyerName}</td></tr>` : ''}
        ${record.recipientOrg ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الجهة المستفيدة</td><td style="padding:8px;border:1px solid #ddd">${record.recipientOrg}</td></tr>` : ''}
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">المعتمد</td><td style="padding:8px;border:1px solid #ddd">${record.approvedBy || '—'}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">الحالة</td><td style="padding:8px;border:1px solid #ddd">${record.status}</td></tr>
        ${record.notes ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background:#f9f9f9">ملاحظات</td><td style="padding:8px;border:1px solid #ddd">${record.notes}</td></tr>` : ''}
      </table>
      ${record.attachments?.length ? `<h3 style="margin-top:15px;font-size:14px">المرفقات (${record.attachments.length})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:5px">
        <tr style="background:#f0f0f0"><th style="padding:5px;border:1px solid #ddd">الملف</th><th style="padding:5px;border:1px solid #ddd">النوع</th></tr>
        ${record.attachments.map(a => `<tr><td style="padding:5px;border:1px solid #ddd">${a.name}</td><td style="padding:5px;border:1px solid #ddd">${a.type}</td></tr>`).join('')}
      </table>` : ''}`

    const html = buildPrintHTML(`طلب استبعاد أصل — ${record.id}`, record.id, content)
    const win = window.open("", "_blank", "width=1000,height=700")
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  const InfoRow = ({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) => (
    <div className="flex justify-between py-1.5">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className={`text-sm font-medium ${highlight ? (typeof value === 'string' && value.startsWith('-') ? 'text-destructive' : 'text-success') : ''}`}>{value}</span>
    </div>
  )

  return (
    <Sheet open={open} onOpenChange={v => !v && onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <span className="font-mono text-primary">{record.id}</span>
            <Badge className={getStatusColor(record.status)}>{record.status}</Badge>
            <Badge className={getMethodColor(record.method)}>{record.method}</Badge>
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4 mt-4">
          {/* Asset Info */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">معلومات الأصل</CardTitle></CardHeader>
            <CardContent className="space-y-0">
              <InfoRow label="اسم الأصل" value={record.assetName} />
              <InfoRow label="رقم الأصل" value={record.assetId} />
              {record.assetCategory && <InfoRow label="الفئة" value={record.assetCategory} />}
            </CardContent>
          </Card>

          {/* Financial */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1"><DollarSign className="h-4 w-4" /> البيانات المالية</CardTitle></CardHeader>
            <CardContent className="space-y-0">
              <InfoRow label="القيمة الدفترية" value={formatCurrency(record.bookValue)} />
              <InfoRow label="قيمة الاستبعاد" value={formatCurrency(record.disposalValue)} />
              <Separator className="my-1" />
              <InfoRow label="الربح / الخسارة" value={`${record.gainLoss >= 0 ? '+' : ''}${formatCurrency(record.gainLoss)}`} highlight />
            </CardContent>
          </Card>

          {/* Details */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">تفاصيل الطلب</CardTitle></CardHeader>
            <CardContent className="space-y-0">
              <InfoRow label="السبب" value={record.reason} />
              <InfoRow label="الأولوية" value={record.priority} />
              <InfoRow label="مقدم الطلب" value={record.requestedBy} />
              <InfoRow label="تاريخ الطلب" value={record.requestDate} />
              {record.approvalDate && <InfoRow label="تاريخ الاعتماد" value={record.approvalDate} />}
              {record.disposalDate && <InfoRow label="تاريخ التنفيذ" value={record.disposalDate} />}
              {record.approvedBy && <InfoRow label="المعتمد" value={record.approvedBy} />}
              {record.buyerName && <InfoRow label="المشتري" value={record.buyerName} />}
              {record.recipientOrg && <InfoRow label="الجهة المستفيدة" value={record.recipientOrg} />}
              {record.notes && <InfoRow label="ملاحظات" value={record.notes} />}
            </CardContent>
          </Card>

          {/* Attachments */}
          {record.attachments && record.attachments.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">المرفقات ({record.attachments.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-1.5">
                  {record.attachments.map((a, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs p-2 rounded-lg border hover:bg-muted/30">
                      {a.type.includes("image") ? <Image className="h-4 w-4 text-info" /> : <FileText className="h-4 w-4 text-primary" />}
                      <span className="truncate flex-1">{a.name}</span>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => window.open(a.url, "_blank")}><Eye className="h-3 w-3" /></Button>
                      <a href={a.url} download={a.name}><Button variant="ghost" size="sm" className="h-6 w-6 p-0"><Download className="h-3 w-3" /></Button></a>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            {(record.status === "معلق") && (
              <>
                <Button variant="outline" size="sm" onClick={() => onEdit(record)}><Edit className="h-4 w-4 ml-1" /> تعديل</Button>
                <Button size="sm" className="bg-success hover:bg-success/90 text-success-foreground" onClick={() => onApprove(record)}>
                  <CheckCircle2 className="h-4 w-4 ml-1" /> اعتماد
                </Button>
                <Button variant="destructive" size="sm" onClick={() => onReject(record)}>
                  <XCircle className="h-4 w-4 ml-1" /> رفض
                </Button>
              </>
            )}
            {record.status === "معتمد" && (
              <Button size="sm" className="bg-success hover:bg-success/90 text-success-foreground" onClick={() => onComplete(record)}>
                <CheckCircle2 className="h-4 w-4 ml-1" /> تنفيذ الاستبعاد
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
