import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash2, Sparkles, Loader2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import type { RFQVendorQuote } from "@/utils/assetExtendedHelpers"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (quotes: RFQVendorQuote[]) => void
  assetDescription: string
  quantity: number
}

const emptyQuote = (): RFQVendorQuote => ({
  vendorName: "", unitPrice: 0, quantity: 1, totalPrice: 0,
  deliveryDays: 0, warranty: "", rating: 3, notes: ""
})

export default function RFQFormDialog({ open, onOpenChange, onSubmit, assetDescription, quantity }: Props) {
  const [quotes, setQuotes] = useState<RFQVendorQuote[]>([{ ...emptyQuote(), quantity }])
  const [aiLoading, setAiLoading] = useState(false)

  const updateQuote = (idx: number, field: keyof RFQVendorQuote, value: any) => {
    setQuotes(prev => prev.map((q, i) => {
      if (i !== idx) return q
      const updated = { ...q, [field]: value }
      if (field === "unitPrice" || field === "quantity") {
        updated.totalPrice = updated.unitPrice * updated.quantity
      }
      return updated
    }))
  }

  const addQuote = () => setQuotes(prev => [...prev, { ...emptyQuote(), quantity }])
  const removeQuote = (idx: number) => setQuotes(prev => prev.filter((_, i) => i !== idx))

  const handleAICompare = async () => {
    if (quotes.filter(q => q.vendorName).length < 2) {
      toast.error("أدخل على الأقل عرضين للمقارنة")
      return
    }
    setAiLoading(true)
    try {
      const quotesText = quotes.filter(q => q.vendorName).map((q, i) =>
        `${i + 1}. ${q.vendorName}: سعر ${q.totalPrice} ر.س، توريد ${q.deliveryDays} يوم، ضمان ${q.warranty}، تقييم ${q.rating}/5`
      ).join("\n")

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          type: "acquisition",
          context: `قارن عروض الأسعار التالية للأصل "${assetDescription}" واقترح الأفضل مع التبرير:\n${quotesText}`
        }),
      })

      if (!response.ok) throw new Error("AI error")
      const reader = response.body?.getReader()
      if (!reader) throw new Error("No stream")
      const decoder = new TextDecoder()
      let result = ""
      let buffer = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const c = parsed.choices?.[0]?.delta?.content
            if (c) result += c
          } catch {}
        }
      }
      toast.success("تم تحليل العروض بالذكاء الاصطناعي")
      if (result) toast.info(result.slice(0, 200) + (result.length > 200 ? "..." : ""))
    } catch {
      toast.error("خطأ في تحليل العروض")
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = () => {
    const valid = quotes.filter(q => q.vendorName && q.unitPrice > 0)
    if (valid.length === 0) { toast.error("أدخل عرض واحد على الأقل"); return }
    onSubmit(valid)
    onOpenChange(false)
    toast.success(`تم إضافة ${valid.length} عرض أسعار`)
    setQuotes([{ ...emptyQuote(), quantity }])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>إضافة عروض أسعار — {assetDescription}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {quotes.map((q, idx) => (
            <div key={idx} className="p-4 border rounded-lg space-y-3 bg-card">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-primary">عرض #{idx + 1}</span>
                {quotes.length > 1 && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeQuote(idx)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>اسم المورد *</Label>
                  <Input value={q.vendorName} onChange={e => updateQuote(idx, "vendorName", e.target.value)} placeholder="اسم الشركة" />
                </div>
                <div>
                  <Label>سعر الوحدة (ر.س) *</Label>
                  <Input type="number" min={0} value={q.unitPrice || ""} onChange={e => updateQuote(idx, "unitPrice", Number(e.target.value))} />
                </div>
                <div>
                  <Label>الكمية</Label>
                  <Input type="number" min={1} value={q.quantity} onChange={e => updateQuote(idx, "quantity", Number(e.target.value))} />
                </div>
                <div>
                  <Label>الإجمالي</Label>
                  <Input readOnly value={`${q.totalPrice.toLocaleString("ar-SA")} ر.س`} className="bg-muted" />
                </div>
                <div>
                  <Label>مدة التوريد (أيام)</Label>
                  <Input type="number" min={0} value={q.deliveryDays || ""} onChange={e => updateQuote(idx, "deliveryDays", Number(e.target.value))} />
                </div>
                <div>
                  <Label>الضمان</Label>
                  <Input value={q.warranty} onChange={e => updateQuote(idx, "warranty", e.target.value)} placeholder="مثال: 3 سنوات" />
                </div>
                <div>
                  <Label>التقييم (1-5)</Label>
                  <Input type="number" min={1} max={5} value={q.rating} onChange={e => updateQuote(idx, "rating", Number(e.target.value))} />
                </div>
                <div>
                  <Label>ملاحظات</Label>
                  <Input value={q.notes} onChange={e => updateQuote(idx, "notes", e.target.value)} />
                </div>
              </div>
            </div>
          ))}

          <Button variant="outline" size="sm" onClick={addQuote} className="w-full">
            <Plus className="h-4 w-4 ml-1" /> إضافة عرض آخر
          </Button>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleAICompare} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="h-4 w-4 ml-1 animate-spin" /> : <Sparkles className="h-4 w-4 ml-1" />}
            مقارنة AI
          </Button>
          <Button onClick={handleSubmit}>حفظ العروض</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
