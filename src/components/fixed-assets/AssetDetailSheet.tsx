import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Asset, getStatusColor, getLifecycleColor, formatCurrency, CustodyMovement } from "@/utils/assetHelpers"
import {
  Package, MapPin, User, Calendar, DollarSign, Wrench, Shield,
  Building2, Hash, FileText, Clock, TrendingDown, ArrowRightLeft,
  ArrowDownToLine, ArrowUpFromLine, RotateCcw, ClipboardCheck, Settings,
  Plus, Save, X
} from "lucide-react"
import { useState } from "react"
import { toast } from "@/components/ui/sonner"

interface AssetDetailSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: Asset | null
  onAddMovement?: (assetId: string, movement: CustodyMovement) => void
}

function InfoRow({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div className="flex items-start gap-3 py-2">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value || "—"}</p>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <h4 className="text-xs font-semibold text-primary uppercase tracking-wide">{title}</h4>
      <div className="bg-muted/30 rounded-lg p-3">{children}</div>
    </div>
  )
}

const movementTypeConfig: Record<CustodyMovement["type"], { icon: any; color: string; bg: string }> = {
  "تسليم": { icon: ArrowDownToLine, color: "text-success", bg: "bg-success/10 border-success/20" },
  "استرجاع": { icon: ArrowUpFromLine, color: "text-info", bg: "bg-info/10 border-info/20" },
  "نقل": { icon: ArrowRightLeft, color: "text-warning", bg: "bg-warning/10 border-warning/20" },
  "صيانة": { icon: Settings, color: "text-orange-500", bg: "bg-orange-50 border-orange-200 dark:bg-orange-500/10 dark:border-orange-500/20" },
  "جرد": { icon: ClipboardCheck, color: "text-primary", bg: "bg-primary/5 border-primary/20" },
}

const movementTypes: CustodyMovement["type"][] = ["تسليم", "استرجاع", "نقل", "صيانة", "جرد"]
const conditionOptions: CustodyMovement["condition"][] = ["ممتاز", "جيد", "مقبول", "تالف"]

function MovementCard({ mov }: { mov: CustodyMovement }) {
  const config = movementTypeConfig[mov.type]
  const Icon = config.icon

  return (
    <div className={`p-3 rounded-lg border ${config.bg} space-y-2`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full grid place-items-center ${config.bg}`}>
            <Icon className={`h-4 w-4 ${config.color}`} />
          </div>
          <div>
            <span className="text-sm font-bold">{mov.type}</span>
            <p className="text-[11px] text-muted-foreground font-mono">{mov.date}</p>
          </div>
        </div>
        <Badge variant="outline" className={`text-[10px] ${mov.status === "مكتمل" ? "border-success/40 text-success" : mov.status === "معلق" ? "border-warning/40 text-warning" : "border-destructive/40 text-destructive"}`}>
          {mov.status}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {mov.type === "نقل" && (
          <>
            <div className="p-2 rounded bg-background/50">
              <span className="text-muted-foreground">من:</span>
              <p className="font-medium">{mov.fromEmployee || "—"}</p>
              {mov.fromDepartment && <p className="text-muted-foreground">{mov.fromDepartment}</p>}
              {mov.fromLocation && <p className="text-muted-foreground">{mov.fromLocation}</p>}
            </div>
            <div className="p-2 rounded bg-background/50">
              <span className="text-muted-foreground">إلى:</span>
              <p className="font-medium">{mov.toEmployee || "—"}</p>
              {mov.toDepartment && <p className="text-muted-foreground">{mov.toDepartment}</p>}
              {mov.toLocation && <p className="text-muted-foreground">{mov.toLocation}</p>}
            </div>
          </>
        )}
        {mov.type === "تسليم" && mov.toEmployee && (
          <div className="col-span-2 p-2 rounded bg-background/50">
            <span className="text-muted-foreground">المستلم:</span>
            <p className="font-medium">{mov.toEmployee}</p>
            {mov.toDepartment && <span className="text-muted-foreground">{mov.toDepartment} • </span>}
            {mov.toLocation && <span className="text-muted-foreground">{mov.toLocation}</span>}
          </div>
        )}
        {mov.type === "استرجاع" && (
          <div className="col-span-2 p-2 rounded bg-background/50">
            <span className="text-muted-foreground">أُعيد إلى:</span>
            <p className="font-medium">{mov.toEmployee || mov.toLocation || "—"}</p>
            {mov.toDepartment && <span className="text-muted-foreground">{mov.toDepartment}</span>}
          </div>
        )}
        {mov.type === "صيانة" && (
          <div className="col-span-2 p-2 rounded bg-background/50">
            <span className="text-muted-foreground">الموقع:</span>
            <p className="font-medium">{mov.toLocation || mov.fromLocation || "ورشة الصيانة"}</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
        <span>الحالة: <Badge variant="outline" className="text-[10px] mr-1">{mov.condition}</Badge></span>
        <span>بواسطة: {mov.handedBy}</span>
      </div>
      {mov.notes && <p className="text-[11px] text-muted-foreground italic">{mov.notes}</p>}
    </div>
  )
}

const defaultMovForm = {
  type: "تسليم" as CustodyMovement["type"],
  date: new Date().toISOString().split("T")[0],
  fromEmployee: "",
  toEmployee: "",
  fromDepartment: "",
  toDepartment: "",
  fromLocation: "",
  toLocation: "",
  condition: "ممتاز" as CustodyMovement["condition"],
  handedBy: "المستخدم الحالي",
  notes: "",
}

function AddMovementForm({ asset, onSubmit, onCancel }: { asset: Asset; onSubmit: (mov: CustodyMovement) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ ...defaultMovForm, fromEmployee: asset.user, fromDepartment: asset.department, fromLocation: asset.location })
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = () => {
    if (form.type === "تسليم" && !form.toEmployee) { toast.error("أدخل اسم المستلم"); return }
    if (form.type === "نقل" && (!form.toEmployee || !form.fromEmployee)) { toast.error("أدخل بيانات النقل (من/إلى)"); return }
    if (form.type === "استرجاع" && !form.toEmployee && !form.toLocation) { toast.error("أدخل جهة الإرجاع"); return }

    const mov: CustodyMovement = {
      id: `MOV-${Date.now().toString(36).toUpperCase()}`,
      type: form.type,
      date: form.date,
      fromEmployee: form.fromEmployee || undefined,
      toEmployee: form.toEmployee || undefined,
      fromDepartment: form.fromDepartment || undefined,
      toDepartment: form.toDepartment || undefined,
      fromLocation: form.fromLocation || undefined,
      toLocation: form.toLocation || undefined,
      condition: form.condition,
      handedBy: form.handedBy,
      notes: form.notes || undefined,
      status: "مكتمل",
    }
    onSubmit(mov)
  }

  const showFrom = form.type === "نقل" || form.type === "استرجاع" || form.type === "صيانة"
  const showTo = form.type === "تسليم" || form.type === "نقل" || form.type === "استرجاع"

  return (
    <div className="space-y-4 p-4 rounded-lg border-2 border-primary/30 bg-primary/5">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold flex items-center gap-2">
          <Plus className="h-4 w-4 text-primary" /> تسجيل حركة جديدة
        </h4>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancel}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">نوع الحركة *</Label>
          <Select value={form.type} onValueChange={v => set("type", v)}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {movementTypes.map(t => {
                const cfg = movementTypeConfig[t]
                const Icon = cfg.icon
                return <SelectItem key={t} value={t}><span className="flex items-center gap-2"><Icon className={`h-3.5 w-3.5 ${cfg.color}`} />{t}</span></SelectItem>
              })}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">التاريخ *</Label>
          <Input type="date" className="h-9" value={form.date} onChange={e => set("date", e.target.value)} />
        </div>
      </div>

      {/* From fields */}
      {showFrom && (
        <div className="space-y-2 p-3 rounded-lg bg-background/60 border">
          <p className="text-xs font-semibold text-muted-foreground">من</p>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-[11px]">الموظف</Label><Input className="h-8 text-xs" value={form.fromEmployee} onChange={e => set("fromEmployee", e.target.value)} /></div>
            <div><Label className="text-[11px]">القسم</Label><Input className="h-8 text-xs" value={form.fromDepartment} onChange={e => set("fromDepartment", e.target.value)} /></div>
            <div className="col-span-2"><Label className="text-[11px]">الموقع</Label><Input className="h-8 text-xs" value={form.fromLocation} onChange={e => set("fromLocation", e.target.value)} /></div>
          </div>
        </div>
      )}

      {/* To fields */}
      {showTo && (
        <div className="space-y-2 p-3 rounded-lg bg-background/60 border">
          <p className="text-xs font-semibold text-muted-foreground">إلى</p>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-[11px]">الموظف {form.type !== "استرجاع" && "*"}</Label><Input className="h-8 text-xs" value={form.toEmployee} onChange={e => set("toEmployee", e.target.value)} placeholder="اسم الموظف" /></div>
            <div><Label className="text-[11px]">القسم</Label><Input className="h-8 text-xs" value={form.toDepartment} onChange={e => set("toDepartment", e.target.value)} /></div>
            <div className="col-span-2"><Label className="text-[11px]">الموقع</Label><Input className="h-8 text-xs" value={form.toLocation} onChange={e => set("toLocation", e.target.value)} /></div>
          </div>
        </div>
      )}

      {/* Maintenance location */}
      {form.type === "صيانة" && (
        <div>
          <Label className="text-xs">موقع الصيانة</Label>
          <Input className="h-9" value={form.toLocation} onChange={e => set("toLocation", e.target.value)} placeholder="ورشة الصيانة" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">حالة الأصل</Label>
          <Select value={form.condition} onValueChange={v => set("condition", v)}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {conditionOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">بواسطة</Label>
          <Input className="h-9" value={form.handedBy} onChange={e => set("handedBy", e.target.value)} />
        </div>
      </div>

      <div>
        <Label className="text-xs">ملاحظات</Label>
        <Textarea rows={2} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="ملاحظات إضافية..." />
      </div>

      <div className="flex gap-2">
        <Button className="flex-1" onClick={handleSubmit}>
          <Save className="h-4 w-4 ml-1" /> حفظ الحركة
        </Button>
        <Button variant="outline" onClick={onCancel}>إلغاء</Button>
      </div>
    </div>
  )
}

export function AssetDetailSheet({ open, onOpenChange, asset, onAddMovement }: AssetDetailSheetProps) {
  const [showAddForm, setShowAddForm] = useState(false)

  if (!asset) return null

  const movements: CustodyMovement[] = []

  const nbv = asset.purchaseValue - asset.accumulatedDepreciation
  const depPercent = asset.purchaseValue > 0 ? ((asset.accumulatedDepreciation / asset.purchaseValue) * 100).toFixed(1) : "0"
  const remainingLife = Math.max(0, asset.usefulLife - (new Date().getFullYear() - new Date(asset.purchaseDate).getFullYear()))

  const timeline = [
    { date: asset.createdAt, label: "تسجيل الأصل", color: "bg-primary" },
    { date: asset.purchaseDate, label: "تاريخ الشراء", color: "bg-blue-500" },
    ...(asset.lastMaintenanceDate ? [{ date: asset.lastMaintenanceDate, label: "آخر صيانة", color: "bg-yellow-500" }] : []),
    ...(asset.nextMaintenanceDate ? [{ date: asset.nextMaintenanceDate, label: "الصيانة القادمة", color: "bg-emerald-500" }] : []),
    ...(asset.warrantyExpiry ? [{ date: asset.warrantyExpiry, label: "انتهاء الضمان", color: "bg-destructive" }] : []),
  ].sort((a, b) => a.date.localeCompare(b.date))

  const handleAddMovement = (mov: CustodyMovement) => {
    onAddMovement?.(asset.id, mov)
    setShowAddForm(false)
    toast.success(`تم تسجيل حركة "${mov.type}" بنجاح`)
  }

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) setShowAddForm(false); onOpenChange(v) }}>
      <SheetContent side="left" className="w-full sm:max-w-lg p-0">
        {/* Header */}
        <div className="bg-gradient-to-l from-primary/10 via-primary/5 to-transparent p-6 border-b">
          <SheetHeader>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-primary font-bold">{asset.id}</p>
                <SheetTitle className="text-lg mt-1">{asset.name}</SheetTitle>
                <p className="text-xs text-muted-foreground mt-1">{asset.manufacturer} — {asset.model}</p>
              </div>
              <div className="flex flex-col gap-1.5 items-end">
                <Badge className={getStatusColor(asset.status)}>{asset.status}</Badge>
                <Badge className={getLifecycleColor(asset.lifecycleStage)} variant="outline">{asset.lifecycleStage}</Badge>
              </div>
            </div>
          </SheetHeader>
        </div>

        <Tabs defaultValue="details" className="flex flex-col h-[calc(100vh-140px)]">
          <TabsList className="w-full grid grid-cols-3 mx-4 mt-3 max-w-[calc(100%-2rem)]">
            <TabsTrigger value="details" className="text-xs">البيانات</TabsTrigger>
            <TabsTrigger value="movements" className="text-xs">
              سجل العمليات
              {movements.length > 0 && <Badge variant="secondary" className="mr-1 h-4 px-1 text-[10px]">{movements.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs">المسار الزمني</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="flex-1 overflow-hidden mt-0">
            <ScrollArea className="h-full">
              <div className="p-5 space-y-5">
                <Section title="البيانات المالية">
                  <div className="grid grid-cols-2 gap-x-4">
                    <InfoRow icon={DollarSign} label="تكلفة الاقتناء" value={formatCurrency(asset.purchaseValue)} />
                    <InfoRow icon={TrendingDown} label="صافي القيمة الدفترية (NBV)" value={formatCurrency(nbv)} />
                    <InfoRow icon={TrendingDown} label="الإهلاك المتراكم" value={`${formatCurrency(asset.accumulatedDepreciation)} (${depPercent}%)`} />
                    <InfoRow icon={DollarSign} label="القيمة المتبقية" value={formatCurrency(asset.salvageValue)} />
                    <InfoRow label="طريقة الإهلاك" value={asset.depreciationMethod === "straight-line" ? "القسط الثابت" : asset.depreciationMethod === "declining-balance" ? "القسط المتناقص" : "وحدات الإنتاج"} />
                    <InfoRow label="نسبة الإهلاك" value={`${asset.depreciationRate}%`} />
                  </div>
                </Section>

                <Section title="المعلومات الأساسية">
                  <div className="grid grid-cols-2 gap-x-4">
                    <InfoRow icon={Package} label="التصنيف" value={`${asset.category} / ${asset.subCategory}`} />
                    <InfoRow icon={Hash} label="الرقم التسلسلي" value={asset.serialNumber} />
                    <InfoRow label="نوع الاقتناء" value={asset.acquisitionType} />
                    <InfoRow label="الحالة الفنية" value={asset.condition} />
                    <InfoRow icon={FileText} label="رقم الفاتورة" value={asset.invoiceNumber} />
                    <InfoRow label="المورد" value={asset.supplier} />
                  </div>
                </Section>

                <Section title="الموقع والعهدة">
                  <InfoRow icon={MapPin} label="الموقع" value={asset.location} />
                  <InfoRow icon={Building2} label="القسم" value={asset.department} />
                  <InfoRow icon={User} label="المستخدم المسؤول" value={asset.user} />
                </Section>

                <Section title="الضمان والصيانة">
                  <div className="grid grid-cols-2 gap-x-4">
                    <InfoRow icon={Shield} label="انتهاء الضمان" value={asset.warrantyExpiry || "—"} />
                    <InfoRow icon={Clock} label="العمر المتبقي" value={`${remainingLife} سنة من ${asset.usefulLife}`} />
                    <InfoRow icon={Wrench} label="آخر صيانة" value={asset.lastMaintenanceDate || "—"} />
                    <InfoRow icon={Calendar} label="الصيانة القادمة" value={asset.nextMaintenanceDate || "—"} />
                  </div>
                </Section>

                {asset.notes && (
                  <Section title="ملاحظات">
                    <p className="text-sm text-muted-foreground">{asset.notes}</p>
                  </Section>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Movements Tab */}
          <TabsContent value="movements" className="flex-1 overflow-hidden mt-0">
            <ScrollArea className="h-full">
              <div className="p-5 space-y-4">
                {/* Summary stats */}
                <div className="grid grid-cols-5 gap-2">
                  {(["تسليم", "استرجاع", "نقل", "صيانة", "جرد"] as const).map(type => {
                    const config = movementTypeConfig[type]
                    const Icon = config.icon
                    const count = movements.filter(m => m.type === type).length
                    return (
                      <div key={type} className={`p-2 rounded-lg border text-center ${config.bg}`}>
                        <Icon className={`h-4 w-4 mx-auto ${config.color}`} />
                        <p className="text-lg font-bold mt-1">{count}</p>
                        <p className="text-[10px] text-muted-foreground">{type}</p>
                      </div>
                    )
                  })}
                </div>

                {/* Current custodian */}
                <div className="p-3 rounded-lg border bg-primary/5 border-primary/20">
                  <p className="text-xs text-muted-foreground mb-1">العهدة الحالية</p>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <span className="font-bold text-sm">{asset.user}</span>
                    <span className="text-xs text-muted-foreground">• {asset.department} • {asset.location}</span>
                  </div>
                </div>

                {/* Add movement button or form */}
                {showAddForm ? (
                  <AddMovementForm
                    asset={asset}
                    onSubmit={handleAddMovement}
                    onCancel={() => setShowAddForm(false)}
                  />
                ) : (
                  <Button variant="outline" className="w-full" onClick={() => setShowAddForm(true)}>
                    <Plus className="h-4 w-4 ml-1" /> تسجيل حركة جديدة
                  </Button>
                )}

                {/* Movement list */}
                {movements.length === 0 && !showAddForm ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <RotateCcw className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p>لا توجد حركات مسجلة لهذا الأصل</p>
                    <Button variant="link" size="sm" onClick={() => setShowAddForm(true)}>
                      سجّل أول حركة
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-muted-foreground">سجل الحركات ({movements.length})</h4>
                    {[...movements].reverse().map(mov => (
                      <MovementCard key={mov.id} mov={mov} />
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="flex-1 overflow-hidden mt-0">
            <ScrollArea className="h-full">
              <div className="p-5 space-y-5">
                <Section title="المسار الزمني للأصل">
                  <div className="space-y-3">
                    {timeline.map((item, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${item.color} shrink-0`} />
                        <div className="flex-1 flex items-center justify-between">
                          <span className="text-xs">{item.label}</span>
                          <span className="text-xs font-mono text-muted-foreground">{item.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>

                {movements.length > 0 && (
                  <Section title="سجل حركات العهدة">
                    <div className="space-y-3">
                      {movements.map((mov, i) => {
                        const config = movementTypeConfig[mov.type]
                        const Icon = config.icon
                        return (
                          <div key={i} className="flex items-start gap-3">
                            <div className={`w-6 h-6 rounded-full grid place-items-center shrink-0 mt-0.5 ${config.bg}`}>
                              <Icon className={`h-3 w-3 ${config.color}`} />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium">{mov.type}{mov.toEmployee ? ` → ${mov.toEmployee}` : ""}</span>
                                <span className="text-[10px] font-mono text-muted-foreground">{mov.date}</span>
                              </div>
                              {mov.notes && <p className="text-[10px] text-muted-foreground mt-0.5">{mov.notes}</p>}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </Section>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
