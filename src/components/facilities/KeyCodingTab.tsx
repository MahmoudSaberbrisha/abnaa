import { useState, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
  Hash, Plus, Search, Settings2, Eye, Pencil, Trash2, Copy, CheckCircle2,
  Barcode, QrCode, Layers, ArrowUp, ArrowDown, X, Shield, Building2, Key, CreditCard,
  MapPin, Calendar, Tag, AlertTriangle, Printer, Link2, PenLine
} from "lucide-react"
import KeyLabelPrintDialog from "./KeyLabelPrintDialog"
import GenerateCodeDialog from "./GenerateCodeDialog"
import ManualCodeDialog from "./ManualCodeDialog"

// ─── Types ───
interface CodingSegment {
  name: string
  length: number
  type: "ثابت" | "تسلسلي" | "تصنيف" | "تاريخ" | "موقع"
  fixedValue?: string
}

interface KeyCodingPolicy {
  id: string
  name: string
  description: string
  scope: "مفاتيح" | "بطاقات" | "الكل"
  standard: string // ISO reference
  segments: CodingSegment[]
  separator: string
  autoGenerate: boolean
  status: "مفعّل" | "معطّل"
  createdDate: string
  totalGenerated: number
}

interface GeneratedCode {
  id: string
  code: string
  policyId: string
  type: "مفتاح" | "بطاقة"
  facility: string
  location: string
  assignedTo?: string
  linkedRequestId?: string
  generatedDate: string
  status: "نشط" | "معلق" | "ملغي" | "منتهي"
}

// ─── International Standards Reference ───
const standardsInfo = [
  { code: "ISO 9001:2015", desc: "نظام إدارة الجودة — التحكم في الوثائق والسجلات", icon: Shield },
  { code: "ANSI/BHMA A156", desc: "معايير الأجهزة الأمنية والمفاتيح", icon: Key },
  { code: "ISO 14298", desc: "إدارة أمن المنتجات والتوثيق", icon: Building2 },
  { code: "NFPA 80", desc: "معايير أبواب ومخارج الحريق — تكويد المفاتيح الطوارئ", icon: AlertTriangle },
]

// ─── Mock Policies ───
const initialPolicies: KeyCodingPolicy[] = [
  {
    id: "KCP-001",
    name: "تكويد المفاتيح الرئيسية",
    description: "نظام ترميز شامل للمفاتيح الفيزيائية وفق معايير ANSI/BHMA",
    scope: "مفاتيح",
    standard: "ANSI/BHMA A156",
    segments: [
      { name: "نوع", length: 2, type: "ثابت", fixedValue: "MK" },
      { name: "المبنى", length: 3, type: "موقع" },
      { name: "الدور", length: 2, type: "موقع" },
      { name: "تسلسل", length: 4, type: "تسلسلي" },
    ],
    separator: "-",
    autoGenerate: true,
    status: "مفعّل",
    createdDate: "2026-01-15",
    totalGenerated: 156,
  },
  {
    id: "KCP-002",
    name: "تكويد بطاقات الدخول",
    description: "نظام ترميز بطاقات التحكم في الوصول وفق ISO 14298",
    scope: "بطاقات",
    standard: "ISO 14298",
    segments: [
      { name: "نوع", length: 2, type: "ثابت", fixedValue: "AC" },
      { name: "السنة", length: 2, type: "تاريخ" },
      { name: "الإدارة", length: 3, type: "تصنيف" },
      { name: "تسلسل", length: 5, type: "تسلسلي" },
    ],
    separator: "-",
    autoGenerate: true,
    status: "مفعّل",
    createdDate: "2026-01-20",
    totalGenerated: 89,
  },
  {
    id: "KCP-003",
    name: "مفاتيح الطوارئ",
    description: "ترميز مفاتيح مخارج الطوارئ والحريق وفق NFPA 80",
    scope: "مفاتيح",
    standard: "NFPA 80",
    segments: [
      { name: "نوع", length: 3, type: "ثابت", fixedValue: "EMR" },
      { name: "المبنى", length: 3, type: "موقع" },
      { name: "الباب", length: 3, type: "تسلسلي" },
    ],
    separator: "-",
    autoGenerate: true,
    status: "مفعّل",
    createdDate: "2026-02-01",
    totalGenerated: 32,
  },
]

// ─── Mock Generated Codes ───
const initialCodes: GeneratedCode[] = [
  { id: "1", code: "MK-HQ1-02-0045", policyId: "KCP-001", type: "مفتاح", facility: "المبنى الرئيسي", location: "غرفة الخوادم - الدور الثاني", assignedTo: "أحمد الفهد", generatedDate: "2026-02-20", status: "نشط" },
  { id: "2", code: "MK-HQ1-01-0012", policyId: "KCP-001", type: "مفتاح", facility: "المبنى الرئيسي", location: "مكتب المدير - الدور الأول", assignedTo: "خالد العمري", generatedDate: "2026-02-18", status: "نشط" },
  { id: "3", code: "AC-26-HRS-00034", policyId: "KCP-002", type: "بطاقة", facility: "المبنى الرئيسي", location: "جميع الأدوار", assignedTo: "نورة السعيد", generatedDate: "2026-02-22", status: "نشط" },
  { id: "4", code: "AC-26-SEC-00055", policyId: "KCP-002", type: "بطاقة", facility: "المبنى الرئيسي", location: "جميع المرافق", assignedTo: "سلطان الشهري", generatedDate: "2026-02-27", status: "معلق" },
  { id: "5", code: "EMR-ACD-001", policyId: "KCP-003", type: "مفتاح", facility: "مبنى الأكاديمية", location: "مخرج الطوارئ الرئيسي", generatedDate: "2026-02-01", status: "نشط" },
  { id: "6", code: "MK-ACD-GR-0012", policyId: "KCP-001", type: "مفتاح", facility: "مبنى الأكاديمية", location: "غرفة الكهرباء", assignedTo: "ماجد العتيبي", generatedDate: "2026-02-25", status: "نشط" },
  { id: "7", code: "AC-26-FIN-00088", policyId: "KCP-002", type: "بطاقة", facility: "المبنى الرئيسي", location: "الدور الثالث", assignedTo: "فهد المالكي", generatedDate: "2026-01-15", status: "منتهي" },
]

const segmentTypeLabels: Record<CodingSegment["type"], { label: string; icon: typeof Hash; color: string }> = {
  "ثابت": { label: "ثابت", icon: Tag, color: "bg-muted text-muted-foreground" },
  "تسلسلي": { label: "تسلسلي", icon: Hash, color: "bg-primary/10 text-primary" },
  "تصنيف": { label: "تصنيف", icon: Layers, color: "bg-info/10 text-info" },
  "تاريخ": { label: "تاريخ", icon: Calendar, color: "bg-warning/10 text-warning" },
  "موقع": { label: "موقع", icon: MapPin, color: "bg-success/10 text-success" },
}

const segmentTypes = Object.keys(segmentTypeLabels) as CodingSegment["type"][]

// ─── Section Header ───
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="space-y-1">
      <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">{icon} {title}</h4>
      <Separator />
    </div>
  )
}

// ─── Main Component ───
export default function KeyCodingTab() {
  const [policies, setPolicies] = useState(initialPolicies)
  const [codes, setCodes] = useState(initialCodes)
  const [search, setSearch] = useState("")
  const [subTab, setSubTab] = useState<"policies" | "registry" | "standards">("policies")
  const [showPolicyForm, setShowPolicyForm] = useState(false)
  const [editPolicy, setEditPolicy] = useState<KeyCodingPolicy | null>(null)
  const [viewPolicy, setViewPolicy] = useState<KeyCodingPolicy | null>(null)
  const [filterScope, setFilterScope] = useState("all")
  const [codeSearch, setCodeSearch] = useState("")
  const [codeFilterStatus, setCodeFilterStatus] = useState("all")
  const [labelPrintOpen, setLabelPrintOpen] = useState(false)
  const [labelPrintCodes, setLabelPrintCodes] = useState<{ code: string; type: string; facility: string; location: string; assignedTo?: string }[]>([])
  const [labelPrintMode, setLabelPrintMode] = useState<"single" | "bulk">("single")
  const [showGenerateDialog, setShowGenerateDialog] = useState(false)
  const [showManualDialog, setShowManualDialog] = useState(false)

  // ─── Policy Form State ───
  const [formName, setFormName] = useState("")
  const [formDesc, setFormDesc] = useState("")
  const [formScope, setFormScope] = useState<KeyCodingPolicy["scope"]>("الكل")
  const [formStandard, setFormStandard] = useState("ISO 9001:2015")
  const [formSegments, setFormSegments] = useState<CodingSegment[]>([{ name: "نوع", length: 2, type: "ثابت", fixedValue: "MK" }])
  const [formSeparator, setFormSeparator] = useState("-")
  const [formAutoGen, setFormAutoGen] = useState(true)

  const resetForm = () => {
    setFormName(""); setFormDesc(""); setFormScope("الكل"); setFormStandard("ISO 9001:2015")
    setFormSegments([{ name: "نوع", length: 2, type: "ثابت", fixedValue: "MK" }])
    setFormSeparator("-"); setFormAutoGen(true)
  }

  const openEditPolicy = (p: KeyCodingPolicy) => {
    setEditPolicy(p); setFormName(p.name); setFormDesc(p.description); setFormScope(p.scope)
    setFormStandard(p.standard); setFormSegments([...p.segments]); setFormSeparator(p.separator)
    setFormAutoGen(p.autoGenerate); setShowPolicyForm(true)
  }

  const handleSavePolicy = () => {
    if (!formName.trim()) { toast.error("يرجى إدخال اسم السياسة"); return }
    if (formSegments.some(s => !s.name.trim())) { toast.error("يرجى تسمية جميع المقاطع"); return }
    if (editPolicy) {
      setPolicies(prev => prev.map(p => p.id !== editPolicy.id ? p : {
        ...p, name: formName, description: formDesc, scope: formScope, standard: formStandard,
        segments: formSegments, separator: formSeparator, autoGenerate: formAutoGen,
      }))
      toast.success("تم تحديث سياسة التكويد بنجاح")
    } else {
      const newPolicy: KeyCodingPolicy = {
        id: `KCP-${String(policies.length + 1).padStart(3, "0")}`,
        name: formName, description: formDesc, scope: formScope, standard: formStandard,
        segments: formSegments, separator: formSeparator, autoGenerate: formAutoGen,
        status: "مفعّل", createdDate: new Date().toISOString().split("T")[0], totalGenerated: 0,
      }
      setPolicies(prev => [...prev, newPolicy])
      toast.success("تم إضافة سياسة التكويد بنجاح")
    }
    setShowPolicyForm(false); setEditPolicy(null); resetForm()
  }

  // ─── Segment management ───
  const addSegment = () => {
    if (formSegments.length >= 8) return
    setFormSegments(prev => [...prev, { name: "", length: 3, type: "ثابت" }])
  }
  const removeSegment = (i: number) => {
    if (formSegments.length <= 1) return
    setFormSegments(prev => prev.filter((_, idx) => idx !== i))
  }
  const updateSegment = (i: number, field: string, value: any) => {
    setFormSegments(prev => { const u = [...prev]; u[i] = { ...u[i], [field]: value }; return u })
  }
  const moveSegment = (i: number, dir: -1 | 1) => {
    const ni = i + dir
    if (ni < 0 || ni >= formSegments.length) return
    setFormSegments(prev => { const u = [...prev]; [u[i], u[ni]] = [u[ni], u[i]]; return u })
  }

  // ─── Preview ───
  const sep = formSeparator === "none" ? "" : formSeparator
  const patternPreview = formSegments.map(s => `[${s.name || "..."}]`).join(sep)
  const examplePreview = formSegments.map(s => {
    if (s.type === "ثابت") return s.fixedValue || "X".repeat(s.length)
    if (s.type === "تسلسلي") return "0".repeat(Math.max(0, s.length - 1)) + "1"
    if (s.type === "تاريخ") return "26"
    if (s.type === "موقع") return "HQ1"
    return "X".repeat(s.length)
  }).join(sep)

  // ─── Filtered data ───
  const filteredPolicies = useMemo(() => policies.filter(p => {
    const ms = !search || p.name.includes(search) || p.id.includes(search)
    const mf = filterScope === "all" || p.scope === filterScope
    return ms && mf
  }), [policies, search, filterScope])

  const filteredCodes = useMemo(() => codes.filter(c => {
    const ms = !codeSearch || c.code.includes(codeSearch) || c.assignedTo?.includes(codeSearch) || c.facility.includes(codeSearch)
    const mf = codeFilterStatus === "all" || c.status === codeFilterStatus
    return ms && mf
  }), [codes, codeSearch, codeFilterStatus])

  const stats = useMemo(() => ({
    totalPolicies: policies.length,
    activePolicies: policies.filter(p => p.status === "مفعّل").length,
    totalCodes: codes.length,
    activeCodes: codes.filter(c => c.status === "نشط").length,
    keys: codes.filter(c => c.type === "مفتاح").length,
    cards: codes.filter(c => c.type === "بطاقة").length,
  }), [policies, codes])

  const codeStatusColor = (s: string) => {
    switch (s) {
      case "نشط": return "bg-success/15 text-success"
      case "معلق": return "bg-warning/15 text-warning"
      case "ملغي": return "bg-destructive/15 text-destructive"
      case "منتهي": return "bg-muted text-muted-foreground"
      default: return "bg-muted text-muted-foreground"
    }
  }

  return (
    <div className="space-y-5">
      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-xl border border-border/50 bg-card space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Settings2 className="h-3.5 w-3.5" /> سياسات التكويد</div>
          <p className="text-2xl font-bold text-foreground">{stats.totalPolicies}</p>
          <p className="text-[10px] text-success">{stats.activePolicies} مفعّلة</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="p-4 rounded-xl border border-border/50 bg-card space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Barcode className="h-3.5 w-3.5" /> أكواد مولّدة</div>
          <p className="text-2xl font-bold text-foreground">{stats.totalCodes}</p>
          <p className="text-[10px] text-primary">{stats.activeCodes} نشط</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-4 rounded-xl border border-border/50 bg-card space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Key className="h-3.5 w-3.5" /> مفاتيح مرمّزة</div>
          <p className="text-2xl font-bold text-foreground">{stats.keys}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="p-4 rounded-xl border border-border/50 bg-card space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><CreditCard className="h-3.5 w-3.5" /> بطاقات مرمّزة</div>
          <p className="text-2xl font-bold text-foreground">{stats.cards}</p>
        </motion.div>
      </div>

      {/* ── Sub Navigation ── */}
      <div className="flex gap-2 border-b border-border/50 pb-2">
        {([
          { key: "policies", label: "سياسات التكويد", icon: Settings2 },
          { key: "registry", label: "سجل الأكواد", icon: Barcode },
          { key: "standards", label: "المعايير الدولية", icon: Shield },
        ] as const).map(t => (
          <Button
            key={t.key}
            variant={subTab === t.key ? "default" : "ghost"}
            size="sm"
            className={cn("gap-1.5 text-xs", subTab === t.key && "shadow-sm")}
            onClick={() => setSubTab(t.key)}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </Button>
        ))}
      </div>

      {/* ═══ Sub Tab: Policies ═══ */}
      {subTab === "policies" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex gap-2 items-center">
              <div className="relative w-56">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث في السياسات..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={filterScope} onValueChange={setFilterScope}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="مفاتيح">مفاتيح</SelectItem>
                  <SelectItem value="بطاقات">بطاقات</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => { resetForm(); setEditPolicy(null); setShowPolicyForm(true) }}>
              <Plus className="h-4 w-4 ml-1" /> سياسة جديدة
            </Button>
          </div>

          <div className="grid gap-3">
            {filteredPolicies.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setViewPolicy(p)}>
                  <CardContent className="p-4">
                    <div className="grid grid-cols-[1fr_auto] gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">{p.id}</Badge>
                          <span className="text-sm font-bold">{p.name}</span>
                          <Badge className={cn("text-[10px]", p.status === "مفعّل" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                            {p.status}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] border-info/30 text-info">{p.scope}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{p.description}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-muted-foreground">النمط:</span>
                          <code className="bg-muted px-2 py-0.5 rounded text-[11px] font-mono">
                            {p.segments.map(s => `[${s.name}]`).join(p.separator === "none" ? "" : p.separator)}
                          </code>
                          <span className="text-[10px] text-muted-foreground mr-2">المعيار:</span>
                          <Badge variant="outline" className="text-[10px] border-primary/20 text-primary">{p.standard}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="text-left space-y-0.5">
                          <p className="text-lg font-bold text-primary">{p.totalGenerated}</p>
                          <p className="text-[10px] text-muted-foreground">كود مولّد</p>
                        </div>
                        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditPolicy(p)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setViewPolicy(p)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ Sub Tab: Registry ═══ */}
      {subTab === "registry" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex gap-2 items-center">
              <div className="relative w-56">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالكود أو الاسم..." value={codeSearch} onChange={e => setCodeSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={codeFilterStatus} onValueChange={setCodeFilterStatus}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="معلق">معلق</SelectItem>
                  <SelectItem value="منتهي">منتهي</SelectItem>
                  <SelectItem value="ملغي">ملغي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="gap-1.5 text-xs" onClick={() => setShowGenerateDialog(true)}>
                <Plus className="h-3.5 w-3.5" /> توليد تلقائي
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setShowManualDialog(true)}>
                <PenLine className="h-3.5 w-3.5" /> إضافة يدوي
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
                setLabelPrintCodes(filteredCodes.map(c => ({ code: c.code, type: c.type, facility: c.facility, location: c.location, assignedTo: c.assignedTo })))
                setLabelPrintMode("bulk"); setLabelPrintOpen(true)
              }}>
                <Printer className="h-3.5 w-3.5" /> طباعة ملصقات
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                     <TableHead className="text-right">الكود</TableHead>
                     <TableHead className="text-right">النوع</TableHead>
                     <TableHead className="text-right">المرفق</TableHead>
                     <TableHead className="text-right">الموقع</TableHead>
                     <TableHead className="text-right">المُعيّن له</TableHead>
                     <TableHead className="text-right">الطلب المرتبط</TableHead>
                     <TableHead className="text-right">التاريخ</TableHead>
                     <TableHead className="text-right">الحالة</TableHead>
                     <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCodes.map(c => (
                    <TableRow key={c.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Barcode className="h-3.5 w-3.5 text-primary" />
                          <code className="font-mono text-xs font-bold text-primary">{c.code}</code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px]", c.type === "مفتاح" ? "border-warning/40 text-warning" : "border-info/40 text-info")}>
                          {c.type === "مفتاح" ? <Key className="h-3 w-3 ml-1" /> : <CreditCard className="h-3 w-3 ml-1" />}
                          {c.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{c.facility}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{c.location}</TableCell>
                       <TableCell className="text-xs">{c.assignedTo || "—"}</TableCell>
                       <TableCell>
                         {c.linkedRequestId ? (
                           <Badge variant="outline" className="text-[10px] border-info/30 text-info gap-1 font-mono">
                             <Link2 className="h-3 w-3" /> {c.linkedRequestId}
                           </Badge>
                         ) : <span className="text-xs text-muted-foreground">—</span>}
                       </TableCell>
                       <TableCell className="text-xs font-mono">{c.generatedDate}</TableCell>
                      <TableCell>
                        <Badge className={cn("text-[10px]", codeStatusColor(c.status))}>{c.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-0.5">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(c.code); toast.success("تم نسخ الكود") }}>
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" title="طباعة ملصق" onClick={() => {
                            setLabelPrintCodes([{ code: c.code, type: c.type, facility: c.facility, location: c.location, assignedTo: c.assignedTo }])
                            setLabelPrintMode("single"); setLabelPrintOpen(true)
                          }}>
                            <QrCode className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredCodes.length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">لا توجد أكواد مطابقة</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ═══ Sub Tab: Standards ═══ */}
      {subTab === "standards" && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5 space-y-4">
              <SectionHeader icon={<Shield className="h-4 w-4 text-primary" />} title="المعايير الدولية المعتمدة لتكويد المفاتيح والبطاقات" />
              <div className="grid gap-3">
                {standardsInfo.map((s, i) => (
                  <motion.div
                    key={s.code}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-start gap-3 p-4 rounded-xl border border-border/50 bg-muted/20"
                  >
                    <div className="p-2 rounded-lg bg-primary/10"><s.icon className="h-5 w-5 text-primary" /></div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-foreground">{s.code}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
              <Separator />
              <SectionHeader icon={<CheckCircle2 className="h-4 w-4 text-success" />} title="أفضل الممارسات المطبقة" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { title: "التسلسل الهرمي (Hierarchical Coding)", desc: "تقسيم الكود لمقاطع تعكس: النوع → المبنى → الدور → الرقم التسلسلي" },
                  { title: "منع التكرار (Unique Identification)", desc: "ضمان عدم تكرار الأكواد عبر المنشأة بالكامل مع فحص تلقائي" },
                  { title: "التوليد التلقائي (Auto-Generation)", desc: "توليد الأكواد آلياً وفق السياسة المحددة مع إمكانية التعديل اليدوي" },
                  { title: "التتبع والمراجعة (Audit Trail)", desc: "تسجيل كل عملية إنشاء أو تعديل أو حذف كود مع الختم الزمني" },
                  { title: "فصل المفاتيح حسب المستوى الأمني", desc: "تمييز مفاتيح الطوارئ والأمان عن المفاتيح العادية بأنماط خاصة" },
                  { title: "التوافق مع أنظمة الباركود (Barcode/QR)", desc: "تصميم الأكواد بطول وأحرف متوافقة مع أنظمة القراءة الآلية" },
                ].map((bp, i) => (
                  <div key={i} className="p-3 rounded-lg border border-success/20 bg-success/5 space-y-1">
                    <p className="text-xs font-bold text-success flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {bp.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{bp.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ═══ Policy Form Dialog ═══ */}
      <Dialog open={showPolicyForm} onOpenChange={v => { if (!v) { setShowPolicyForm(false); setEditPolicy(null); resetForm() } else setShowPolicyForm(true) }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Hash className="h-5 w-5 text-primary" />
              {editPolicy ? "تعديل سياسة التكويد" : "إضافة سياسة تكويد جديدة"}
            </DialogTitle>
            <DialogDescription>حدد هيكل الكود ومقاطعه وفق المعايير الدولية</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 mt-2">
            {/* Basic */}
            <SectionHeader icon={<Tag className="h-4 w-4 text-primary" />} title="معلومات السياسة" />
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>اسم السياسة *</Label>
                <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="مثال: تكويد المفاتيح الرئيسية" />
              </div>
              <div className="space-y-1.5">
                <Label>النطاق</Label>
                <Select value={formScope} onValueChange={v => setFormScope(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="الكل">الكل</SelectItem>
                    <SelectItem value="مفاتيح">مفاتيح فقط</SelectItem>
                    <SelectItem value="بطاقات">بطاقات فقط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>الوصف</Label>
                <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="وصف مختصر..." rows={2} />
              </div>
              <div className="space-y-1.5">
                <Label>المعيار المرجعي</Label>
                <Select value={formStandard} onValueChange={setFormStandard}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {standardsInfo.map(s => <SelectItem key={s.code} value={s.code}>{s.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Segments */}
            <SectionHeader icon={<Layers className="h-4 w-4 text-primary" />} title="المقاطع (Segments)" />
            <div className="space-y-3">
              {formSegments.map((seg, i) => (
                <div key={i} className="flex items-center gap-2 p-3 rounded-lg border border-border/50 bg-muted/20">
                  <div className="flex flex-col gap-0.5">
                    <Button variant="ghost" size="icon" className="h-5 w-5" disabled={i === 0} onClick={() => moveSegment(i, -1)}><ArrowUp className="h-3 w-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-5 w-5" disabled={i === formSegments.length - 1} onClick={() => moveSegment(i, 1)}><ArrowDown className="h-3 w-3" /></Button>
                  </div>
                  <Badge variant="outline" className="text-[10px] w-6 h-6 rounded-full flex items-center justify-center shrink-0">{i + 1}</Badge>
                  <div className="flex-1"><Input value={seg.name} onChange={e => updateSegment(i, "name", e.target.value)} placeholder="اسم المقطع" className="h-8 text-xs" /></div>
                  <div className="w-20"><Input type="number" min={1} max={20} value={seg.length} onChange={e => updateSegment(i, "length", +e.target.value)} className="h-8 text-xs font-mono" dir="ltr" /></div>
                  <div className="w-28">
                    <Select value={seg.type} onValueChange={v => updateSegment(i, "type", v)}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {segmentTypes.map(t => {
                          const info = segmentTypeLabels[t]
                          return <SelectItem key={t} value={t}><span className="flex items-center gap-1"><info.icon className="h-3 w-3" />{info.label}</span></SelectItem>
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  {seg.type === "ثابت" && (
                    <div className="w-20"><Input value={seg.fixedValue || ""} onChange={e => updateSegment(i, "fixedValue", e.target.value)} placeholder="القيمة" className="h-8 text-xs font-mono" dir="ltr" /></div>
                  )}
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" disabled={formSegments.length <= 1} onClick={() => removeSegment(i)}><X className="h-3.5 w-3.5" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={addSegment} disabled={formSegments.length >= 8}>
                <Plus className="h-3 w-3" /> إضافة مقطع
              </Button>
            </div>

            {/* Separator */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">الفاصل</Label>
                <Select value={formSeparator} onValueChange={setFormSeparator}>
                  <SelectTrigger className="font-mono"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-">شرطة (-)</SelectItem>
                    <SelectItem value="/">خط مائل (/)</SelectItem>
                    <SelectItem value=".">نقطة (.)</SelectItem>
                    <SelectItem value="_">شرطة سفلية (_)</SelectItem>
                    <SelectItem value="none">بدون فاصل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 flex items-end gap-3 pb-1">
                <Switch checked={formAutoGen} onCheckedChange={setFormAutoGen} />
                <Label className="text-xs">توليد تلقائي</Label>
              </div>
            </div>

            {/* Preview */}
            <div className="bg-muted/40 rounded-lg p-4 space-y-2 border border-border/30">
              <span className="text-xs font-semibold text-muted-foreground">معاينة مباشرة</span>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">النمط:</span>
                <code className="bg-background px-3 py-1 rounded text-sm font-mono border border-border">{patternPreview}</code>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">مثال:</span>
                <Badge variant="outline" className="font-mono text-sm bg-primary/5 text-primary border-primary/20 px-3">{examplePreview}</Badge>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-4">
            <Button variant="outline" onClick={() => { setShowPolicyForm(false); setEditPolicy(null); resetForm() }}>إلغاء</Button>
            <Button onClick={handleSavePolicy}>{editPolicy ? "حفظ التعديلات" : "إضافة السياسة"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Policy Detail Dialog ═══ */}
      <Dialog open={!!viewPolicy} onOpenChange={() => setViewPolicy(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              تفاصيل سياسة التكويد
            </DialogTitle>
          </DialogHeader>
          {viewPolicy && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/30 space-y-1">
                  <p className="text-[10px] text-muted-foreground">الرقم</p>
                  <p className="text-sm font-mono font-bold">{viewPolicy.id}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 space-y-1">
                  <p className="text-[10px] text-muted-foreground">الحالة</p>
                  <Badge className={cn("text-xs", viewPolicy.status === "مفعّل" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>{viewPolicy.status}</Badge>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 space-y-1">
                  <p className="text-[10px] text-muted-foreground">الاسم</p>
                  <p className="text-sm font-bold">{viewPolicy.name}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 space-y-1">
                  <p className="text-[10px] text-muted-foreground">النطاق</p>
                  <p className="text-sm">{viewPolicy.scope}</p>
                </div>
                <div className="col-span-2 p-3 rounded-lg bg-muted/30 space-y-1">
                  <p className="text-[10px] text-muted-foreground">الوصف</p>
                  <p className="text-xs">{viewPolicy.description}</p>
                </div>
              </div>

              <SectionHeader icon={<Shield className="h-4 w-4 text-primary" />} title="المعيار المرجعي" />
              <Badge variant="outline" className="text-sm border-primary/20 text-primary px-3 py-1">{viewPolicy.standard}</Badge>

              <SectionHeader icon={<Layers className="h-4 w-4 text-primary" />} title="هيكل المقاطع" />
              <div className="space-y-2">
                {viewPolicy.segments.map((s, i) => {
                  const info = segmentTypeLabels[s.type]
                  return (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg border border-border/30">
                      <Badge variant="outline" className="h-6 w-6 rounded-full text-[10px] flex items-center justify-center">{i + 1}</Badge>
                      <span className="text-sm font-medium flex-1">{s.name}</span>
                      <Badge className={cn("text-[10px]", info.color)}><info.icon className="h-3 w-3 ml-1" />{info.label}</Badge>
                      <span className="text-xs text-muted-foreground font-mono">طول: {s.length}</span>
                      {s.fixedValue && <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono">{s.fixedValue}</code>}
                    </div>
                  )
                })}
              </div>

              <div className="bg-primary/5 rounded-lg p-4 space-y-2 border border-primary/10">
                <span className="text-xs font-semibold text-primary">نمط الكود</span>
                <code className="block text-center text-lg font-mono font-bold text-primary">
                  {viewPolicy.segments.map(s => `[${s.name}]`).join(viewPolicy.separator === "none" ? "" : viewPolicy.separator)}
                </code>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-muted/30 text-center space-y-1">
                  <p className="text-lg font-bold text-primary">{viewPolicy.totalGenerated}</p>
                  <p className="text-[10px] text-muted-foreground">كود مولّد</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 text-center space-y-1">
                  <p className="text-sm font-mono">{viewPolicy.separator === "none" ? "بدون" : viewPolicy.separator}</p>
                  <p className="text-[10px] text-muted-foreground">الفاصل</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30 text-center space-y-1">
                  <p className="text-sm">{viewPolicy.autoGenerate ? "✓ تلقائي" : "✗ يدوي"}</p>
                  <p className="text-[10px] text-muted-foreground">التوليد</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══ Label Print Dialog ═══ */}
      <KeyLabelPrintDialog
        open={labelPrintOpen}
        onOpenChange={setLabelPrintOpen}
        codes={labelPrintCodes}
        mode={labelPrintMode}
      />

      {/* ═══ Generate Code Dialog ═══ */}
      <GenerateCodeDialog
        open={showGenerateDialog}
        onOpenChange={setShowGenerateDialog}
        policies={policies}
        requests={[
          { id: "KC-002", type: "بطاقة دخول", requesterName: "نورة السعيد", facility: "المبنى الرئيسي", location: "جميع الأدوار", status: "اعتماد" },
          { id: "KC-003", type: "مفتاح", requesterName: "ماجد العتيبي", facility: "مبنى الأكاديمية", location: "غرفة الكهرباء", status: "تنفيذ" },
          { id: "KC-004", type: "بطاقة دخول", requesterName: "سلطان الشهري", facility: "المبنى الرئيسي", location: "جميع المرافق", status: "إعداد" },
        ]}
        existingCodesCount={codes.length}
        existingCodes={codes.map(c => c.code)}
        onGenerate={(newCodes) => {
          const generated: GeneratedCode[] = newCodes.map((c, i) => ({
            id: String(Date.now() + i),
            code: c.code,
            policyId: c.policyId,
            type: c.type,
            facility: c.facility,
            location: c.location,
            assignedTo: c.assignedTo,
            linkedRequestId: c.linkedRequestId,
            generatedDate: new Date().toISOString().split("T")[0],
            status: "نشط" as const,
          }))
          setCodes(prev => [...prev, ...generated])
          setPolicies(prev => prev.map(p => p.id === newCodes[0]?.policyId ? { ...p, totalGenerated: p.totalGenerated + newCodes.length } : p))
        }}
      />

      {/* ═══ Manual Code Dialog ═══ */}
      <ManualCodeDialog
        open={showManualDialog}
        onOpenChange={setShowManualDialog}
        existingCodes={codes.map(c => c.code)}
        onAdd={(newCode) => {
          const manual: GeneratedCode = {
            id: String(Date.now()),
            code: newCode.code,
            policyId: "يدوي",
            type: newCode.type,
            facility: newCode.facility,
            location: newCode.location,
            assignedTo: newCode.assignedTo,
            generatedDate: new Date().toISOString().split("T")[0],
            status: "نشط",
          }
          setCodes(prev => [...prev, manual])
        }}
      />
    </div>
  )
}
