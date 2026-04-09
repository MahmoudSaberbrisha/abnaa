import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertTriangle, Eye, Pencil } from "lucide-react"
import { cn } from "@/lib/utils"

export interface SafetyFinding {
  id: string
  description: string
  severity: "حرج" | "متوسط" | "بسيط"
  location: string
  status: "مفتوح" | "قيد المعالجة" | "مغلق"
  assignedTo: string
  dueDate: string
  capaAction?: string
  closedDate?: string
}

const severityColor = (s: string) => {
  if (s === "حرج") return "bg-destructive text-destructive-foreground"
  if (s === "متوسط") return "bg-warning text-warning-foreground"
  return "bg-muted text-muted-foreground"
}

const statusColor = (s: string) => {
  if (s === "مغلق") return "bg-success/15 text-success border-success/30"
  if (s === "مفتوح") return "bg-destructive/15 text-destructive border-destructive/30"
  if (s === "قيد المعالجة") return "bg-warning/15 text-warning border-warning/30"
  return "bg-muted text-muted-foreground"
}

interface FindingDetailsDialogProps {
  finding: SafetyFinding | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FindingDetailsDialog({ finding, open, onOpenChange }: FindingDetailsDialogProps) {
  if (!finding) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            تفاصيل الملاحظة — {finding.id}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Badge className={severityColor(finding.severity)}>{finding.severity}</Badge>
            <Badge variant="outline" className={cn(statusColor(finding.status))}>{finding.status}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الوصف</p><p className="font-medium mt-1">{finding.description}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الموقع</p><p className="font-medium mt-1">{finding.location}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المسؤول</p><p className="font-medium mt-1">{finding.assignedTo}</p></div>
            <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الموعد النهائي</p><p className="font-medium mt-1">{finding.dueDate}</p></div>
            {finding.capaAction && (
              <div className="p-3 rounded-xl bg-muted/30 col-span-2"><p className="text-muted-foreground text-xs">الإجراء التصحيحي</p><p className="font-medium mt-1">{finding.capaAction}</p></div>
            )}
            {finding.closedDate && (
              <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">تاريخ الإغلاق</p><p className="font-medium mt-1">{finding.closedDate}</p></div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface FindingFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  finding?: SafetyFinding | null
  onSave: (finding: SafetyFinding, roundId?: string) => void
  existingIds: string[]
  rounds?: { id: string; facility: string; date: string }[]
}

export function FindingFormDialog({ open, onOpenChange, finding, onSave, existingIds, rounds }: FindingFormDialogProps) {
  const isEdit = !!finding

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-5 w-5 text-primary" /> : <AlertTriangle className="h-5 w-5 text-warning" />}
            {isEdit ? `تعديل الملاحظة — ${finding.id}` : "إضافة ملاحظة جديدة"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const selectedRoundId = fd.get("roundId") as string
          const result: SafetyFinding = {
            id: isEdit ? finding.id : `ملا-${String(existingIds.length + 1).padStart(3, "0")}`,
            description: fd.get("description") as string,
            severity: fd.get("severity") as SafetyFinding["severity"],
            location: fd.get("location") as string,
            status: isEdit ? (fd.get("status") as SafetyFinding["status"]) : "مفتوح",
            assignedTo: fd.get("assignedTo") as string,
            dueDate: fd.get("dueDate") as string,
            capaAction: (fd.get("capaAction") as string) || undefined,
            closedDate: finding?.closedDate,
          }
          onSave(result, selectedRoundId || undefined)
          onOpenChange(false)
        }} className="space-y-4">
          {!isEdit && rounds && rounds.length > 0 && (
            <div className="form-section-header info">ربط بجولة تفتيش</div>
          )}
          {!isEdit && rounds && rounds.length > 0 && (
            <div className="space-y-2">
              <Label>ربط بجولة تفتيش</Label>
              <Select name="roundId" required>
                <SelectTrigger><SelectValue placeholder="اختر جولة التفتيش..." /></SelectTrigger>
                <SelectContent>
                  {rounds.map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.id} — {r.facility} ({r.date})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="form-section-header primary">تفاصيل الملاحظة</div>
          <div className="space-y-2">
            <Label>الوصف</Label>
            <Textarea name="description" required defaultValue={finding?.description || ""} placeholder="وصف الملاحظة..." rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الخطورة</Label>
              <Select name="severity" defaultValue={finding?.severity || "بسيط"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="حرج">حرج</SelectItem>
                  <SelectItem value="متوسط">متوسط</SelectItem>
                  <SelectItem value="بسيط">بسيط</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>الحالة</Label>
                <Select name="status" defaultValue={finding?.status || "مفتوح"}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="مفتوح">مفتوح</SelectItem>
                    <SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem>
                    <SelectItem value="مغلق">مغلق</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>الموقع</Label><Input name="location" required defaultValue={finding?.location || ""} placeholder="الموقع" /></div>
            <div className="space-y-2"><Label>المسؤول</Label><Input name="assignedTo" required defaultValue={finding?.assignedTo || ""} placeholder="الجهة المسؤولة" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>الموعد النهائي</Label><Input name="dueDate" type="date" required defaultValue={finding?.dueDate || ""} /></div>
          </div>
          <div className="form-section-header accent">الإجراء التصحيحي</div>
          <div className="space-y-2">
            <Label>الإجراء التصحيحي (CAPA)</Label>
            <Textarea name="capaAction" defaultValue={finding?.capaAction || ""} placeholder="وصف الإجراء التصحيحي..." rows={2} />
          </div>
          <Button type="submit" className="w-full btn-primary">
            {isEdit ? "حفظ التعديلات" : "إضافة الملاحظة"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
