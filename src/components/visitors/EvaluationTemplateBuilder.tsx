import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Slider } from "@/components/ui/slider"
import {
  Plus, Star, GripVertical, Eye, Pencil, Trash2, Copy, MoreVertical,
  CheckCircle, Settings2, FileText, Heart, Handshake, Users,
  MessageCircle, Target, ThumbsUp, Send, List, ToggleLeft, ChevronDown,
  Hash, BarChart3, Smile, Clock, SlidersHorizontal, Type, AlignLeft,
  ArrowUpDown, Grid3X3
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"

// ========== Types ==========
export type SectionType =
  | "radio_choice"      // اختيار واحد
  | "checkbox_multi"    // اختيار متعدد
  | "yes_no"            // نعم / لا
  | "dropdown"          // قائمة منسدلة
  | "star"              // نجوم
  | "numeric_scale"     // مقياس رقمي
  | "likert"            // ليكرت
  | "satisfaction"      // مقياس الرضا
  | "frequency"         // مقياس التكرار
  | "slider"            // شريط تمرير
  | "short_text"        // نص قصير
  | "textarea"          // نص طويل
  | "ranking"           // ترتيب
  | "matrix"            // مصفوفة تقييم
  | "nps"               // مقياس التوصية NPS
  | "star_multi"        // تقييم نجوم متعدد (legacy)

export interface EvalSection {
  id: string
  title: string
  description: string
  type: SectionType
  enabled: boolean
  required: boolean
  options?: string[]
  subItems?: { label: string; enabled: boolean }[]
  // Additional config
  starCount?: number       // for star type
  scaleMin?: number        // for numeric_scale, slider
  scaleMax?: number        // for numeric_scale, slider
  scaleStep?: number       // for slider
  scaleLabels?: { min: string; max: string } // labels for scale ends
  matrixRows?: string[]    // for matrix
  matrixColumns?: string[] // for matrix
}

export interface EvalTemplate {
  id: string
  name: string
  description: string
  status: "مفعّل" | "مسودة" | "معطّل"
  welcomeTitle: string
  welcomeText: string
  thankYouText: string
  sections: EvalSection[]
  createdAt: string
  updatedAt: string
  usageCount: number
}

// ========== Scale Type Config ==========
const scaleTypeConfig: Record<SectionType, { label: string; icon: any; color: string }> = {
  radio_choice:   { label: "اختيار واحد",     icon: Target,             color: "text-blue-600" },
  checkbox_multi: { label: "اختيار متعدد",    icon: CheckCircle,        color: "text-emerald-600" },
  yes_no:         { label: "نعم / لا",         icon: ToggleLeft,         color: "text-violet-600" },
  dropdown:       { label: "قائمة منسدلة",     icon: ChevronDown,        color: "text-cyan-600" },
  star:           { label: "نجوم",             icon: Star,               color: "text-amber-500" },
  numeric_scale:  { label: "مقياس رقمي",      icon: Hash,               color: "text-indigo-600" },
  likert:         { label: "ليكرت",            icon: BarChart3,          color: "text-purple-600" },
  satisfaction:   { label: "مقياس الرضا",     icon: Smile,              color: "text-green-600" },
  frequency:      { label: "مقياس التكرار",   icon: Clock,              color: "text-orange-600" },
  slider:         { label: "شريط تمرير",      icon: SlidersHorizontal,  color: "text-pink-600" },
  short_text:     { label: "نص قصير",         icon: Type,               color: "text-slate-600" },
  textarea:       { label: "نص طويل",         icon: AlignLeft,          color: "text-slate-500" },
  ranking:        { label: "ترتيب",            icon: ArrowUpDown,        color: "text-red-600" },
  matrix:         { label: "مصفوفة تقييم",    icon: Grid3X3,            color: "text-teal-600" },
  nps:            { label: "مقياس التوصية NPS", icon: Send,              color: "text-primary" },
  star_multi:     { label: "تقييم نجوم متعدد", icon: Star,              color: "text-amber-500" },
}

const likertOptions = ["أوافق بشدة", "أوافق", "محايد", "لا أوافق", "لا أوافق بشدة"]
const satisfactionOptions = ["راضٍ جداً", "راضٍ", "محايد", "غير راضٍ", "غير راضٍ بشدة"]
const frequencyOptions = ["دائماً", "غالباً", "أحياناً", "نادراً", "أبداً"]

// ========== Default Sections ==========
const defaultSections: EvalSection[] = [
  {
    id: "overall_rating", title: "التقييم العام للزيارة",
    description: "كيف تقيم تجربتك بشكل عام أثناء زيارتك للجمعية؟",
    type: "star", enabled: true, required: true, starCount: 5,
  },
  {
    id: "best_aspect", title: "أكثر ما أعجبك في الزيارة",
    description: "أي جانب من الزيارة كان الأكثر تأثيرًا بالنسبة لك؟",
    type: "radio_choice", enabled: true, required: false,
    options: ["التعريف برسالة الجمعية", "برامج رعاية الأيتام", "المشاريع التنموية", "الأنشطة التعليمية", "الأنشطة الرياضية", "تنظيم الزيارة", "عرض إنجازات الجمعية"],
  },
  {
    id: "detailed_ratings", title: "تقييم عناصر الزيارة",
    description: "كيف تقيم الجوانب التالية من زيارتك؟",
    type: "star_multi", enabled: true, required: false,
    subItems: [
      { label: "حسن الاستقبال والترحيب", enabled: true },
      { label: "وضوح العرض التعريفي بالجمعية", enabled: true },
      { label: "تنظيم الزيارة والجولة", enabled: true },
      { label: "وضوح البرامج والمشاريع", enabled: true },
      { label: "احترافية فريق العمل", enabled: true },
      { label: "بيئة ومرافق الجمعية", enabled: true },
      { label: "سهولة التواصل مع الجمعية", enabled: true },
    ],
  },
  {
    id: "interest_areas", title: "مستوى اهتمام الزائر",
    description: "بعد زيارتك للجمعية، ما أكثر ما قد تهتم به مستقبلاً؟",
    type: "checkbox_multi", enabled: true, required: false,
    options: ["التبرع للجمعية", "المشاركة في الشراكات", "التطوع", "حضور فعاليات الجمعية", "متابعة أخبار الجمعية", "الاطلاع فقط"],
  },
  {
    id: "support_likelihood", title: "احتمالية دعم الجمعية",
    description: "ما مدى احتمالية دعمك للجمعية مستقبلاً؟",
    type: "radio_choice", enabled: true, required: false,
    options: ["مرتفعة جداً", "مرتفعة", "متوسطة", "منخفضة"],
  },
  {
    id: "nps", title: "توصية الجمعية للآخرين",
    description: "ما مدى احتمالية أن توصي الآخرين بزيارة أو دعم الجمعية؟",
    type: "nps", enabled: true, required: false,
  },
  {
    id: "suggestions", title: "الملاحظات والاقتراحات",
    description: "هل لديك أي ملاحظات أو اقتراحات لتحسين تجربة الزيارة أو برامج الجمعية؟",
    type: "textarea", enabled: true, required: false,
  },
]

const STORAGE_KEY = "eval_templates"

function loadTemplates(): EvalTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveTemplates(templates: EvalTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}

function createDefaultSection(type: SectionType): EvalSection {
  const cfg = scaleTypeConfig[type]
  const base: EvalSection = {
    id: crypto.randomUUID(), title: cfg.label, description: "",
    type, enabled: true, required: false,
  }
  switch (type) {
    case "radio_choice": return { ...base, options: ["خيار 1", "خيار 2", "خيار 3"] }
    case "checkbox_multi": return { ...base, options: ["خيار 1", "خيار 2", "خيار 3"] }
    case "yes_no": return base
    case "dropdown": return { ...base, options: ["خيار 1", "خيار 2", "خيار 3"] }
    case "star": return { ...base, starCount: 5 }
    case "numeric_scale": return { ...base, scaleMin: 1, scaleMax: 10, scaleLabels: { min: "ضعيف", max: "ممتاز" } }
    case "likert": return { ...base, options: [...likertOptions], subItems: [{ label: "العبارة 1", enabled: true }] }
    case "satisfaction": return { ...base, options: [...satisfactionOptions], subItems: [{ label: "العنصر 1", enabled: true }] }
    case "frequency": return { ...base, options: [...frequencyOptions], subItems: [{ label: "العنصر 1", enabled: true }] }
    case "slider": return { ...base, scaleMin: 0, scaleMax: 100, scaleStep: 1, scaleLabels: { min: "أدنى", max: "أعلى" } }
    case "short_text": return base
    case "textarea": return base
    case "ranking": return { ...base, options: ["العنصر 1", "العنصر 2", "العنصر 3"] }
    case "matrix": return { ...base, matrixRows: ["العنصر 1", "العنصر 2"], matrixColumns: ["ضعيف", "مقبول", "جيد", "ممتاز"] }
    case "nps": return base
    case "star_multi": return { ...base, subItems: [{ label: "العنصر 1", enabled: true }] }
    default: return base
  }
}

// ========== Preview Renderers ==========
function SectionPreview({ section }: { section: EvalSection }) {
  switch (section.type) {
    case "star":
      return (
        <div className="flex justify-center gap-2 py-2">
          {Array.from({ length: section.starCount || 5 }, (_, i) => (
            <Star key={i} className="h-8 w-8 text-muted-foreground/20" />
          ))}
        </div>
      )

    case "star_multi":
      return (
        <div className="space-y-2">
          {section.subItems?.filter(si => si.enabled).map(si => (
            <div key={si.label} className="flex items-center justify-between">
              <span className="text-xs">{si.label}</span>
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(i => <Star key={i} className="h-4 w-4 text-muted-foreground/20" />)}
              </div>
            </div>
          ))}
        </div>
      )

    case "radio_choice":
      return (
        <div className="space-y-1.5">
          {section.options?.map(opt => (
            <div key={opt} className="flex items-center gap-2 p-2 rounded border border-border/50">
              <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              <span className="text-xs">{opt}</span>
            </div>
          ))}
        </div>
      )

    case "checkbox_multi":
      return (
        <div className="space-y-1.5">
          {section.options?.map(opt => (
            <div key={opt} className="flex items-center gap-2 p-2 rounded border border-border/50">
              <div className="w-4 h-4 rounded border-2 border-muted-foreground/30 shrink-0" />
              <span className="text-xs">{opt}</span>
            </div>
          ))}
        </div>
      )

    case "yes_no":
      return (
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border-2 border-primary/20 bg-primary/5 text-center text-sm font-medium text-primary">نعم ✓</div>
          <div className="p-3 rounded-lg border-2 border-destructive/20 bg-destructive/5 text-center text-sm font-medium text-destructive">لا ✗</div>
        </div>
      )

    case "dropdown":
      return (
        <div className="border rounded-md p-2.5 flex items-center justify-between bg-muted/20">
          <span className="text-xs text-muted-foreground">اختر من القائمة...</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </div>
      )

    case "numeric_scale": {
      const min = section.scaleMin ?? 1
      const max = section.scaleMax ?? 10
      const count = Math.min(max - min + 1, 11)
      return (
        <div className="space-y-2">
          <div className="flex gap-1">
            {Array.from({ length: count }, (_, i) => min + i).map(n => (
              <div key={n} className="flex-1 h-9 rounded text-xs font-bold flex items-center justify-center border border-border/50 bg-muted/20">
                {n}
              </div>
            ))}
          </div>
          {section.scaleLabels && (
            <div className="flex justify-between text-[10px] text-muted-foreground px-1">
              <span>{section.scaleLabels.max}</span>
              <span>{section.scaleLabels.min}</span>
            </div>
          )}
        </div>
      )
    }

    case "likert":
    case "satisfaction":
    case "frequency": {
      const cols = section.options || (section.type === "likert" ? likertOptions : section.type === "satisfaction" ? satisfactionOptions : frequencyOptions)
      const rows = section.subItems?.filter(si => si.enabled) || []
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="text-start p-2 border-b border-border/50 w-1/4"></th>
                {cols.map(c => <th key={c} className="p-2 text-center border-b border-border/50 font-medium">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.label} className="border-b border-border/30">
                  <td className="p-2 font-medium">{r.label}</td>
                  {cols.map(c => (
                    <td key={c} className="p-2 text-center">
                      <div className="w-4 h-4 mx-auto rounded-full border-2 border-muted-foreground/30" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }

    case "slider":
      return (
        <div className="space-y-3 py-2 px-2">
          <Slider defaultValue={[50]} max={section.scaleMax ?? 100} min={section.scaleMin ?? 0} step={section.scaleStep ?? 1} disabled />
          {section.scaleLabels && (
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>{section.scaleLabels.max} ({section.scaleMax ?? 100})</span>
              <span>{section.scaleLabels.min} ({section.scaleMin ?? 0})</span>
            </div>
          )}
        </div>
      )

    case "short_text":
      return <div className="border rounded-md p-2.5 bg-muted/20 text-xs text-muted-foreground">إجابة نصية قصيرة...</div>

    case "textarea":
      return <div className="border rounded-lg p-3 bg-muted/20 text-xs text-muted-foreground min-h-[60px]">حقل نص مفتوح...</div>

    case "ranking":
      return (
        <div className="space-y-1.5">
          {section.options?.map((opt, i) => (
            <div key={opt} className="flex items-center gap-2 p-2 rounded border border-border/50 bg-muted/10">
              <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40" />
              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
              <span className="text-xs">{opt}</span>
            </div>
          ))}
        </div>
      )

    case "matrix":
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="text-start p-2 border-b border-border/50"></th>
                {section.matrixColumns?.map(c => <th key={c} className="p-2 text-center border-b border-border/50 font-medium">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {section.matrixRows?.map(r => (
                <tr key={r} className="border-b border-border/30">
                  <td className="p-2 font-medium">{r}</td>
                  {section.matrixColumns?.map(c => (
                    <td key={c} className="p-2 text-center">
                      <div className="w-4 h-4 mx-auto rounded-full border-2 border-muted-foreground/30" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )

    case "nps":
      return (
        <div className="flex gap-1">
          {Array.from({ length: 11 }, (_, i) => i).map(n => (
            <div key={n} className={cn("flex-1 h-8 rounded text-[10px] font-bold flex items-center justify-center border",
              n <= 6 ? "bg-destructive/5 border-destructive/20 text-destructive" :
              n <= 8 ? "bg-secondary/5 border-secondary/20 text-secondary" :
              "bg-primary/5 border-primary/20 text-primary"
            )}>{n}</div>
          ))}
        </div>
      )

    default:
      return null
  }
}

// ========== Section Editor (extra fields based on type) ==========
function SectionExtraEditor({ section, onChange }: { section: EvalSection; onChange: (s: EvalSection) => void }) {
  const hasOptions = ["radio_choice", "checkbox_multi", "dropdown", "ranking"].includes(section.type)
  const hasSubItems = ["star_multi", "likert", "satisfaction", "frequency"].includes(section.type)
  const hasMatrix = section.type === "matrix"
  const hasStar = section.type === "star"
  const hasScale = ["numeric_scale", "slider"].includes(section.type)
  const hasScaleLabels = ["numeric_scale", "slider"].includes(section.type)

  return (
    <div className="space-y-4">
      {/* Star count */}
      {hasStar && (
        <div>
          <Label className="text-xs">عدد النجوم</Label>
          <Select value={String(section.starCount || 5)} onValueChange={v => onChange({ ...section, starCount: parseInt(v) })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {[3,4,5,7,10].map(n => <SelectItem key={n} value={String(n)}>{n} نجوم</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Scale config */}
      {hasScale && (
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label className="text-xs">الحد الأدنى</Label>
            <Input type="number" value={section.scaleMin ?? 0} onChange={e => onChange({ ...section, scaleMin: parseInt(e.target.value) || 0 })} />
          </div>
          <div>
            <Label className="text-xs">الحد الأقصى</Label>
            <Input type="number" value={section.scaleMax ?? 10} onChange={e => onChange({ ...section, scaleMax: parseInt(e.target.value) || 10 })} />
          </div>
          {section.type === "slider" && (
            <div>
              <Label className="text-xs">الخطوة</Label>
              <Input type="number" value={section.scaleStep ?? 1} onChange={e => onChange({ ...section, scaleStep: parseInt(e.target.value) || 1 })} />
            </div>
          )}
        </div>
      )}

      {/* Scale labels */}
      {hasScaleLabels && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">تسمية الأدنى</Label>
            <Input value={section.scaleLabels?.min ?? ""} onChange={e => onChange({ ...section, scaleLabels: { ...section.scaleLabels!, min: e.target.value } })} />
          </div>
          <div>
            <Label className="text-xs">تسمية الأقصى</Label>
            <Input value={section.scaleLabels?.max ?? ""} onChange={e => onChange({ ...section, scaleLabels: { ...section.scaleLabels!, max: e.target.value } })} />
          </div>
        </div>
      )}

      {/* Options editor */}
      {hasOptions && section.options && (
        <div className="space-y-2">
          <Label className="text-xs">الخيارات</Label>
          {section.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              {section.type === "ranking" && <span className="text-[10px] text-muted-foreground font-bold w-5">{i+1}.</span>}
              <Input value={opt} onChange={e => {
                const newOpts = [...section.options!]; newOpts[i] = e.target.value
                onChange({ ...section, options: newOpts })
              }} className="flex-1" />
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => {
                onChange({ ...section, options: section.options!.filter((_, idx) => idx !== i) })
              }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
            onChange({ ...section, options: [...(section.options || []), "خيار جديد"] })
          }}><Plus className="h-3 w-3" /> إضافة خيار</Button>
        </div>
      )}

      {/* Likert/Satisfaction/Frequency column labels */}
      {hasSubItems && section.options && (
        <div className="space-y-2">
          <Label className="text-xs">أعمدة المقياس</Label>
          {section.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={opt} onChange={e => {
                const newOpts = [...section.options!]; newOpts[i] = e.target.value
                onChange({ ...section, options: newOpts })
              }} className="flex-1" />
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => {
                onChange({ ...section, options: section.options!.filter((_, idx) => idx !== i) })
              }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
            onChange({ ...section, options: [...(section.options || []), "عمود جديد"] })
          }}><Plus className="h-3 w-3" /> إضافة عمود</Button>
        </div>
      )}

      {/* Sub items (rows) */}
      {hasSubItems && section.subItems && (
        <div className="space-y-2">
          <Label className="text-xs">عناصر التقييم (صفوف)</Label>
          {section.subItems.map((si, i) => (
            <div key={i} className="flex items-center gap-2">
              <Switch checked={si.enabled} onCheckedChange={() => {
                const items = [...section.subItems!]; items[i] = { ...items[i], enabled: !items[i].enabled }
                onChange({ ...section, subItems: items })
              }} className="scale-75" />
              <Input value={si.label} onChange={e => {
                const items = [...section.subItems!]; items[i] = { ...items[i], label: e.target.value }
                onChange({ ...section, subItems: items })
              }} className={cn("flex-1", !si.enabled && "opacity-50")} />
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => {
                onChange({ ...section, subItems: section.subItems!.filter((_, idx) => idx !== i) })
              }}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
            onChange({ ...section, subItems: [...(section.subItems || []), { label: "عنصر جديد", enabled: true }] })
          }}><Plus className="h-3 w-3" /> إضافة عنصر</Button>
        </div>
      )}

      {/* Matrix editor */}
      {hasMatrix && (
        <>
          <div className="space-y-2">
            <Label className="text-xs">صفوف المصفوفة</Label>
            {section.matrixRows?.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input value={r} onChange={e => {
                  const rows = [...(section.matrixRows || [])]; rows[i] = e.target.value
                  onChange({ ...section, matrixRows: rows })
                }} className="flex-1" />
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => {
                  onChange({ ...section, matrixRows: section.matrixRows!.filter((_, idx) => idx !== i) })
                }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
              onChange({ ...section, matrixRows: [...(section.matrixRows || []), "صف جديد"] })
            }}><Plus className="h-3 w-3" /> إضافة صف</Button>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">أعمدة المصفوفة</Label>
            {section.matrixColumns?.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input value={c} onChange={e => {
                  const cols = [...(section.matrixColumns || [])]; cols[i] = e.target.value
                  onChange({ ...section, matrixColumns: cols })
                }} className="flex-1" />
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => {
                  onChange({ ...section, matrixColumns: section.matrixColumns!.filter((_, idx) => idx !== i) })
                }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
              onChange({ ...section, matrixColumns: [...(section.matrixColumns || []), "عمود جديد"] })
            }}><Plus className="h-3 w-3" /> إضافة عمود</Button>
          </div>
        </>
      )}
    </div>
  )
}

// ========== Main Component ==========
export function EvaluationTemplateBuilder() {
  const [templates, setTemplates] = useState<EvalTemplate[]>(loadTemplates)
  const [showBuilder, setShowBuilder] = useState(false)
  const [showPreview, setShowPreview] = useState<EvalTemplate | null>(null)
  const [editingTemplate, setEditingTemplate] = useState<EvalTemplate | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [showAddSection, setShowAddSection] = useState(false)

  // Builder state
  const [builderName, setBuilderName] = useState("")
  const [builderDesc, setBuilderDesc] = useState("")
  const [builderWelcomeTitle, setBuilderWelcomeTitle] = useState("تقييم زيارتك للجمعية")
  const [builderWelcomeText, setBuilderWelcomeText] = useState("شكرًا لزيارتك جمعية أبناء لرعاية الأيتام.\nنأمل أن تكون زيارتك تجربة مميزة ومُلهمة.\nنقدر مشاركتك لتقييمك لمساعدتنا في تطوير خدماتنا.")
  const [builderThankYou, setBuilderThankYou] = useState("نشكرك على مشاركتك تقييمك.\nملاحظاتك تساعدنا في تطوير خدماتنا لخدمة الأيتام بشكل أفضل.")
  const [builderSections, setBuilderSections] = useState<EvalSection[]>(JSON.parse(JSON.stringify(defaultSections)))
  const [editingSection, setEditingSection] = useState<EvalSection | null>(null)

  const resetBuilder = () => {
    setBuilderName(""); setBuilderDesc("")
    setBuilderWelcomeTitle("تقييم زيارتك للجمعية")
    setBuilderWelcomeText("شكرًا لزيارتك جمعية أبناء لرعاية الأيتام.\nنأمل أن تكون زيارتك تجربة مميزة ومُلهمة.\nنقدر مشاركتك لتقييمك لمساعدتنا في تطوير خدماتنا.")
    setBuilderThankYou("نشكرك على مشاركتك تقييمك.\nملاحظاتك تساعدنا في تطوير خدماتنا لخدمة الأيتام بشكل أفضل.")
    setBuilderSections(JSON.parse(JSON.stringify(defaultSections)))
    setEditingTemplate(null)
  }

  const openBuilder = (template?: EvalTemplate) => {
    if (template) {
      setEditingTemplate(template)
      setBuilderName(template.name); setBuilderDesc(template.description)
      setBuilderWelcomeTitle(template.welcomeTitle); setBuilderWelcomeText(template.welcomeText)
      setBuilderThankYou(template.thankYouText)
      setBuilderSections(JSON.parse(JSON.stringify(template.sections)))
    } else { resetBuilder() }
    setShowBuilder(true)
  }

  const toggleSection = (id: string) => setBuilderSections(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s))
  const removeSection = (id: string) => setBuilderSections(prev => prev.filter(s => s.id !== id))

  const addNewSection = (type: SectionType) => {
    setBuilderSections(prev => [...prev, createDefaultSection(type)])
    setShowAddSection(false)
    toast.success(`تم إضافة قسم: ${scaleTypeConfig[type].label}`)
  }

  const updateSection = (updated: EvalSection) => {
    setBuilderSections(prev => prev.map(s => s.id === updated.id ? updated : s))
    setEditingSection(updated)
  }

  const saveTemplate = () => {
    if (!builderName.trim()) { toast.error("يرجى إدخال اسم القالب"); return }
    if (builderSections.filter(s => s.enabled).length === 0) { toast.error("يرجى تفعيل قسم واحد على الأقل"); return }
    const now = new Date().toISOString()
    if (editingTemplate) {
      const updated = templates.map(t => t.id === editingTemplate.id ? {
        ...t, name: builderName, description: builderDesc, welcomeTitle: builderWelcomeTitle,
        welcomeText: builderWelcomeText, thankYouText: builderThankYou, sections: builderSections, updatedAt: now,
      } : t)
      setTemplates(updated); saveTemplates(updated); toast.success("تم تحديث القالب بنجاح")
    } else {
      const newT: EvalTemplate = {
        id: crypto.randomUUID(), name: builderName, description: builderDesc, status: "مفعّل",
        welcomeTitle: builderWelcomeTitle, welcomeText: builderWelcomeText, thankYouText: builderThankYou,
        sections: builderSections, createdAt: now, updatedAt: now, usageCount: 0,
      }
      const updated = [...templates, newT]; setTemplates(updated); saveTemplates(updated); toast.success("تم إنشاء القالب بنجاح")
    }
    setShowBuilder(false); resetBuilder()
  }

  const duplicateTemplate = (t: EvalTemplate) => {
    const copy: EvalTemplate = { ...JSON.parse(JSON.stringify(t)), id: crypto.randomUUID(), name: `${t.name} (نسخة)`, status: "مسودة", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), usageCount: 0 }
    const updated = [...templates, copy]; setTemplates(updated); saveTemplates(updated); toast.success("تم نسخ القالب")
  }

  const deleteTemplate = (id: string) => {
    const updated = templates.filter(t => t.id !== id); setTemplates(updated); saveTemplates(updated); setDeleteConfirm(null); toast.success("تم حذف القالب")
  }

  const toggleStatus = (id: string) => {
    const updated = templates.map(t => t.id !== id ? t : { ...t, status: (t.status === "مفعّل" ? "معطّل" : "مفعّل") as any, updatedAt: new Date().toISOString() })
    setTemplates(updated); saveTemplates(updated)
  }

  const enabledSections = builderSections.filter(s => s.enabled)
  const addableSectionTypes: SectionType[] = ["radio_choice", "checkbox_multi", "yes_no", "dropdown", "star", "numeric_scale", "likert", "satisfaction", "frequency", "slider", "short_text", "textarea", "ranking", "matrix", "nps", "star_multi"]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm flex items-center gap-2"><Settings2 className="h-4 w-4 text-primary" /> قوالب التقييم</h3>
          <p className="text-xs text-muted-foreground mt-0.5">إنشاء وإدارة قوالب تقييم الزوار بمقاييس متعددة وتخصيصها قبل الإرسال</p>
        </div>
        <Button onClick={() => openBuilder()} className="gap-2 btn-brand-submit" size="sm"><Plus className="h-4 w-4" /> قالب جديد</Button>
      </div>

      {/* Templates List */}
      {templates.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p className="font-medium">لا توجد قوالب تقييم بعد</p>
            <p className="text-xs mt-1">أنشئ قالب تقييم جديد بمقاييس متنوعة (نجوم، ليكرت، مصفوفة، NPS...)</p>
            <Button onClick={() => openBuilder()} className="mt-4 gap-2" variant="outline"><Plus className="h-4 w-4" /> إنشاء قالب</Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start w-[40px]">#</TableHead>
                  <TableHead className="text-start">اسم القالب</TableHead>
                  <TableHead className="text-start">الأقسام</TableHead>
                  <TableHead className="text-start">المقاييس</TableHead>
                  <TableHead className="text-start">الحالة</TableHead>
                  <TableHead className="text-start">آخر تحديث</TableHead>
                  <TableHead className="text-start w-[80px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((t, idx) => {
                  const uniqueTypes = [...new Set(t.sections.filter(s => s.enabled).map(s => s.type))]
                  return (
                    <TableRow key={t.id} className="hover:bg-muted/50">
                      <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell>
                        <p className="font-medium text-sm">{t.name}</p>
                        {t.description && <p className="text-[10px] text-muted-foreground">{t.description}</p>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">{t.sections.filter(s => s.enabled).length} أقسام</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {uniqueTypes.slice(0, 3).map(type => (
                            <Badge key={type} variant="outline" className="text-[9px] h-4">{scaleTypeConfig[type]?.label}</Badge>
                          ))}
                          {uniqueTypes.length > 3 && <Badge variant="outline" className="text-[9px] h-4">+{uniqueTypes.length - 3}</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn("text-[10px]", t.status === "مفعّل" ? "bg-primary/15 text-primary border-primary/30" : t.status === "مسودة" ? "bg-secondary/15 text-secondary border-secondary/30" : "bg-muted text-muted-foreground")}>{t.status}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">{new Date(t.updatedAt).toLocaleDateString("ar-SA")}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setShowPreview(t)} className="gap-2"><Eye className="h-3.5 w-3.5" /> معاينة</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openBuilder(t)} className="gap-2"><Pencil className="h-3.5 w-3.5" /> تعديل</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => duplicateTemplate(t)} className="gap-2"><Copy className="h-3.5 w-3.5" /> نسخ</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleStatus(t.id)} className="gap-2"><Settings2 className="h-3.5 w-3.5" /> {t.status === "مفعّل" ? "تعطيل" : "تفعيل"}</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDeleteConfirm(t.id)} className="gap-2 text-destructive"><Trash2 className="h-3.5 w-3.5" /> حذف</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ========== BUILDER SHEET ========== */}
      <Sheet open={showBuilder} onOpenChange={o => { if (!o) { setShowBuilder(false); resetBuilder() } }}>
        <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="dialog-header-brand">
              <Settings2 className="h-5 w-5" />
              {editingTemplate ? "تعديل القالب" : "إنشاء قالب تقييم جديد"}
            </SheetTitle>
          </SheetHeader>

          <div className="space-y-5 pt-4">
            {/* Basic Info */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2"><span className="section-number">1</span><span className="section-title">معلومات القالب</span></div>
              <div className="grid grid-cols-1 gap-3">
                <div><Label className="text-xs">اسم القالب <span className="text-destructive">*</span></Label><Input value={builderName} onChange={e => setBuilderName(e.target.value)} placeholder="مثال: تقييم زيارة جمعية أبناء" /></div>
                <div><Label className="text-xs">وصف القالب</Label><Input value={builderDesc} onChange={e => setBuilderDesc(e.target.value)} placeholder="وصف مختصر للقالب" /></div>
              </div>
            </div>

            {/* Welcome Message */}
            <div className="form-container gold space-y-3">
              <div className="flex items-center gap-2"><span className="section-number gold">2</span><span className="section-title gold">المقدمة الترحيبية</span></div>
              <div className="space-y-3">
                <div><Label className="text-xs">عنوان الترحيب</Label><Input value={builderWelcomeTitle} onChange={e => setBuilderWelcomeTitle(e.target.value)} /></div>
                <div><Label className="text-xs">نص الترحيب</Label><Textarea value={builderWelcomeText} onChange={e => setBuilderWelcomeText(e.target.value)} rows={3} /></div>
              </div>
            </div>

            {/* Sections Builder */}
            <div className="form-container space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><span className="section-number">3</span><span className="section-title">أقسام التقييم</span></div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">{enabledSections.length} / {builderSections.length} مفعّل</Badge>
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs h-7" onClick={() => setShowAddSection(true)}>
                    <Plus className="h-3 w-3" /> إضافة بند
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">فعّل أو عطّل الأقسام وخصص الأسئلة والخيارات. اضغط "إضافة بند" لإضافة مقياس جديد.</p>

              <div className="space-y-2">
                {builderSections.map((section) => {
                  const cfg = scaleTypeConfig[section.type]
                  const Icon = cfg?.icon || FileText
                  return (
                    <div key={section.id} className={cn("rounded-lg border transition-all", section.enabled ? "border-primary/30 bg-card" : "border-border/50 bg-muted/30 opacity-70")}>
                      <div className="flex items-center gap-3 p-3">
                        <GripVertical className="h-4 w-4 text-muted-foreground/40 cursor-grab" />
                        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", section.enabled ? "bg-primary/10" : "bg-muted")}>
                          <Icon className={cn("h-4 w-4", section.enabled ? cfg?.color || "text-primary" : "text-muted-foreground")} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{section.title}</p>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[9px] h-4">{cfg?.label}</Badge>
                            {section.required && <Badge variant="destructive" className="text-[9px] h-4">إلزامي</Badge>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {section.enabled && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1" onClick={() => setEditingSection({ ...section })}>
                              <Pencil className="h-3 w-3" /> تخصيص
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive/60 hover:text-destructive" onClick={() => removeSection(section.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                          <Switch checked={section.enabled} onCheckedChange={() => toggleSection(section.id)} className="scale-75" />
                        </div>
                      </div>
                      {section.enabled && (section.options || section.subItems) && (
                        <div className="px-3 pb-3 pt-0">
                          <div className="flex flex-wrap gap-1">
                            {section.options?.slice(0, 5).map((opt, i) => <Badge key={i} variant="outline" className="text-[10px] h-5">{opt}</Badge>)}
                            {(section.options?.length || 0) > 5 && <Badge variant="outline" className="text-[10px] h-5 opacity-50">+{(section.options?.length || 0) - 5}</Badge>}
                            {section.subItems?.filter(si => si.enabled).slice(0, 4).map((si, i) => <Badge key={i} variant="outline" className="text-[10px] h-5">{si.label}</Badge>)}
                            {(section.subItems?.filter(si => si.enabled).length || 0) > 4 && <Badge variant="outline" className="text-[10px] h-5 opacity-50">+{(section.subItems?.filter(si => si.enabled).length || 0) - 4}</Badge>}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Thank You */}
            <div className="form-container gold space-y-3">
              <div className="flex items-center gap-2"><span className="section-number gold">4</span><span className="section-title gold">رسالة الشكر بعد الإرسال</span></div>
              <Textarea value={builderThankYou} onChange={e => setBuilderThankYou(e.target.value)} rows={2} />
            </div>

            {/* Actions */}
            <div className="dialog-footer">
              <Button variant="outline" onClick={() => { setShowBuilder(false); resetBuilder() }}>إلغاء</Button>
              <Button variant="outline" className="gap-2" onClick={() => {
                setShowPreview({ id: "preview", name: builderName || "معاينة", description: builderDesc, status: "مسودة", welcomeTitle: builderWelcomeTitle, welcomeText: builderWelcomeText, thankYouText: builderThankYou, sections: builderSections, createdAt: "", updatedAt: "", usageCount: 0 })
              }}><Eye className="h-4 w-4" /> معاينة</Button>
              <Button onClick={saveTemplate} className="btn-brand-submit gap-2 px-8">
                <CheckCircle className="h-4 w-4" /> {editingTemplate ? "حفظ التعديلات" : "حفظ القالب"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ========== ADD SECTION DIALOG ========== */}
      <Dialog open={showAddSection} onOpenChange={setShowAddSection}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand"><Plus className="h-5 w-5" /> إضافة بند تقييم جديد</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">اختر نوع المقياس المطلوب لإضافته إلى القالب</p>
          <div className="grid grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
            {addableSectionTypes.map(type => {
              const cfg = scaleTypeConfig[type]
              const Icon = cfg.icon
              return (
                <button key={type} onClick={() => addNewSection(type)}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-primary/5 text-start transition-all group">
                  <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                    <Icon className={cn("h-4 w-4", cfg.color)} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{cfg.label}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== SECTION EDIT DIALOG ========== */}
      <Dialog open={!!editingSection} onOpenChange={o => !o && setEditingSection(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <Pencil className="h-5 w-5" /> تخصيص: {editingSection?.title}
            </DialogTitle>
          </DialogHeader>
          {editingSection && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <div>
                <Label className="text-xs">عنوان القسم</Label>
                <Input value={editingSection.title} onChange={e => updateSection({ ...editingSection, title: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">وصف القسم</Label>
                <Textarea value={editingSection.description} onChange={e => updateSection({ ...editingSection, description: e.target.value })} rows={2} />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">إلزامي</Label>
                <Switch checked={editingSection.required} onCheckedChange={() => updateSection({ ...editingSection, required: !editingSection.required })} />
              </div>
              <div>
                <Label className="text-xs">نوع المقياس</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs gap-1.5">
                    {(() => { const Icon = scaleTypeConfig[editingSection.type]?.icon || FileText; return <Icon className="h-3 w-3" /> })()}
                    {scaleTypeConfig[editingSection.type]?.label}
                  </Badge>
                </div>
              </div>
              <SectionExtraEditor section={editingSection} onChange={updateSection} />
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => {
              if (editingSection) setBuilderSections(prev => prev.map(s => s.id === editingSection.id ? editingSection : s))
              setEditingSection(null)
            }}>تم</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== PREVIEW SHEET ========== */}
      <Sheet open={!!showPreview} onOpenChange={o => !o && setShowPreview(null)}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {showPreview && (
            <div className="space-y-4 pt-4">
              <SheetHeader>
                <SheetTitle className="dialog-header-brand"><Eye className="h-5 w-5" /> معاينة القالب: {showPreview.name}</SheetTitle>
              </SheetHeader>
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-5 text-center space-y-2">
                  <h3 className="text-lg font-bold text-primary">{showPreview.welcomeTitle}</h3>
                  <p className="text-xs text-muted-foreground whitespace-pre-line">{showPreview.welcomeText}</p>
                </CardContent>
              </Card>
              {showPreview.sections.filter(s => s.enabled).map((section, idx) => {
                const cfg = scaleTypeConfig[section.type]
                return (
                  <Card key={section.id} className="border-border/60">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className={cn("w-7 h-7 rounded-full text-sm font-bold flex items-center justify-center text-primary-foreground", idx % 2 === 0 ? "bg-primary" : "bg-secondary")}>{idx + 1}</span>
                        <h4 className="font-bold text-sm">{section.title}</h4>
                        {section.required && <Badge variant="destructive" className="text-[9px] h-4">إلزامي</Badge>}
                        <Badge variant="outline" className="text-[9px] h-4 mr-auto">{cfg?.label}</Badge>
                      </div>
                      {section.description && <p className="text-xs text-muted-foreground">{section.description}</p>}
                      <SectionPreview section={section} />
                    </CardContent>
                  </Card>
                )
              })}
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-5 text-center space-y-2">
                  <CheckCircle className="h-8 w-8 text-primary mx-auto" />
                  <p className="text-sm whitespace-pre-line">{showPreview.thankYouText}</p>
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ========== DELETE CONFIRM ========== */}
      <Dialog open={!!deleteConfirm} onOpenChange={o => !o && setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="text-destructive flex items-center gap-2"><Trash2 className="h-5 w-5" /> تأكيد حذف القالب</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">هل أنت متأكد من حذف هذا القالب؟</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>إلغاء</Button>
            <Button variant="destructive" onClick={() => deleteConfirm && deleteTemplate(deleteConfirm)} className="gap-2"><Trash2 className="h-4 w-4" /> حذف</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export { loadTemplates, saveTemplates, defaultSections }
