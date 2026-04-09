import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { Hash, Key, CreditCard, Building2, MapPin, Link2, Zap, Layers, CheckCircle2, AlertTriangle } from "lucide-react"

interface CodingSegment {
  name: string
  length: number
  type: "ثابت" | "تسلسلي" | "تصنيف" | "تاريخ" | "موقع"
  fixedValue?: string
}

interface KeyCodingPolicy {
  id: string
  name: string
  scope: "مفاتيح" | "بطاقات" | "الكل"
  segments: CodingSegment[]
  separator: string
  autoGenerate: boolean
  status: "مفعّل" | "معطّل"
  totalGenerated: number
}

interface KeyRequest {
  id: string
  type: string
  requesterName: string
  facility: string
  location: string
  status: string
  keyNumber?: string
}

interface GeneratedCodeResult {
  code: string
  policyId: string
  type: "مفتاح" | "بطاقة"
  facility: string
  location: string
  assignedTo?: string
  linkedRequestId?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  policies: KeyCodingPolicy[]
  requests: KeyRequest[]
  existingCodesCount: number
  existingCodes: string[]
  onGenerate: (codes: GeneratedCodeResult[]) => void
}

// ─── Facilities mock ───
const facilities = [
  { id: "F1", name: "المبنى الرئيسي", locations: ["غرفة الخوادم - الدور الثاني", "مكتب المدير - الدور الأول", "جميع الأدوار", "الدور الثالث"] },
  { id: "F2", name: "مبنى الأكاديمية", locations: ["غرفة الكهرباء", "مخرج الطوارئ الرئيسي", "قاعة التدريب"] },
  { id: "F3", name: "المستودعات", locations: ["المستودع الرئيسي", "مستودع القرطاسية"] },
]

export default function GenerateCodeDialog({ open, onOpenChange, policies, requests, existingCodesCount, existingCodes, onGenerate }: Props) {
  const [selectedPolicyId, setSelectedPolicyId] = useState("")
  const [codeType, setCodeType] = useState<"مفتاح" | "بطاقة">("مفتاح")
  const [facility, setFacility] = useState("")
  const [location, setLocation] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [linkToRequest, setLinkToRequest] = useState(false)
  const [selectedRequestId, setSelectedRequestId] = useState("")
  const [assignedTo, setAssignedTo] = useState("")

  const activePolicies = useMemo(() => policies.filter(p => p.status === "مفعّل"), [policies])
  const selectedPolicy = activePolicies.find(p => p.id === selectedPolicyId)

  // Filter requests that are eligible for linking (approved/executing, no key number yet)
  const eligibleRequests = useMemo(() => requests.filter(r =>
    (r.status === "اعتماد" || r.status === "تنفيذ") && !r.keyNumber
  ), [requests])

  const selectedRequest = eligibleRequests.find(r => r.id === selectedRequestId)

  // Auto-fill from request
  const handleRequestSelect = (reqId: string) => {
    setSelectedRequestId(reqId)
    const req = eligibleRequests.find(r => r.id === reqId)
    if (req) {
      setAssignedTo(req.requesterName)
      setFacility(req.facility)
      setLocation(req.location)
      setCodeType(req.type.includes("بطاقة") ? "بطاقة" : "مفتاح")
      setQuantity(1)
    }
  }

  const facilityLocations = useMemo(() => {
    const f = facilities.find(f => f.name === facility)
    return f?.locations || []
  }, [facility])

  // Generate code preview
  const generateCodeString = (policy: KeyCodingPolicy, seqOffset: number) => {
    const sep = policy.separator === "none" ? "" : policy.separator
    return policy.segments.map(s => {
      if (s.type === "ثابت") return s.fixedValue || "X".repeat(s.length)
      if (s.type === "تسلسلي") {
        const num = policy.totalGenerated + existingCodesCount + seqOffset
        return String(num).padStart(s.length, "0")
      }
      if (s.type === "تاريخ") return new Date().getFullYear().toString().slice(-2)
      if (s.type === "موقع") {
        const f = facilities.find(f => f.name === facility)
        return f ? f.id.replace("F", "B") + "1" : "LOC"
      }
      return "X".repeat(s.length)
    }).join(sep)
  }

  const previewCodes = useMemo(() => {
    if (!selectedPolicy) return []
    return Array.from({ length: Math.min(quantity, 5) }, (_, i) =>
      generateCodeString(selectedPolicy, i + 1)
    )
  }, [selectedPolicy, quantity, facility, existingCodesCount])

  // Check for duplicates in preview
  const duplicatesInPreview = useMemo(() => {
    if (!selectedPolicy || previewCodes.length === 0) return []
    const upperExisting = new Set(existingCodes.map(c => c.toUpperCase()))
    return previewCodes.filter(c => upperExisting.has(c.toUpperCase()))
  }, [previewCodes, existingCodes, selectedPolicy])

  const handleGenerate = () => {
    if (!selectedPolicyId) { toast.error("يرجى اختيار سياسة التكويد"); return }
    if (!facility) { toast.error("يرجى اختيار المنشأة"); return }
    if (!location) { toast.error("يرجى تحديد الموقع"); return }
    if (linkToRequest && !selectedRequestId) { toast.error("يرجى اختيار الطلب المرتبط"); return }

    const results: GeneratedCodeResult[] = Array.from({ length: quantity }, (_, i) => ({
      code: generateCodeString(selectedPolicy!, i + 1),
      policyId: selectedPolicyId,
      type: codeType,
      facility,
      location,
      assignedTo: assignedTo || undefined,
      linkedRequestId: linkToRequest ? selectedRequestId : undefined,
    }))

    // Final duplicate check on all generated codes
    const upperExisting = new Set(existingCodes.map(c => c.toUpperCase()))
    const duplicates = results.filter(r => upperExisting.has(r.code.toUpperCase()))
    if (duplicates.length > 0) {
      toast.error(`تم اكتشاف ${duplicates.length} كود مكرر — يرجى تعديل الكمية أو السياسة`, {
        description: duplicates.map(d => d.code).join("، ")
      })
      return
    }

    // Check for duplicates within the batch itself
    const batchCodes = results.map(r => r.code.toUpperCase())
    const batchSet = new Set(batchCodes)
    if (batchSet.size !== batchCodes.length) {
      toast.error("توجد أكواد مكررة ضمن الدفعة الواحدة — يرجى مراجعة السياسة")
      return
    }

    onGenerate(results)
    onOpenChange(false)
    resetForm()
    toast.success(`تم توليد ${quantity} كود بنجاح${linkToRequest ? " وربطه بالطلب " + selectedRequestId : ""}`)
  }

  const resetForm = () => {
    setSelectedPolicyId(""); setCodeType("مفتاح"); setFacility(""); setLocation("")
    setQuantity(1); setLinkToRequest(false); setSelectedRequestId(""); setAssignedTo("")
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) resetForm(); onOpenChange(v) }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            توليد أكواد جديدة
          </DialogTitle>
          <DialogDescription>اختر سياسة التكويد وحدد بيانات المفتاح/البطاقة لتوليد الأكواد تلقائياً</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* ── Section 1: Policy Selection ── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Layers className="h-4 w-4 text-primary" /> سياسة التكويد
            </h4>
            <Separator />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>سياسة التكويد *</Label>
              <Select value={selectedPolicyId} onValueChange={setSelectedPolicyId}>
                <SelectTrigger><SelectValue placeholder="اختر السياسة..." /></SelectTrigger>
                <SelectContent>
                  {activePolicies.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-muted-foreground">{p.id}</span>
                        {p.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>النوع</Label>
              <Select value={codeType} onValueChange={v => setCodeType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="مفتاح"><span className="flex items-center gap-1.5"><Key className="h-3.5 w-3.5" /> مفتاح</span></SelectItem>
                  <SelectItem value="بطاقة"><span className="flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5" /> بطاقة</span></SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ── Section 2: Location ── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Building2 className="h-4 w-4 text-primary" /> بيانات الموقع
            </h4>
            <Separator />
          </div>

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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>الكمية</Label>
              <Input type="number" min={1} max={50} value={quantity} onChange={e => setQuantity(Math.max(1, Math.min(50, +e.target.value)))} className="font-mono" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label>المُعيّن له (اختياري)</Label>
              <Input value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="اسم الموظف..." />
            </div>
          </div>

          {/* ── Section 3: Link to Request ── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Link2 className="h-4 w-4 text-primary" /> ربط بطلب مفتاح/بطاقة
            </h4>
            <Separator />
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg border border-border/30 bg-muted/10">
            <Switch checked={linkToRequest} onCheckedChange={setLinkToRequest} />
            <div>
              <Label className="text-sm">ربط الكود بطلب قائم</Label>
              <p className="text-[10px] text-muted-foreground">ربط الكود المولّد بطلب مفتاح/بطاقة معتمد أو قيد التنفيذ</p>
            </div>
          </div>

          {linkToRequest && (
            <div className="space-y-3">
              {eligibleRequests.length === 0 ? (
                <div className="p-4 text-center rounded-lg bg-muted/30 border border-border/30">
                  <p className="text-xs text-muted-foreground">لا توجد طلبات معتمدة أو قيد التنفيذ حالياً</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {eligibleRequests.map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRequestSelect(r.id)}
                      className={cn(
                        "w-full text-right p-3 rounded-xl border-2 transition-all",
                        selectedRequestId === r.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border/40 bg-muted/10 hover:border-border"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {selectedRequestId === r.id && <CheckCircle2 className="h-4 w-4 text-primary" />}
                          <Badge variant="outline" className="font-mono text-[10px]">{r.id}</Badge>
                          <span className="text-sm font-medium">{r.requesterName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={cn("text-[10px]", r.type.includes("بطاقة") ? "text-info border-info/30" : "text-warning border-warning/30")}>
                            {r.type}
                          </Badge>
                          <Badge className="text-[10px] bg-warning/15 text-warning">{r.status}</Badge>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">{r.facility} — {r.location}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Preview ── */}
          {selectedPolicy && previewCodes.length > 0 && (
            <div className="bg-primary/5 rounded-xl p-4 space-y-3 border border-primary/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5" /> معاينة الأكواد المولّدة
                </span>
                <Badge variant="outline" className="text-[10px] border-primary/20 text-primary">{quantity} كود</Badge>
              </div>
              <div className="space-y-1.5">
                {previewCodes.map((code, i) => {
                  const isDup = duplicatesInPreview.includes(code)
                  return (
                    <div key={i} className={cn("flex items-center gap-2 bg-background rounded-lg px-3 py-2 border", isDup ? "border-destructive/50 bg-destructive/5" : "border-border/30")}>
                      <Badge variant="outline" className="text-[10px] h-5 w-5 rounded-full flex items-center justify-center p-0">{i + 1}</Badge>
                      <code className={cn("font-mono text-sm font-bold", isDup ? "text-destructive" : "text-primary")}>{code}</code>
                      {isDup && (
                        <Badge variant="outline" className="text-[10px] border-destructive/30 text-destructive gap-1">
                          <AlertTriangle className="h-3 w-3" /> مكرر
                        </Badge>
                      )}
                      {linkToRequest && selectedRequestId && !isDup && (
                        <Badge variant="outline" className="text-[10px] mr-auto border-info/30 text-info gap-1">
                          <Link2 className="h-3 w-3" /> {selectedRequestId}
                        </Badge>
                      )}
                    </div>
                  )
                })}
                {quantity > 5 && (
                  <p className="text-[10px] text-muted-foreground text-center">... و {quantity - 5} أكواد إضافية</p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false) }}>إلغاء</Button>
          <Button onClick={handleGenerate} className="gap-1.5">
            <Zap className="h-4 w-4" /> توليد {quantity > 1 ? `${quantity} أكواد` : "الكود"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
