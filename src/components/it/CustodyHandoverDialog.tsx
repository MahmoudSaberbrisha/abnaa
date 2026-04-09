import { useState, useCallback } from "react"
import { toast } from "@/components/ui/sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Loader2, Printer, FileText, User, Monitor, Laptop, Server, Smartphone, HardDrive, Shield, AlertTriangle, Plus, Trash2 } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { buildPrintHTML } from "@/components/PrintFormView"

const deviceTypes = [
  "كمبيوتر مكتبي", "كمبيوتر محمول", "طابعات", "ماسح ضوئي",
  "أجهزة صوت", "أجهزة عرض", "سيرفر", "أخرى"
]

export interface AccessoryItem {
  id: string
  name: string
  serialNumber?: string
  condition: string
  quantity: number
  notes?: string
}

const accessoriesByDeviceType: Record<string, string[]> = {
  "كمبيوتر مكتبي": ["شاشة", "لوحة مفاتيح", "ماوس", "كابل طاقة", "كابل HDMI/VGA", "سماعات", "كاميرا ويب", "UPS"],
  "كمبيوتر محمول": ["شاحن", "حقيبة", "ماوس", "قاعدة تبريد", "محول USB-C", "سماعات", "كابل HDMI", "قفل أمان"],
  "طابعات": ["كابل USB", "كابل طاقة", "خراطيش حبر", "درج ورق إضافي", "وحدة مزدوج"],
  "ماسح ضوئي": ["كابل USB", "كابل طاقة", "وحدة تغذية تلقائية"],
  "أجهزة صوت": ["ميكروفون", "سماعات", "كابل صوت", "حامل", "كابل طاقة"],
  "أجهزة عرض": ["ريموت كنترول", "كابل HDMI", "كابل VGA", "كابل طاقة", "حامل سقف", "حقيبة"],
  "سيرفر": ["كابلات شبكة", "كابل طاقة", "أقراص تخزين", "ذاكرة إضافية", "ريل تثبيت"],
  "أخرى": ["كابل طاقة", "كابل بيانات"],
}

const custodyTerms = [
  "المادة الأولى / يلتزم الموظف بالحفاظ على الجهاز وعدم استعماله بشكل خاطئ أو إهماله.",
  "المادة الثانية / يتحمل الموظف كافة مصاريف الصيانة وإصلاح الأعطال التي قد تلحق بالجهاز بسبب سوء الاستخدام.",
  "المادة الثالثة / يلتزم الموظف بالمحافظة على الجهاز وإعادته في حالة سليمة متى طُلب منه ذلك ويتحمل أي خلل أو نقص يلحق بالجهاز بسبب سوء الاستخدام.",
  "المادة الرابعة / يُعتبر الموظف المسؤول القانوني والإداري عن الجهاز، وإذا أساء استخدام الجهاز أو ثبت استخدامه خارج مهام العمل فيتحمل كافة الإجراءات النظامية.",
  "المادة الخامسة / يلتزم الموظف باستخدام الجهاز وفق ضوابط وشروط القانون في المملكة العربية السعودية والأخلاق العامة وأي مخالفة لذلك يتحمل الموظف كافة المسؤوليات والإجراءات المترتبة على ذلك.",
]

export interface CustodyFormData {
  custodyType: string
  deviceType: string
  serialNumber: string
  deviceName: string
  brand: string
  model: string
  accessories: AccessoryItem[]
  specs: string
  condition: string
  value: string
  addDate: string
  recipientName: string
  recipientId: string
  recipientTitle: string
  recipientDepartment: string
  recipientSection: string
  recipientLocation: string
  receiveDate: string
  expectedReturnDate: string
  notes: string
}

const emptyForm: CustodyFormData = {
  custodyType: "مستديمة",
  deviceType: "كمبيوتر محمول",
  serialNumber: "",
  deviceName: "",
  brand: "",
  model: "",
  accessories: [],
  specs: "",
  condition: "جديد",
  value: "",
  addDate: new Date().toISOString().split("T")[0],
  recipientName: "",
  recipientId: "",
  recipientTitle: "",
  recipientDepartment: "",
  recipientSection: "",
  recipientLocation: "",
  receiveDate: new Date().toISOString().split("T")[0],
  expectedReturnDate: "",
  notes: "",
}

interface CustodyHandoverDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  requestNumber?: string
  requestTitle?: string
  category?: string
  requester?: string
  department?: string
  onSubmit: (data: CustodyFormData) => Promise<void>
  isPending?: boolean
}

export function CustodyHandoverDialog({
  open, onOpenChange, requestNumber, requestTitle, category, requester, department,
  onSubmit, isPending
}: CustodyHandoverDialogProps) {
  const [tab, setTab] = useState("device")
  const [form, setForm] = useState<CustodyFormData>(() => ({
    ...emptyForm,
    deviceType: category || emptyForm.deviceType,
    recipientName: requester || "",
    recipientDepartment: department || "",
  }))
  const [accName, setAccName] = useState("")
  const [accSerial, setAccSerial] = useState("")
  const [accCondition, setAccCondition] = useState("جديد")
  const [accQty, setAccQty] = useState(1)
  const [accNotes, setAccNotes] = useState("")
  const [customAccessories, setCustomAccessories] = useState<string[]>([])

  const availableAccessories = [...(accessoriesByDeviceType[form.deviceType] || accessoriesByDeviceType["أخرى"]), ...customAccessories]

  const addAccessory = () => {
    if (!accName.trim()) return
    const item: AccessoryItem = {
      id: crypto.randomUUID(),
      name: accName,
      serialNumber: accSerial || undefined,
      condition: accCondition,
      quantity: accQty,
      notes: accNotes || undefined,
    }
    setForm({ ...form, accessories: [...form.accessories, item] })
    setAccName("")
    setAccSerial("")
    setAccCondition("جديد")
    setAccQty(1)
    setAccNotes("")
  }

  const removeAccessory = (id: string) => {
    setForm({ ...form, accessories: form.accessories.filter(a => a.id !== id) })
  }

  const resetForm = () => {
    setForm({
      ...emptyForm,
      deviceType: category || emptyForm.deviceType,
      recipientName: requester || "",
      recipientDepartment: department || "",
    })
    setTab("device")
  }

  const handleSubmit = async () => {
    if (!form.deviceName.trim()) return
    if (!form.recipientName.trim()) return
    if (form.custodyType === "مؤقتة" && !form.expectedReturnDate) {
      toast.error("يجب تحديد تاريخ التسليم المتوقع للعهدة المؤقتة")
      return
    }
    await onSubmit(form)
    resetForm()
  }

  const handlePrint = useCallback(() => {
    const custodyNumber = `CUS-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}`
    const html = generatePrintHTML(form, custodyNumber, requestNumber)
    const win = window.open("", "_blank", "width=900,height=900")
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 600)
  }, [form, requestNumber])

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) resetForm(); onOpenChange(v) }}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
        <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-emerald-500/10 via-primary/5 to-transparent border-b shrink-0">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600" />
            نموذج عهدة جهاز إلكتروني
          </DialogTitle>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {requestNumber && <Badge variant="outline" className="text-[10px] font-mono">{requestNumber}</Badge>}
            {requestTitle && <span className="text-xs text-muted-foreground">{requestTitle}</span>}
          </div>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col min-h-0" dir="rtl">
          <div className="px-5 pt-3 shrink-0">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="device" className="text-xs">بيانات الجهاز</TabsTrigger>
              <TabsTrigger value="recipient" className="text-xs">بيانات المستلم</TabsTrigger>
              <TabsTrigger value="terms" className="text-xs">اتفاقية الاستخدام</TabsTrigger>
              <TabsTrigger value="preview" className="text-xs">معاينة</TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="px-5 py-4 space-y-4">

              {/* Tab 1: Device Info */}
              <TabsContent value="device" className="mt-0 space-y-4">
                <div className="form-section-header primary">1. نوع العهدة</div>
                <div className="grid grid-cols-2 gap-3">
                  {["مستديمة", "مؤقتة"].map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm({ ...form, custodyType: type, expectedReturnDate: type === "مستديمة" ? "" : form.expectedReturnDate })}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border-2 transition-all",
                        form.custodyType === type
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/40"
                      )}
                    >
                      <div className={cn("w-4 h-4 rounded-full border-2", form.custodyType === type ? "border-primary bg-primary" : "border-muted-foreground/30")} />
                      <span className="text-sm font-bold">عهدة {type}</span>
                    </button>
                  ))}
                </div>
                {form.custodyType === "مؤقتة" && (
                  <div className="p-3 bg-warning/5 border border-warning/20 rounded-lg space-y-3">
                    <p className="text-xs font-bold text-warning flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" /> العهدة المؤقتة تتطلب تحديد تاريخ التسليم المتوقع
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-bold">تاريخ الاستلام</Label>
                        <Input type="date" className="mt-1" value={form.receiveDate} onChange={e => setForm({ ...form, receiveDate: e.target.value })} />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">تاريخ التسليم المتوقع *</Label>
                        <Input type="date" className="mt-1" value={form.expectedReturnDate} onChange={e => setForm({ ...form, expectedReturnDate: e.target.value })} min={form.receiveDate} />
                      </div>
                    </div>
                    {form.receiveDate && form.expectedReturnDate && (
                      <p className="text-[11px] text-muted-foreground">
                        مدة العهدة: <strong className="text-foreground">{Math.ceil((new Date(form.expectedReturnDate).getTime() - new Date(form.receiveDate).getTime()) / (1000 * 60 * 60 * 24))} يوم</strong>
                      </p>
                    )}
                  </div>
                )}

                <div className="form-section-header secondary">2. بيانات الجهاز</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">نوع الجهاز</Label>
                    <Select value={form.deviceType} onValueChange={v => setForm({ ...form, deviceType: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{deviceTypes.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-bold">مسمى الجهاز *</Label>
                    <Input className="mt-1" value={form.deviceName} onChange={e => setForm({ ...form, deviceName: e.target.value })} placeholder="مثال: لابتوب Dell Latitude" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs font-bold">الرقم التسلسلي</Label>
                    <Input className="mt-1" dir="ltr" value={form.serialNumber} onChange={e => setForm({ ...form, serialNumber: e.target.value })} placeholder="SN-XXXXX" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">الماركة</Label>
                    <Input className="mt-1" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} placeholder="Dell, HP, Lenovo..." />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">الموديل</Label>
                    <Input className="mt-1" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} placeholder="Latitude 5540" />
                  </div>
                </div>
                <div>
                  <Label className="text-xs font-bold">مواصفات الجهاز</Label>
                  <Input className="mt-1" value={form.specs} onChange={e => setForm({ ...form, specs: e.target.value })} placeholder="i7, 16GB, 512SSD..." />
                </div>

                <div className="form-section-header secondary">3. ملحقات الجهاز</div>
                <div className="border border-border rounded-lg p-3 space-y-3 bg-muted/10">
                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div className="col-span-2">
                      <Label className="text-[10px] font-bold">الملحق</Label>
                      <div className="flex gap-1.5 mt-1">
                        <Select value={accName} onValueChange={setAccName}>
                          <SelectTrigger className="h-8 text-xs flex-1"><SelectValue placeholder="اختر ملحق" /></SelectTrigger>
                          <SelectContent>
                            {availableAccessories.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0">
                              <Plus className="h-3 w-3" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-xs" dir="rtl">
                            <DialogHeader><DialogTitle className="text-sm">إضافة ملحق جديد</DialogTitle></DialogHeader>
                            <Input
                              placeholder="اسم الملحق الجديد..."
                              onKeyDown={e => {
                                if (e.key === "Enter") {
                                  const val = (e.target as HTMLInputElement).value.trim()
                                  if (val && !availableAccessories.includes(val)) {
                                    setCustomAccessories(prev => [...prev, val])
                                    setAccName(val)
                                  }
                                  ;(e.target as HTMLInputElement).value = ""
                                }
                              }}
                            />
                            <p className="text-[10px] text-muted-foreground">اضغط Enter للإضافة</p>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                    <div>
                      <Label className="text-[10px] font-bold">الحالة</Label>
                      <Select value={accCondition} onValueChange={setAccCondition}>
                        <SelectTrigger className="h-8 text-xs mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="جديد">جديد</SelectItem>
                          <SelectItem value="مستخدم">مستخدم</SelectItem>
                          <SelectItem value="تالف">تالف</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-[10px] font-bold">الكمية</Label>
                      <Input type="number" min={1} className="h-8 text-xs mt-1" value={accQty} onChange={e => setAccQty(Number(e.target.value) || 1)} />
                    </div>
                    <Button type="button" size="sm" className="h-8 gap-1 text-xs" onClick={addAccessory} disabled={!accName.trim()}>
                      <Plus className="h-3 w-3" /> إضافة
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[10px] font-bold">رقم تسلسلي (اختياري)</Label>
                      <Input className="h-8 text-xs mt-1" dir="ltr" value={accSerial} onChange={e => setAccSerial(e.target.value)} placeholder="SN-XXX" />
                    </div>
                    <div>
                      <Label className="text-[10px] font-bold">ملاحظات (اختياري)</Label>
                      <Input className="h-8 text-xs mt-1" value={accNotes} onChange={e => setAccNotes(e.target.value)} placeholder="ملاحظات..." />
                    </div>
                  </div>

                  {form.accessories.length > 0 && (
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/40">
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2">الملحق</TableHead>
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2">الرقم التسلسلي</TableHead>
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2">الحالة</TableHead>
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2">الكمية</TableHead>
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2">ملاحظات</TableHead>
                            <TableHead className="text-right text-[10px] font-bold h-7 px-2 w-8"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {form.accessories.map(acc => (
                            <TableRow key={acc.id}>
                              <TableCell className="text-xs px-2 py-1 font-medium">{acc.name}</TableCell>
                              <TableCell className="text-xs px-2 py-1 font-mono" dir="ltr">{acc.serialNumber || "—"}</TableCell>
                              <TableCell className="text-xs px-2 py-1">
                                <Badge variant="outline" className="text-[9px]">{acc.condition}</Badge>
                              </TableCell>
                              <TableCell className="text-xs px-2 py-1 text-center">{acc.quantity}</TableCell>
                              <TableCell className="text-xs px-2 py-1 text-muted-foreground">{acc.notes || "—"}</TableCell>
                              <TableCell className="px-2 py-1">
                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeAccessory(acc.id)}>
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                  {form.accessories.length === 0 && (
                    <p className="text-center text-xs text-muted-foreground py-3">لم تتم إضافة ملحقات بعد</p>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs font-bold">حالة الجهاز</Label>
                    <Select value={form.condition} onValueChange={v => setForm({ ...form, condition: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="جديد">جديد</SelectItem>
                        <SelectItem value="مستخدم - جيد">مستخدم - جيد</SelectItem>
                        <SelectItem value="مستخدم - مقبول">مستخدم - مقبول</SelectItem>
                        <SelectItem value="مجدد">مُجدّد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-bold">القيمة (ر.س)</Label>
                    <Input type="number" className="mt-1" dir="ltr" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder="0.00" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">تاريخ الإضافة</Label>
                    <Input type="date" className="mt-1" value={form.addDate} onChange={e => setForm({ ...form, addDate: e.target.value })} />
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Recipient Info */}
              <TabsContent value="recipient" className="mt-0 space-y-4">
                <div className="form-section-header primary">بيانات المستلم</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">الاسم *</Label>
                    <Input className="mt-1" value={form.recipientName} onChange={e => setForm({ ...form, recipientName: e.target.value })} placeholder="اسم الموظف" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">الرقم الوظيفي</Label>
                    <Input className="mt-1" dir="ltr" value={form.recipientId} onChange={e => setForm({ ...form, recipientId: e.target.value })} placeholder="EMP-XXX" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">المسمى الوظيفي</Label>
                    <Input className="mt-1" value={form.recipientTitle} onChange={e => setForm({ ...form, recipientTitle: e.target.value })} placeholder="المسمى الوظيفي" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">الإدارة</Label>
                    <Input className="mt-1" value={form.recipientDepartment} onChange={e => setForm({ ...form, recipientDepartment: e.target.value })} placeholder="الإدارة" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">القسم</Label>
                    <Input className="mt-1" value={form.recipientSection} onChange={e => setForm({ ...form, recipientSection: e.target.value })} placeholder="القسم" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">الموقع</Label>
                    <Input className="mt-1" value={form.recipientLocation} onChange={e => setForm({ ...form, recipientLocation: e.target.value })} placeholder="المبنى / الطابق" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <Label className="text-xs font-bold">تاريخ الاستلام</Label>
                    <Input type="date" className="mt-1" value={form.receiveDate} onChange={e => setForm({ ...form, receiveDate: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label className="text-xs font-bold">ملاحظات</Label>
                  <Textarea className="mt-1" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات إضافية..." />
                </div>
              </TabsContent>

              {/* Tab 3: Terms */}
              <TabsContent value="terms" className="mt-0 space-y-4">
                <div className="form-section-header primary">اتفاقية الاستخدام</div>
                <div className="bg-muted/20 border border-border rounded-lg p-4 space-y-3">
                  <p className="text-sm font-bold text-foreground">
                    أقر أنا الموقع أدناه، بأنني استلمت الجهاز الموضحة بياناته أعلاه، وأوافق على اتفاقية الاستخدام التالية:
                  </p>
                  {custodyTerms.map((term, i) => (
                    <p key={i} className="text-xs text-muted-foreground leading-relaxed pr-2 border-r-2 border-primary/20">
                      {term}
                    </p>
                  ))}
                  <div className="mt-3 p-3 bg-info/5 border border-info/20 rounded-lg">
                    <p className="text-xs text-info font-bold">
                      ✦ أقر بالاطلاع على لائحة استخدام موارد تقنية المعلومات واستخدام الانترنت
                    </p>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 4: Preview */}
              <TabsContent value="preview" className="mt-0 space-y-4">
                <div className="form-section-header primary">معاينة النموذج</div>
                <div className="border border-border rounded-lg p-4 space-y-3 bg-card">
                  <div className="text-center border-b pb-3">
                    <h3 className="text-base font-bold">عهدة جهاز إلكتروني</h3>
                    <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>نوع العهدة: <strong className="text-foreground">عهدة {form.custodyType}</strong></span>
                      {requestNumber && <span>رقم الطلب: <strong className="text-foreground">{requestNumber}</strong></span>}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-muted-foreground mb-2">بيانات الجهاز</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <PreviewCell label="نوع الجهاز" value={form.deviceType} />
                      <PreviewCell label="مسمى الجهاز" value={form.deviceName} />
                      <PreviewCell label="الرقم التسلسلي" value={form.serialNumber} />
                      <PreviewCell label="الماركة" value={form.brand} />
                      <PreviewCell label="الموديل" value={form.model} />
                      <PreviewCell label="عدد الملحقات" value={form.accessories.length > 0 ? `${form.accessories.length} ملحق` : "لا يوجد"} />
                      <PreviewCell label="المواصفات" value={form.specs} />
                      <PreviewCell label="الحالة" value={form.condition} />
                      <PreviewCell label="القيمة" value={form.value ? `${Number(form.value).toLocaleString()} ر.س` : ""} />
                      <PreviewCell label="تاريخ الإضافة" value={form.addDate} />
                    </div>
                    </div>
                    {form.accessories.length > 0 && (
                      <div className="mt-3">
                        <h4 className="text-xs font-bold text-muted-foreground mb-2">الملحقات ({form.accessories.length})</h4>
                        <div className="border rounded overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/30">
                                <TableHead className="text-right text-[9px] h-6 px-2">الملحق</TableHead>
                                <TableHead className="text-right text-[9px] h-6 px-2">الحالة</TableHead>
                                <TableHead className="text-right text-[9px] h-6 px-2">الكمية</TableHead>
                                <TableHead className="text-right text-[9px] h-6 px-2">ر.ت</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {form.accessories.map(a => (
                                <TableRow key={a.id}>
                                  <TableCell className="text-[10px] px-2 py-0.5">{a.name}</TableCell>
                                  <TableCell className="text-[10px] px-2 py-0.5">{a.condition}</TableCell>
                                  <TableCell className="text-[10px] px-2 py-0.5 text-center">{a.quantity}</TableCell>
                                  <TableCell className="text-[10px] px-2 py-0.5 font-mono" dir="ltr">{a.serialNumber || "—"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}

                  <div>
                    <h4 className="text-xs font-bold text-muted-foreground mb-2">بيانات المستلم</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <PreviewCell label="الاسم" value={form.recipientName} />
                      <PreviewCell label="الرقم الوظيفي" value={form.recipientId} />
                      <PreviewCell label="المسمى الوظيفي" value={form.recipientTitle} />
                      <PreviewCell label="الإدارة" value={form.recipientDepartment} />
                      <PreviewCell label="القسم" value={form.recipientSection} />
                      <PreviewCell label="الموقع" value={form.recipientLocation} />
                      <PreviewCell label="تاريخ الاستلام" value={form.receiveDate} />
                      {form.custodyType === "مؤقتة" && <PreviewCell label="تاريخ التسليم المتوقع" value={form.expectedReturnDate} />}
                      {form.custodyType === "مؤقتة" && form.receiveDate && form.expectedReturnDate && (
                        <PreviewCell label="مدة العهدة" value={`${Math.ceil((new Date(form.expectedReturnDate).getTime() - new Date(form.receiveDate).getTime()) / (1000 * 60 * 60 * 24))} يوم`} />
                      )}
                    </div>
                  </div>

                  {form.notes && (
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</h4>
                      <p className="text-xs bg-muted/30 rounded p-2">{form.notes}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-4 pt-4 border-t mt-4">
                    <div className="text-center">
                      <div className="border-b border-dashed border-muted-foreground/30 pb-8 mb-1" />
                      <p className="text-[10px] text-muted-foreground">مستلم العهدة</p>
                    </div>
                    <div className="text-center">
                      <div className="border-b border-dashed border-muted-foreground/30 pb-8 mb-1" />
                      <p className="text-[10px] text-muted-foreground">المُسلّم منه</p>
                    </div>
                    <div className="text-center">
                      <div className="border-b border-dashed border-muted-foreground/30 pb-8 mb-1" />
                      <p className="text-[10px] text-muted-foreground">اعتماد رئيس وحدة التقنية</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </div>
        </Tabs>

        <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between shrink-0">
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button variant="outline" className="gap-1.5 text-xs" onClick={handlePrint}>
              <Printer className="h-3.5 w-3.5" /> طباعة النموذج
            </Button>
          </div>
          <Button onClick={handleSubmit} disabled={isPending} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            تأكيد التسليم وبدء التنفيذ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PreviewCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/20 rounded p-1.5">
      <span className="text-[10px] text-muted-foreground">{label}: </span>
      <span className="text-xs font-medium">{value || "—"}</span>
    </div>
  )
}

function generatePrintHTML(form: CustodyFormData, custodyNumber: string, requestNumber?: string): string {
  const checkBox = (checked: boolean) => checked ? "☑" : "☐"
  const today = new Date().toLocaleDateString("ar-SA")

  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
<title>عهدة جهاز إلكتروني - ${custodyNumber}</title>
<style>
  @page { size: A4; margin: 20mm; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; font-size: 12px; color: #222; padding: 20px; direction: rtl; }
  .header { text-align: center; border-bottom: 3px solid #2d6a4f; padding-bottom: 15px; margin-bottom: 20px; }
  .header h1 { font-size: 20px; color: #2d6a4f; margin-bottom: 8px; }
  .header .meta { display: flex; justify-content: space-between; font-size: 11px; color: #555; margin-top: 10px; }
  .section { margin-bottom: 15px; }
  .section-title { background: #f0f7f4; border-right: 4px solid #2d6a4f; padding: 6px 12px; font-size: 13px; font-weight: bold; color: #2d6a4f; margin-bottom: 10px; }
  .custody-type { display: flex; gap: 30px; padding: 8px 0; font-size: 13px; }
  .device-types { display: flex; flex-wrap: wrap; gap: 15px; padding: 8px 0; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; }
  table td, table th { padding: 6px 10px; border: 1px solid #ddd; font-size: 11px; }
  table th { background: #f8f9fa; font-weight: bold; text-align: right; width: 25%; color: #333; }
  .terms { background: #fafafa; border: 1px solid #eee; border-radius: 6px; padding: 12px; margin-top: 10px; }
  .terms p { margin-bottom: 6px; font-size: 11px; line-height: 1.8; }
  .terms .agreement { background: #e8f5e9; padding: 8px; border-radius: 4px; margin-top: 8px; font-weight: bold; font-size: 11px; }
  .signatures { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 15px; }
  .sig-block { text-align: center; width: 30%; }
  .sig-line { border-bottom: 1px dashed #999; height: 50px; margin-bottom: 5px; }
  .sig-label { font-size: 10px; color: #666; }
  .footer { text-align: center; margin-top: 25px; padding-top: 10px; border-top: 1px solid #ddd; font-size: 9px; color: #999; }
  .note-box { background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin-top: 10px; font-size: 11px; }
</style></head><body>
<div class="header">
  <h1>عهدة جهاز إلكتروني</h1>
  <div class="meta">
    <span>الرقم: ${custodyNumber}</span>
    <span>نوع العهدة: ${checkBox(form.custodyType === "مستديمة")} عهدة مستديمة &nbsp; ${checkBox(form.custodyType === "مؤقتة")} عهدة مؤقتة</span>
    <span>التاريخ: ${today}</span>
  </div>
</div>

<div class="section">
  <div class="section-title">بيانات الجهاز</div>
  <div class="device-types">
    ${deviceTypes.map(t => `${checkBox(form.deviceType === t)} ${t}`).join("&nbsp;&nbsp;&nbsp;")}
  </div>
  <table>
    <tr><th>مسمى الجهاز</th><td>${form.deviceName}</td><th>الرقم التسلسلي</th><td style="direction:ltr;text-align:left">${form.serialNumber}</td></tr>
    <tr><th>الماركة</th><td>${form.brand}</td><th>الموديل</th><td>${form.model}</td></tr>
    <tr><th>ملحقات الجهاز</th><td colspan="3">${form.accessories.length > 0 ? form.accessories.map(a => `${a.name} (${a.condition}×${a.quantity})`).join("، ") : "لا يوجد"}</td></tr>
${form.accessories.length > 0 ? `
  </table>
  <table style="margin-top:8px">
    <tr><th style="background:#f0f7f4;text-align:center">الملحق</th><th style="background:#f0f7f4;text-align:center">الحالة</th><th style="background:#f0f7f4;text-align:center">الكمية</th><th style="background:#f0f7f4;text-align:center">الرقم التسلسلي</th><th style="background:#f0f7f4;text-align:center">ملاحظات</th></tr>
    ${form.accessories.map(a => `<tr><td>${a.name}</td><td style="text-align:center">${a.condition}</td><td style="text-align:center">${a.quantity}</td><td style="direction:ltr;text-align:center">${a.serialNumber || "—"}</td><td>${a.notes || "—"}</td></tr>`).join("")}
  </table>
  <table>` : ""}
    <tr><th>مواصفات الجهاز</th><td colspan="3">${form.specs}</td></tr>
    <tr><th>حالة الجهاز</th><td>${form.condition}</td><th>القيمة</th><td>${form.value ? Number(form.value).toLocaleString() + " ر.س" : "—"}</td></tr>
    <tr><th>تاريخ الإضافة</th><td colspan="3">${form.addDate}</td></tr>
  </table>
</div>

<div class="section">
  <div class="terms">
    <p><strong>أقر أنا الموقع أدناه، بأنني استلمت الجهاز الموضحة بياناته أعلاه، وأوافق على اتفاقية الاستخدام التالية:</strong></p>
    ${custodyTerms.map(t => `<p>${t}</p>`).join("")}
    <div class="agreement">✦ أقر بالاطلاع على لائحة استخدام موارد تقنية المعلومات واستخدام الانترنت</div>
  </div>
</div>

<div class="section">
  <div class="section-title">* بيانات المستلم</div>
  <table>
    <tr><th>الاسم</th><td>${form.recipientName}</td><th>الرقم الوظيفي</th><td>${form.recipientId}</td></tr>
    <tr><th>المسمى الوظيفي</th><td>${form.recipientTitle}</td><th>الإدارة</th><td>${form.recipientDepartment}</td></tr>
    <tr><th>القسم</th><td>${form.recipientSection}</td><th>الموقع</th><td>${form.recipientLocation}</td></tr>
    <tr><th>تاريخ الاستلام</th><td>${form.receiveDate}</td><th>تاريخ التسليم المتوقع</th><td>${form.custodyType === "مؤقتة" ? form.expectedReturnDate || "—" : "عهدة مستديمة"}</td></tr>
  </table>
</div>

${form.notes ? `<div class="section"><div class="section-title">* ملاحظات</div><p style="padding:8px">${form.notes}</p></div>` : ""}

<div class="section">
  <div class="section-title">* التوقيع بالاستلام والتسليم</div>
  <div class="signatures">
    <div class="sig-block"><div class="sig-line"></div><div class="sig-label">مستلم العهدة</div></div>
    <div class="sig-block"><div class="sig-line"></div><div class="sig-label">المُسلّم منه</div></div>
    <div class="sig-block"><div class="sig-line"></div><div class="sig-label">اعتماد رئيس وحدة التقنية والدعم الفني</div></div>
  </div>
</div>

${requestNumber ? `<div class="note-box">يتم عمل إجراءات العمليات التابعة للعهد ومنها نقل عهدة واستلام عهدة من موظف لأي سبب &nbsp;|&nbsp; مرجع الطلب: ${requestNumber}</div>` : ""}

<div class="footer">
  رقم الإصدار: 1/. &nbsp;&nbsp; تاريخ الإصدار: ${today} &nbsp;&nbsp; تقنية — ن — 1 — 4 —
</div>
</body></html>`
}
