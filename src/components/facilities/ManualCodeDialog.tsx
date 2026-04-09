import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { PenLine, Key, CreditCard, Building2, AlertTriangle, CheckCircle2 } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingCodes: string[]
  onAdd: (code: { code: string; type: "مفتاح" | "بطاقة"; facility: string; location: string; assignedTo?: string }) => void
}

const facilities = [
  { id: "F1", name: "المبنى الرئيسي", locations: ["غرفة الخوادم - الدور الثاني", "مكتب المدير - الدور الأول", "جميع الأدوار", "الدور الثالث"] },
  { id: "F2", name: "مبنى الأكاديمية", locations: ["غرفة الكهرباء", "مخرج الطوارئ الرئيسي", "قاعة التدريب"] },
  { id: "F3", name: "المستودعات", locations: ["المستودع الرئيسي", "مستودع القرطاسية"] },
]

export default function ManualCodeDialog({ open, onOpenChange, existingCodes, onAdd }: Props) {
  const [code, setCode] = useState("")
  const [codeType, setCodeType] = useState<"مفتاح" | "بطاقة">("مفتاح")
  const [facility, setFacility] = useState("")
  const [location, setLocation] = useState("")
  const [assignedTo, setAssignedTo] = useState("")

  const isDuplicate = useMemo(() => {
    if (!code.trim()) return false
    return existingCodes.some(c => c.toUpperCase() === code.trim().toUpperCase())
  }, [code, existingCodes])

  const facilityLocations = useMemo(() => {
    return facilities.find(f => f.name === facility)?.locations || []
  }, [facility])

  const handleAdd = () => {
    if (!code.trim()) { toast.error("يرجى إدخال الكود"); return }
    if (isDuplicate) { toast.error("هذا الكود مكرر بالفعل في السجل"); return }
    if (!facility) { toast.error("يرجى اختيار المنشأة"); return }
    if (!location) { toast.error("يرجى تحديد الموقع"); return }

    onAdd({ code: code.trim(), type: codeType, facility, location, assignedTo: assignedTo || undefined })
    onOpenChange(false)
    resetForm()
    toast.success(`تم إضافة الكود "${code.trim()}" بنجاح`)
  }

  const resetForm = () => {
    setCode(""); setCodeType("مفتاح"); setFacility(""); setLocation(""); setAssignedTo("")
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) resetForm(); onOpenChange(v) }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenLine className="h-5 w-5 text-primary" />
            إضافة كود يدوي
          </DialogTitle>
          <DialogDescription>أدخل كود المفتاح أو البطاقة يدوياً — سيتم فحص التكرار تلقائياً</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Code Input */}
          <div className="space-y-1.5">
            <Label>الكود *</Label>
            <Input
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="أدخل الكود يدوياً مثل: MK-HQ1-03-0050"
              className={cn("font-mono text-sm", isDuplicate && "border-destructive focus-visible:ring-destructive")}
              dir="ltr"
            />
            {isDuplicate && (
              <div className="flex items-center gap-1.5 text-destructive text-xs mt-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>هذا الكود مكرر بالفعل في السجل — يرجى استخدام كود مختلف</span>
              </div>
            )}
            {code.trim() && !isDuplicate && (
              <div className="flex items-center gap-1.5 text-success text-xs mt-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>الكود متاح</span>
              </div>
            )}
          </div>

          <Separator />

          {/* Type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>النوع *</Label>
              <Select value={codeType} onValueChange={v => setCodeType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="مفتاح"><span className="flex items-center gap-1.5"><Key className="h-3.5 w-3.5" /> مفتاح</span></SelectItem>
                  <SelectItem value="بطاقة"><span className="flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5" /> بطاقة</span></SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>المُعيّن له (اختياري)</Label>
              <Input value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="اسم الموظف..." />
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>المنشأة *</Label>
              <Select value={facility} onValueChange={v => { setFacility(v); setLocation("") }}>
                <SelectTrigger><SelectValue placeholder="اختر المنشأة..." /></SelectTrigger>
                <SelectContent>
                  {facilities.map(f => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الموقع *</Label>
              <Select value={location} onValueChange={setLocation} disabled={!facility}>
                <SelectTrigger><SelectValue placeholder="اختر الموقع..." /></SelectTrigger>
                <SelectContent>
                  {facilityLocations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Preview */}
          {code.trim() && !isDuplicate && (
            <div className="bg-primary/5 rounded-xl p-3 border border-primary/10 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">الكود المُدخل:</span>
              <code className="font-mono text-sm font-bold text-primary">{code.trim()}</code>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false) }}>إلغاء</Button>
          <Button onClick={handleAdd} disabled={isDuplicate || !code.trim()} className="gap-1.5">
            <PenLine className="h-4 w-4" /> إضافة الكود
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
