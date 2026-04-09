import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Building, FileText, Shield, Upload, CheckCircle2, MapPin } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { Facility, FacilityDocument, FacilityContact, FacilityRoom, FacilityLocation } from "@/utils/facilitiesHelpers"
import { LocationPicker } from "./LocationPicker"

const facilityTypes = ["إداري", "تعليمي", "مستودع", "فعاليات", "سكني", "تجاري", "صناعي"] as const
const conditionOptions = ["ممتاز", "جيد", "مقبول", "يحتاج صيانة", "سيء"] as const
const docTypes = ["رخصة", "عقد إيجار", "تأمين", "شهادة سلامة", "مخطط", "أخرى"] as const
const roomTypes = ["مكتب", "قاعة", "مستودع", "مطبخ", "دورة مياه", "ممر", "غرفة فنية", "أخرى"] as const

const allSystems = [
  "تكييف مركزي", "تكييف سبليت", "تكييف صحراوي",
  "إنذار حريق", "نظام إطفاء تلقائي",
  "كاميرات مراقبة", "نظام تحكم دخول",
  "مصاعد", "سلالم كهربائية",
  "مولد احتياطي", "UPS",
  "BMS", "نظام صوت", "نظام عرض",
  "إضاءة مسرح", "شبكة ألياف ضوئية",
  "نظام رفوف آلي", "نظام تتبع GPS",
]

interface AddFacilityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (facility: Facility) => void
  facilityCount: number
}

export function AddFacilityDialog({ open, onOpenChange, onAdd, facilityCount }: AddFacilityDialogProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [selectedSystems, setSelectedSystems] = useState<string[]>([])
  const [customSystem, setCustomSystem] = useState("")
  const [documents, setDocuments] = useState<FacilityDocument[]>([])
  const [contacts, setContacts] = useState<FacilityContact[]>([])
  const [rooms, setRooms] = useState<FacilityRoom[]>([])
  const [facilityLocation, setFacilityLocation] = useState<FacilityLocation>({
    region: "", city: "", neighborhood: "", street: "",
  })
  // Document form
  const [docName, setDocName] = useState("")
  const [docType, setDocType] = useState<string>("رخصة")
  const [docIssue, setDocIssue] = useState("")
  const [docExpiry, setDocExpiry] = useState("")

  // Contact form
  const [contactName, setContactName] = useState("")
  const [contactRole, setContactRole] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [contactEmail, setContactEmail] = useState("")

  // Room form
  const [roomName, setRoomName] = useState("")
  const [roomFloor, setRoomFloor] = useState("0")
  const [roomType, setRoomType] = useState<string>("مكتب")
  const [roomArea, setRoomArea] = useState("")
  const [roomCapacity, setRoomCapacity] = useState("")

  const toggleSystem = (sys: string) => {
    setSelectedSystems(prev => prev.includes(sys) ? prev.filter(s => s !== sys) : [...prev, sys])
  }

  const addCustomSystem = () => {
    const trimmed = customSystem.trim()
    if (!trimmed) return
    if (trimmed.length > 50) { toast.error("اسم النظام طويل جداً"); return }
    if (selectedSystems.includes(trimmed) || allSystems.includes(trimmed)) { toast.error("النظام موجود بالفعل"); return }
    setSelectedSystems(prev => [...prev, trimmed])
    setCustomSystem("")
  }

  const addDocument = () => {
    if (!docName.trim() || !docIssue || !docExpiry) { toast.error("يرجى تعبئة جميع حقول الوثيقة"); return }
    const status = new Date(docExpiry) < new Date() ? "منتهي" : "ساري"
    setDocuments(prev => [...prev, {
      name: docName.trim(),
      type: docType as FacilityDocument["type"],
      issueDate: docIssue,
      expiryDate: docExpiry,
      status,
    }])
    setDocName(""); setDocIssue(""); setDocExpiry("")
    toast.success("تمت إضافة الوثيقة")
  }

  const addContact = () => {
    if (!contactName.trim() || !contactRole.trim() || !contactPhone.trim()) { toast.error("يرجى تعبئة الاسم والدور والهاتف"); return }
    setContacts(prev => [...prev, {
      name: contactName.trim(),
      role: contactRole.trim(),
      phone: contactPhone.trim(),
      email: contactEmail.trim(),
    }])
    setContactName(""); setContactRole(""); setContactPhone(""); setContactEmail("")
    toast.success("تمت إضافة جهة الاتصال")
  }

  const addRoom = () => {
    if (!roomName.trim() || !roomArea) { toast.error("يرجى تعبئة اسم الغرفة والمساحة"); return }
    setRooms(prev => [...prev, {
      name: roomName.trim(),
      floor: Number(roomFloor),
      type: roomType as FacilityRoom["type"],
      area: Number(roomArea),
      capacity: roomCapacity ? Number(roomCapacity) : undefined,
    }])
    setRoomName(""); setRoomArea(""); setRoomCapacity("")
    toast.success("تمت إضافة الغرفة")
  }

  const resetAll = () => {
    setActiveTab("basic")
    setSelectedSystems([])
    setCustomSystem("")
    setDocuments([])
    setContacts([])
    setRooms([])
    setFacilityLocation({ region: "", city: "", neighborhood: "", street: "" })
    setDocName(""); setDocIssue(""); setDocExpiry("")
    setContactName(""); setContactRole(""); setContactPhone(""); setContactEmail("")
    setRoomName(""); setRoomArea(""); setRoomCapacity("")
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const name = (fd.get("name") as string)?.trim()
    if (!name) { toast.error("يرجى إدخال اسم المرفق"); setActiveTab("basic"); return }
    if (!facilityLocation.region || !facilityLocation.city || !facilityLocation.neighborhood) {
      toast.error("يرجى تعبئة بيانات الموقع (المنطقة والمدينة والحي)"); setActiveTab("location"); return
    }

    const locationStr = `${facilityLocation.city} - ${facilityLocation.neighborhood}`
    const addressStr = [facilityLocation.street, facilityLocation.neighborhood, facilityLocation.city, facilityLocation.postalCode].filter(Boolean).join("، ")

    const newFacility: Facility = {
      id: `FAC-${String(facilityCount + 1).padStart(3, "0")}`,
      name,
      type: fd.get("type") as Facility["type"],
      location: locationStr,
      address: addressStr,
      facilityLocation: { ...facilityLocation },
      gpsCoords: facilityLocation.lat && facilityLocation.lng ? `${facilityLocation.lat}, ${facilityLocation.lng}` : undefined,
      area: Number(fd.get("area")) || 0,
      builtUpArea: Number(fd.get("builtUpArea")) || 0,
      landArea: Number(fd.get("landArea")) || 0,
      floors: Number(fd.get("floors")) || 1,
      status: "تشغيلي",
      condition: fd.get("condition") as Facility["condition"],
      constructionYear: Number(fd.get("constructionYear")) || new Date().getFullYear(),
      manager: (fd.get("manager") as string)?.trim() || "",
      contacts,
      systems: [...selectedSystems],
      rooms,
      documents,
      lastInspection: "",
      nextInspection: "",
      occupancyRate: 0,
      monthlyOperatingCost: Number(fd.get("monthlyOperatingCost")) || 0,
      notes: (fd.get("notes") as string)?.trim() || "",
    }

    onAdd(newFacility)
    resetAll()
    onOpenChange(false)
    toast.success("تم إضافة المرفق بنجاح", { description: newFacility.id })
  }

  const tabBadge = (count: number) => count > 0 ? (
    <Badge variant="secondary" className="mr-1 text-[10px] px-1.5 py-0 min-w-[18px] h-[18px]">{count}</Badge>
  ) : null

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetAll(); onOpenChange(v) }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Building className="h-5 w-5 text-primary" />
            إضافة مرفق جديد
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
            <TabsList className="w-full justify-start gap-1 bg-muted/50 p-1 rounded-xl mb-4 flex-wrap">
              <TabsTrigger value="basic" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                البيانات الأساسية
              </TabsTrigger>
              <TabsTrigger value="location" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                <MapPin className="h-3 w-3 ml-1" /> الموقع
              </TabsTrigger>
              <TabsTrigger value="systems" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                الأنظمة {tabBadge(selectedSystems.length)}
              </TabsTrigger>
              <TabsTrigger value="rooms" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                الغرف {tabBadge(rooms.length)}
              </TabsTrigger>
              <TabsTrigger value="docs" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                الوثائق والتراخيص {tabBadge(documents.length)}
              </TabsTrigger>
              <TabsTrigger value="contacts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                جهات الاتصال {tabBadge(contacts.length)}
              </TabsTrigger>
            </TabsList>

            {/* Basic Info Tab */}
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>اسم المرفق <span className="text-destructive">*</span></Label>
                  <Input name="name" required placeholder="مثال: المبنى الإداري" maxLength={100} />
                </div>
                <div className="space-y-2">
                  <Label>نوع المرفق <span className="text-destructive">*</span></Label>
                  <Select name="type" defaultValue="إداري">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {facilityTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>المساحة الإجمالية (م²) <span className="text-destructive">*</span></Label>
                  <Input name="area" type="number" required placeholder="0" min={0} />
                </div>
                <div className="space-y-2">
                  <Label>المساحة المبنية (م²)</Label>
                  <Input name="builtUpArea" type="number" placeholder="0" min={0} />
                </div>
                <div className="space-y-2">
                  <Label>مساحة الأرض (م²)</Label>
                  <Input name="landArea" type="number" placeholder="0" min={0} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>عدد الطوابق <span className="text-destructive">*</span></Label>
                  <Input name="floors" type="number" required placeholder="1" min={1} />
                </div>
                <div className="space-y-2">
                  <Label>سنة البناء</Label>
                  <Input name="constructionYear" type="number" placeholder="2020" min={1900} max={2100} />
                </div>
                <div className="space-y-2">
                  <Label>حالة المبنى</Label>
                  <Select name="condition" defaultValue="جيد">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {conditionOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>مدير المرفق <span className="text-destructive">*</span></Label>
                  <Input name="manager" required placeholder="الاسم الكامل" maxLength={100} />
                </div>
                <div className="space-y-2">
                  <Label>التكلفة التشغيلية الشهرية (ريال)</Label>
                  <Input name="monthlyOperatingCost" type="number" placeholder="0" min={0} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <Textarea name="notes" placeholder="ملاحظات إضافية عن المرفق..." maxLength={500} />
              </div>
            </TabsContent>

            {/* Location Tab */}
            <TabsContent value="location" className="space-y-4">
              <LocationPicker value={facilityLocation} onChange={setFacilityLocation} />
            </TabsContent>

            {/* Systems Tab */}
            <TabsContent value="systems" className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 border rounded-lg max-h-[220px] overflow-y-auto">
                {allSystems.map(sys => (
                  <label key={sys} className="flex items-center gap-2 cursor-pointer text-sm hover:bg-muted/50 px-2 py-1.5 rounded-md transition-colors">
                    <Checkbox checked={selectedSystems.includes(sys)} onCheckedChange={() => toggleSystem(sys)} />
                    {sys}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={customSystem}
                  onChange={e => setCustomSystem(e.target.value)}
                  placeholder="أضف نظام مخصص..."
                  maxLength={50}
                  className="flex-1"
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomSystem() } }}
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustomSystem} disabled={!customSystem.trim()}>
                  <Plus className="h-4 w-4 ml-1" /> إضافة
                </Button>
              </div>
              {selectedSystems.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">الأنظمة المختارة ({selectedSystems.length}):</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedSystems.map(s => (
                      <Badge key={s} variant="secondary" className="text-xs cursor-pointer hover:bg-destructive/20" onClick={() => toggleSystem(s)}>
                        {s} ✕
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Rooms Tab */}
            <TabsContent value="rooms" className="space-y-4">
              <div className="p-4 border rounded-xl bg-muted/20 space-y-3">
                <p className="text-sm font-medium text-muted-foreground">إضافة غرفة</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <Input value={roomName} onChange={e => setRoomName(e.target.value)} placeholder="اسم الغرفة *" maxLength={50} />
                  <Select value={roomType} onValueChange={setRoomType}>
                    <SelectTrigger><SelectValue placeholder="النوع" /></SelectTrigger>
                    <SelectContent>
                      {roomTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input value={roomFloor} onChange={e => setRoomFloor(e.target.value)} type="number" placeholder="الطابق" min={0} />
                  <Input value={roomArea} onChange={e => setRoomArea(e.target.value)} type="number" placeholder="المساحة (م²) *" min={0} />
                  <Input value={roomCapacity} onChange={e => setRoomCapacity(e.target.value)} type="number" placeholder="السعة (اختياري)" min={0} />
                  <Button type="button" variant="outline" onClick={addRoom} className="h-10">
                    <Plus className="h-4 w-4 ml-1" /> إضافة
                  </Button>
                </div>
              </div>
              {rooms.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الاسم</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الطابق</TableHead>
                      <TableHead className="text-right">المساحة</TableHead>
                      <TableHead className="text-right">السعة</TableHead>
                      <TableHead className="text-right w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rooms.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{r.name}</TableCell>
                        <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
                        <TableCell>{r.floor === 0 ? "أرضي" : `${r.floor}`}</TableCell>
                        <TableCell>{r.area} م²</TableCell>
                        <TableCell>{r.capacity || "—"}</TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setRooms(prev => prev.filter((_, idx) => idx !== i))}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {rooms.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-6">لم تُضَف أي غرف بعد</p>
              )}
            </TabsContent>

            {/* Documents Tab */}
            <TabsContent value="docs" className="space-y-4">
              <div className="p-4 border rounded-xl bg-muted/20 space-y-3">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Shield className="h-4 w-4" /> إضافة وثيقة / رخصة / شهادة
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Input value={docName} onChange={e => setDocName(e.target.value)} placeholder="اسم الوثيقة *" maxLength={100} />
                  <Select value={docType} onValueChange={setDocType}>
                    <SelectTrigger><SelectValue placeholder="نوع الوثيقة" /></SelectTrigger>
                    <SelectContent>
                      {docTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">تاريخ الإصدار *</Label>
                    <Input type="date" value={docIssue} onChange={e => setDocIssue(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">تاريخ الانتهاء *</Label>
                    <Input type="date" value={docExpiry} onChange={e => setDocExpiry(e.target.value)} />
                  </div>
                </div>
                <Button type="button" variant="outline" onClick={addDocument} className="w-full">
                  <Plus className="h-4 w-4 ml-1" /> إضافة الوثيقة
                </Button>
              </div>
              {documents.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">اسم الوثيقة</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الإصدار</TableHead>
                      <TableHead className="text-right">الانتهاء</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((d, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell><Badge variant="outline">{d.type}</Badge></TableCell>
                        <TableCell className="text-xs">{d.issueDate}</TableCell>
                        <TableCell className="text-xs">{d.expiryDate}</TableCell>
                        <TableCell>
                          <Badge className={d.status === "ساري" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}>
                            {d.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setDocuments(prev => prev.filter((_, idx) => idx !== i))}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {documents.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">لم تُضَف أي وثائق أو تراخيص بعد</p>
                  <p className="text-xs mt-1">أضف رخص البناء، شهادات السلامة، عقود التأمين، وغيرها</p>
                </div>
              )}
            </TabsContent>

            {/* Contacts Tab */}
            <TabsContent value="contacts" className="space-y-4">
              <div className="p-4 border rounded-xl bg-muted/20 space-y-3">
                <p className="text-sm font-medium text-muted-foreground">إضافة جهة اتصال</p>
                <div className="grid grid-cols-2 gap-3">
                  <Input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="الاسم الكامل *" maxLength={100} />
                  <Input value={contactRole} onChange={e => setContactRole(e.target.value)} placeholder="المسمى الوظيفي *" maxLength={50} />
                  <Input value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="رقم الجوال *" maxLength={15} dir="ltr" />
                  <Input value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="البريد الإلكتروني" maxLength={100} type="email" dir="ltr" />
                </div>
                <Button type="button" variant="outline" onClick={addContact} className="w-full">
                  <Plus className="h-4 w-4 ml-1" /> إضافة جهة الاتصال
                </Button>
              </div>
              {contacts.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الاسم</TableHead>
                      <TableHead className="text-right">الدور</TableHead>
                      <TableHead className="text-right">الجوال</TableHead>
                      <TableHead className="text-right">البريد</TableHead>
                      <TableHead className="text-right w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contacts.map((c, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>{c.role}</TableCell>
                        <TableCell className="font-mono text-xs" dir="ltr">{c.phone}</TableCell>
                        <TableCell className="text-xs" dir="ltr">{c.email || "—"}</TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setContacts(prev => prev.filter((_, idx) => idx !== i))}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {contacts.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-6">لم تُضَف أي جهات اتصال بعد</p>
              )}
            </TabsContent>
          </Tabs>

          {/* Summary & Submit */}
          <div className="mt-6 pt-4 border-t space-y-3">
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> أنظمة: {selectedSystems.length}
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> غرف: {rooms.length}
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> وثائق: {documents.length}
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> جهات اتصال: {contacts.length}
              </span>
            </div>
            <Button type="submit" className="w-full btn-primary">
              <Building className="h-4 w-4 ml-2" /> إضافة المرفق
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
