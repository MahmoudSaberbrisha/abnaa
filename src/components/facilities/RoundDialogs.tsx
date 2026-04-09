import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Pencil, ClipboardCheck } from "lucide-react"

interface SafetyRound {
  id: string
  facility: string
  inspector: string
  date: string
  type: "دورية" | "مفاجئة" | "متابعة"
  status: "مكتمل" | "قيد التنفيذ" | "مجدول"
  items: { category: string; item: string; status: "مطابق" | "غير مطابق" | "ملاحظة" | "لم يُفحص"; notes?: string }[]
  findings: any[]
  score: number
}

interface RoundFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  round?: SafetyRound | null
  onSave: (round: SafetyRound) => void
  existingIds: string[]
}

export function RoundFormDialog({ open, onOpenChange, round, onSave, existingIds }: RoundFormDialogProps) {
  const isEdit = !!round

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-5 w-5 text-primary" /> : <ClipboardCheck className="h-5 w-5 text-primary" />}
            {isEdit ? `تعديل جولة التفتيش — ${round.id}` : "إنشاء جولة تفتيش جديدة"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const updated: SafetyRound = {
            id: isEdit ? round.id : `تف-${String(existingIds.length + 1).padStart(3, "0")}`,
            facility: fd.get("facility") as string,
            inspector: fd.get("inspector") as string,
            date: fd.get("date") as string,
            type: fd.get("type") as SafetyRound["type"],
            status: isEdit ? (fd.get("status") as SafetyRound["status"]) : "مجدول",
            items: isEdit ? round.items : [],
            findings: isEdit ? round.findings : [],
            score: isEdit ? (parseInt(fd.get("score") as string) || round.score) : 0,
          }
          onSave(updated)
          onOpenChange(false)
        }} className="space-y-4">
          <div className="form-section-header primary">بيانات الجولة</div>
          <div className="space-y-2">
            <Label>المرفق</Label>
            <Input name="facility" required defaultValue={round?.facility || ""} placeholder="اسم المبنى" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>المفتش</Label>
              <Input name="inspector" required defaultValue={round?.inspector || ""} placeholder="اسم المفتش" />
            </div>
            <div className="space-y-2">
              <Label>النوع</Label>
              <Select name="type" defaultValue={round?.type || "دورية"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="دورية">دورية</SelectItem>
                  <SelectItem value="مفاجئة">مفاجئة</SelectItem>
                  <SelectItem value="متابعة">متابعة</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="form-section-header secondary">الجدولة والحالة</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>التاريخ</Label>
              <Input name="date" type="date" required defaultValue={round?.date || ""} />
            </div>
            {isEdit && (
              <div className="space-y-2">
                <Label>الحالة</Label>
                <Select name="status" defaultValue={round?.status || "مجدول"}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="مجدول">مجدول</SelectItem>
                    <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                    <SelectItem value="مكتمل">مكتمل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {isEdit && (
            <div className="space-y-2">
              <Label>التقييم (%)</Label>
              <Input name="score" type="number" min={0} max={100} defaultValue={round?.score || 0} />
            </div>
          )}
          <Button type="submit" className="w-full btn-primary">
            {isEdit ? "حفظ التعديلات" : "جدولة الجولة"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
