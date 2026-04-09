import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Eye, Pencil, FireExtinguisher } from "lucide-react"
import { cn } from "@/lib/utils"

export interface D3InspectionRecord {
  id: string
  extinguisherId: string
  location: string
  type: string
  weight: string
  inspectionDate: string
  inspector: string
  pressureGauge: "سليم" | "غير سليم"
  safetyPin: "سليم" | "غير سليم"
  hose: "سليم" | "غير سليم"
  body: "سليم" | "غير سليم"
  label: "واضح" | "غير واضح"
  expiryDate: string
  accessible: "نعم" | "لا"
  signage: "موجود" | "غير موجود"
  result: "مطابق" | "غير مطابق"
  notes: string
}

interface D3DetailsDialogProps {
  record: D3InspectionRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const checkBadge = (value: string, good: string) => (
  <Badge variant="outline" className={cn("text-[10px]", value === good ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{value}</Badge>
)

export function D3DetailsDialog({ record, open, onOpenChange }: D3DetailsDialogProps) {
  if (!record) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            تفاصيل فحص الطفاية — {record.id}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Badge className={cn(record.result === "مطابق" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}>{record.result}</Badge>
            <Badge variant="outline" className="font-mono text-xs">{record.extinguisherId}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الموقع</p><p className="font-medium mt-1">{record.location}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">النوع</p><p className="font-medium mt-1">{record.type}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الوزن</p><p className="font-medium mt-1">{record.weight}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المفتش</p><p className="font-medium mt-1">{record.inspector}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">تاريخ الفحص</p><p className="font-medium mt-1">{record.inspectionDate}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">تاريخ الانتهاء</p><p className={cn("font-medium mt-1", new Date(record.expiryDate) < new Date() ? "text-destructive" : "")}>{record.expiryDate}</p></div>
          </div>
          <div className="border rounded-xl p-4 space-y-2">
            <h4 className="font-bold text-sm text-primary mb-2">بنود الفحص</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between items-center"><span>مقياس الضغط</span>{checkBadge(record.pressureGauge, "سليم")}</div>
              <div className="flex justify-between items-center"><span>مسمار الأمان</span>{checkBadge(record.safetyPin, "سليم")}</div>
              <div className="flex justify-between items-center"><span>الخرطوم</span>{checkBadge(record.hose, "سليم")}</div>
              <div className="flex justify-between items-center"><span>الجسم</span>{checkBadge(record.body, "سليم")}</div>
              <div className="flex justify-between items-center"><span>الملصق</span>{checkBadge(record.label, "واضح")}</div>
              <div className="flex justify-between items-center"><span>قابلية الوصول</span>{checkBadge(record.accessible, "نعم")}</div>
              <div className="flex justify-between items-center"><span>اللوحة الإرشادية</span>{checkBadge(record.signage, "موجود")}</div>
            </div>
          </div>
          {record.notes && (
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">ملاحظات</p><p className="font-medium mt-1">{record.notes}</p></div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface D3FormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  record?: D3InspectionRecord | null
  onSave: (record: D3InspectionRecord) => void
  existingIds: string[]
}

export function D3FormDialog({ open, onOpenChange, record, onSave, existingIds }: D3FormDialogProps) {
  const isEdit = !!record

  const inspectionFields = [
    { name: "pressureGauge", label: "مقياس الضغط", opts: ["سليم", "غير سليم"] },
    { name: "safetyPin", label: "مسمار الأمان", opts: ["سليم", "غير سليم"] },
    { name: "hose", label: "الخرطوم", opts: ["سليم", "غير سليم"] },
    { name: "body", label: "جسم الطفاية", opts: ["سليم", "غير سليم"] },
    { name: "label", label: "الملصق التعريفي", opts: ["واضح", "غير واضح"] },
    { name: "accessible", label: "قابلية الوصول", opts: ["نعم", "لا"] },
    { name: "signage", label: "اللوحة الإرشادية", opts: ["موجود", "غير موجود"] },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-5 w-5 text-primary" /> : <FireExtinguisher className="h-5 w-5 text-primary" />}
            {isEdit ? `تعديل فحص الطفاية — ${record.id}` : "تسجيل فحص طفاية حريق جديد"}
            <Badge variant="outline" className="font-mono text-xs">D3</Badge>
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const pressureGauge = fd.get("pressureGauge") as "سليم" | "غير سليم"
          const safetyPin = fd.get("safetyPin") as "سليم" | "غير سليم"
          const hose = fd.get("hose") as "سليم" | "غير سليم"
          const body = fd.get("body") as "سليم" | "غير سليم"
          const label = fd.get("label") as "واضح" | "غير واضح"
          const accessible = fd.get("accessible") as "نعم" | "لا"
          const signage = fd.get("signage") as "موجود" | "غير موجود"
          const hasIssue = [pressureGauge, safetyPin, hose, body].includes("غير سليم") || label === "غير واضح" || accessible === "لا" || signage === "غير موجود"
          const result: D3InspectionRecord = {
            id: isEdit ? record.id : `D3-${String(existingIds.length + 1).padStart(3, "0")}`,
            extinguisherId: fd.get("extinguisherId") as string,
            location: fd.get("location") as string,
            type: fd.get("type") as string,
            weight: fd.get("weight") as string,
            inspectionDate: fd.get("inspectionDate") as string,
            inspector: fd.get("inspector") as string,
            pressureGauge, safetyPin, hose, body, label, accessible, signage,
            expiryDate: fd.get("expiryDate") as string,
            result: hasIssue ? "غير مطابق" : "مطابق",
            notes: fd.get("notes") as string,
          }
          onSave(result)
          onOpenChange(false)
        }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>رقم الطفاية</Label><Input name="extinguisherId" required defaultValue={record?.extinguisherId || ""} placeholder="مثال: ط ح-005" /></div>
            <div className="space-y-2"><Label>الموقع</Label><Input name="location" required defaultValue={record?.location || ""} placeholder="الموقع التفصيلي" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>نوع الطفاية</Label>
              <Select name="type" defaultValue={record?.type || "بودرة جافة"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="بودرة جافة">بودرة جافة</SelectItem>
                  <SelectItem value="CO2">CO2</SelectItem>
                  <SelectItem value="رغوة">رغوة</SelectItem>
                  <SelectItem value="ماء">ماء</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الوزن</Label>
              <Select name="weight" defaultValue={record?.weight || "6 كجم"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="2 كجم">2 كجم</SelectItem>
                  <SelectItem value="4 كجم">4 كجم</SelectItem>
                  <SelectItem value="6 كجم">6 كجم</SelectItem>
                  <SelectItem value="9 كجم">9 كجم</SelectItem>
                  <SelectItem value="12 كجم">12 كجم</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>المفتش</Label><Input name="inspector" required defaultValue={record?.inspector || ""} placeholder="اسم المفتش" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>تاريخ الفحص</Label><Input name="inspectionDate" type="date" required defaultValue={record?.inspectionDate || ""} /></div>
            <div className="space-y-2"><Label>تاريخ انتهاء الصلاحية</Label><Input name="expiryDate" type="date" required defaultValue={record?.expiryDate || ""} /></div>
          </div>
          <div className="border rounded-xl p-4 space-y-3">
            <h4 className="font-bold text-sm text-primary">بنود الفحص</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {inspectionFields.map(field => (
                <div key={field.name} className="space-y-1">
                  <Label className="text-xs">{field.label}</Label>
                  <Select name={field.name} defaultValue={(record as any)?.[field.name] || field.opts[0]}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {field.opts.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={record?.notes || ""} placeholder="أي ملاحظات إضافية..." rows={2} /></div>
          <Button type="submit" className="w-full btn-primary">
            {isEdit ? "حفظ التعديلات" : "تسجيل الفحص"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
