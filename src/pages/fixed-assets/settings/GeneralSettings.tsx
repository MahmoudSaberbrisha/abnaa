// cache-bust
import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/sonner"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  Truck, Building, MapPin, FolderTree, Plus, Pencil, Trash2,
  Phone, Mail, Star, ChevronLeft, ChevronDown, Search, Globe, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { useSearchParams } from "react-router-dom"
// ─── Vendors Tab ───
interface Vendor {
  id: string; name: string; type: string; phone: string; email: string;
  address: string; rating: number; status: "نشط" | "معلق" | "غير نشط"
  specialization: string; taxNumber: string
}

const mockVendors: Vendor[] = [
  { id: "VND-001", name: "شركة التقنية المتحدة", type: "مورد أجهزة", phone: "0112345678", email: "info@unitedtech.sa", address: "الرياض - حي العليا", rating: 4.5, status: "نشط", specialization: "أجهزة كمبيوتر وملحقات", taxNumber: "300012345600003" },
  { id: "VND-002", name: "مكتبة جرير", type: "مورد أجهزة وقرطاسية", phone: "0112345679", email: "b2b@jarir.com", address: "الرياض - طريق الملك فهد", rating: 4.8, status: "نشط", specialization: "أجهزة إلكترونية وقرطاسية", taxNumber: "300012345600004" },
  { id: "VND-003", name: "شركة الأثاث الحديث", type: "مورد أثاث", phone: "0112345680", email: "sales@modernfurniture.sa", address: "الرياض - حي الصناعية", rating: 4.2, status: "نشط", specialization: "أثاث مكتبي", taxNumber: "300012345600005" },
  { id: "VND-004", name: "عبداللطيف جميل", type: "مورد سيارات", phone: "0112345681", email: "fleet@alj.sa", address: "الرياض - طريق خريص", rating: 4.7, status: "نشط", specialization: "سيارات ومركبات", taxNumber: "300012345600006" },
  { id: "VND-005", name: "شركة التبريد الحديث", type: "مورد تكييف", phone: "0112345682", email: "info@moderncooling.sa", address: "الرياض - حي السلي", rating: 3.8, status: "معلق", specialization: "أنظمة تكييف وتبريد", taxNumber: "300012345600007" },
]

// ─── Branches Tab ───
interface Branch {
  id: string; name: string; city: string; address: string; manager: string
  phone: string; status: "نشط" | "غير نشط"; employeeCount: number
}

const mockBranches: Branch[] = [
  { id: "BR-001", name: "المقر الرئيسي", city: "الرياض", address: "حي العليا - شارع العروبة", manager: "عبدالله القحطاني", phone: "0112345678", status: "نشط", employeeCount: 85 },
  { id: "BR-002", name: "فرع جدة", city: "جدة", address: "حي الروضة - شارع التحلية", manager: "محمد الغامدي", phone: "0122345678", status: "نشط", employeeCount: 32 },
  { id: "BR-003", name: "فرع الدمام", city: "الدمام", address: "حي الفيصلية - شارع الأمير محمد", manager: "سعود العتيبي", phone: "0132345678", status: "نشط", employeeCount: 18 },
]

// ─── Locations Tab ───
interface AssetLocation {
  id: string; name: string; branch: string; building: string; floor: string
  room: string; type: "مكتب" | "مستودع" | "قاعة" | "غرفة خدمية" | "موقف" | "أخرى"
  capacity: number; assetCount: number
}

const mockLocations: AssetLocation[] = [
  { id: "LOC-001", name: "مكتب 101", branch: "المقر الرئيسي", building: "المبنى الرئيسي", floor: "الطابق الأول", room: "101", type: "مكتب", capacity: 4, assetCount: 12 },
  { id: "LOC-002", name: "مكتب 102", branch: "المقر الرئيسي", building: "المبنى الرئيسي", floor: "الطابق الأول", room: "102", type: "مكتب", capacity: 6, assetCount: 8 },
  { id: "LOC-003", name: "قاعة الاجتماعات الكبرى", branch: "المقر الرئيسي", building: "المبنى الرئيسي", floor: "الطابق الثاني", room: "201", type: "قاعة", capacity: 30, assetCount: 15 },
  { id: "LOC-004", name: "غرفة الخوادم", branch: "المقر الرئيسي", building: "المبنى الرئيسي", floor: "الطابق الأرضي", room: "G01", type: "غرفة خدمية", capacity: 0, assetCount: 6 },
  { id: "LOC-005", name: "المستودع الرئيسي", branch: "المقر الرئيسي", building: "مبنى الخدمات", floor: "الطابق الأرضي", room: "S01", type: "مستودع", capacity: 200, assetCount: 45 },
  { id: "LOC-006", name: "موقف المركبات", branch: "المقر الرئيسي", building: "خارجي", floor: "-", room: "-", type: "موقف", capacity: 50, assetCount: 3 },
]

// ─── Classifications Tab ───
interface AssetClass {
  id: string; name: string; code: string; parentId: string | null
  depMethod: string; usefulLife: number; children?: AssetClass[]
}

const mockClassifications: AssetClass[] = [
  {
    id: "CAT-01", name: "أجهزة إلكترونية", code: "ELC", parentId: null, depMethod: "قسط ثابت", usefulLife: 5,
    children: [
      { id: "CAT-01-01", name: "أجهزة كمبيوتر", code: "ELC-PC", parentId: "CAT-01", depMethod: "قسط ثابت", usefulLife: 5 },
      { id: "CAT-01-02", name: "طابعات", code: "ELC-PR", parentId: "CAT-01", depMethod: "قسط ثابت", usefulLife: 5 },
      { id: "CAT-01-03", name: "شاشات", code: "ELC-MN", parentId: "CAT-01", depMethod: "قسط ثابت", usefulLife: 5 },
      { id: "CAT-01-04", name: "ماسحات ضوئية", code: "ELC-SC", parentId: "CAT-01", depMethod: "قسط ثابت", usefulLife: 5 },
      { id: "CAT-01-05", name: "خوادم", code: "ELC-SV", parentId: "CAT-01", depMethod: "قسط ثابت", usefulLife: 5 },
    ]
  },
  {
    id: "CAT-02", name: "أثاث مكتبي", code: "FRN", parentId: null, depMethod: "قسط ثابت", usefulLife: 10,
    children: [
      { id: "CAT-02-01", name: "مكاتب", code: "FRN-DK", parentId: "CAT-02", depMethod: "قسط ثابت", usefulLife: 10 },
      { id: "CAT-02-02", name: "كراسي", code: "FRN-CH", parentId: "CAT-02", depMethod: "قسط ثابت", usefulLife: 10 },
      { id: "CAT-02-03", name: "خزائن", code: "FRN-CB", parentId: "CAT-02", depMethod: "قسط ثابت", usefulLife: 10 },
    ]
  },
  {
    id: "CAT-03", name: "مركبات", code: "VHC", parentId: null, depMethod: "قسط متناقص", usefulLife: 5,
    children: [
      { id: "CAT-03-01", name: "سيارات", code: "VHC-CR", parentId: "CAT-03", depMethod: "قسط متناقص", usefulLife: 5 },
      { id: "CAT-03-02", name: "حافلات", code: "VHC-BS", parentId: "CAT-03", depMethod: "قسط متناقص", usefulLife: 7 },
    ]
  },
  {
    id: "CAT-04", name: "معدات وأدوات", code: "EQP", parentId: null, depMethod: "قسط ثابت", usefulLife: 10,
    children: [
      { id: "CAT-04-01", name: "تكييف", code: "EQP-AC", parentId: "CAT-04", depMethod: "قسط ثابت", usefulLife: 10 },
      { id: "CAT-04-02", name: "كاميرات مراقبة", code: "EQP-CC", parentId: "CAT-04", depMethod: "قسط ثابت", usefulLife: 7 },
      { id: "CAT-04-03", name: "أنظمة إطفاء", code: "EQP-FF", parentId: "CAT-04", depMethod: "قسط ثابت", usefulLife: 10 },
    ]
  },
  {
    id: "CAT-05", name: "مباني ومرافق", code: "BLD", parentId: null, depMethod: "قسط ثابت", usefulLife: 30,
    children: [
      { id: "CAT-05-01", name: "مباني إدارية", code: "BLD-OF", parentId: "CAT-05", depMethod: "قسط ثابت", usefulLife: 30 },
      { id: "CAT-05-02", name: "مستودعات", code: "BLD-WH", parentId: "CAT-05", depMethod: "قسط ثابت", usefulLife: 25 },
    ]
  },
]

const statusColors: Record<string, string> = {
  "نشط": "bg-success/10 text-success border-success/20",
  "معلق": "bg-warning/10 text-warning border-warning/20",
  "غير نشط": "bg-muted text-muted-foreground",
}

const locationTypeColors: Record<string, string> = {
  "مكتب": "bg-blue-500/10 text-blue-600",
  "مستودع": "bg-amber-500/10 text-amber-600",
  "قاعة": "bg-emerald-500/10 text-emerald-600",
  "غرفة خدمية": "bg-purple-500/10 text-purple-600",
  "موقف": "bg-slate-500/10 text-slate-600",
  "أخرى": "bg-muted text-muted-foreground",
}

function RatingStars({ rating }: { rating: number }) {




  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= Math.round(rating) ? "fill-warning text-warning" : "text-muted-foreground/30"}`} />
      ))}
      <span className="text-xs text-muted-foreground mr-1">({rating})</span>
    </div>
  )
}

// ─── Tree Component for Classifications ───
function ClassificationTree({ items, level = 0 }: { items: AssetClass[]; level?: number }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(
    Object.fromEntries(items.map(i => [i.id, true]))
  )

  return (
    <div className={level > 0 ? "pr-6 border-r-2 border-primary/10 mr-3" : ""}>
      {items.map(item => (
        <div key={item.id} className="mb-1">
          <div
            className={`flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all hover:bg-muted/50 ${
              level === 0 ? "bg-primary/5 border border-primary/10" : ""
            }`}
            onClick={() => setExpanded(p => ({ ...p, [item.id]: !p[item.id] }))}
          >
            {item.children && item.children.length > 0 ? (
              expanded[item.id] ?
                <ChevronDown className="h-4 w-4 text-primary flex-shrink-0" /> :
                <ChevronLeft className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            ) : (
              <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
              </div>
            )}
            <FolderTree className={`h-4 w-4 flex-shrink-0 ${level === 0 ? "text-primary" : "text-muted-foreground"}`} />
            <span className={`text-sm flex-1 ${level === 0 ? "font-semibold" : ""}`}>{item.name}</span>
            <Badge variant="outline" className="text-[10px] font-mono">{item.code}</Badge>
            <span className="text-xs text-muted-foreground">{item.usefulLife} سنة</span>
            <span className="text-xs text-muted-foreground">{item.depMethod}</span>
            <div className="flex gap-1">
              <button className="action-icon edit" title="تعديل" onClick={e => { e.stopPropagation(); toast.info("تعديل التصنيف قيد التطوير") }}>
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          </div>
          {item.children && expanded[item.id] && (
            <ClassificationTree items={item.children} level={level + 1} />
          )}
        </div>
      ))}
    </div>
  )
}

export default function GeneralSettings() {
  const [searchParams] = useSearchParams()
  const defaultTab = searchParams.get("tab") || "vendors"
  const [vendorSearch, setVendorSearch] = useState("")
  const [locationSearch, setLocationSearch] = useState("")

  const filteredVendors = mockVendors.filter(v =>
    v.name.includes(vendorSearch) || v.specialization.includes(vendorSearch)
  )
  const filteredLocations = mockLocations.filter(l =>
    l.name.includes(locationSearch) || l.building.includes(locationSearch)
  )

  return (
    <Layout title="الإعدادات العامة" subtitle="إعدادات الموردين، الفروع، المواقع، وتصنيفات الأصول">
      <Tabs defaultValue={defaultTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 h-auto">
          <TabsTrigger value="vendors" className="gap-2 py-2.5">
            <Truck className="h-4 w-4" /> الموردين
          </TabsTrigger>
          <TabsTrigger value="branches" className="gap-2 py-2.5">
            <Building className="h-4 w-4" /> الفروع
          </TabsTrigger>
          <TabsTrigger value="locations" className="gap-2 py-2.5">
            <MapPin className="h-4 w-4" /> أماكن الأصول
          </TabsTrigger>
          <TabsTrigger value="classifications" className="gap-2 py-2.5">
            <FolderTree className="h-4 w-4" /> تصنيفات الأصول
          </TabsTrigger>
        </TabsList>

        {/* ─── Vendors Tab ─── */}
        <TabsContent value="vendors" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-80">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث في الموردين..." value={vendorSearch} onChange={e => setVendorSearch(e.target.value)} className="pr-10" />
            </div>
            <Button onClick={() => toast.info("إضافة مورد قيد التطوير")}>
              <Plus className="h-4 w-4 ml-1" /> إضافة مورد
            </Button>
          </div>
          <Card className="shadow-elegant">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الكود</TableHead>
                    <TableHead className="text-right">اسم المورد</TableHead>
                    <TableHead className="text-right">التخصص</TableHead>
                    <TableHead className="text-right">الهاتف</TableHead>
                    <TableHead className="text-right">البريد</TableHead>
                    <TableHead className="text-right">التقييم</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right w-[80px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVendors.map(v => (
                    <TableRow key={v.id}>
                      <TableCell className="font-mono text-primary text-xs">{v.id}</TableCell>
                      <TableCell>
                        <div className="font-medium">{v.name}</div>
                        <div className="text-xs text-muted-foreground">{v.type}</div>
                      </TableCell>
                      <TableCell className="text-sm">{v.specialization}</TableCell>
                      <TableCell className="text-sm font-mono" dir="ltr">{v.phone}</TableCell>
                      <TableCell className="text-sm" dir="ltr">{v.email}</TableCell>
                      <TableCell><RatingStars rating={v.rating} /></TableCell>
                      <TableCell><Badge variant="outline" className={statusColors[v.status]}>{v.status}</Badge></TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onEdit={() => toast.info("تعديل المورد قيد التطوير")}
                          onDelete={() => toast.info("حذف المورد قيد التطوير")}
                          hide={["view", "attachments", "print"]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Branches Tab ─── */}
        <TabsContent value="branches" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => toast.info("إضافة فرع قيد التطوير")}>
              <Plus className="h-4 w-4 ml-1" /> إضافة فرع
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockBranches.map(b => (
              <Card key={b.id} className="shadow-elegant hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Building className="h-5 w-5 text-primary" />
                        {b.name}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">{b.id}</p>
                    </div>
                    <Badge variant="outline" className={statusColors[b.status]}>{b.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Globe className="h-4 w-4 flex-shrink-0" />
                      <span>{b.city} - {b.address}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span dir="ltr">{b.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Star className="h-4 w-4 flex-shrink-0" />
                      <span>المدير: {b.manager}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-xs text-muted-foreground">عدد الموظفين: {b.employeeCount}</span>
                    <div className="flex gap-1">
                      <button className="action-icon edit" title="تعديل" onClick={() => toast.info("تعديل الفرع قيد التطوير")}><Pencil className="h-3 w-3" /></button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ─── Locations Tab ─── */}
        <TabsContent value="locations" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-80">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث في المواقع..." value={locationSearch} onChange={e => setLocationSearch(e.target.value)} className="pr-10" />
            </div>
            <Button onClick={() => toast.info("إضافة موقع قيد التطوير")}>
              <Plus className="h-4 w-4 ml-1" /> إضافة موقع
            </Button>
          </div>
          <Card className="shadow-elegant">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الكود</TableHead>
                    <TableHead className="text-right">اسم الموقع</TableHead>
                    <TableHead className="text-right">الفرع</TableHead>
                    <TableHead className="text-right">المبنى</TableHead>
                    <TableHead className="text-right">الطابق</TableHead>
                    <TableHead className="text-right">الغرفة</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-right">الأصول</TableHead>
                    <TableHead className="text-right w-[80px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLocations.map(l => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono text-primary text-xs">{l.id}</TableCell>
                      <TableCell className="font-medium">{l.name}</TableCell>
                      <TableCell className="text-sm">{l.branch}</TableCell>
                      <TableCell className="text-sm">{l.building}</TableCell>
                      <TableCell className="text-sm">{l.floor}</TableCell>
                      <TableCell className="text-sm font-mono">{l.room}</TableCell>
                      <TableCell><Badge className={`${locationTypeColors[l.type]} border-0`}>{l.type}</Badge></TableCell>
                      <TableCell>
                        <Badge variant="outline">{l.assetCount}</Badge>
                      </TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onEdit={() => toast.info("تعديل الموقع قيد التطوير")}
                          onDelete={() => toast.info("حذف الموقع قيد التطوير")}
                          hide={["view", "attachments", "print"]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Classifications Tab ─── */}
        <TabsContent value="classifications" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">شجرة تصنيف الأصول الثابتة (فئة رئيسية → فرعية) مع سياسات الإهلاك</p>
            </div>
            <Button onClick={() => toast.info("إضافة تصنيف قيد التطوير")}>
              <Plus className="h-4 w-4 ml-1" /> إضافة تصنيف
            </Button>
          </div>
          <Card className="shadow-elegant">
            <CardContent className="pt-6">
              <ClassificationTree items={mockClassifications} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      </Layout>
  )
}
