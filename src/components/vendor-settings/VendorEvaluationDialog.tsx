import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Star } from "lucide-react"
import { cn } from "@/lib/utils"
import { Vendor, VendorEvaluation } from "./types"

interface VendorEvaluationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  vendor: Vendor | null
  onSubmit: (vendorId: string, evaluation: VendorEvaluation) => void
}

function ScoreSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const scores = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(i => (
            <Star key={i} className={cn("h-3.5 w-3.5", i <= Math.round(value) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
          ))}
          <span className="text-sm font-bold text-foreground mr-1">{value}</span>
        </div>
        <Label className="text-sm font-medium">{label}</Label>
      </div>
      <div className="flex gap-1">
        {scores.map(s => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={cn(
              "flex-1 h-8 rounded-md text-xs font-medium transition-all",
              s === value
                ? "bg-primary text-primary-foreground scale-105 shadow-md"
                : s <= value
                ? "bg-primary/20 text-primary hover:bg-primary/30"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

export function VendorEvaluationDialog({ open, onOpenChange, vendor, onSubmit }: VendorEvaluationDialogProps) {
  const [quality, setQuality] = useState(4)
  const [delivery, setDelivery] = useState(4)
  const [price, setPrice] = useState(4)
  const [communication, setCommunication] = useState(4)
  const [evaluator, setEvaluator] = useState("")
  const [notes, setNotes] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  const overall = +((quality + delivery + price + communication) / 4).toFixed(2)

  const handleSubmit = () => {
    const e: Record<string, string> = {}
    if (!evaluator.trim()) e.evaluator = "اسم المقيّم مطلوب"
    setErrors(e)
    if (Object.keys(e).length > 0) return

    const evaluation: VendorEvaluation = {
      id: `EV-${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      qualityScore: quality,
      deliveryScore: delivery,
      priceScore: price,
      communicationScore: communication,
      overallScore: overall,
      evaluator: evaluator.trim(),
      notes: notes.trim(),
    }
    onSubmit(vendor!.id, evaluation)
    // Reset
    setQuality(4); setDelivery(4); setPrice(4); setCommunication(4)
    setEvaluator(""); setNotes(""); setErrors({})
  }

  if (!vendor) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>تقييم المورد: {vendor.name}</DialogTitle>
          <DialogDescription className="text-xs">أدخل درجات التقييم لكل معيار من 1 إلى 5</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          <ScoreSlider label="جودة المنتجات/الخدمات" value={quality} onChange={setQuality} />
          <ScoreSlider label="الالتزام بمواعيد التسليم" value={delivery} onChange={setDelivery} />
          <ScoreSlider label="تنافسية الأسعار" value={price} onChange={setPrice} />
          <ScoreSlider label="التواصل والاستجابة" value={communication} onChange={setCommunication} />

          <div className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/20">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} className={cn("h-5 w-5", i <= Math.round(overall) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
              ))}
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">التقييم الإجمالي</p>
              <p className="text-2xl font-black text-primary">{overall}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">اسم المقيّم <span className="text-destructive">*</span></Label>
              <Input value={evaluator} onChange={e => { setEvaluator(e.target.value); setErrors({}) }} placeholder="اسم المقيّم" className={errors.evaluator ? "border-destructive" : ""} />
              {errors.evaluator && <p className="text-[10px] text-destructive">{errors.evaluator}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">تاريخ التقييم</Label>
              <Input value={new Date().toLocaleDateString("ar-SA")} disabled />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">ملاحظات التقييم</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="ملاحظات إضافية..." rows={3} />
          </div>
        </div>

        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSubmit}>حفظ التقييم</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
