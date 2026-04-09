import { useState, useEffect } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Monitor, Laptop, Printer, Server, Smartphone, Wifi, HardDrive,
  Cpu, MapPin, DollarSign, BarChart3, Pencil, Trash2, Wrench,
  Paperclip, History, Calendar, Clock, CheckCircle2, AlertTriangle,
  FileText, User, ArrowRightLeft, Upload, Download, Image as ImageIcon,
  File
} from "lucide-react"
import type { ITEquipmentItem } from "@/hooks/useITEquipmentData"
import { supabase } from "@/integrations/supabase/client"

const typeIcons: Record<string, React.ElementType> = {
  "حاسب مكتبي": Monitor, "حاسب محمول": Laptop, "طابعة": Printer,
  "خادم": Server, "شبكات": Wifi, "هاتف IP": Smartphone,
  "شاشة": Monitor, "ماسح ضوئي": Printer, "أخرى": HardDrive,
}

const statusColors: Record<string, string> = {
  "نشط": "bg-success/15 text-success",
  "في الصيانة": "bg-warning/15 text-warning",
  "معطل": "bg-destructive/15 text-destructive",
  "مخزن": "bg-info/15 text-info",
  "مستبعد": "bg-muted text-muted-foreground",
}

const conditionColors: Record<string, string> = {
  "ممتاز": "text-success", "جيد جداً": "text-success", "جيد": "text-info",
  "مقبول": "text-warning", "سيئ": "text-destructive",
}

interface MaintenanceRecord {
  id: string
  title: string
  type: string
  status: string
  scheduled_date: string | null
  completed_date: string | null
  cost: number | null
  performed_by: string | null
  description: string | null
}

interface MovementRecord {
  id: string
  movement_type: string
  movement_date: string
  from_location: string | null
  to_location: string | null
  from_custodian: string | null
  to_custodian: string | null
  reason: string | null
  status: string
}

interface AttachmentItem {
  name: string
  url: string
  type: string
  size: number
  uploaded_at: string
}

interface Props {
  item: ITEquipmentItem | null
  open: boolean
  onClose: () => void
  onEdit: (item: ITEquipmentItem) => void
  onDelete: (id: string) => void
}

function InfoCell({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div className="bg-muted/30 rounded-lg p-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className={cn("text-sm font-medium", mono && "font-mono")} dir={mono ? "ltr" : undefined}>{value || "-"}</p>
    </div>
  )
}

export function ITEquipmentDetailSheet({ item, open, onClose, onEdit, onDelete }: Props) {
  const [activeTab, setActiveTab] = useState("info")
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([])
  const [movementRecords, setMovementRecords] = useState<MovementRecord[]>([])
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [loadingMaint, setLoadingMaint] = useState(false)
  const [loadingMovements, setLoadingMovements] = useState(false)

  useEffect(() => {
    if (!item || !open) return
    setActiveTab("info")
    loadMaintenanceRecords(item.id)
    loadMovementRecords(item.id)
    loadAttachments(item.id)
  }, [item?.id, open])

  const loadMaintenanceRecords = async (equipmentId: string) => {
    setLoadingMaint(true)
    try {
      const { data } = await supabase
        .from("asset_maintenance")
        .select("id, title, type, status, scheduled_date, completed_date, cost, performed_by, description")
        .eq("asset_id", equipmentId)
        .order("scheduled_date", { ascending: false })
        .limit(50)
      setMaintenanceRecords((data as MaintenanceRecord[]) || [])
    } catch { setMaintenanceRecords([]) }
    finally { setLoadingMaint(false) }
  }

  const loadMovementRecords = async (equipmentId: string) => {
    setLoadingMovements(true)
    try {
      const { data } = await supabase
        .from("asset_movements")
        .select("id, movement_type, movement_date, from_location, to_location, from_custodian, to_custodian, reason, status")
        .eq("asset_id", equipmentId)
        .order("movement_date", { ascending: false })
        .limit(50)
      setMovementRecords((data as MovementRecord[]) || [])
    } catch { setMovementRecords([]) }
    finally { setLoadingMovements(false) }
  }

  const loadAttachments = async (equipmentId: string) => {
    try {
      const { data } = await supabase.storage
        .from("it-ticket-attachments")
        .list(`equipment/${equipmentId}`)
      if (data && data.length > 0) {
        setAttachments(data.map(f => ({
          name: f.name,
          url: supabase.storage.from("it-ticket-attachments").getPublicUrl(`equipment/${equipmentId}/${f.name}`).data.publicUrl,
          type: f.metadata?.mimetype || "application/octet-stream",
          size: f.metadata?.size || 0,
          uploaded_at: f.created_at || "",
        })))
      } else {
        setAttachments([])
      }
    } catch { setAttachments([]) }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!item || !e.target.files?.length) return
    const file = e.target.files[0]
    if (file.size > 10 * 1024 * 1024) {
      return
    }
    const path = `equipment/${item.id}/${Date.now()}_${file.name}`
    const { error } = await supabase.storage.from("it-ticket-attachments").upload(path, file)
    if (!error) {
      loadAttachments(item.id)
    }
  }

  if (!item) return null

  const Icon = typeIcons[item.category] || Monitor
  const warrantyExpired = item.warrantyEnd && new Date(item.warrantyEnd) < new Date()
  const warrantyDaysLeft = item.warrantyEnd
    ? Math.ceil((new Date(item.warrantyEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null

  const maintStatusColor = (s: string) => {
    if (s === "مكتمل" || s === "completed") return "bg-success/15 text-success"
    if (s === "قيد التنفيذ" || s === "in_progress") return "bg-warning/15 text-warning"
    if (s === "مجدول" || s === "scheduled") return "bg-info/15 text-info"
    return "bg-muted text-muted-foreground"
  }

  const movementTypeLabel = (t: string) => {
    const map: Record<string, string> = {
      transfer: "نقل", custody: "عهدة", return: "إرجاع", loan: "إعارة", disposal: "استبعاد",
      "نقل": "نقل", "عهدة": "عهدة", "إرجاع": "إرجاع",
    }
    return map[t] || t
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <Sheet open={open} onOpenChange={() => onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-xl p-0 flex flex-col" dir="rtl">
        {/* Header */}
        <SheetHeader className="p-5 pb-3 bg-gradient-to-l from-info/10 via-primary/5 to-transparent border-b shrink-0">
          <SheetTitle className="text-lg font-bold flex items-center gap-2">
            <Icon className="h-5 w-5 text-info" />
            {item.nameEn ? `${item.name} ${item.nameEn}` : item.name}
          </SheetTitle>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Badge variant="outline" className="text-[10px] font-mono">{item.equipmentNumber}</Badge>
            <Badge className={cn("text-[10px]", statusColors[item.status])}>{item.status}</Badge>
            {item.condition && <Badge variant="outline" className={cn("text-[10px]", conditionColors[item.condition])}>{item.condition}</Badge>}
            {warrantyDaysLeft !== null && warrantyDaysLeft > 0 && warrantyDaysLeft < 90 && (
              <Badge variant="outline" className="text-[10px] bg-warning/10 text-warning border-warning/30">
                ضمان ينتهي خلال {warrantyDaysLeft} يوم
              </Badge>
            )}
            {warrantyExpired && (
              <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/30">
                الضمان منتهي
              </Badge>
            )}
          </div>
        </SheetHeader>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl" className="flex-1 flex flex-col min-h-0">
          <div className="px-4 pt-3 shrink-0">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="info" className="text-[11px] gap-1"><Cpu className="h-3.5 w-3.5" /> البطاقة</TabsTrigger>
              <TabsTrigger value="maintenance" className="text-[11px] gap-1">
                <Wrench className="h-3.5 w-3.5" /> الصيانة
                {maintenanceRecords.length > 0 && <Badge variant="secondary" className="text-[9px] h-4 px-1 mr-0.5">{maintenanceRecords.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="attachments" className="text-[11px] gap-1">
                <Paperclip className="h-3.5 w-3.5" /> المرفقات
                {attachments.length > 0 && <Badge variant="secondary" className="text-[9px] h-4 px-1 mr-0.5">{attachments.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="history" className="text-[11px] gap-1">
                <History className="h-3.5 w-3.5" /> السجل
                {movementRecords.length > 0 && <Badge variant="secondary" className="text-[9px] h-4 px-1 mr-0.5">{movementRecords.length}</Badge>}
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto" dir="rtl">
            {/* Tab: Info */}
            <TabsContent value="info" className="mt-0 p-4 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Cpu className="h-4 w-4 text-info" /> معلومات الجهاز</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoCell label="النوع" value={item.category} />
                  <InfoCell label="العلامة التجارية" value={item.brand} />
                  <InfoCell label="الرقم التسلسلي" value={item.serialNumber} mono />
                  <InfoCell label="الموديل" value={item.model} />
                  <InfoCell label="الباركود" value={item.barcode} mono />
                  <InfoCell label="نظام التشغيل" value={item.os} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> الموقع والتعيين</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoCell label="الموقع" value={item.location} />
                  <InfoCell label="القسم" value={item.department} />
                  <InfoCell label="المبنى" value={item.building} />
                  <InfoCell label="المستخدم" value={item.assignee} />
                  <InfoCell label="الغرفة" value={item.room} />
                  <InfoCell label="الطابق" value={item.floor} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><DollarSign className="h-4 w-4 text-warning" /> المعلومات المالية والضمان</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoCell label="تاريخ الشراء" value={item.purchaseDate} />
                  <InfoCell label="التكلفة" value={item.purchaseCost ? `${item.purchaseCost.toLocaleString()} ر.س` : null} />
                  <InfoCell label="بداية الضمان" value={item.warrantyStart} />
                  <InfoCell label="المورد" value={item.supplier} />
                  <InfoCell label="نهاية الضمان" value={item.warrantyEnd} />
                </div>
              </div>

              {(item.ipAddress || item.macAddress) && (
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Wifi className="h-4 w-4 text-success" /> معلومات الشبكة</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <InfoCell label="عنوان IP" value={item.ipAddress} mono />
                    <InfoCell label="عنوان MAC" value={item.macAddress} mono />
                  </div>
                </div>
              )}

              {item.specs && typeof item.specs === "object" && (
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><BarChart3 className="h-4 w-4 text-info" /> المواصفات الفنية</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(item.specs as Record<string, string>).map(([k, v]) => (
                      <InfoCell key={k} label={k} value={v} />
                    ))}
                  </div>
                </div>
              )}

              {item.notes && (
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-2">ملاحظات</h3>
                  <div className="bg-muted/30 rounded-lg p-3 text-sm">{item.notes}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={() => { onEdit(item); onClose() }}>
                  <Pencil className="h-4 w-4" /> تعديل
                </Button>
                <Button variant="outline" size="sm" className="gap-2 text-destructive hover:text-destructive" onClick={() => { onDelete(item.id); onClose() }}>
                  <Trash2 className="h-4 w-4" /> حذف
                </Button>
              </div>
            </TabsContent>

            {/* Tab: Maintenance */}
            <TabsContent value="maintenance" className="mt-0 p-4 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold flex items-center gap-2"><Wrench className="h-4 w-4 text-warning" /> سجل الصيانة</h3>
                <Badge variant="outline" className="text-[10px]">{maintenanceRecords.length} عملية</Badge>
              </div>

              {loadingMaint ? (
                <div className="text-center py-8 text-muted-foreground text-sm">جاري التحميل...</div>
              ) : maintenanceRecords.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <Wrench className="h-10 w-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">لا توجد عمليات صيانة مسجلة</p>
                  <p className="text-xs text-muted-foreground/60">ستظهر هنا سجلات الصيانة الوقائية والتصحيحية</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {maintenanceRecords.map(m => (
                    <div key={m.id} className="border border-border/50 rounded-lg p-3 hover:bg-muted/20 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{m.title}</p>
                          {m.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{m.description}</p>}
                        </div>
                        <Badge className={cn("text-[10px] shrink-0", maintStatusColor(m.status))}>{m.status}</Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-[10px] text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {m.scheduled_date || "-"}</span>
                        {m.completed_date && <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-success" /> {m.completed_date}</span>}
                        {m.performed_by && <span className="flex items-center gap-1"><User className="h-3 w-3" /> {m.performed_by}</span>}
                        {m.cost && <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" /> {m.cost.toLocaleString()} ر.س</span>}
                        <Badge variant="outline" className="text-[9px] h-4">{m.type}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Tab: Attachments */}
            <TabsContent value="attachments" className="mt-0 p-4 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold flex items-center gap-2"><Paperclip className="h-4 w-4 text-info" /> المرفقات</h3>
                <label className="cursor-pointer">
                  <input type="file" className="hidden" onChange={handleUpload} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif" />
                  <Button variant="outline" size="sm" className="gap-1 text-xs pointer-events-none">
                    <Upload className="h-3.5 w-3.5" /> رفع مرفق
                  </Button>
                </label>
              </div>

              {attachments.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <Paperclip className="h-10 w-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">لا توجد مرفقات</p>
                  <p className="text-xs text-muted-foreground/60">يمكنك رفع مستندات أو صور متعلقة بالجهاز</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {attachments.map((att, i) => {
                    const isImage = att.type.startsWith("image/")
                    return (
                      <div key={i} className="border border-border/50 rounded-lg p-3 flex items-center gap-3 hover:bg-muted/20 transition-colors">
                        <div className="h-10 w-10 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                          {isImage ? <ImageIcon className="h-5 w-5 text-info" /> : <File className="h-5 w-5 text-muted-foreground" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{att.name}</p>
                          <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
                        </div>
                        <a href={att.url} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Download className="h-4 w-4" />
                          </Button>
                        </a>
                      </div>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* Tab: History */}
            <TabsContent value="history" className="mt-0 p-4 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold flex items-center gap-2"><History className="h-4 w-4 text-primary" /> سجل العمليات والعُهد</h3>
                <Badge variant="outline" className="text-[10px]">{movementRecords.length} عملية</Badge>
              </div>

              {loadingMovements ? (
                <div className="text-center py-8 text-muted-foreground text-sm">جاري التحميل...</div>
              ) : movementRecords.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <ArrowRightLeft className="h-10 w-10 mx-auto text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">لا توجد عمليات مسجلة</p>
                  <p className="text-xs text-muted-foreground/60">ستظهر هنا عمليات النقل وتسليم/استلام العُهد</p>
                </div>
              ) : (
                <div className="relative">
                  {/* Timeline */}
                  <div className="absolute top-0 bottom-0 right-4 w-0.5 bg-border/50" />
                  <div className="space-y-4">
                    {movementRecords.map(m => (
                      <div key={m.id} className="relative pr-10">
                        <div className="absolute right-2.5 top-2 h-3.5 w-3.5 rounded-full bg-primary border-2 border-background z-10" />
                        <div className="border border-border/50 rounded-lg p-3 hover:bg-muted/20 transition-colors">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <Badge variant="outline" className="text-[10px]">{movementTypeLabel(m.movement_type)}</Badge>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" /> {m.movement_date}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {m.from_location && (
                              <div>
                                <span className="text-muted-foreground">من: </span>
                                <span className="font-medium">{m.from_location}</span>
                              </div>
                            )}
                            {m.to_location && (
                              <div>
                                <span className="text-muted-foreground">إلى: </span>
                                <span className="font-medium">{m.to_location}</span>
                              </div>
                            )}
                            {m.from_custodian && (
                              <div>
                                <span className="text-muted-foreground">من عهدة: </span>
                                <span className="font-medium">{m.from_custodian}</span>
                              </div>
                            )}
                            {m.to_custodian && (
                              <div>
                                <span className="text-muted-foreground">إلى عهدة: </span>
                                <span className="font-medium">{m.to_custodian}</span>
                              </div>
                            )}
                          </div>
                          {m.reason && <p className="text-[10px] text-muted-foreground mt-1.5 border-t border-border/30 pt-1.5">{m.reason}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
