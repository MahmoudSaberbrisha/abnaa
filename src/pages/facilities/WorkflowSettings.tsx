// cache-bust
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/sonner"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import React, { useState, useCallback, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import {
  GitBranch, Settings2, Search, Plus, Pencil, Trash2, Eye, ChevronLeft, ChevronDown,
  ArrowLeftRight, Users, Timer, ShieldCheck, AlertTriangle, CheckCircle2, Play,
  Clock, FileText, Copy, Lock, Unlock, Building, Wrench, Key, Bell,
  MessageSquareWarning, Shield, Sparkles, Package, ClipboardCheck, RotateCcw,
  Zap, FolderOpen, ChevronRight, Brain, Loader2, TrendingUp, Workflow,
  LayoutGrid, Activity, Layers, FileCheck, BarChart3} from "lucide-react"
// ─── Types ───
interface WorkflowStage {
  id: string
  name: string
  order: number
  role: string
  backupRole: string
  slaDays: number
  slaUnit: "ساعة" | "يوم عمل" | "يوم"
  canReject: boolean
  canDelegate: boolean
  canReturn: boolean
  autoEscalate: boolean
  escalateAfter: number
  escalateTo: string
  requiredFields: string[]
  notes: string
  color: string
}

interface FormWorkflow {
  id: string
  formCode: string
  formName: string
  department: string
  category: string
  stages: WorkflowStage[]
  isActive: boolean
  version: number
}

// ─── Constants ───
const jobTitles = [
  "الموظف / مقدم الطلب",
  "مسؤول تشغيل المرافق والخدمات التشغيلية",
  "مشرف وحدة كفاءة الانفاق وإدارة المبنى",
  "مدير القسم",
  "مدير الإدارة",
  "المدير العام",
  "المدير المالي",
  "مدير الأصول",
  "مدير العمليات",
  "مدير المشروع",
  "مدير الصيانة",
  "فني الصيانة",
  "لجنة الفحص",
  "لجنة الجرد",
  "المُقيّم المعتمد",
  "مسؤول السلامة",
  "مسؤول الأمن",
  "أمين المستودع",
  "المحاسب",
]

const stageColors = [
  { value: "sky", label: "أزرق سماوي", cls: "bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-400", dot: "bg-sky-500", glow: "shadow-sky-500/20" },
  { value: "amber", label: "ذهبي", cls: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400", dot: "bg-amber-500", glow: "shadow-amber-500/20" },
  { value: "emerald", label: "أخضر", cls: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500", glow: "shadow-emerald-500/20" },
  { value: "violet", label: "بنفسجي", cls: "bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-400", dot: "bg-violet-500", glow: "shadow-violet-500/20" },
  { value: "rose", label: "وردي", cls: "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400", dot: "bg-rose-500", glow: "shadow-rose-500/20" },
  { value: "indigo", label: "نيلي", cls: "bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-400", dot: "bg-indigo-500", glow: "shadow-indigo-500/20" },
  { value: "teal", label: "أخضر مزرق", cls: "bg-teal-500/10 border-teal-500/30 text-teal-700 dark:text-teal-400", dot: "bg-teal-500", glow: "shadow-teal-500/20" },
  { value: "orange", label: "برتقالي", cls: "bg-orange-500/10 border-orange-500/30 text-orange-700 dark:text-orange-400", dot: "bg-orange-500", glow: "shadow-orange-500/20" },
]

const slaUnits: WorkflowStage["slaUnit"][] = ["ساعة", "يوم عمل", "يوم"]
const getColorCls = (c: string) => stageColors.find(x => x.value === c)?.cls || stageColors[0].cls
const getColorDot = (c: string) => stageColors.find(x => x.value === c)?.dot || stageColors[0].dot
const getColorGlow = (c: string) => stageColors.find(x => x.value === c)?.glow || stageColors[0].glow

// ─── Department / Form Definitions ───
interface DepartmentDef {
  id: string
  name: string
  icon: React.ElementType
  gradient: string
  forms: { code: string; name: string; category: string }[]
}

const departments: DepartmentDef[] = [
  {
    id: "facilities",
    name: "إدارة المباني وتشغيل المرافق",
    icon: Building,
    gradient: "from-emerald-500/20 to-teal-500/10",
    forms: [
      { code: "F-01", name: "طلب خدمة / بلاغ صيانة", category: "صيانة" },
      { code: "F-02", name: "أمر عمل صيانة", category: "صيانة" },
      { code: "F-08", name: "خطة صيانة وقائية", category: "صيانة" },
      { code: "D1", name: "بلاغ أمني وسلامة", category: "تفتيش وسلامة" },
      { code: "D3", name: "سجل تفتيش طفايات الحريق", category: "تفتيش وسلامة" },
      { code: "D4", name: "حادث / إصابة / مخالفة", category: "تفتيش وسلامة" },
      { code: "A1/A2", name: "طلب مفتاح / بطاقة", category: "مفاتيح وبطاقات" },
      { code: "A3", name: "استرجاع مفتاح / بطاقة", category: "مفاتيح وبطاقات" },
      { code: "-", name: "قائمة تحقق تفتيش يومي", category: "تفتيش وسلامة" },
      { code: "-", name: "سجل نظافة يومي", category: "نظافة وضيافة" },
      { code: "-", name: "إذن عمل للمقاول", category: "مقاولين" },
      { code: "-", name: "قائمة تحقق سلامة المقاول", category: "مقاولين" },
      { code: "D2", name: "سجل تدريبات الإخلاء", category: "تفتيش وسلامة" },
      { code: "F-17", name: "سجل وقود / مركبة", category: "تشغيل" },
    ]
  },
  {
    id: "academy",
    name: "إدارة الأكاديمية",
    icon: Users,
    gradient: "from-rose-500/20 to-pink-500/10",
    forms: [
      { code: "AC-01", name: "جدول النقل اليومي للأكاديمية", category: "أكاديمية" },
      { code: "AC-02", name: "سجل رحلة نقل يومي", category: "أكاديمية" },
      { code: "AC-03", name: "سجل حضور/انصراف الطلاب (النقل)", category: "أكاديمية" },
      { code: "AC-05", name: "سجل بلاغات النقل والتصعيد SLA", category: "أكاديمية" },
      { code: "AC-06", name: "سجل زوار الأكاديمية", category: "أكاديمية" },
      { code: "-", name: "قائمة تحقق جاهزية الأكاديمية اليومية", category: "أكاديمية" },
    ]
  },
  {
    id: "fixed-assets",
    name: "إدارة الأصول الثابتة",
    icon: Package,
    gradient: "from-violet-500/20 to-indigo-500/10",
    forms: [
      { code: "FA-01", name: "طلب اقتناء أصل", category: "اقتناء" },
      { code: "FA-02", name: "استلام أصل", category: "استلام" },
      { code: "FA-03", name: "حركة أصل (نقل/إعارة)", category: "حركات" },
      { code: "FA-04", name: "جرد الأصول", category: "جرد" },
      { code: "FA-05", name: "استبعاد أصل", category: "استبعاد" },
      { code: "FA-06", name: "صيانة أصل", category: "صيانة" },
    ]
  },
  {
    id: "procurement",
    name: "إدارة المشتريات",
    icon: FolderOpen,
    gradient: "from-amber-500/20 to-orange-500/10",
    forms: [
      { code: "PR-01", name: "طلب احتياج", category: "طلبات" },
      { code: "PR-02", name: "أمر شراء", category: "أوامر" },
      { code: "PR-03", name: "عقد توريد", category: "عقود" },
      { code: "PR-04", name: "استلام مشتريات", category: "استلام" },
    ]
  },
  {
    id: "events",
    name: "إدارة الفعاليات",
    icon: ClipboardCheck,
    gradient: "from-pink-500/20 to-fuchsia-500/10",
    forms: [
      { code: "EV-01", name: "طلب دعم فعالية/لقاء", category: "فعاليات" },
      { code: "EV-02", name: "خطة تشغيل فعالية", category: "فعاليات" },
      { code: "EV-03", name: "سجل حجوزات", category: "فعاليات" },
      { code: "EV-04", name: "محضر استلام/تسليم عهد الفعالية", category: "فعاليات" },
      { code: "EV-05", name: "تقرير إقفال فعالية", category: "فعاليات" },
      { code: "-", name: "قائمة تحقق جاهزية موقع الفعالية", category: "فعاليات" },
    ]
  },
  {
    id: "supply-chain",
    name: "سلسلة الإمداد والمخازن",
    icon: Package,
    gradient: "from-cyan-500/20 to-sky-500/10",
    forms: [
      { code: "B2", name: "محضر استلام (Taking-Over)", category: "سلسلة الإمداد" },
      { code: "F-06", name: "إذن تمرير/جلب مستلزمات", category: "سلسلة الإمداد" },
      { code: "F-15A", name: "محضر فروقات جرد وتسوية", category: "جرد" },
      { code: "AC-04", name: "محضر استلام وجبات + سجل جودة", category: "تشغيل" },
    ]
  },
  {
    id: "finance",
    name: "الشؤون المالية",
    icon: FileCheck,
    gradient: "from-lime-500/20 to-green-500/10",
    forms: [
      { code: "F-22", name: "قائمة تحقق قبل السداد الشهري", category: "مالية" },
      { code: "F-10", name: "بلاغ فقد/تلف أصل", category: "أصول" },
      { code: "F-16", name: "طلب رحلة/مهمة ميدانية", category: "تشغيل" },
    ]
  },
  {
    id: "custody",
    name: "إدارة العُهد",
    icon: Users,
    gradient: "from-sky-500/20 to-blue-500/10",
    forms: [
      { code: "CU-01", name: "تسليم عُهدة", category: "تسليم" },
      { code: "CU-02", name: "إرجاع عُهدة", category: "إرجاع" },
      { code: "CU-03", name: "نقل عُهدة", category: "نقل" },
    ]
  },
]

// ─── Default Workflows ───
const defaultWorkflows: FormWorkflow[] = [
  {
    id: "wf-f01", formCode: "F-01", formName: "طلب خدمة / بلاغ صيانة", department: "facilities", category: "صيانة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم الطلب", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["الموضوع", "التفاصيل", "الموقع"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة الفنية", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["الأولوية", "التصنيف"], notes: "تقييم البلاغ وتحديد الأولوية", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "فني الصيانة", backupRole: "", slaDays: 5, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 7, escalateTo: "مدير الصيانة", requiredFields: ["تقرير التنفيذ"], notes: "", color: "violet" },
      { id: "s5", name: "التحقق والاستلام", order: 5, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقييم الخدمة"], notes: "", color: "teal" },
      { id: "s6", name: "الإغلاق", order: 6, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "indigo" },
    ]
  },
  {
    id: "wf-f02", formCode: "F-02", formName: "أمر عمل صيانة", department: "facilities", category: "صيانة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد أمر العمل", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع الصيانة", "الوصف", "الأولوية"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة", order: 2, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "فني الصيانة", backupRole: "", slaDays: 5, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 7, escalateTo: "مدير الصيانة", requiredFields: ["تقرير التنفيذ", "القطع المستخدمة"], notes: "", color: "violet" },
      { id: "s5", name: "التحقق والفحص", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نتيجة الفحص"], notes: "", color: "teal" },
      { id: "s6", name: "الإغلاق", order: 6, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "indigo" },
    ]
  },
  {
    id: "wf-a1", formCode: "A1/A2", formName: "طلب مفتاح / بطاقة", department: "facilities", category: "مفاتيح وبطاقات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم الطلب", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع المفتاح", "المنشأة", "المبرر"], notes: "", color: "sky" },
      { id: "s2", name: "مراجعة مدير القسم", order: 2, role: "مدير القسم", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "المراجعة الفنية", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم المفتاح"], notes: "", color: "emerald" },
      { id: "s4", name: "الاعتماد", order: 4, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "التسليم", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["توقيع المستلم", "إقرار التعهد"], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-d1", formCode: "D1", formName: "بلاغ أمني وسلامة", department: "facilities", category: "تفتيش وسلامة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تسجيل البلاغ", order: 1, role: "الموظف / مقدم الطلب", backupRole: "مسؤول الأمن", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع البلاغ", "الموقع", "الوصف"], notes: "", color: "rose" },
      { id: "s2", name: "التقييم الأولي", order: 2, role: "مسؤول الأمن", backupRole: "مسؤول السلامة", slaDays: 4, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 1, escalateTo: "مدير الإدارة", requiredFields: ["درجة الخطورة", "الإجراء الفوري"], notes: "", color: "amber" },
      { id: "s3", name: "المعالجة", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 3, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["الإجراء المتخذ"], notes: "", color: "emerald" },
      { id: "s4", name: "المراجعة", order: 4, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "الاعتماد", order: 5, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "indigo" },
      { id: "s6", name: "الإغلاق", order: 6, role: "مسؤول الأمن", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-d4", formCode: "D4", formName: "حادث / إصابة / مخالفة", department: "facilities", category: "تفتيش وسلامة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تسجيل الحادث", order: 1, role: "الموظف / مقدم الطلب", backupRole: "مسؤول السلامة", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع الحادث", "الوصف", "المصابون"], notes: "", color: "rose" },
      { id: "s2", name: "التحقيق", order: 2, role: "مسؤول السلامة", backupRole: "مسؤول الأمن", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: ["تقرير التحقيق", "الأسباب الجذرية"], notes: "", color: "amber" },
      { id: "s3", name: "الإجراءات التصحيحية", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 5, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 7, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["خطة الإجراءات"], notes: "", color: "emerald" },
      { id: "s4", name: "المراجعة", order: 4, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "الإغلاق", order: 5, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "indigo" },
    ]
  },
  {
    id: "wf-f08", formCode: "F-08", formName: "خطة صيانة وقائية", department: "facilities", category: "صيانة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد الخطة", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["اسم الخطة", "التكرار", "المعدات"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة", order: 2, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "فني الصيانة", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقرير التنفيذ"], notes: "", color: "violet" },
      { id: "s5", name: "الإغلاق", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  // ─── Academy & New Forms Workflows ───
  {
    id: "wf-ac01", formCode: "AC-01", formName: "جدول النقل اليومي للأكاديمية", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "مدخلات اليوم", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["عدد الطلاب", "المسارات", "السائقون"], notes: "جمع بيانات اليوم من الأقسام", color: "sky" },
      { id: "s2", name: "إصدار الجدول اليومي", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 4, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["الجدول الزمني", "تعيين المركبات"], notes: "", color: "amber" },
      { id: "s3", name: "إرسال للشركة/الميداني", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تأكيد الاستلام"], notes: "إبلاغ شركة النقل والسائقين", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تأكيد التنفيذ"], notes: "تشغيل الرحلات حسب الجدول", color: "violet" },
      { id: "s5", name: "توثيق وبلاغات", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقرير اليوم", "الملاحظات"], notes: "توثيق أي انحرافات أو بلاغات", color: "teal" },
      { id: "s6", name: "تصعيد عند التكرار", order: 6, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مدير الإدارة", requiredFields: ["تقرير التصعيد"], notes: "تصعيد في حال تكرار المخالفات", color: "rose" },
    ]
  },
  {
    id: "wf-ac02", formCode: "AC-02", formName: "سجل رحلة نقل يومي", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد السجل", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم المركبة", "اسم السائق", "المسار"], notes: "تسجيل بيانات الرحلة", color: "sky" },
      { id: "s2", name: "المراجعة", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 8, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["التحقق من البيانات"], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["أوقات الانطلاق والوصول", "عدد الركاب"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ac03", formCode: "AC-03", formName: "سجل حضور/انصراف الطلاب (النقل)", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "مدخلات اليوم", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["قائمة الطلاب", "المسار"], notes: "تحميل قائمة الطلاب اليومية", color: "sky" },
      { id: "s2", name: "تسجيل الحضور", order: 2, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["حالة كل طالب", "وقت الصعود"], notes: "تسجيل فعلي أثناء الرحلة", color: "amber" },
      { id: "s3", name: "إرسال التقرير", order: 3, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 1, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: true, escalateAfter: 2, escalateTo: "مسؤول تشغيل المرافق والخدمات التشغيلية", requiredFields: ["تقرير الحضور"], notes: "", color: "emerald" },
      { id: "s4", name: "المراجعة", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 8, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "توثيق الملاحظات", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["ملاحظات الغياب"], notes: "", color: "teal" },
      { id: "s6", name: "تصعيد عند التكرار", order: 6, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مدير الإدارة", requiredFields: ["تقرير التصعيد"], notes: "تصعيد حالات الغياب المتكرر", color: "rose" },
    ]
  },
  {
    id: "wf-ac05", formCode: "AC-05", formName: "سجل بلاغات النقل والتصعيد SLA", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "استقبال البلاغ", order: 1, role: "الموظف / مقدم الطلب", backupRole: "مسؤول تشغيل المرافق والخدمات التشغيلية", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع البلاغ", "الوصف", "المسار"], notes: "", color: "rose" },
      { id: "s2", name: "تسجيل وتصنيف الأولوية", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 4, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["الأولوية", "التصنيف"], notes: "تصنيف حسب SLA", color: "amber" },
      { id: "s3", name: "إصدار أمر عمل WO", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 8, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["رقم أمر العمل"], notes: "", color: "sky" },
      { id: "s4", name: "التنفيذ", order: 4, role: "فني الصيانة", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 2, escalateTo: "مدير الصيانة", requiredFields: ["تقرير التنفيذ"], notes: "", color: "emerald" },
      { id: "s5", name: "اختبار وتسليم", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نتيجة الاختبار"], notes: "", color: "violet" },
      { id: "s6", name: "إعلام وإشعار", order: 6, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "إشعار مقدم البلاغ بالنتيجة", color: "teal" },
    ]
  },
  {
    id: "wf-ac06", formCode: "AC-06", formName: "سجل زوار الأكاديمية", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تسجيل الزائر", order: 1, role: "مسؤول الأمن", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["اسم الزائر", "رقم الهوية", "الجهة", "سبب الزيارة"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة الأمنية", order: 2, role: "مسؤول الأمن", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["التصريح"], notes: "التحقق من هوية الزائر", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "مدير القسم", slaDays: 1, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "الدخول والتوجيه", order: 4, role: "مسؤول الأمن", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["وقت الدخول"], notes: "", color: "violet" },
      { id: "s5", name: "تسجيل المغادرة", order: 5, role: "مسؤول الأمن", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["وقت الخروج"], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ac-ready", formCode: "-", formName: "قائمة تحقق جاهزية الأكاديمية اليومية", department: "academy", category: "أكاديمية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "الفحص الميداني", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["بنود الفحص", "القسم (بنين/بنات)"], notes: "جولة تفتيش صباحية", color: "sky" },
      { id: "s2", name: "تسجيل الملاحظات", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["الملاحظات", "الصور"], notes: "", color: "amber" },
      { id: "s3", name: "المراجعة", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 4, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "معالجة الملاحظات", order: 4, role: "فني الصيانة", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 8, escalateTo: "مدير الصيانة", requiredFields: ["الإجراء المتخذ"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-d2", formCode: "D2", formName: "سجل تدريبات الإخلاء", department: "facilities", category: "تفتيش وسلامة", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد خطة التدريب", order: 1, role: "مسؤول السلامة", backupRole: "مسؤول الأمن", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تاريخ التدريب", "المبنى", "السيناريو"], notes: "التخطيط المسبق للتدريب", color: "rose" },
      { id: "s2", name: "المراجعة والاعتماد", order: 2, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "تنفيذ التدريب", order: 3, role: "مسؤول السلامة", backupRole: "مسؤول الأمن", slaDays: 1, slaUnit: "يوم", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["عدد المشاركين", "زمن الإخلاء", "الملاحظات"], notes: "", color: "emerald" },
      { id: "s4", name: "إعداد التقرير", order: 4, role: "مسؤول السلامة", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: true, escalateAfter: 3, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["تقرير التدريب", "التوصيات"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال والأرشفة", order: 5, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-f17", formCode: "F-17", formName: "سجل وقود / مركبة", department: "facilities", category: "تشغيل", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تسجيل التعبئة/الصيانة", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم المركبة", "نوع العملية", "الكمية/التكلفة"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["التحقق من البيانات"], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["إيصال التعبئة/الفاتورة"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  // ─── سلسلة الإمداد والجرد ───
  {
    id: "wf-b2", formCode: "B2", formName: "محضر استلام (Taking-Over)", department: "supply-chain", category: "سلسلة الإمداد", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إشعار التوريد", order: 1, role: "أمين المستودع", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم أمر الشراء", "المورد", "الأصناف"], notes: "", color: "sky" },
      { id: "s2", name: "الفحص والمطابقة", order: 2, role: "لجنة الفحص", backupRole: "أمين المستودع", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["نتيجة الفحص", "المطابقة"], notes: "", color: "amber" },
      { id: "s3", name: "إصدار سند استلام GRN", order: 3, role: "أمين المستودع", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم السند", "الكميات"], notes: "", color: "emerald" },
      { id: "s4", name: "تحديث المخزون", order: 4, role: "أمين المستودع", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تحديث الأرصدة"], notes: "", color: "violet" },
      { id: "s5", name: "إشعار الجهة الطالبة", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-f06", formCode: "F-06", formName: "إذن تمرير/جلب مستلزمات", department: "supply-chain", category: "سلسلة الإمداد", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم الطلب", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع الإذن", "الأصناف", "السبب"], notes: "", color: "sky" },
      { id: "s2", name: "مراجعة البيانات", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 4, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["التحقق"], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ والتوثيق", order: 4, role: "مسؤول الأمن", backupRole: "أمين المستودع", slaDays: 0, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["توقيع الاستلام", "صورة الإذن"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-f15a", formCode: "F-15A", formName: "محضر فروقات جرد وتسوية", department: "supply-chain", category: "جرد", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "خطة الجرد", order: 1, role: "أمين المستودع", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نطاق الجرد", "التاريخ"], notes: "", color: "sky" },
      { id: "s2", name: "العد الفعلي", order: 2, role: "لجنة الجرد", backupRole: "", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 5, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["قوائم العد"], notes: "", color: "amber" },
      { id: "s3", name: "المقارنة وتحديد الفروقات", order: 3, role: "أمين المستودع", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقرير الفروقات"], notes: "", color: "emerald" },
      { id: "s4", name: "تسجيل الأسباب", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["أسباب الفروقات"], notes: "", color: "violet" },
      { id: "s5", name: "اعتماد التسوية", order: 5, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "rose" },
      { id: "s6", name: "الإقفال", order: 6, role: "المحاسب", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ac04", formCode: "AC-04", formName: "محضر استلام وجبات + سجل جودة", department: "supply-chain", category: "تشغيل", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "استلام الوجبات", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["عدد الوجبات", "المورد", "وقت الاستلام"], notes: "", color: "sky" },
      { id: "s2", name: "فحص الجودة", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["درجة الحرارة", "المظهر", "التغليف"], notes: "", color: "amber" },
      { id: "s3", name: "التوزيع", order: 3, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تأكيد التوزيع"], notes: "", color: "emerald" },
      { id: "s4", name: "تقييم الرضا", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقييم الجودة"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال والأرشفة", order: 5, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  // ─── الفعاليات ───
  {
    id: "wf-ev01", formCode: "EV-01", formName: "طلب دعم فعالية/لقاء", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم الطلب", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["اسم الفعالية", "التاريخ", "المتطلبات"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة الفنية", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["تقييم الموارد", "الجدوى"], notes: "", color: "amber" },
      { id: "s3", name: "اعتماد الميزانية", order: 3, role: "المدير المالي", backupRole: "مدير الإدارة", slaDays: 3, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 5, escalateTo: "المدير العام", requiredFields: ["الميزانية التقديرية"], notes: "", color: "emerald" },
      { id: "s4", name: "الاعتماد النهائي", order: 4, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "التجهيز والتنفيذ", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 5, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["خطة التجهيز"], notes: "", color: "orange" },
      { id: "s6", name: "الإقفال", order: 6, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ev02", formCode: "EV-02", formName: "خطة تشغيل فعالية", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد الخطة", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["الموارد", "الجدول الزمني", "فريق العمل"], notes: "", color: "sky" },
      { id: "s2", name: "مراجعة الموارد", order: 2, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "اعتماد الخطة", order: 3, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ والمتابعة", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقارير التقدم"], notes: "", color: "violet" },
      { id: "s5", name: "التقييم والإقفال", order: 5, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقرير التقييم"], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ev03", formCode: "EV-03", formName: "سجل حجوزات", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "طلب الحجز", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["نوع الحجز", "التفاصيل", "التاريخ"], notes: "", color: "sky" },
      { id: "s2", name: "التسعير والمقارنة", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["عروض الأسعار"], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد المالي", order: 3, role: "المدير المالي", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "تأكيد الحجز", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تأكيد الحجز", "رقم المرجع"], notes: "", color: "violet" },
      { id: "s5", name: "التوثيق والأرشفة", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ev04", formCode: "EV-04", formName: "محضر استلام/تسليم عهد الفعالية", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تجهيز قائمة العهد", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["قائمة الأصناف", "الحالة"], notes: "", color: "sky" },
      { id: "s2", name: "التسليم والتوقيع", order: 2, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["توقيع المستلم", "حالة الأصناف"], notes: "", color: "amber" },
      { id: "s3", name: "متابعة خلال الفعالية", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "الاسترجاع والفحص", order: 4, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "أمين المستودع", slaDays: 1, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 2, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["حالة الإرجاع", "التلفيات"], notes: "", color: "violet" },
      { id: "s5", name: "الإقفال", order: 5, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ev05", formCode: "EV-05", formName: "تقرير إقفال فعالية", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد التقرير", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["التكلفة الفعلية", "التقييم", "الدروس المستفادة"], notes: "", color: "sky" },
      { id: "s2", name: "المراجعة المالية", order: 2, role: "المحاسب", backupRole: "المدير المالي", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير المالي", requiredFields: ["تدقيق التكاليف"], notes: "", color: "amber" },
      { id: "s3", name: "المراجعة الفنية", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "الاعتماد", order: 4, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "توزيع التوصيات", order: 5, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "orange" },
      { id: "s6", name: "الأرشفة", order: 6, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 1, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-ev-ready", formCode: "-", formName: "قائمة تحقق جاهزية موقع الفعالية", department: "events", category: "فعاليات", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "الفحص الميداني", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["بنود الفحص", "الموقع"], notes: "جولة ميدانية قبل الفعالية", color: "sky" },
      { id: "s2", name: "فحص السلامة", order: 2, role: "مسؤول السلامة", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["قائمة السلامة", "الطفايات", "المخارج"], notes: "", color: "rose" },
      { id: "s3", name: "فحص التجهيزات", order: 3, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["الكهرباء", "التكييف", "الإضاءة"], notes: "", color: "amber" },
      { id: "s4", name: "المراجعة", order: 4, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "", slaDays: 2, slaUnit: "ساعة", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 4, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s5", name: "معالجة الملاحظات", order: 5, role: "فني الصيانة", backupRole: "", slaDays: 4, slaUnit: "ساعة", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 8, escalateTo: "مدير الصيانة", requiredFields: ["الإجراء المتخذ"], notes: "", color: "violet" },
      { id: "s6", name: "الاعتماد النهائي", order: 6, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 1, slaUnit: "ساعة", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: [], notes: "", color: "teal" },
    ]
  },
  // ─── مالية وتشغيل ───
  {
    id: "wf-f10", formCode: "F-10", formName: "بلاغ فقد/تلف أصل", department: "finance", category: "أصول", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم البلاغ", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "ساعة", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["رقم الأصل", "نوع الحادث", "الوصف", "الصور"], notes: "", color: "rose" },
      { id: "s2", name: "التحقيق", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "مدير الأصول", slaDays: 3, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 5, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["تقرير التحقيق", "الأسباب"], notes: "", color: "amber" },
      { id: "s3", name: "التقييم المالي", order: 3, role: "المحاسب", backupRole: "المدير المالي", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير المالي", requiredFields: ["قيمة الأصل", "التأثير المالي"], notes: "", color: "emerald" },
      { id: "s4", name: "الاعتماد", order: 4, role: "مدير الإدارة", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: [], notes: "", color: "violet" },
      { id: "s5", name: "تحديث السجلات", order: 5, role: "مدير الأصول", backupRole: "المحاسب", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تحديث سجل الأصول"], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-f22", formCode: "F-22", formName: "قائمة تحقق قبل السداد الشهري", department: "finance", category: "مالية", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "إعداد القائمة", order: 1, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: true, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["المقاول", "الفترة", "بنود التحقق"], notes: "", color: "sky" },
      { id: "s2", name: "التحقق الميداني", order: 2, role: "مسؤول تشغيل المرافق والخدمات التشغيلية", backupRole: "فني الصيانة", slaDays: 3, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: false, autoEscalate: true, escalateAfter: 5, escalateTo: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", requiredFields: ["نتائج التحقق", "النسبة"], notes: "", color: "amber" },
      { id: "s3", name: "المراجعة الفنية", order: 3, role: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "emerald" },
      { id: "s4", name: "الاعتماد المالي", order: 4, role: "المدير المالي", backupRole: "المدير العام", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: ["إذن السداد"], notes: "", color: "violet" },
      { id: "s5", name: "السداد والتوثيق", order: 5, role: "المحاسب", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["إيصال السداد"], notes: "", color: "teal" },
    ]
  },
  {
    id: "wf-f16", formCode: "F-16", formName: "طلب رحلة/مهمة ميدانية", department: "finance", category: "تشغيل", isActive: true, version: 1,
    stages: [
      { id: "s1", name: "تقديم الطلب", order: 1, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم عمل", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["الوجهة", "المدة", "الغرض", "المتطلبات"], notes: "", color: "sky" },
      { id: "s2", name: "مراجعة المدير المباشر", order: 2, role: "مدير القسم", backupRole: "", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "مدير الإدارة", requiredFields: [], notes: "", color: "amber" },
      { id: "s3", name: "الاعتماد المالي", order: 3, role: "المدير المالي", backupRole: "مدير الإدارة", slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true, autoEscalate: true, escalateAfter: 3, escalateTo: "المدير العام", requiredFields: ["الميزانية"], notes: "", color: "emerald" },
      { id: "s4", name: "التنفيذ", order: 4, role: "الموظف / مقدم الطلب", backupRole: "", slaDays: 0, slaUnit: "يوم", canReject: false, canDelegate: false, canReturn: false, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["تقرير المهمة"], notes: "", color: "violet" },
      { id: "s5", name: "التسوية والإقفال", order: 5, role: "المحاسب", backupRole: "", slaDays: 3, slaUnit: "يوم عمل", canReject: true, canDelegate: false, canReturn: true, autoEscalate: false, escalateAfter: 0, escalateTo: "", requiredFields: ["المصاريف الفعلية", "الإيصالات"], notes: "", color: "teal" },
    ]
  },
]

// ─── Animated Counter ───
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let start = 0
    const end = value
    const duration = 600
    const startTime = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(start + (end - start) * eased))


      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [value])
  return <span>{display}</span>
}

// ─── Stage Editor Dialog ───
function StageEditorDialog({ open, onOpenChange, stage, onSave, stageNumber }: {
  open: boolean; onOpenChange: (v: boolean) => void; stage: WorkflowStage | null; onSave: (s: WorkflowStage) => void; stageNumber: number
}) {
  const [form, setForm] = useState<WorkflowStage | null>(null)
  const [newField, setNewField] = useState("")

  useEffect(() => {
    if (stage) setForm({ ...stage })
    else setForm({
      id: `s-${Date.now()}`, name: "", order: stageNumber, role: "", backupRole: "",
      slaDays: 2, slaUnit: "يوم عمل", canReject: true, canDelegate: true, canReturn: true,
      autoEscalate: true, escalateAfter: 3, escalateTo: "", requiredFields: [], notes: "",
      color: stageColors[stageNumber % stageColors.length]?.value || "sky",
    })
  }, [stage, open, stageNumber])

  if (!form) return null
  const update = <K extends keyof WorkflowStage>(k: K, v: WorkflowStage[K]) => setForm(p => p ? { ...p, [k]: v } : p)
  const addField = () => { if (newField.trim() && !form.requiredFields.includes(newField.trim())) { update("requiredFields", [...form.requiredFields, newField.trim()]); setNewField("") } }
  const removeField = (f: string) => update("requiredFields", form.requiredFields.filter(x => x !== f))



  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
              <Settings2 className="h-5 w-5 text-primary" />
            </div>
            {stage ? `تعديل المرحلة: ${stage.name}` : `إضافة مرحلة جديدة (#${stageNumber})`}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5 mt-2">
          {/* Basic */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>اسم المرحلة *</Label>
              <Input value={form.name} onChange={e => update("name", e.target.value)} placeholder="مثال: المراجعة الفنية" />
            </div>
            <div className="space-y-1.5">
              <Label>اللون</Label>
              <Select value={form.color} onValueChange={v => update("color", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{stageColors.map(c => <SelectItem key={c.value} value={c.value}><span className="flex items-center gap-2"><span className={cn("w-3 h-3 rounded-full", c.dot)} />{c.label}</span></SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Separator />
          {/* Roles */}
          <h4 className="text-sm font-semibold flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> المسؤولون</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>الدور المسؤول *</Label>
              <Select value={form.role} onValueChange={v => update("role", v)}>
                <SelectTrigger><SelectValue placeholder="اختر المسمى الوظيفي" /></SelectTrigger>
                <SelectContent>{jobTitles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>البديل (عند الغياب)</Label>
              <Select value={form.backupRole || "none"} onValueChange={v => update("backupRole", v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="اختياري" /></SelectTrigger>
                <SelectContent><SelectItem value="none">— بدون —</SelectItem>{jobTitles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Separator />
          {/* SLA */}
          <h4 className="text-sm font-semibold flex items-center gap-2"><Timer className="h-4 w-4 text-primary" /> اتفاقية مستوى الخدمة (SLA)</h4>
          <div className="flex gap-2 max-w-xs">
            <Input type="number" min={0} value={form.slaDays} onChange={e => update("slaDays", +e.target.value)} className="w-24 font-mono" dir="ltr" />
            <Select value={form.slaUnit} onValueChange={v => update("slaUnit", v as any)}>
              <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
              <SelectContent>{slaUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Separator />
          {/* Permissions */}
          <h4 className="text-sm font-semibold flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> الصلاحيات</h4>
          <div className="grid grid-cols-3 gap-3">
            {([["canReject", "السماح بالرفض", "text-destructive"], ["canDelegate", "السماح بالتفويض", "text-primary"], ["canReturn", "السماح بالإرجاع", "text-secondary"]] as const).map(([k, l, color]) => (
              <motion.div key={k} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className={cn("flex items-center gap-2 p-3 rounded-xl border-2 bg-card cursor-pointer transition-all", form[k] ? "border-primary/30 shadow-sm" : "border-border")}>
                <Switch checked={form[k]} onCheckedChange={v => update(k, v)} />
                <Label className="text-xs cursor-pointer">{l}</Label>
              </motion.div>
            ))}
          </div>
          <Separator />
          {/* Escalation */}
          <h4 className="text-sm font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-primary" /> التصعيد التلقائي</h4>
          <div className="flex items-center gap-3 mb-2">
            <Switch checked={form.autoEscalate} onCheckedChange={v => update("autoEscalate", v)} />
            <Label className="text-sm">تفعيل التصعيد عند تجاوز SLA</Label>
          </div>
          <AnimatePresence>
            {form.autoEscalate && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="grid grid-cols-2 gap-4 pr-4 border-r-2 border-primary/20">
                  <div className="space-y-1.5">
                    <Label className="text-xs">تصعيد بعد (أيام)</Label>
                    <Input type="number" min={1} value={form.escalateAfter} onChange={e => update("escalateAfter", +e.target.value)} className="font-mono" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">تصعيد إلى</Label>
                    <Select value={form.escalateTo || "none"} onValueChange={v => update("escalateTo", v === "none" ? "" : v)}>
                      <SelectTrigger className="text-xs"><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent><SelectItem value="none">— بدون —</SelectItem>{jobTitles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <Separator />
          {/* Required Fields */}
          <h4 className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> الحقول المطلوبة لإتمام المرحلة</h4>
          <div className="flex gap-2">
            <Input value={newField} onChange={e => setNewField(e.target.value)} placeholder="اسم الحقل" className="flex-1" onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addField())} />
            <Button size="sm" variant="outline" onClick={addField}><Plus className="h-4 w-4" /></Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.requiredFields.map(f => (
              <motion.div key={f} layout initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                <Badge variant="secondary" className="gap-1 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-colors" onClick={() => removeField(f)}>{f} ×</Badge>
              </motion.div>
            ))}
            {form.requiredFields.length === 0 && <span className="text-xs text-muted-foreground">لا توجد حقول إلزامية</span>}
          </div>
          {/* Notes */}
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="توضيح إضافي..." rows={2} />
          </div>
        </div>
        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={() => { if (!form.name || !form.role) { toast.error("يرجى تعبئة اسم المرحلة والدور المسؤول"); return }; onSave(form); onOpenChange(false) }}>
            {stage ? "حفظ التعديلات" : "إضافة المرحلة"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Enhanced Visual Flow ───
function WorkflowFlowView({ stages, compact = false }: { stages: WorkflowStage[]; compact?: boolean }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  return (
    <div className="flex items-stretch gap-0 overflow-x-auto pb-3 pt-2 px-1">
      {stages.sort((a, b) => a.order - b.order).map((stage, idx) => (
        <div key={stage.id} className="flex items-center gap-0">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: idx * 0.08, type: "spring", stiffness: 200, damping: 20 }}
            whileHover={{ scale: 1.08, y: -4 }}
            onHoverStart={() => setHoveredIdx(idx)}
            onHoverEnd={() => setHoveredIdx(null)}
            className={cn(
              "relative flex flex-col items-center rounded-2xl border-2 text-center transition-all cursor-default group",
              compact ? "p-2.5 min-w-[110px] max-w-[130px]" : "p-3.5 min-w-[140px] max-w-[160px]",
              getColorCls(stage.color),
              hoveredIdx === idx && cn("shadow-lg", getColorGlow(stage.color))
            )}
          >
            {/* Pulse dot */}
            <div className={cn("absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full border-2 border-card", getColorDot(stage.color))}>
              <span className={cn("absolute inset-0 rounded-full animate-ping opacity-40", getColorDot(stage.color))} />
            </div>

            <Badge variant="outline" className="text-[9px] h-4 px-1.5 mb-1.5 font-mono">{stage.order}</Badge>
            <span className={cn("font-bold leading-tight mb-1", compact ? "text-[10px]" : "text-xs")}>{stage.name}</span>
            <span className="text-[10px] opacity-75 leading-tight line-clamp-1">{stage.role}</span>
            {stage.slaDays > 0 && (
              <Badge variant="secondary" className="text-[9px] mt-2 h-4 gap-0.5">
                <Clock className="h-2.5 w-2.5" />{stage.slaDays} {stage.slaUnit}
              </Badge>
            )}
            <div className="flex gap-0.5 mt-1.5">
              {stage.canReject && <Badge className="text-[7px] h-3.5 px-1 bg-destructive/15 text-destructive border-0">رفض</Badge>}
              {stage.canDelegate && <Badge className="text-[7px] h-3.5 px-1 bg-primary/15 text-primary border-0">تفويض</Badge>}
              {stage.canReturn && <Badge className="text-[7px] h-3.5 px-1 bg-secondary/15 text-secondary border-0">إرجاع</Badge>}
            </div>

            {/* Escalation indicator */}
            {stage.autoEscalate && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: hoveredIdx === idx ? 1 : 0 }}
                className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[8px] text-destructive whitespace-nowrap bg-destructive/5 px-2 py-0.5 rounded-full border border-destructive/20">
                ↑ تصعيد بعد {stage.escalateAfter} أيام
              </motion.div>
            )}
          </motion.div>

          {/* Connector arrow with animation */}
          {idx < stages.length - 1 && (
            <motion.div
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
              transition={{ delay: idx * 0.08 + 0.1, duration: 0.3 }}
              className="flex items-center mx-0.5"
            >
              <div className="w-6 h-[2px] bg-gradient-to-l from-primary/40 to-primary/10 rounded-full" />
              <ChevronLeft className="h-4 w-4 text-primary/40 -mx-1" />
            </motion.div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Main Page ───
export default function WorkflowSettings() {
  const [workflows, setWorkflows] = useState<FormWorkflow[]>(defaultWorkflows)
  const [selectedDept, setSelectedDept] = useState<string>("")
  const [selectedFormCode, setSelectedFormCode] = useState<string>("")
  const [stageDialogOpen, setStageDialogOpen] = useState(false)
  const [editingStage, setEditingStage] = useState<WorkflowStage | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<{ analysis: string; standards: string[]; stages: any[]; improvements: string[] } | null>(null)
  const [aiDialogOpen, setAiDialogOpen] = useState(false)
  const [hoveredStageId, setHoveredStageId] = useState<string | null>(null)

  const currentDept = departments.find(d => d.id === selectedDept)
  const deptForms = currentDept?.forms || []
  const selectedForm = deptForms.find(f => f.code === selectedFormCode)
  const currentWorkflow = workflows.find(w => w.formCode === selectedFormCode && w.department === selectedDept)

  const totalSLA = (stages: WorkflowStage[]) => stages.reduce((s, st) => s + st.slaDays, 0)

  const handleSaveStage = (stage: WorkflowStage) => {
    if (currentWorkflow) {
      setWorkflows(prev => prev.map(w => {
        if (w.id !== currentWorkflow.id) return w
        const exists = w.stages.find(s => s.id === stage.id)
        const updatedStages = exists ? w.stages.map(s => s.id === stage.id ? stage : s) : [...w.stages, stage]
        return { ...w, stages: updatedStages.sort((a, b) => a.order - b.order), version: w.version + 1 }
      }))
    } else if (selectedForm) {
      const newWf: FormWorkflow = {
        id: `wf-${Date.now()}`, formCode: selectedForm.code, formName: selectedForm.name,
        department: selectedDept, category: selectedForm.category, isActive: true, version: 1,
        stages: [stage]
      }
      setWorkflows(prev => [...prev, newWf])
    }
    toast.success(editingStage ? "تم تحديث المرحلة" : "تم إضافة المرحلة")
  }

  const handleDeleteStage = (stageId: string) => {
    if (!currentWorkflow || !confirm("هل أنت متأكد من حذف هذه المرحلة؟")) return
    setWorkflows(prev => prev.map(w => {
      if (w.id !== currentWorkflow.id) return w
      return { ...w, stages: w.stages.filter(s => s.id !== stageId).map((s, i) => ({ ...s, order: i + 1 })), version: w.version + 1 }
    }))
    toast.success("تم حذف المرحلة")
  }

  const handleToggleActive = () => {
    if (!currentWorkflow) return
    setWorkflows(prev => prev.map(w => w.id === currentWorkflow.id ? { ...w, isActive: !w.isActive } : w))
    toast.success("تم تحديث حالة المسار")
  }

  const handleAiSuggest = async () => {
    if (!selectedForm) return
    setAiLoading(true)
    setAiResult(null)
    try {
      const { supabase } = await import("@/integrations/supabase/client")
      const { data, error } = await supabase.functions.invoke("workflow-ai", {
        body: {
          formName: selectedForm.name,
          formCode: selectedForm.code,
          department: currentDept?.name || selectedDept,
          category: selectedForm.category,
          existingStages: currentWorkflow?.stages || [],
        }
      })
      if (error) throw error
      if (data?.error) { toast.error(data.error); return }
      setAiResult(data)
      setAiDialogOpen(true)
    } catch (e) {
      console.error("AI error:", e)
      toast.error("حدث خطأ أثناء استدعاء الذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const handleApplyAiSuggestion = () => {
    if (!aiResult?.stages?.length || !selectedForm) return
    const sc = ["sky", "amber", "emerald", "violet", "rose", "indigo", "teal", "orange"]
    const newStages: WorkflowStage[] = aiResult.stages.map((s: any, i: number) => ({
      id: `s-ai-${Date.now()}-${i}`,
      name: s.name || `مرحلة ${i + 1}`,
      order: s.order || i + 1,
      role: s.role || "",
      backupRole: s.backupRole || "",
      slaDays: s.slaDays || 2,
      slaUnit: s.slaUnit || "يوم عمل",
      canReject: s.canReject ?? true,
      canDelegate: s.canDelegate ?? true,
      canReturn: s.canReturn ?? true,
      autoEscalate: s.autoEscalate ?? true,
      escalateAfter: s.escalateAfter || 3,
      escalateTo: s.escalateTo || "",
      requiredFields: s.requiredFields || [],
      notes: s.notes || "",
      color: s.color || sc[i % sc.length],
    }))

    if (currentWorkflow) {
      setWorkflows(prev => prev.map(w =>
        w.id === currentWorkflow.id ? { ...w, stages: newStages, version: w.version + 1 } : w
      ))
    } else {
      const newWf: FormWorkflow = {
        id: `wf-ai-${Date.now()}`, formCode: selectedForm.code, formName: selectedForm.name,
        department: selectedDept, category: selectedForm.category, isActive: true, version: 1,
        stages: newStages
      }
      setWorkflows(prev => [...prev, newWf])
    }
    setAiDialogOpen(false)
    toast.success("تم تطبيق مسار التدفق المقترح من الذكاء الاصطناعي")
  }

  // Stats
  const stats = useMemo(() => ({
    totalWorkflows: workflows.length,
    activeWorkflows: workflows.filter(w => w.isActive).length,
    totalStages: workflows.reduce((s, w) => s + w.stages.length, 0),
    uniqueRoles: new Set(workflows.flatMap(w => w.stages.map(s => s.role))).size,
  }), [workflows])

  const statCards = [
    { label: "إجمالي المسارات", value: stats.totalWorkflows, icon: Workflow, gradient: "from-primary/20 to-primary/5", iconColor: "text-primary" },
    { label: "مسارات مفعّلة", value: stats.activeWorkflows, icon: Activity, gradient: "from-emerald-500/20 to-emerald-500/5", iconColor: "text-emerald-600" },
    { label: "إجمالي المراحل", value: stats.totalStages, icon: Layers, gradient: "from-secondary/20 to-secondary/5", iconColor: "text-secondary" },
    { label: "أدوار وظيفية", value: stats.uniqueRoles, icon: Users, gradient: "from-violet-500/20 to-violet-500/5", iconColor: "text-violet-600" },
  ]

  return (
    <Layout title="إدارة مسارات تدفق النماذج" subtitle="الإعدادات — ربط مراحل سير العمل بالمسميات الوظيفية">
      <TooltipProvider>
        <div className="space-y-6">
          {/* Hero Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statCards.map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, type: "spring", stiffness: 200, damping: 20 }}
              >
                <Card className="overflow-hidden border-0 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-medium)] transition-all duration-300 group">
                  <CardContent className="p-0">
                    <div className={cn("p-4 bg-gradient-to-br", s.gradient)}>
                      <div className="grid grid-cols-[auto_1fr] gap-3 items-center">
                        <motion.div
                          whileHover={{ rotate: 10, scale: 1.1 }}
                          className="p-2.5 rounded-xl bg-card/80 backdrop-blur-sm shadow-sm"
                        >
                          <s.icon className={cn("h-5 w-5", s.iconColor)} />
                        </motion.div>
                        <div>
                          <p className="text-2xl font-bold tracking-tight">
                            <AnimatedNumber value={s.value} />
                          </p>
                          <p className="text-[11px] text-muted-foreground font-medium">{s.label}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Selection Panel */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="overflow-hidden border-0 shadow-[var(--shadow-card)]">
              <CardHeader className="pb-3 bg-gradient-to-l from-primary/5 via-transparent to-transparent">
                <CardTitle className="text-sm grid grid-cols-[auto_1fr] gap-2 items-center">
                  <div className="p-1.5 rounded-lg bg-primary/10">
                    <LayoutGrid className="h-4 w-4 text-primary" />
                  </div>
                  <span>اختر القسم والنموذج لإدارة مسار التدفق</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Department Selection */}
                  <div className="space-y-3">
                    <Label className="text-xs font-bold flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold">١</span>
                      القسم / الإدارة
                    </Label>
                    <div className="grid grid-cols-1 gap-2">
                      {departments.map((dept, idx) => (
                        <motion.button
                          key={dept.id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.35 + idx * 0.05 }}
                          whileHover={{ x: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => { setSelectedDept(dept.id); setSelectedFormCode("") }}
                          className={cn(
                            "flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all text-right w-full group",
                            selectedDept === dept.id
                              ? "border-primary bg-gradient-to-l from-primary/10 to-transparent shadow-[var(--shadow-soft)]"
                              : "border-border hover:border-primary/30 hover:bg-muted/30"
                          )}
                        >
                          <div className={cn(
                            "p-2.5 rounded-xl transition-all",
                            selectedDept === dept.id
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : cn("bg-gradient-to-br", dept.gradient)
                          )}>
                            <dept.icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <p className={cn("text-sm font-bold", selectedDept === dept.id && "text-primary")}>{dept.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {dept.forms.length} نماذج • {workflows.filter(w => w.department === dept.id).length} مسار مُعدّ
                            </p>
                          </div>
                          <AnimatePresence>
                            {selectedDept === dept.id && (
                              <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                                <CheckCircle2 className="h-5 w-5 text-primary" />
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Form Selection */}
                  <div className="space-y-3">
                    <Label className="text-xs font-bold flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-[10px] font-bold">٢</span>
                      النموذج
                    </Label>
                    <AnimatePresence mode="wait">
                      {!selectedDept ? (
                        <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="flex flex-col items-center justify-center h-full min-h-[200px] border-2 border-dashed rounded-xl bg-muted/20">
                          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>
                            <FileText className="h-10 w-10 text-muted-foreground/30 mb-3" />
                          </motion.div>
                          <p className="text-sm text-muted-foreground">اختر القسم أولاً لعرض النماذج</p>
                        </motion.div>
                      ) : (
                        <motion.div key={selectedDept} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                          className="grid grid-cols-1 gap-2 max-h-[400px] overflow-y-auto pr-1 scrollbar-thin">
                          {deptForms.map((form, idx) => {
                            const hasWorkflow = workflows.some(w => w.formCode === form.code && w.department === selectedDept)
                            return (
                              <motion.button
                                key={`${form.code}-${form.name}`}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.04 }}
                                whileHover={{ x: -3 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setSelectedFormCode(form.code)}
                                className={cn(
                                  "flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-right w-full",
                                  selectedFormCode === form.code
                                    ? "border-primary bg-gradient-to-l from-primary/10 to-transparent shadow-[var(--shadow-soft)]"
                                    : "border-border hover:border-primary/20 hover:bg-muted/30"
                                )}
                              >
                                <div className={cn(
                                  "w-1.5 h-8 rounded-full transition-all",
                                  selectedFormCode === form.code ? "bg-primary" : hasWorkflow ? "bg-emerald-400" : "bg-border"
                                )} />
                                <div className="flex-1">
                                  <div className="grid grid-flow-col auto-cols-max gap-2 items-center">
                                    <p className="text-sm font-semibold">{form.name}</p>
                                    {form.code !== "-" && <Badge variant="outline" className="text-[10px] font-mono">{form.code}</Badge>}
                                  </div>
                                  <div className="grid grid-flow-col auto-cols-max gap-2 items-center mt-1">
                                    <Badge variant="secondary" className="text-[10px]">{form.category}</Badge>
                                    {hasWorkflow && (
                                      <Badge className="text-[9px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                        <CheckCircle2 className="h-2.5 w-2.5 ml-0.5" /> مُعدّ
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <AnimatePresence>
                                  {selectedFormCode === form.code && (
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                      <ChevronLeft className="h-4 w-4 text-primary" />
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.button>
                            )
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Workflow Detail */}
          <AnimatePresence mode="wait">
            {selectedFormCode && selectedForm && (
              <motion.div
                key={selectedFormCode}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                className="space-y-4"
              >
                {/* Header */}
                <Card className="overflow-hidden border-0 shadow-[var(--shadow-card)]">
                  <div className="bg-gradient-to-l from-primary/8 via-primary/3 to-transparent">
                    <CardContent className="p-5">
                      <div className="grid grid-cols-[1fr_auto] gap-4 items-center">
                        <div className="grid grid-cols-[auto_1fr] gap-4 items-center">
                          <motion.div whileHover={{ rotate: 15 }} className="p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 shadow-sm">
                            <GitBranch className="h-7 w-7 text-primary" />
                          </motion.div>
                          <div>
                            <h3 className="font-bold text-lg">{selectedForm.name}</h3>
                            <div className="grid grid-flow-col auto-cols-max gap-2 items-center mt-1.5">
                              {selectedForm.code !== "-" && <Badge variant="outline" className="font-mono">{selectedForm.code}</Badge>}
                              <Badge variant="secondary">{selectedForm.category}</Badge>
                              {currentWorkflow && (
                                <>
                                  <Badge variant={currentWorkflow.isActive ? "default" : "destructive"} className="gap-1">
                                    {currentWorkflow.isActive ? <><span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> مفعّل</> : "معطّل"}
                                  </Badge>
                                  <Badge variant="outline" className="text-[10px] gap-1">
                                    <TrendingUp className="h-3 w-3" /> v{currentWorkflow.version}
                                  </Badge>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-flow-col auto-cols-max gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button size="sm" variant="outline" onClick={handleAiSuggest} disabled={aiLoading}
                                className="gap-1.5 border-primary/30 text-primary hover:bg-primary/10 hover:shadow-sm transition-all">
                                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
                                {aiLoading ? "جاري التحليل..." : "اقتراح ذكي"}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>تحليل بالذكاء الاصطناعي واقتراح مسار مثالي</TooltipContent>
                          </Tooltip>
                          {currentWorkflow && (
                            <Button size="sm" variant="outline" onClick={handleToggleActive} className="gap-1.5">
                              {currentWorkflow.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                              {currentWorkflow.isActive ? "تعطيل" : "تفعيل"}
                            </Button>
                          )}
                          <Button size="sm" onClick={() => { setEditingStage(null); setStageDialogOpen(true) }} className="gap-1.5 shadow-sm">
                            <Plus className="h-4 w-4" /> إضافة مرحلة
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </div>
                </Card>

                {currentWorkflow && currentWorkflow.stages.length > 0 ? (
                  <>
                    {/* Visual Flow */}
                    <Card className="overflow-hidden border-0 shadow-[var(--shadow-card)]">
                      <CardHeader className="pb-2 bg-gradient-to-l from-primary/5 to-transparent">
                        <CardTitle className="text-sm grid grid-cols-[1fr_auto] items-center">
                          <span className="grid grid-flow-col auto-cols-max gap-2 items-center">
                            <ArrowLeftRight className="h-4 w-4 text-primary" />
                            خريطة تدفق العمل
                          </span>
                          <span className="grid grid-flow-col auto-cols-max gap-2 items-center">
                            <Badge variant="secondary" className="text-[10px]">{currentWorkflow.stages.length} مراحل</Badge>
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <Clock className="h-3 w-3" />
                              SLA: {totalSLA(currentWorkflow.stages)} يوم عمل
                            </Badge>
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-2">
                        <WorkflowFlowView stages={currentWorkflow.stages} />
                      </CardContent>
                    </Card>

                    {/* Stages Table */}
                    <Card className="overflow-hidden border-0 shadow-[var(--shadow-card)]">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm grid grid-flow-col auto-cols-max gap-2 items-center">
                          <Layers className="h-4 w-4 text-primary" />
                          تفاصيل المراحل
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30">
                              <TableHead className="w-12 text-center">#</TableHead>
                              <TableHead>المرحلة</TableHead>
                              <TableHead>المسؤول</TableHead>
                              <TableHead>البديل</TableHead>
                              <TableHead className="text-center">SLA</TableHead>
                              <TableHead className="text-center">الصلاحيات</TableHead>
                              <TableHead className="text-center">التصعيد</TableHead>
                              <TableHead className="text-center">الحقول</TableHead>
                              <TableHead className="w-24 text-center">إجراءات</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {currentWorkflow.stages.sort((a, b) => a.order - b.order).map((stage, idx) => (
                              <motion.tr
                                key={stage.id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.04 }}
                                onHoverStart={() => setHoveredStageId(stage.id)}
                                onHoverEnd={() => setHoveredStageId(null)}
                                className={cn(
                                  "border-b transition-all",
                                  hoveredStageId === stage.id ? "bg-primary/[0.03]" : "hover:bg-muted/30"
                                )}
                              >
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <span className={cn("w-2 h-2 rounded-full", getColorDot(stage.color))} />
                                    <span className="font-mono text-xs font-bold">{stage.order}</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <span className="font-semibold text-sm">{stage.name}</span>
                                </TableCell>
                                <TableCell className="text-xs max-w-[150px] truncate">{stage.role}</TableCell>
                                <TableCell className="text-xs text-muted-foreground">{stage.backupRole || "—"}</TableCell>
                                <TableCell className="text-center">
                                  {stage.slaDays > 0 ? (
                                    <Badge variant="secondary" className="text-[10px] gap-0.5">
                                      <Clock className="h-2.5 w-2.5" />{stage.slaDays} {stage.slaUnit}
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-[10px] text-emerald-600">فوري</Badge>
                                  )}
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center gap-0.5">
                                    {stage.canReject && <Badge className="text-[8px] h-4 px-1 bg-destructive/10 text-destructive border-0">رفض</Badge>}
                                    {stage.canDelegate && <Badge className="text-[8px] h-4 px-1 bg-primary/10 text-primary border-0">تفويض</Badge>}
                                    {stage.canReturn && <Badge className="text-[8px] h-4 px-1 bg-secondary/10 text-secondary border-0">إرجاع</Badge>}
                                    {!stage.canReject && !stage.canDelegate && !stage.canReturn && <span className="text-xs text-muted-foreground">—</span>}
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  {stage.autoEscalate ? (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge variant="outline" className="text-[9px] bg-destructive/5 text-destructive border-destructive/20 gap-0.5">
                                          <AlertTriangle className="h-2.5 w-2.5" />
                                          {stage.escalateAfter} أيام
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>تصعيد إلى: {stage.escalateTo || "غير محدد"}</TooltipContent>
                                    </Tooltip>
                                  ) : <span className="text-xs text-muted-foreground">—</span>}
                                </TableCell>
                                <TableCell className="text-center">
                                  {stage.requiredFields.length > 0 ? (
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <Badge variant="secondary" className="text-[10px]">{stage.requiredFields.length}</Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>{stage.requiredFields.join("، ")}</TooltipContent>
                                    </Tooltip>
                                  ) : <span className="text-xs text-muted-foreground">—</span>}
                                </TableCell>
                                <TableCell>
                                  <div className="flex justify-center gap-1">
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-primary/10 hover:text-primary" onClick={() => { setEditingStage(stage); setStageDialogOpen(true) }}>
                                          <Pencil className="h-3.5 w-3.5" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>تعديل</TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-destructive/10 text-destructive" onClick={() => handleDeleteStage(stage.id)}>
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>حذف</TooltipContent>
                                    </Tooltip>
                                  </div>
                                </TableCell>
                              </motion.tr>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <Card className="border-0 shadow-[var(--shadow-card)]">
                    <CardContent className="p-16 text-center">
                      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>
                        <GitBranch className="h-16 w-16 mx-auto mb-4 text-muted-foreground/20" />
                      </motion.div>
                      <p className="text-muted-foreground mb-1 font-semibold">لم يتم تعريف مسار تدفق لهذا النموذج بعد</p>
                      <p className="text-xs text-muted-foreground/60 mb-5">ابدأ بإضافة المرحلة الأولى أو استخدم الاقتراح الذكي</p>
                      <div className="grid grid-flow-col auto-cols-max gap-3 justify-center">
                        <Button onClick={() => { setEditingStage(null); setStageDialogOpen(true) }} className="gap-1.5 shadow-sm">
                          <Plus className="h-4 w-4" /> إضافة أول مرحلة
                        </Button>
                        <Button variant="outline" onClick={handleAiSuggest} disabled={aiLoading} className="gap-1.5 border-primary/30 text-primary">
                          <Brain className="h-4 w-4" /> اقتراح ذكي
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stage Editor */}
          <StageEditorDialog
            open={stageDialogOpen}
            onOpenChange={setStageDialogOpen}
            stage={editingStage}
            onSave={handleSaveStage}
            stageNumber={(currentWorkflow?.stages.length || 0) + 1}
          />

          {/* AI Comparison Dialog */}
          <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
            <DialogContent className="max-w-[95vw] w-[1200px] max-h-[90vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle className="grid grid-flow-col auto-cols-max gap-3 items-center">
                  <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
                    <Brain className="h-5 w-5 text-primary" />
                  </div>
                  مقارنة المسار الحالي مع الاقتراح الذكي — {selectedForm?.name}
                </DialogTitle>
              </DialogHeader>

              {aiResult && (() => {
                const currentStages = currentWorkflow?.stages?.sort((a, b) => a.order - b.order) || []
                const aiStages: WorkflowStage[] = (aiResult.stages || []).map((s: any, i: number) => ({
                  id: `ai-${i}`, name: s.name || "", order: s.order || i + 1,
                  role: s.role || "", backupRole: s.backupRole || "", slaDays: s.slaDays || 0,
                  slaUnit: s.slaUnit || "يوم عمل", canReject: s.canReject ?? false,
                  canDelegate: s.canDelegate ?? false, canReturn: s.canReturn ?? false,
                  autoEscalate: s.autoEscalate ?? false, escalateAfter: s.escalateAfter || 0,
                  escalateTo: s.escalateTo || "", requiredFields: s.requiredFields || [],
                  notes: s.notes || "", color: s.color || "sky",
                }))
                const maxRows = Math.max(currentStages.length, aiStages.length)

                const isDiff = (_field: string, cur: any, ai: any) => {
                  if (cur === undefined && ai === undefined) return false
                  if (Array.isArray(cur) && Array.isArray(ai)) return JSON.stringify(cur) !== JSON.stringify(ai)
                  return cur !== ai
                }

                return (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 mt-2">
                    {/* Analysis */}
                    <Card className="border-0 bg-gradient-to-l from-primary/5 to-transparent shadow-sm">
                      <CardContent className="p-4">
                        <h4 className="text-sm font-bold mb-2 grid grid-flow-col auto-cols-max gap-2 items-center">
                          <Eye className="h-4 w-4 text-primary" /> التحليل
                        </h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">{aiResult.analysis}</p>
                        {aiResult.standards?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {aiResult.standards.map((s: string, i: number) => (
                              <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05 }}>
                                <Badge variant="outline" className="text-[10px] bg-card">{s}</Badge>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Summary comparison stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "عدد المراحل", current: currentStages.length, suggested: aiStages.length, icon: Layers },
                        { label: "إجمالي SLA", current: currentStages.reduce((s, st) => s + st.slaDays, 0), suggested: aiStages.reduce((s, st) => s + st.slaDays, 0), icon: Clock },
                        { label: "مراحل بتصعيد", current: currentStages.filter(s => s.autoEscalate).length, suggested: aiStages.filter(s => s.autoEscalate).length, icon: AlertTriangle },
                        { label: "أدوار مختلفة", current: new Set(currentStages.map(s => s.role)).size, suggested: new Set(aiStages.map(s => s.role)).size, icon: Users },
                      ].map((stat, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                          <Card className="border-0 shadow-sm">
                            <CardContent className="p-3 text-center">
                              <stat.icon className="h-3.5 w-3.5 text-muted-foreground mx-auto mb-1" />
                              <p className="text-[10px] text-muted-foreground mb-1.5">{stat.label}</p>
                              <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                                <div>
                                  <p className="text-lg font-bold">{stat.current}</p>
                                  <p className="text-[9px] text-muted-foreground">الحالي</p>
                                </div>
                                <ChevronLeft className="h-4 w-4 text-primary/40" />
                                <div>
                                  <p className={cn("text-lg font-bold", stat.current !== stat.suggested ? "text-primary" : "")}>{stat.suggested}</p>
                                  <p className="text-[9px] text-muted-foreground">المقترح</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>

                    {/* Side-by-side flow maps */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <Card className="border-muted shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xs grid grid-flow-col auto-cols-max gap-2 items-center">
                            <GitBranch className="h-3.5 w-3.5" />
                            المسار الحالي
                            <Badge variant="secondary" className="text-[9px]">{currentStages.length} مراحل</Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pb-3">
                          {currentStages.length > 0 ? (
                            <WorkflowFlowView stages={currentStages} compact />
                          ) : (
                            <p className="text-xs text-muted-foreground text-center py-4">لا يوجد مسار حالي</p>
                          )}
                        </CardContent>
                      </Card>
                      <Card className="border-primary/30 bg-primary/[0.02] shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xs grid grid-flow-col auto-cols-max gap-2 items-center text-primary">
                            <Brain className="h-3.5 w-3.5" />
                            المسار المقترح
                            <Badge className="text-[9px] bg-primary/10 text-primary border-0">{aiStages.length} مراحل</Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pb-3">
                          <WorkflowFlowView stages={aiStages} compact />
                        </CardContent>
                      </Card>
                    </div>

                    {/* Detailed side-by-side comparison table */}
                    <Card className="shadow-sm">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm grid grid-flow-col auto-cols-max gap-2 items-center">
                          <ArrowLeftRight className="h-4 w-4 text-primary" />
                          مقارنة تفصيلية للمراحل
                          <Badge variant="outline" className="text-[9px]">الفروقات مُبرزة</Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm" dir="rtl">
                            <thead>
                              <tr className="border-b bg-muted/50">
                                <th className="p-2 text-right text-xs font-semibold w-[100px]">الخاصية</th>
                                {Array.from({ length: maxRows }, (_, i) => (
                                  <th key={i} colSpan={2} className="p-2 text-center text-xs font-semibold border-r">
                                    المرحلة {i + 1}
                                  </th>
                                ))}
                              </tr>
                              <tr className="border-b bg-muted/30">
                                <th className="p-1"></th>
                                {Array.from({ length: maxRows }, (_, i) => (
                                  <React.Fragment key={i}>
                                    <th className="p-1 text-center text-[10px] text-muted-foreground border-r">الحالي</th>
                                    <th className="p-1 text-center text-[10px] text-primary">المقترح</th>
                                  </React.Fragment>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {([
                                { key: "name", label: "اسم المرحلة" },
                                { key: "role", label: "المسؤول" },
                                { key: "backupRole", label: "البديل" },
                                { key: "sla", label: "SLA" },
                                { key: "permissions", label: "الصلاحيات" },
                                { key: "escalation", label: "التصعيد" },
                                { key: "requiredFields", label: "الحقول المطلوبة" },
                              ] as const).map(row => (
                                <tr key={row.key} className="border-b hover:bg-muted/20 transition-colors">
                                  <td className="p-2 text-xs font-semibold text-muted-foreground whitespace-nowrap">{row.label}</td>
                                  {Array.from({ length: maxRows }, (_, i) => {
                                    const cur = currentStages[i]
                                    const ai = aiStages[i]
                                    let curVal = "", aiVal = "", different = false
                                    
                                    if (row.key === "name") {
                                      curVal = cur?.name || "—"; aiVal = ai?.name || "—"
                                      different = isDiff("name", cur?.name, ai?.name)
                                    } else if (row.key === "role") {
                                      curVal = cur?.role || "—"; aiVal = ai?.role || "—"
                                      different = isDiff("role", cur?.role, ai?.role)
                                    } else if (row.key === "backupRole") {
                                      curVal = cur?.backupRole || "—"; aiVal = ai?.backupRole || "—"
                                      different = isDiff("backupRole", cur?.backupRole, ai?.backupRole)
                                    } else if (row.key === "sla") {
                                      curVal = cur ? (cur.slaDays > 0 ? `${cur.slaDays} ${cur.slaUnit}` : "فوري") : "—"
                                      aiVal = ai ? (ai.slaDays > 0 ? `${ai.slaDays} ${ai.slaUnit}` : "فوري") : "—"
                                      different = isDiff("sla", cur?.slaDays, ai?.slaDays) || isDiff("slaUnit", cur?.slaUnit, ai?.slaUnit)
                                    } else if (row.key === "permissions") {
                                      const perm = (s: WorkflowStage | undefined) => s ? [s.canReject && "رفض", s.canDelegate && "تفويض", s.canReturn && "إرجاع"].filter(Boolean).join(", ") || "—" : "—"
                                      curVal = perm(cur); aiVal = perm(ai); different = curVal !== aiVal
                                    } else if (row.key === "escalation") {
                                      curVal = cur?.autoEscalate ? `${cur.escalateAfter} أيام → ${cur.escalateTo || "—"}` : (cur ? "معطل" : "—")
                                      aiVal = ai?.autoEscalate ? `${ai.escalateAfter} أيام → ${ai.escalateTo || "—"}` : (ai ? "معطل" : "—")
                                      different = curVal !== aiVal
                                    } else if (row.key === "requiredFields") {
                                      curVal = cur?.requiredFields?.length ? cur.requiredFields.join(", ") : "—"
                                      aiVal = ai?.requiredFields?.length ? ai.requiredFields.join(", ") : "—"
                                      different = isDiff("requiredFields", cur?.requiredFields, ai?.requiredFields)
                                    }

                                    return (
                                      <React.Fragment key={i}>
                                        <td className={cn(
                                          "p-2 text-[11px] text-center border-r max-w-[120px] transition-colors",
                                          different && cur ? "bg-destructive/[0.03]" : ""
                                        )}>
                                          <span className={cn(different && cur ? "line-through text-muted-foreground/50" : "")}>
                                            {curVal}
                                          </span>
                                        </td>
                                        <td className={cn(
                                          "p-2 text-[11px] text-center max-w-[120px] transition-colors",
                                          different ? "bg-primary/[0.04] font-semibold text-primary" : ""
                                        )}>
                                          {aiVal}
                                          {different && <span className="block text-[8px] text-primary/50 mt-0.5">● تغيير</span>}
                                        </td>
                                      </React.Fragment>
                                    )
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Improvements */}
                    {aiResult.improvements?.length > 0 && (
                      <Card className="border-0 bg-gradient-to-l from-emerald-500/5 to-transparent shadow-sm">
                        <CardContent className="p-4">
                          <h4 className="text-sm font-bold mb-3 grid grid-flow-col auto-cols-max gap-2 items-center">
                            <Sparkles className="h-4 w-4 text-primary" /> اقتراحات تحسين إضافية
                          </h4>
                          <div className="space-y-2">
                            {aiResult.improvements.map((imp: string, i: number) => (
                              <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                                className="flex items-start gap-2 p-2 rounded-lg hover:bg-card/50 transition-colors">
                                <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                                <span className="text-xs text-muted-foreground">{imp}</span>
                              </motion.div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </motion.div>
                )
              })()}

              <DialogFooter className="gap-2 pt-4">
                <Button variant="outline" onClick={() => setAiDialogOpen(false)}>إلغاء</Button>
                <Button onClick={handleApplyAiSuggestion} disabled={!aiResult?.stages?.length} className="gap-1.5 shadow-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  تطبيق المسار المقترح
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
</div>
      </TooltipProvider>
      </Layout>
  )
}
