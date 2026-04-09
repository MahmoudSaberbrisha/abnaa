import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Trash2, CheckCircle, Sparkles, Monitor, Search } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { type ITMaintenancePlan, type PlanDevice } from "@/hooks/useITMaintenanceData"
import { supabase } from "@/integrations/supabase/client"

const categoryOptions = ["كمبيوتر محمول", "كمبيوتر مكتبي", "طابعات", "شاشات", "خوادم", "معدات شبكات", "أجهزة عرض", "أخرى"]
const frequencyOptions = ["يومي", "أسبوعي", "شهري", "ربع سنوي", "نصف سنوي", "سنوي"]
const departmentOptions = ["إدارة تقنية المعلومات", "الإدارة المالية", "إدارة الموارد البشرية", "الإدارة التنفيذية", "إدارة المشتريات", "إدارة العمليات", "إدارة الأكاديميات", "إدارة المرافق"]
const locationOptions = ["المقر الرئيسي", "فرع الرياض", "فرع جدة", "فرع الدمام", "أكاديمية 1", "أكاديمية 2", "المستودع"]

const MONTHS = [
  { num: 1, label: "١" }, { num: 2, label: "٢" }, { num: 3, label: "٣" },
  { num: 4, label: "٤" }, { num: 5, label: "٥" }, { num: 6, label: "٦" },
  { num: 7, label: "٧" }, { num: 8, label: "٨" }, { num: 9, label: "٩" },
  { num: 10, label: "١٠" }, { num: 11, label: "١١" }, { num: 12, label: "١٢" },
]

interface DBEquipment {
  id: string
  equipment_number: string
  name: string
  serial_number: string | null
  category: string
  department: string | null
  location: string | null
  assignee: string | null
  status: string
  brand: string | null
  model: string | null
}

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  editPlan: ITMaintenancePlan | null
  onSubmit: (payload: Record<string, unknown>) => void
}

export function AnnualMaintenancePlanForm({ open, onOpenChange, editPlan, onSubmit }: Props) {
  const currentYear = new Date().getFullYear().toString()
  
  const [form, setForm] = useState({
    title: editPlan?.title || "",
    description: editPlan?.description || "",
    department: editPlan?.department || "",
    location: editPlan?.location || "",
    year: editPlan?.year || currentYear,
    device_category: editPlan?.deviceCategory || "كمبيوتر محمول",
    frequency: editPlan?.frequency || "شهري",
    priority: editPlan?.priority || "متوسطة",
    status: editPlan?.status || "نشطة",
    assigned_to: editPlan?.assignedTo || "",
    estimated_duration_hours: String(editPlan?.estimatedDurationHours || 1),
    notes: editPlan?.notes || "",
    checklist: editPlan?.checklist || [] as { item: string; done: boolean }[],
  })

  const [devices, setDevices] = useState<PlanDevice[]>(editPlan?.devices || [])
  const [newCheckItem, setNewCheckItem] = useState("")
  const [customDept, setCustomDept] = useState("")
  const [customLoc, setCustomLoc] = useState("")
  const [showCustomDept, setShowCustomDept] = useState(false)
  const [showCustomLoc, setShowCustomLoc] = useState(false)
  const [smartFillLoading, setSmartFillLoading] = useState(false)

  // Database equipment state
  const [dbEquipment, setDbEquipment] = useState<DBEquipment[]>([])
  const [loadingEquipment, setLoadingEquipment] = useState(false)
  const [equipmentSearch, setEquipmentSearch] = useState("")
  const [showEquipmentPicker, setShowEquipmentPicker] = useState(false)

  // Fetch equipment when department or category changes
  useEffect(() => {
    if (!form.department && !form.device_category) return
    fetchEquipment()
  }, [form.department, form.location, form.device_category])

  const fetchEquipment = async () => {
    setLoadingEquipment(true)
    try {
      let query = supabase.from("it_equipment").select("id, equipment_number, name, serial_number, category, department, location, assignee, status, brand, model").eq("is_active", true)
      
      if (form.department) {
        query = query.eq("department", form.department)
      }
      if (form.location) {
        query = query.eq("location", form.location)
      }
      
      const { data, error } = await query.order("equipment_number")
      if (error) throw error
      setDbEquipment(data || [])
    } catch {
      console.error("Error fetching equipment")
    } finally {
      setLoadingEquipment(false)
    }
  }

  const filteredEquipment = useMemo(() => {
    const addedIds = new Set(devices.map(d => d.deviceCode))
    let list = dbEquipment.filter(e => !addedIds.has(e.equipment_number))
    
    if (form.device_category && form.device_category !== "أخرى") {
      const catMap: Record<string, string[]> = {
        "كمبيوتر محمول": ["كمبيوتر محمول", "لابتوب", "laptop"],
        "كمبيوتر مكتبي": ["كمبيوتر مكتبي", "ديسكتوب", "desktop"],
        "طابعات": ["طابعات", "طابعة", "printer"],
        "شاشات": ["شاشات", "شاشة", "monitor"],
        "خوادم": ["خوادم", "خادم", "server"],
        "معدات شبكات": ["معدات شبكات", "شبكة", "network", "راوتر", "سويتش"],
        "أجهزة عرض": ["أجهزة عرض", "بروجكتر", "projector"],
      }
      const keywords = catMap[form.device_category] || []
      if (keywords.length > 0) {
        list = list.filter(e => keywords.some(k => e.category?.toLowerCase().includes(k.toLowerCase())))
      }
    }
    
    if (equipmentSearch.trim()) {
      const s = equipmentSearch.trim().toLowerCase()
      list = list.filter(e =>
        e.name.toLowerCase().includes(s) ||
        e.equipment_number.toLowerCase().includes(s) ||
        (e.serial_number || "").toLowerCase().includes(s) ||
        (e.assignee || "").toLowerCase().includes(s)
      )
    }
    
    return list
  }, [dbEquipment, devices, form.device_category, equipmentSearch])

  const handleSmartFill = async () => {
    if (!form.department && !form.device_category) {
      toast.error("يرجى اختيار الإدارة أو تصنيف الأجهزة أولاً")
      return
    }
    setSmartFillLoading(true)
    try {
      const context = `الإدارة: ${form.department || "غير محدد"} | الموقع: ${form.location || "غير محدد"} | تصنيف الأجهزة: ${form.device_category} | الدورية: ${form.frequency} | السنة: ${form.year}`
      const resp = await supabase.functions.invoke("it-maintenance-ai", {
        body: { type: "smart-fill", context }
      })
      if (resp.error) throw resp.error
      const result = resp.data?.result
      if (result && typeof result === "object") {
        setForm(f => ({
          ...f,
          title: result.title || f.title,
          description: result.description || f.description,
          notes: result.notes || f.notes,
          checklist: result.checklist ? result.checklist.map((item: string) => ({ item, done: false })) : f.checklist,
        }))
        toast.success("تم الملء الذكي بنجاح")
      }
    } catch {
      toast.error("حدث خطأ في الملء الذكي")
    } finally {
      setSmartFillLoading(false)
    }
  }

  const addEquipmentFromDB = (eq: DBEquipment) => {
    const defaultMonths = getDefaultMonths(form.frequency)
    setDevices(prev => [...prev, {
      deviceCode: eq.equipment_number,
      deviceName: `${eq.name}${eq.brand ? ` - ${eq.brand}` : ""}${eq.model ? ` ${eq.model}` : ""}`,
      serialNumber: eq.serial_number || "",
      months: defaultMonths,
    }])
  }

  const addAllFilteredEquipment = () => {
    if (filteredEquipment.length === 0) return
    const defaultMonths = getDefaultMonths(form.frequency)
    const newDevices = filteredEquipment.map(eq => ({
      deviceCode: eq.equipment_number,
      deviceName: `${eq.name}${eq.brand ? ` - ${eq.brand}` : ""}${eq.model ? ` ${eq.model}` : ""}`,
      serialNumber: eq.serial_number || "",
      months: defaultMonths,
    }))
    setDevices(prev => [...prev, ...newDevices])
    toast.success(`تم إضافة ${newDevices.length} جهاز`)
  }

  const getDefaultMonths = (freq: string): number[] => {
    switch (freq) {
      case "شهري": return [1,2,3,4,5,6,7,8,9,10,11,12]
      case "ربع سنوي": return [1,4,7,10]
      case "نصف سنوي": return [1,7]
      case "سنوي": return [6]
      default: return [1,2,3,4,5,6,7,8,9,10,11,12]
    }
  }

  const toggleMonth = (deviceIdx: number, month: number) => {
    setDevices(prev => prev.map((d, i) => {
      if (i !== deviceIdx) return d
      const months = d.months.includes(month) 
        ? d.months.filter(m => m !== month) 
        : [...d.months, month].sort((a, b) => a - b)
      return { ...d, months }
    }))
  }

  const removeDevice = (idx: number) => {
    setDevices(prev => prev.filter((_, i) => i !== idx))
  }

  const applyFrequencyToAll = () => {
    const defaultMonths = getDefaultMonths(form.frequency)
    setDevices(prev => prev.map(d => ({ ...d, months: defaultMonths })))
    toast.success("تم تطبيق الجدولة على جميع الأجهزة")
  }

  const handleSubmit = () => {
    if (!form.title || !form.department) {
      toast.error("يرجى تعبئة عنوان الخطة والإدارة")
      return
    }
    if (devices.length === 0) {
      toast.error("يرجى إضافة جهاز واحد على الأقل")
      return
    }
    onSubmit({
      title: form.title,
      description: form.description || null,
      department: form.department,
      location: form.location || null,
      year: form.year,
      device_category: form.device_category,
      frequency: form.frequency,
      priority: form.priority,
      status: form.status,
      assigned_to: form.assigned_to || null,
      estimated_duration_hours: parseFloat(form.estimated_duration_hours) || 1,
      notes: form.notes || null,
      checklist: form.checklist,
      devices,
      monthly_schedule: devices.reduce((acc, d, i) => ({ ...acc, [i]: d.months }), {}),
      next_due_date: null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col" dir="rtl">
        <DialogHeader>
          <div className="grid grid-cols-[1fr_auto] items-center gap-3" dir="rtl">
            <DialogTitle className="dialog-header-brand">
              {editPlan ? "تعديل الخطة السنوية" : "الخطة السنوية للصيانة الوقائية"}
            </DialogTitle>
            <Button variant="outline" size="sm" onClick={handleSmartFill} disabled={smartFillLoading} className="gap-1.5">
              {smartFillLoading ? <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
              ملء ذكي
            </Button>
          </div>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-5 pb-4">
          {/* Section 1: Basic Info */}
          <div className="section-title"><span className="section-number">1</span> بيانات الخطة</div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>عنوان الخطة *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="مثال: الخطة السنوية لصيانة أجهزة إدارة تقنية المعلومات" />
            </div>
            <div>
              <Label>السنة</Label>
              <Select value={form.year} onValueChange={v => setForm(f => ({ ...f, year: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[currentYear, String(Number(currentYear) + 1), String(Number(currentYear) - 1)].map(y => (
                    <SelectItem key={y} value={y}>{y}م</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>الإدارة / القسم *</Label>
              {!showCustomDept ? (
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <Select value={form.department} onValueChange={v => setForm(f => ({ ...f, department: v }))}>
                    <SelectTrigger><SelectValue placeholder="اختر الإدارة" /></SelectTrigger>
                    <SelectContent>
                      {departmentOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" onClick={() => setShowCustomDept(true)}><Plus className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_auto_auto] gap-2">
                  <Input value={customDept} onChange={e => setCustomDept(e.target.value)} placeholder="اسم الإدارة..." />
                  <Button variant="outline" size="sm" onClick={() => {
                    if (customDept.trim()) { setForm(f => ({ ...f, department: customDept.trim() })); setShowCustomDept(false); setCustomDept("") }
                  }}>إضافة</Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowCustomDept(false)}>إلغاء</Button>
                </div>
              )}
            </div>
            <div>
              <Label>الموقع</Label>
              {!showCustomLoc ? (
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <Select value={form.location} onValueChange={v => setForm(f => ({ ...f, location: v }))}>
                    <SelectTrigger><SelectValue placeholder="اختر الموقع" /></SelectTrigger>
                    <SelectContent>
                      {locationOptions.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" onClick={() => setShowCustomLoc(true)}><Plus className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_auto_auto] gap-2">
                  <Input value={customLoc} onChange={e => setCustomLoc(e.target.value)} placeholder="اسم الموقع..." />
                  <Button variant="outline" size="sm" onClick={() => {
                    if (customLoc.trim()) { setForm(f => ({ ...f, location: customLoc.trim() })); setShowCustomLoc(false); setCustomLoc("") }
                  }}>إضافة</Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowCustomLoc(false)}>إلغاء</Button>
                </div>
              )}
            </div>
          </div>

          <div>
            <Label>الوصف</Label>
            <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div>
              <Label>تصنيف الأجهزة</Label>
              <Select value={form.device_category} onValueChange={v => setForm(f => ({ ...f, device_category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>الدورية</Label>
              <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{frequencyOptions.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>الأولوية</Label>
              <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="حرجة">🔴 حرجة</SelectItem>
                  <SelectItem value="عالية">🟠 عالية</SelectItem>
                  <SelectItem value="متوسطة">🟡 متوسطة</SelectItem>
                  <SelectItem value="منخفضة">🟢 منخفضة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الحالة</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="نشطة">نشطة</SelectItem>
                  <SelectItem value="متوقفة">متوقفة</SelectItem>
                  <SelectItem value="مسودة">مسودة</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Section 2: Devices from DB + Schedule */}
          <div className="section-title"><span className="section-number">2</span> الأجهزة والجدولة السنوية</div>
          
          {/* Equipment picker from database */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-3">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  className="pr-10" 
                  value={equipmentSearch} 
                  onChange={e => setEquipmentSearch(e.target.value)} 
                  placeholder="بحث في أجهزة الإدارة..." 
                  onFocus={() => setShowEquipmentPicker(true)}
                />
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowEquipmentPicker(!showEquipmentPicker)} className="gap-1.5">
                <Monitor className="h-4 w-4" />
                أجهزة الإدارة ({filteredEquipment.length})
              </Button>
              {filteredEquipment.length > 0 && (
                <Button variant="default" size="sm" onClick={addAllFilteredEquipment} className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  إضافة الكل
                </Button>
              )}
            </div>

            {!form.department && (
              <p className="text-xs text-muted-foreground text-center py-2">يرجى اختيار الإدارة أولاً لعرض الأجهزة المرتبطة</p>
            )}

            {form.department && showEquipmentPicker && (
              <div className="border border-border/50 rounded-lg max-h-48 overflow-y-auto">
                {loadingEquipment ? (
                  <div className="flex items-center justify-center py-6">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <span className="text-sm text-muted-foreground mr-2">جارٍ تحميل الأجهزة...</span>
                  </div>
                ) : filteredEquipment.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {dbEquipment.length === 0 ? "لا توجد أجهزة مسجلة لهذه الإدارة" : "تم إضافة جميع الأجهزة المتاحة"}
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/20">
                        <TableHead className="text-xs w-10"></TableHead>
                        <TableHead className="text-xs">كود الجهاز</TableHead>
                        <TableHead className="text-xs">اسم الجهاز</TableHead>
                        <TableHead className="text-xs">الرقم التسلسلي</TableHead>
                        <TableHead className="text-xs">المستخدم</TableHead>
                        <TableHead className="text-xs">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEquipment.map(eq => (
                        <TableRow key={eq.id} className="cursor-pointer hover:bg-muted/40" onClick={() => addEquipmentFromDB(eq)}>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              <Plus className="h-3.5 w-3.5 text-primary" />
                            </Button>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{eq.equipment_number}</TableCell>
                          <TableCell className="text-sm">{eq.name}{eq.brand ? ` - ${eq.brand}` : ""}{eq.model ? ` ${eq.model}` : ""}</TableCell>
                          <TableCell className="text-xs">{eq.serial_number || "-"}</TableCell>
                          <TableCell className="text-xs">{eq.assignee || "-"}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">{eq.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}
          </div>

          {/* Added devices table with monthly schedule */}
          {devices.length > 0 && (
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_auto] items-center gap-3">
                <p className="text-sm font-medium text-foreground">الأجهزة المضافة للخطة ({devices.length})</p>
                <Button variant="outline" size="sm" onClick={applyFrequencyToAll}>
                  تطبيق الدورية ({form.frequency}) على الكل
                </Button>
              </div>
              <div className="border border-border/50 rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-center w-10">م</TableHead>
                      <TableHead>كود الجهاز</TableHead>
                      <TableHead>اسم الجهاز</TableHead>
                      <TableHead>الرقم التسلسلي</TableHead>
                      {MONTHS.map(m => (
                        <TableHead key={m.num} className="text-center w-9 px-1 text-xs">{m.label}</TableHead>
                      ))}
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {devices.map((device, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="text-center font-mono text-xs">{idx + 1}</TableCell>
                        <TableCell className="font-mono text-xs">{device.deviceCode || "-"}</TableCell>
                        <TableCell className="text-sm font-medium">{device.deviceName}</TableCell>
                        <TableCell className="text-xs">{device.serialNumber || "-"}</TableCell>
                        {MONTHS.map(m => (
                          <TableCell key={m.num} className="text-center px-1">
                            <Checkbox
                              checked={device.months.includes(m.num)}
                              onCheckedChange={() => toggleMonth(idx, m.num)}
                              className="h-4 w-4"
                            />
                          </TableCell>
                        ))}
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeDevice(idx)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Section 3: Assignment */}
          <div className="section-title"><span className="section-number">3</span> التعيين والتنفيذ</div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>المسؤول / الفني</Label>
              <Input value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} placeholder="اسم الفني المسؤول" />
            </div>
            <div>
              <Label>المدة التقديرية (ساعات)</Label>
              <Input type="number" value={form.estimated_duration_hours} onChange={e => setForm(f => ({ ...f, estimated_duration_hours: e.target.value }))} min="0.5" step="0.5" />
            </div>
          </div>

          {/* Section 4: Checklist */}
          <div className="section-title"><span className="section-number">4</span> قائمة الفحص</div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
            {form.checklist.map((c, i) => (
              <div key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-success" />
                <span>{c.item}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setForm(f => ({ ...f, checklist: f.checklist.filter((_, j) => j !== i) }))}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Input value={newCheckItem} onChange={e => setNewCheckItem(e.target.value)} placeholder="بند فحص جديد..." onKeyDown={e => {
                if (e.key === "Enter" && newCheckItem.trim()) {
                  setForm(f => ({ ...f, checklist: [...f.checklist, { item: newCheckItem.trim(), done: false }] }))
                  setNewCheckItem("")
                }
              }} />
              <Button variant="outline" size="icon" onClick={() => {
                if (newCheckItem.trim()) {
                  setForm(f => ({ ...f, checklist: [...f.checklist, { item: newCheckItem.trim(), done: false }] }))
                  setNewCheckItem("")
                }
              }}><Plus className="h-4 w-4" /></Button>
            </div>
          </div>

          <div>
            <Label>ملاحظات</Label>
            <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
        </div>

        {/* Sticky footer */}
        <div className="grid grid-cols-[1fr_auto] gap-3 pt-3 border-t border-border">
          <Button onClick={handleSubmit}>{editPlan ? "حفظ التعديلات" : "إنشاء الخطة"}</Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
