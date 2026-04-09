import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  FileCheck, Upload, Search, Plus, Eye, Trash2, Download, AlertTriangle,
  Calendar, Clock, CheckCircle2, XCircle, FileText, Shield, Edit,
  DollarSign, Users, Building, Package, Wrench, ShoppingCart,
  Filter, Sparkles, BookOpen, Scale, Gavel, ClipboardCheck, RefreshCw
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { PoliciesAIPanel } from "@/components/policies/PoliciesAIPanel"

// Types
interface PolicyDocument {
  id: string
  title: string
  category: string
  version: string
  status: "active" | "expired" | "review" | "draft"
  issueDate: string
  expiryDate: string
  approvedBy: string
  description: string
  fileName?: string
  fileSize?: string
  scope?: string
  relatedPolicies?: string[]
}

interface AuthorityMatrixRow {
  id: string
  action: string
  category: string
  amountRange: string
  requester: string
  reviewer: string
  approver: string
  finalApprover: string
  notes: string
}

// Mock Data - Extended
const initialPolicies: PolicyDocument[] = [
  {
    id: "POL-001", title: "سياسة المشتريات والتوريد", category: "المشتريات",
    version: "2.1", status: "active", issueDate: "2024-01-01", expiryDate: "2025-12-31",
    approvedBy: "المدير التنفيذي", description: "تحدد إجراءات الشراء والمنافسة والتعاقد مع الموردين وآليات الاعتماد المالي",
    fileName: "procurement-policy-v2.1.pdf", fileSize: "2.4 MB", scope: "جميع الإدارات"
  },
  {
    id: "POL-002", title: "سياسة صرف العهد والمستهلكات", category: "العهد",
    version: "1.3", status: "active", issueDate: "2024-03-15", expiryDate: "2025-06-30",
    approvedBy: "مدير الإدارة المالية", description: "تنظم آليات تسليم واسترداد العهد وإجراءات صرف المستهلكات",
    fileName: "custody-policy-v1.3.pdf", fileSize: "1.8 MB", scope: "إدارة الأصول والإمداد"
  },
  {
    id: "POL-003", title: "لائحة السلامة والصحة المهنية", category: "السلامة",
    version: "3.0", status: "review", issueDate: "2023-06-01", expiryDate: "2025-05-31",
    approvedBy: "لجنة السلامة", description: "تشمل معايير السلامة وإجراءات الطوارئ وبروتوكولات الإخلاء",
    fileName: "safety-policy-v3.0.pdf", fileSize: "5.1 MB", scope: "جميع المرافق"
  },
  {
    id: "POL-004", title: "سياسة الصيانة الوقائية والتصحيحية", category: "الصيانة",
    version: "1.0", status: "active", issueDate: "2024-06-01", expiryDate: "2026-05-31",
    approvedBy: "مشرف الوحدة", description: "تحدد جداول الصيانة الوقائية وإجراءات الصيانة التصحيحية والطارئة",
    fileName: "maintenance-policy-v1.0.pdf", fileSize: "3.2 MB", scope: "إدارة تشغيل المرافق"
  },
  {
    id: "POL-005", title: "سياسة إدارة الأصول والممتلكات", category: "الأصول",
    version: "2.0", status: "expired", issueDate: "2022-01-01", expiryDate: "2024-12-31",
    approvedBy: "المدير التنفيذي", description: "تنظم دورة حياة الأصول من الاقتناء حتى الاستبعاد",
    fileName: "assets-policy-v2.0.pdf", fileSize: "4.0 MB", scope: "إدارة الأصول"
  },
  {
    id: "POL-006", title: "لائحة النقل والمواصلات", category: "النقل والأسطول",
    version: "1.2", status: "draft", issueDate: "", expiryDate: "",
    approvedBy: "", description: "تنظم عمليات النقل المدرسي والتنقلات وصيانة المركبات وإدارة الأسطول", scope: "إدارة النقل والأسطول"
  },
  {
    id: "POL-007", title: "سياسة الضيافة والفعاليات", category: "الخدمات اللوجستية",
    version: "1.1", status: "active", issueDate: "2024-09-01", expiryDate: "2026-08-31",
    approvedBy: "مشرف الوحدة", description: "تحدد معايير الضيافة وإجراءات تنظيم الفعاليات والحجز وإدارة القاعات",
    fileName: "hospitality-policy-v1.1.pdf", fileSize: "1.5 MB", scope: "إدارة الخدمات اللوجستية"
  },
  {
    id: "POL-008", title: "سياسة أمن المعلومات وحماية البيانات", category: "تقنية المعلومات",
    version: "2.0", status: "active", issueDate: "2024-04-01", expiryDate: "2026-03-31",
    approvedBy: "المدير التنفيذي", description: "تحدد ضوابط حماية البيانات والوصول للأنظمة ومعايير أمن المعلومات وفق ISO 27001",
    fileName: "infosec-policy-v2.0.pdf", fileSize: "6.3 MB", scope: "جميع الإدارات"
  },
  {
    id: "POL-009", title: "لائحة إدارة المخزون والمستودعات", category: "المخزون",
    version: "1.5", status: "active", issueDate: "2024-02-01", expiryDate: "2026-01-31",
    approvedBy: "مدير الإدارة", description: "تنظم عمليات الاستلام والتخزين والصرف والجرد الدوري للمستودعات",
    fileName: "inventory-policy-v1.5.pdf", fileSize: "2.9 MB", scope: "إدارة المخزون"
  },
  {
    id: "POL-010", title: "سياسة إدارة العقود والمناقصات", category: "العقود",
    version: "1.0", status: "review", issueDate: "2023-09-01", expiryDate: "2025-08-31",
    approvedBy: "لجنة العقود", description: "تحدد آليات التعاقد والمناقصات وتقييم العروض ومتابعة تنفيذ العقود",
    fileName: "contracts-policy-v1.0.pdf", fileSize: "4.5 MB", scope: "إدارة المشتريات والعقود"
  },
  {
    id: "POL-011", title: "سياسة إدارة الزوار والدخول", category: "الخدمات اللوجستية",
    version: "1.0", status: "active", issueDate: "2024-07-01", expiryDate: "2026-06-30",
    approvedBy: "مشرف الوحدة", description: "تنظم إجراءات دخول وخروج الزوار وتسجيل البيانات وإصدار التصاريح الأمنية",
    fileName: "visitor-policy-v1.0.pdf", fileSize: "1.2 MB", scope: "جميع المقرات"
  },
  {
    id: "POL-012", title: "سياسة تشغيل الأكاديميات", category: "الأكاديميات",
    version: "1.0", status: "active", issueDate: "2024-08-01", expiryDate: "2026-07-31",
    approvedBy: "المدير التنفيذي", description: "تنظم عمليات النقل المدرسي والتغذية والجوائز والحضور في الأكاديميات",
    fileName: "academy-ops-policy-v1.0.pdf", fileSize: "3.8 MB", scope: "إدارة تشغيل الأكاديميات"
  },
  {
    id: "POL-013", title: "سياسة الدعم الفني وإدارة الأجهزة", category: "تقنية المعلومات",
    version: "1.5", status: "active", issueDate: "2024-05-01", expiryDate: "2026-04-30",
    approvedBy: "مدير تقنية المعلومات", description: "تحدد إجراءات الدعم الفني ومعايير SLA وإدارة دورة حياة الأجهزة التقنية",
    fileName: "it-support-policy-v1.5.pdf", fileSize: "2.7 MB", scope: "إدارة التقنية والدعم الفني"
  },
  {
    id: "POL-014", title: "سياسة إدارة الأسطول والمركبات", category: "النقل والأسطول",
    version: "1.0", status: "active", issueDate: "2024-10-01", expiryDate: "2026-09-30",
    approvedBy: "مدير الإدارة", description: "تنظم تسجيل المركبات والصيانة الدورية والتزود بالوقود وطلبات النقل",
    fileName: "fleet-policy-v1.0.pdf", fileSize: "2.1 MB", scope: "إدارة الأسطول"
  },
  {
    id: "POL-015", title: "سياسة الرقابة المالية على الأصول الرأسمالية", category: "الأصول",
    version: "1.0", status: "active", issueDate: "2024-11-01", expiryDate: "2026-10-31",
    approvedBy: "المدير المالي", description: "تنظم ميزانية CAPEX وإعادة التقييم والإهلاك وفق IAS 16",
    fileName: "capex-policy-v1.0.pdf", fileSize: "3.5 MB", scope: "إدارة الأصول والمالية"
  },
  {
    id: "POL-016", title: "لائحة الدخول خارج أوقات الدوام", category: "الخدمات اللوجستية",
    version: "1.0", status: "active", issueDate: "2024-06-15", expiryDate: "2026-06-14",
    approvedBy: "مشرف الأمن", description: "تنظم إجراءات الدخول خارج أوقات العمل الرسمية وتحدد المسؤوليات الأمنية",
    fileName: "after-hours-policy-v1.0.pdf", fileSize: "0.9 MB", scope: "جميع المقرات"
  },
  {
    id: "POL-017", title: "سياسة إدارة النظافة والتعقيم", category: "الصيانة",
    version: "1.2", status: "active", issueDate: "2024-03-01", expiryDate: "2026-02-28",
    approvedBy: "مشرف المرافق", description: "تحدد معايير النظافة وجداول التعقيم ومؤشرات الأداء لمقاولي النظافة",
    fileName: "cleaning-policy-v1.2.pdf", fileSize: "1.6 MB", scope: "إدارة تشغيل المرافق"
  },
  {
    id: "POL-018", title: "سياسة المشاريع التقنية والاستشارات", category: "تقنية المعلومات",
    version: "1.0", status: "active", issueDate: "2025-01-01", expiryDate: "2026-12-31",
    approvedBy: "المدير التنفيذي", description: "تنظم إدارة المشاريع التقنية وتحليل العروض والمواصفات الفنية والحوكمة المالية",
    fileName: "it-projects-policy-v1.0.pdf", fileSize: "4.2 MB", scope: "إدارة التقنية"
  },
]

const initialAuthorityMatrix: AuthorityMatrixRow[] = [
  {
    id: "DOA-001", action: "طلب شراء مواد تشغيلية", category: "المشتريات",
    amountRange: "أقل من 5,000 ريال", requester: "مسؤول الأصول/الإمداد",
    reviewer: "مشرف الوحدة", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "صلاحية مباشرة ضمن السقف"
  },
  {
    id: "DOA-002", action: "طلب شراء مواد تشغيلية", category: "المشتريات",
    amountRange: "5,000 - 25,000 ريال", requester: "مسؤول الأصول/الإمداد",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "يتطلب 3 عروض أسعار"
  },
  {
    id: "DOA-003", action: "طلب شراء مواد تشغيلية", category: "المشتريات",
    amountRange: "أكثر من 25,000 ريال", requester: "مسؤول الأصول/الإمداد",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "المدير التنفيذي",
    notes: "يتطلب لجنة مشتريات + 3 عروض"
  },
  {
    id: "DOA-004", action: "صرف عهدة نقدية", category: "العهد",
    amountRange: "أقل من 2,000 ريال", requester: "الموظف المعني",
    reviewer: "مسؤول العهد", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "تسوية خلال 5 أيام عمل"
  },
  {
    id: "DOA-005", action: "صرف عهدة نقدية", category: "العهد",
    amountRange: "2,000 - 10,000 ريال", requester: "الموظف المعني",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "تسوية خلال 10 أيام عمل"
  },
  {
    id: "DOA-006", action: "اعتماد أمر عمل صيانة", category: "الصيانة",
    amountRange: "أقل من 3,000 ريال", requester: "مسؤول تشغيل المرافق",
    reviewer: "-", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "صيانة تصحيحية/طارئة"
  },
  {
    id: "DOA-007", action: "اعتماد أمر عمل صيانة", category: "الصيانة",
    amountRange: "3,000 - 15,000 ريال", requester: "مسؤول تشغيل المرافق",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "يتطلب تقرير فني"
  },
  {
    id: "DOA-008", action: "اعتماد أمر عمل صيانة", category: "الصيانة",
    amountRange: "أكثر من 15,000 ريال", requester: "مسؤول تشغيل المرافق",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "المدير التنفيذي",
    notes: "يتطلب عروض أسعار + تقرير"
  },
  {
    id: "DOA-009", action: "استبعاد أصل", category: "الأصول",
    amountRange: "أقل من 10,000 ريال (قيمة دفترية)", requester: "مسؤول الأصول",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "محضر فحص + صور"
  },
  {
    id: "DOA-010", action: "استبعاد أصل", category: "الأصول",
    amountRange: "أكثر من 10,000 ريال", requester: "مسؤول الأصول",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "المدير التنفيذي / لجنة",
    notes: "يتطلب لجنة فحص واعتماد"
  },
  {
    id: "DOA-011", action: "تجديد عقد مقاول/مورد", category: "العقود",
    amountRange: "جميع القيم", requester: "مسؤول الأصول/الإمداد",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "المدير التنفيذي",
    notes: "تقييم أداء مرفق + تقرير مقارنة"
  },
  {
    id: "DOA-012", action: "ميزانية فعالية", category: "الفعاليات",
    amountRange: "أقل من 10,000 ريال", requester: "مسؤول الخدمات اللوجستية",
    reviewer: "مشرف الوحدة", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "ضمن السقف المعتمد مسبقاً"
  },
  {
    id: "DOA-013", action: "ميزانية فعالية", category: "الفعاليات",
    amountRange: "أكثر من 10,000 ريال", requester: "مسؤول الخدمات اللوجستية",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "المدير التنفيذي",
    notes: "خطة تنفيذ + تقدير تكلفة تفصيلي"
  },
  {
    id: "DOA-014", action: "صرف مواد من المستودع", category: "المخزون",
    amountRange: "أصناف عادية", requester: "الجهة الطالبة",
    reviewer: "مسؤول المخزون", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "إذن صرف معتمد"
  },
  {
    id: "DOA-015", action: "صرف مواد من المستودع", category: "المخزون",
    amountRange: "أصناف حرجة/مكلفة", requester: "الجهة الطالبة",
    reviewer: "مسؤول المخزون", approver: "مشرف الوحدة", finalApprover: "مدير الإدارة",
    notes: "مبرر + اعتماد إضافي"
  },
  {
    id: "DOA-016", action: "اعتماد إجازة موظف", category: "الموارد البشرية",
    amountRange: "أقل من 5 أيام", requester: "الموظف",
    reviewer: "-", approver: "المدير المباشر", finalApprover: "-",
    notes: "تقديم قبل 3 أيام عمل"
  },
  {
    id: "DOA-017", action: "اعتماد إجازة موظف", category: "الموارد البشرية",
    amountRange: "5 أيام فأكثر", requester: "الموظف",
    reviewer: "المدير المباشر", approver: "مدير الإدارة", finalApprover: "-",
    notes: "تقديم قبل أسبوعين"
  },
  {
    id: "DOA-018", action: "اعتماد مشروع تقني", category: "تقنية المعلومات",
    amountRange: "أقل من 50,000 ريال", requester: "مسؤول تقنية المعلومات",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "دراسة جدوى + مواصفات فنية"
  },
  {
    id: "DOA-019", action: "اعتماد مشروع تقني", category: "تقنية المعلومات",
    amountRange: "أكثر من 50,000 ريال", requester: "مسؤول تقنية المعلومات",
    reviewer: "مدير الإدارة", approver: "المدير التنفيذي", finalApprover: "لجنة المشاريع",
    notes: "تحليل عروض + دراسة جدوى شاملة"
  },
  {
    id: "DOA-020", action: "صيانة مركبة", category: "الأسطول",
    amountRange: "أقل من 5,000 ريال", requester: "مسؤول الأسطول",
    reviewer: "-", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "صيانة دورية معتادة"
  },
  {
    id: "DOA-021", action: "صيانة مركبة", category: "الأسطول",
    amountRange: "أكثر من 5,000 ريال", requester: "مسؤول الأسطول",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "تقرير فحص + عروض أسعار"
  },
  {
    id: "DOA-022", action: "اعتماد تغذية أكاديمية", category: "الأكاديميات",
    amountRange: "جميع القيم", requester: "مشرف الأكاديمية",
    reviewer: "مسؤول التغذية", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "طلب يومي وفق العدد الفعلي"
  },
  {
    id: "DOA-023", action: "صرف جوائز وهدايا", category: "الأكاديميات",
    amountRange: "أقل من 3,000 ريال", requester: "مشرف الأكاديمية",
    reviewer: "-", approver: "مشرف الوحدة", finalApprover: "-",
    notes: "ضمن المخزون المتاح"
  },
  {
    id: "DOA-024", action: "صرف جوائز وهدايا", category: "الأكاديميات",
    amountRange: "أكثر من 3,000 ريال", requester: "مشرف الأكاديمية",
    reviewer: "مشرف الوحدة", approver: "مدير الإدارة", finalApprover: "-",
    notes: "مبرر + اعتماد مسبق"
  },
]

const policyCategories = ["الكل", "المشتريات", "العهد", "السلامة", "الصيانة", "الأصول", "النقل والأسطول", "الخدمات اللوجستية", "تقنية المعلومات", "المخزون", "العقود", "الأكاديميات"]
const doaCategories = ["الكل", "المشتريات", "العهد", "الصيانة", "الأصول", "العقود", "الفعاليات", "المخزون", "الموارد البشرية", "الأكاديميات", "تقنية المعلومات", "الأسطول"]

const statusConfig = {
  active: { label: "ساري", color: "bg-emerald-500/15 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
  expired: { label: "منتهي", color: "bg-red-500/15 text-red-700 border-red-300", icon: XCircle },
  review: { label: "قيد المراجعة", color: "bg-amber-500/15 text-amber-700 border-amber-300", icon: Clock },
  draft: { label: "مسودة", color: "bg-slate-500/15 text-slate-700 border-slate-300", icon: FileText },
}

function getDaysUntilExpiry(expiryDate: string): number {
  if (!expiryDate) return Infinity
  const now = new Date()
  const expiry = new Date(expiryDate)
  return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export default function PoliciesRegulations() {
  const [policies, setPolicies] = useState<PolicyDocument[]>(initialPolicies)
  const [authorityMatrix, setAuthorityMatrix] = useState<AuthorityMatrixRow[]>(initialAuthorityMatrix)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("الكل")
  const [statusFilter, setStatusFilter] = useState("الكل")
  const [doaCategoryFilter, setDoaCategoryFilter] = useState("الكل")
  const [doaSearchTerm, setDoaSearchTerm] = useState("")
  const [showAddPolicy, setShowAddPolicy] = useState(false)
  const [showAddDoA, setShowAddDoA] = useState(false)
  const [editingPolicy, setEditingPolicy] = useState<PolicyDocument | null>(null)
  const [editingDoA, setEditingDoA] = useState<AuthorityMatrixRow | null>(null)
  const [viewingPolicy, setViewingPolicy] = useState<PolicyDocument | null>(null)
  const [viewingDoA, setViewingDoA] = useState<AuthorityMatrixRow | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [activeTab, setActiveTab] = useState("policies")

  const emptyPolicy: PolicyDocument = {
    id: "", title: "", category: "المشتريات", version: "1.0", status: "draft",
    issueDate: "", expiryDate: "", approvedBy: "", description: "", scope: ""
  }
  const [policyForm, setPolicyForm] = useState<PolicyDocument>(emptyPolicy)

  const emptyDoA: AuthorityMatrixRow = {
    id: "", action: "", category: "المشتريات", amountRange: "",
    requester: "", reviewer: "", approver: "", finalApprover: "", notes: ""
  }
  const [doaForm, setDoaForm] = useState<AuthorityMatrixRow>(emptyDoA)

  // Filtered
  const filteredPolicies = policies.filter(p => {
    const matchSearch = p.title.includes(searchTerm) || p.description.includes(searchTerm)
    const matchCategory = categoryFilter === "الكل" || p.category === categoryFilter
    const matchStatus = statusFilter === "الكل" || p.status === statusFilter
    return matchSearch && matchCategory && matchStatus
  })

  const filteredDoA = authorityMatrix.filter(row => {
    const matchSearch = row.action.includes(doaSearchTerm) || row.notes.includes(doaSearchTerm) || row.category.includes(doaSearchTerm)
    const matchCategory = doaCategoryFilter === "الكل" || row.category === doaCategoryFilter
    return matchSearch && matchCategory
  })

  // Stats
  const activePolicies = policies.filter(p => p.status === "active").length
  const expiredPolicies = policies.filter(p => p.status === "expired").length
  const reviewPolicies = policies.filter(p => p.status === "review").length
  const draftPolicies = policies.filter(p => p.status === "draft").length
  const expiringPolicies = policies.filter(p => {
    const days = getDaysUntilExpiry(p.expiryDate)
    return days > 0 && days <= 90 && p.status === "active"
  }).length

  // Policy CRUD
  const handleSavePolicy = () => {
    if (!policyForm.title.trim()) {
      toast.error("يرجى إدخال عنوان اللائحة")
      return
    }
    if (editingPolicy) {
      setPolicies(prev => prev.map(p => p.id === editingPolicy.id ? { ...policyForm, id: editingPolicy.id } : p))
      toast.success("تم تحديث اللائحة بنجاح")
      setEditingPolicy(null)
    } else {
      const newId = `POL-${String(policies.length + 1).padStart(3, "0")}`
      setPolicies(prev => [...prev, { ...policyForm, id: newId }])
      toast.success("تم إضافة اللائحة بنجاح")
    }
    setPolicyForm(emptyPolicy)
    setShowAddPolicy(false)
  }

  const handleDeletePolicy = (id: string) => {
    setPolicies(prev => prev.filter(p => p.id !== id))
    toast.success("تم حذف اللائحة")
  }

  const handleEditPolicy = (policy: PolicyDocument) => {
    setPolicyForm(policy)
    setEditingPolicy(policy)
    setShowAddPolicy(true)
  }

  const handleRenewPolicy = (policy: PolicyDocument) => {
    const newVersion = (parseFloat(policy.version) + 0.1).toFixed(1)
    const today = new Date()
    const nextYear = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate())
    setPolicies(prev => prev.map(p => p.id === policy.id ? {
      ...p,
      status: "active" as const,
      version: newVersion,
      issueDate: today.toISOString().split("T")[0],
      expiryDate: nextYear.toISOString().split("T")[0]
    } : p))
    toast.success(`تم تجديد "${policy.title}" - الإصدار ${newVersion}`)
  }

  // DoA CRUD
  const handleSaveDoA = () => {
    if (!doaForm.action.trim()) {
      toast.error("يرجى إدخال الإجراء")
      return
    }
    if (editingDoA) {
      setAuthorityMatrix(prev => prev.map(r => r.id === editingDoA.id ? { ...doaForm, id: editingDoA.id } : r))
      toast.success("تم تحديث الصلاحية بنجاح")
      setEditingDoA(null)
    } else {
      const newId = `DOA-${String(authorityMatrix.length + 1).padStart(3, "0")}`
      setAuthorityMatrix(prev => [...prev, { ...doaForm, id: newId }])
      toast.success("تم إضافة الصلاحية بنجاح")
    }
    setDoaForm(emptyDoA)
    setShowAddDoA(false)
  }

  const handleEditDoA = (row: AuthorityMatrixRow) => {
    setDoaForm(row)
    setEditingDoA(row)
    setShowAddDoA(true)
  }

  const handleDeleteDoA = (id: string) => {
    setAuthorityMatrix(prev => prev.filter(r => r.id !== id))
    toast.success("تم حذف الصلاحية")
  }

  // Export
  const handleExport = () => {
    if (activeTab === "policies") {
      const content = policies.map(p =>
        `${p.id}\t${p.title}\t${p.category}\t${statusConfig[p.status].label}\t${p.version}\t${p.issueDate}\t${p.expiryDate}\t${p.approvedBy}`
      ).join("\n")
      const header = "الرقم\tالعنوان\tالتصنيف\tالحالة\tالإصدار\tتاريخ الإصدار\tتاريخ الانتهاء\tالمعتمد"
      const blob = new Blob(["\uFEFF" + header + "\n" + content], { type: "text/csv;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url; a.download = "policies-register.csv"; a.click()
      toast.success("تم تصدير سجل اللوائح")
    } else {
      const content = authorityMatrix.map(r =>
        `${r.id}\t${r.action}\t${r.category}\t${r.amountRange}\t${r.requester}\t${r.reviewer}\t${r.approver}\t${r.finalApprover}\t${r.notes}`
      ).join("\n")
      const header = "الرقم\tالإجراء\tالتصنيف\tنطاق المبلغ\tمقدم الطلب\tالمراجع\tالمعتمد\tالاعتماد النهائي\tملاحظات"
      const blob = new Blob(["\uFEFF" + header + "\n" + content], { type: "text/csv;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url; a.download = "authority-matrix.csv"; a.click()
      toast.success("تم تصدير مصفوفة الصلاحيات")
    }
  }

  return (
    <Layout title="اللوائح والسياسات" subtitle="إدارة اللوائح التنظيمية ومصفوفة الصلاحيات المالية والاعتمادات">
      <div className="space-y-6" dir="rtl">
        {/* Header */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
          <div>
            <h1 className="text-2xl font-bold text-foreground grid grid-flow-col auto-cols-max items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 grid place-items-center">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              اللوائح والسياسات ومصفوفة الصلاحيات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">إدارة اللوائح التنظيمية والسياسات التشغيلية ومصفوفة الصلاحيات المالية والاعتمادات</p>
          </div>
          <div className="grid grid-flow-col gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 ml-1" /> تصدير
            </Button>
          </div>
        </div>

        {/* Stats - Unified StatCard */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" dir="rtl">
          <StatCard title="إجمالي اللوائح" value={policies.length} icon={BookOpen} variant="primary" />
          <div className="cursor-pointer" onClick={() => { setStatusFilter("active"); setActiveTab("policies") }}>
            <StatCard title="لوائح سارية" value={activePolicies} icon={CheckCircle2} variant="emerald" />
          </div>
          <div className="cursor-pointer" onClick={() => { setStatusFilter("review"); setActiveTab("policies") }}>
            <StatCard title="قيد المراجعة" value={reviewPolicies} icon={Clock} variant="amber" />
          </div>
          <div className="cursor-pointer" onClick={() => { setStatusFilter("expired"); setActiveTab("policies") }}>
            <StatCard title="منتهية الصلاحية" value={expiredPolicies} icon={XCircle} variant="rose" />
          </div>
          <div className="cursor-pointer" onClick={() => { setStatusFilter("الكل"); setActiveTab("policies") }}>
            <StatCard title="قرب الانتهاء" value={expiringPolicies} icon={AlertTriangle} variant="peach" subtitle="خلال 90 يوم" />
          </div>
          <div className="cursor-pointer" onClick={() => setActiveTab("doa")}>
            <StatCard title="صفوف الصلاحيات" value={authorityMatrix.length} icon={Scale} variant="violet" />
          </div>
        </div>

        {/* Expiry Alerts */}
        {policies.filter(p => {
          const days = getDaysUntilExpiry(p.expiryDate)
          return (days <= 90 && days > 0 && p.status === "active") || p.status === "expired"
        }).length > 0 && (
          <Card className="border-orange-200 bg-orange-50/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold grid grid-flow-col auto-cols-max items-center gap-2 text-orange-700">
                <AlertTriangle className="h-4 w-4" /> تنبيهات الصلاحية
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {policies.filter(p => p.status === "expired").map(p => (
                <div key={p.id} className="grid grid-cols-[1fr_auto] items-center bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm" dir="rtl">
                  <div className="grid grid-flow-col auto-cols-max items-center gap-2 text-red-700">
                    <XCircle className="h-4 w-4" />
                    <span className="font-medium">{p.title}</span>
                    <span className="text-red-500">- منتهية الصلاحية</span>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => handleRenewPolicy(p)}>
                    <RefreshCw className="h-3 w-3 ml-1" /> تجديد
                  </Button>
                </div>
              ))}
              {policies.filter(p => {
                const days = getDaysUntilExpiry(p.expiryDate)
                return days <= 90 && days > 0 && p.status === "active"
              }).map(p => (
                <div key={p.id} className="grid grid-cols-[1fr_auto] items-center bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm" dir="rtl">
                  <div className="grid grid-flow-col auto-cols-max items-center gap-2 text-amber-700">
                    <Clock className="h-4 w-4" />
                    <span className="font-medium">{p.title}</span>
                    <span className="text-amber-500">- تنتهي خلال {getDaysUntilExpiry(p.expiryDate)} يوم</span>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => handleEditPolicy(p)}>
                    مراجعة
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4" dir="rtl">
          <TabsList className="!grid w-full grid-cols-2 max-w-md" dir="rtl" style={{ direction: "rtl" }}>
            <TabsTrigger value="policies" className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
              <FileCheck className="h-4 w-4" /> اللوائح والسياسات
            </TabsTrigger>
            <TabsTrigger value="doa" className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
              <DollarSign className="h-4 w-4" /> مصفوفة الصلاحيات
            </TabsTrigger>
          </TabsList>

          {/* === Policies Tab === */}
          <TabsContent value="policies" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-3" dir="rtl">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث في اللوائح..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pr-9" />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {policyCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="الكل">جميع الحالات</SelectItem>
                  <SelectItem value="active">ساري</SelectItem>
                  <SelectItem value="review">قيد المراجعة</SelectItem>
                  <SelectItem value="expired">منتهي</SelectItem>
                  <SelectItem value="draft">مسودة</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => { setPolicyForm(emptyPolicy); setEditingPolicy(null); setShowAddPolicy(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة لائحة
              </Button>
            </div>

            {/* Policies Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" dir="rtl">
              <AnimatePresence>
                {filteredPolicies.map((policy, index) => {
                  const status = statusConfig[policy.status]
                  const daysLeft = getDaysUntilExpiry(policy.expiryDate)
                  const isExpiring = daysLeft <= 90 && daysLeft > 0 && policy.status === "active"
                  return (
                    <motion.div
                      key={policy.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className={cn("border hover:shadow-md transition-shadow", isExpiring && "border-amber-300")}>
                        <CardContent className="p-4 space-y-3">
                          <div className="grid grid-cols-[1fr_auto] items-start" dir="rtl">
                            <Badge variant="outline" className={cn("text-xs", status.color)}>
                              <status.icon className="h-3 w-3 ml-1" />
                              {status.label}
                            </Badge>
                            <div className="grid grid-flow-col gap-1">
                              <button className="action-icon view" onClick={() => setViewingPolicy(policy)} title="معاينة">
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button className="action-icon edit" onClick={() => handleEditPolicy(policy)} title="تعديل">
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button className="action-icon delete" onClick={() => handleDeletePolicy(policy.id)} title="حذف">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div>
                            <h3 className="font-bold text-sm text-foreground leading-relaxed">{policy.title}</h3>
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{policy.description}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground" dir="rtl">
                            <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                              <FileText className="h-3 w-3" />
                              <span>الإصدار: {policy.version}</span>
                            </div>
                            <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                              <Shield className="h-3 w-3" />
                              <span>{policy.category}</span>
                            </div>
                            {policy.issueDate && (
                              <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>{policy.issueDate}</span>
                              </div>
                            )}
                            {policy.expiryDate && (
                              <div className={cn("grid grid-flow-col auto-cols-max items-center gap-1", isExpiring && "text-amber-600 font-medium")}>
                                <Clock className="h-3 w-3" />
                                <span>{policy.expiryDate}</span>
                              </div>
                            )}
                          </div>

                          {policy.fileName && (
                            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 text-xs" dir="rtl">
                              <FileText className="h-4 w-4 text-primary" />
                              <span className="truncate">{policy.fileName}</span>
                              <span className="text-muted-foreground">{policy.fileSize}</span>
                            </div>
                          )}

                          {isExpiring && (
                            <div className="grid grid-flow-col auto-cols-max items-center gap-1 text-xs text-amber-600 bg-amber-50 rounded px-2 py-1" dir="rtl">
                              <AlertTriangle className="h-3 w-3" />
                              تنتهي خلال {daysLeft} يوم
                            </div>
                          )}

                          {policy.status === "expired" && (
                            <Button size="sm" variant="outline" className="w-full text-xs h-7 border-red-200 text-red-600 hover:bg-red-50" onClick={() => handleRenewPolicy(policy)}>
                              <RefreshCw className="h-3 w-3 ml-1" /> تجديد اللائحة
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>

            {filteredPolicies.length === 0 && (
              <div className="table-empty-state">
                <FileCheck className="h-12 w-12" />
                <p>لا توجد لوائح تطابق معايير البحث</p>
              </div>
            )}
          </TabsContent>

          {/* === DoA Tab === */}
          <TabsContent value="doa" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3" dir="rtl">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث في الصلاحيات..." value={doaSearchTerm} onChange={e => setDoaSearchTerm(e.target.value)} className="pr-9" />
              </div>
              <Select value={doaCategoryFilter} onValueChange={setDoaCategoryFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {doaCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={() => { setDoaForm(emptyDoA); setEditingDoA(null); setShowAddDoA(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة صلاحية
              </Button>
            </div>

            <Card dir="rtl">
              <ScrollArea className="w-full" dir="ltr">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right font-bold">الإجراء</TableHead>
                      <TableHead className="text-right font-bold">التصنيف</TableHead>
                      <TableHead className="text-right font-bold">نطاق المبلغ</TableHead>
                      <TableHead className="text-right font-bold">مقدم الطلب</TableHead>
                      <TableHead className="text-right font-bold">المراجع</TableHead>
                      <TableHead className="text-right font-bold">المعتمد</TableHead>
                      <TableHead className="text-right font-bold">الاعتماد النهائي</TableHead>
                      <TableHead className="text-right font-bold">ملاحظات</TableHead>
                      <TableHead className="text-center font-bold w-28">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDoA.map((row) => (
                      <TableRow key={row.id} className="table-row-enhanced">
                        <TableCell className="font-medium text-sm">{row.action}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">{row.category}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{row.amountRange}</TableCell>
                        <TableCell className="text-sm">{row.requester}</TableCell>
                        <TableCell className="text-sm">{row.reviewer}</TableCell>
                        <TableCell className="text-sm font-medium text-primary">{row.approver}</TableCell>
                        <TableCell className="text-sm font-medium">{row.finalApprover || "-"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[200px]">{row.notes}</TableCell>
                        <TableCell>
                          <div className="grid grid-flow-col auto-cols-max gap-1 justify-center">
                            <button className="action-icon view" onClick={() => setViewingDoA(row)} title="معاينة">
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button className="action-icon edit" onClick={() => handleEditDoA(row)} title="تعديل">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button className="action-icon delete" onClick={() => handleDeleteDoA(row.id)} title="حذف">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </Card>

            {filteredDoA.length === 0 && (
              <div className="table-empty-state">
                <Scale className="h-12 w-12" />
                <p>لا توجد صلاحيات تطابق معايير البحث</p>
              </div>
            )}

            {/* DoA Legend */}
            <Card className="border-dashed" dir="rtl">
              <CardContent className="p-4">
                <h4 className="font-bold text-sm mb-3 grid grid-flow-col auto-cols-max items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" /> دليل مستويات الاعتماد
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  {[
                    { role: "مقدم الطلب", desc: "الجهة/الموظف الذي يبدأ الطلب", icon: Users, color: "bg-blue-50 text-blue-700 border-blue-200" },
                    { role: "المراجع", desc: "يتحقق من الاحتياج والمواصفات", icon: Eye, color: "bg-purple-50 text-purple-700 border-purple-200" },
                    { role: "المعتمد", desc: "يعتمد الطلب ضمن صلاحيته", icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                    { role: "الاعتماد النهائي", desc: "للمبالغ فوق السقف المعتمد", icon: Shield, color: "bg-orange-50 text-orange-700 border-orange-200" },
                  ].map(item => (
                    <div key={item.role} className={cn("rounded-lg p-3 border", item.color)}>
                      <div className="grid grid-flow-col auto-cols-max items-center gap-1.5 font-bold mb-1">
                        <item.icon className="h-3.5 w-3.5" />
                        {item.role}
                      </div>
                      <p className="opacity-80">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* AI Floating Button */}
      <Button
        onClick={() => setShowAI(true)}
        className="fixed bottom-6 left-6 z-50 h-12 w-12 rounded-full shadow-lg bg-gradient-to-br from-primary to-secondary hover:shadow-xl hover:scale-105 transition-all"
        size="icon"
      >
        <Sparkles className="h-5 w-5 text-white" />
      </Button>

      <PoliciesAIPanel
        open={showAI}
        onOpenChange={setShowAI}
        policiesCount={policies.length}
        doaCount={authorityMatrix.length}
      />

      {/* Add/Edit Policy Dialog */}
      <Dialog open={showAddPolicy} onOpenChange={setShowAddPolicy}>
        <DialogContent className="max-w-3xl" dir="rtl">
          <DialogHeader>
            <div className="dialog-header-brand">
              <FileCheck className="h-5 w-5" />
              {editingPolicy ? "تعديل اللائحة" : "إضافة لائحة جديدة"}
            </div>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]" dir="ltr">
            <div className="space-y-4 p-1" dir="rtl">
              {/* Section 1 */}
              <div className="form-container">
                <div className="section-title">
                  <span className="section-number">1</span>
                  البيانات الأساسية
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3">
                    <Label className="form-field-label">عنوان اللائحة *</Label>
                    <Input value={policyForm.title} onChange={e => setPolicyForm(p => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">التصنيف</Label>
                    <Select value={policyForm.category} onValueChange={v => setPolicyForm(p => ({ ...p, category: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {policyCategories.filter(c => c !== "الكل").map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="form-field-label">رقم الإصدار</Label>
                    <Input value={policyForm.version} onChange={e => setPolicyForm(p => ({ ...p, version: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">الحالة</Label>
                    <Select value={policyForm.status} onValueChange={v => setPolicyForm(p => ({ ...p, status: v as PolicyDocument["status"] }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">مسودة</SelectItem>
                        <SelectItem value="active">ساري</SelectItem>
                        <SelectItem value="review">قيد المراجعة</SelectItem>
                        <SelectItem value="expired">منتهي</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Section 2 */}
              <div className="form-container gold">
                <div className="section-title gold">
                  <span className="section-number gold">2</span>
                  التواريخ والاعتماد
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="form-field-label">المعتمد</Label>
                    <Input value={policyForm.approvedBy} onChange={e => setPolicyForm(p => ({ ...p, approvedBy: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">تاريخ الإصدار</Label>
                    <Input type="date" value={policyForm.issueDate} onChange={e => setPolicyForm(p => ({ ...p, issueDate: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">تاريخ الانتهاء</Label>
                    <Input type="date" value={policyForm.expiryDate} onChange={e => setPolicyForm(p => ({ ...p, expiryDate: e.target.value }))} />
                  </div>
                  <div className="col-span-3">
                    <Label className="form-field-label">نطاق التطبيق</Label>
                    <Input value={policyForm.scope || ""} onChange={e => setPolicyForm(p => ({ ...p, scope: e.target.value }))} placeholder="مثال: جميع الإدارات" />
                  </div>
                </div>
              </div>

              {/* Section 3 */}
              <div className="form-container">
                <div className="section-title">
                  <span className="section-number">3</span>
                  الوصف والمرفقات
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <Label className="form-field-label">الوصف</Label>
                    <Textarea value={policyForm.description} onChange={e => setPolicyForm(p => ({ ...p, description: e.target.value }))} rows={3} />
                  </div>
                  <div>
                    <Label className="form-field-label">رفع ملف (PDF/DOCX)</Label>
                    <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/30 transition-colors cursor-pointer">
                      <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">اسحب الملف هنا أو انقر للتحميل</p>
                      <p className="text-xs text-muted-foreground mt-1">PDF, DOCX - الحد الأقصى 20MB</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
          <div className="dialog-footer">
            <Button variant="outline" onClick={() => setShowAddPolicy(false)}>إلغاء</Button>
            <Button onClick={handleSavePolicy} className="btn-brand-submit">{editingPolicy ? "تحديث" : "إضافة"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit DoA Dialog */}
      <Dialog open={showAddDoA} onOpenChange={setShowAddDoA}>
        <DialogContent className="max-w-3xl" dir="rtl">
          <DialogHeader>
            <div className="dialog-header-brand">
              <Scale className="h-5 w-5" />
              {editingDoA ? "تعديل صلاحية" : "إضافة صلاحية جديدة"}
            </div>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]" dir="ltr">
            <div className="space-y-4 p-1" dir="rtl">
              <div className="form-container">
                <div className="section-title">
                  <span className="section-number">1</span>
                  بيانات الإجراء
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <Label className="form-field-label">الإجراء *</Label>
                    <Input value={doaForm.action} onChange={e => setDoaForm(d => ({ ...d, action: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">التصنيف</Label>
                    <Select value={doaForm.category} onValueChange={v => setDoaForm(d => ({ ...d, category: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {doaCategories.filter(c => c !== "الكل").map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-3">
                    <Label className="form-field-label">نطاق المبلغ</Label>
                    <Input value={doaForm.amountRange} onChange={e => setDoaForm(d => ({ ...d, amountRange: e.target.value }))} />
                  </div>
                </div>
              </div>

              <div className="form-container gold">
                <div className="section-title gold">
                  <span className="section-number gold">2</span>
                  مستويات الاعتماد
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="form-field-label">مقدم الطلب</Label>
                    <Input value={doaForm.requester} onChange={e => setDoaForm(d => ({ ...d, requester: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">المراجع</Label>
                    <Input value={doaForm.reviewer} onChange={e => setDoaForm(d => ({ ...d, reviewer: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">المعتمد</Label>
                    <Input value={doaForm.approver} onChange={e => setDoaForm(d => ({ ...d, approver: e.target.value }))} />
                  </div>
                  <div>
                    <Label className="form-field-label">الاعتماد النهائي</Label>
                    <Input value={doaForm.finalApprover} onChange={e => setDoaForm(d => ({ ...d, finalApprover: e.target.value }))} />
                  </div>
                  <div className="col-span-2">
                    <Label className="form-field-label">ملاحظات</Label>
                    <Textarea value={doaForm.notes} onChange={e => setDoaForm(d => ({ ...d, notes: e.target.value }))} rows={2} />
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
          <div className="dialog-footer">
            <Button variant="outline" onClick={() => setShowAddDoA(false)}>إلغاء</Button>
            <Button onClick={handleSaveDoA} className="btn-brand-submit">{editingDoA ? "تحديث" : "إضافة"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Policy Sheet */}
      <Sheet open={!!viewingPolicy} onOpenChange={() => setViewingPolicy(null)}>
        <SheetContent side="left" className="w-[420px] sm:w-[500px]" dir="rtl">
          {viewingPolicy && (
            <>
              <SheetHeader>
                <SheetTitle className="text-lg">{viewingPolicy.title}</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[calc(100vh-100px)] mt-4" dir="ltr">
                <div className="space-y-5 pe-2" dir="rtl">
                  <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                    <Badge variant="outline" className={cn("text-xs", statusConfig[viewingPolicy.status].color)}>
                      {statusConfig[viewingPolicy.status].label}
                    </Badge>
                    <Badge variant="outline">{viewingPolicy.category}</Badge>
                    <Badge variant="secondary">الإصدار {viewingPolicy.version}</Badge>
                  </div>

                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      الوصف
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{viewingPolicy.description}</p>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      التفاصيل
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-muted-foreground text-xs">المعتمد:</span><br/><strong>{viewingPolicy.approvedBy || "-"}</strong></div>
                      <div><span className="text-muted-foreground text-xs">تاريخ الإصدار:</span><br/><strong>{viewingPolicy.issueDate || "-"}</strong></div>
                      <div><span className="text-muted-foreground text-xs">تاريخ الانتهاء:</span><br/><strong>{viewingPolicy.expiryDate || "-"}</strong></div>
                      {viewingPolicy.expiryDate && (
                        <div>
                          <span className="text-muted-foreground text-xs">المتبقي:</span><br/>
                          <strong className={cn(getDaysUntilExpiry(viewingPolicy.expiryDate) <= 90 ? "text-amber-600" : "text-emerald-600")}>
                            {getDaysUntilExpiry(viewingPolicy.expiryDate) > 0 ? `${getDaysUntilExpiry(viewingPolicy.expiryDate)} يوم` : "منتهية"}
                          </strong>
                        </div>
                      )}
                      {viewingPolicy.scope && (
                        <div className="col-span-2"><span className="text-muted-foreground text-xs">نطاق التطبيق:</span><br/><strong>{viewingPolicy.scope}</strong></div>
                      )}
                    </div>
                  </div>

                  {viewingPolicy.fileName && (
                    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 bg-muted/50 rounded-lg p-3">
                      <FileText className="h-8 w-8 text-primary" />
                      <div>
                        <p className="text-sm font-medium">{viewingPolicy.fileName}</p>
                        <p className="text-xs text-muted-foreground">{viewingPolicy.fileSize}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => toast.info("سيتم تحميل الملف عند ربطه بالتخزين السحابي")}>
                        <Download className="h-4 w-4 ml-1" /> تحميل
                      </Button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button variant="outline" onClick={() => { setViewingPolicy(null); handleEditPolicy(viewingPolicy) }}>
                      <Edit className="h-4 w-4 ml-1" /> تعديل
                    </Button>
                    {viewingPolicy.status === "expired" && (
                      <Button variant="outline" className="border-emerald-200 text-emerald-700 hover:bg-emerald-50" onClick={() => { setViewingPolicy(null); handleRenewPolicy(viewingPolicy) }}>
                        <RefreshCw className="h-4 w-4 ml-1" /> تجديد
                      </Button>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* View DoA Sheet */}
      <Sheet open={!!viewingDoA} onOpenChange={() => setViewingDoA(null)}>
        <SheetContent side="left" className="w-[420px] sm:w-[480px]" dir="rtl">
          {viewingDoA && (
            <>
              <SheetHeader>
                <SheetTitle className="text-lg">{viewingDoA.action}</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[calc(100vh-100px)] mt-4" dir="ltr">
                <div className="space-y-5 pe-2" dir="rtl">
                  <Badge variant="outline" className="text-xs">{viewingDoA.category}</Badge>

                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      تفاصيل الصلاحية
                    </div>
                    <div className="grid grid-cols-1 gap-3 text-sm">
                      <div className="grid grid-cols-[120px_1fr] gap-2 items-center">
                        <span className="text-muted-foreground font-medium">نطاق المبلغ:</span>
                        <strong>{viewingDoA.amountRange}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      مسار الاعتماد
                    </div>
                    <div className="space-y-3">
                      {[
                        { label: "مقدم الطلب", value: viewingDoA.requester, icon: Users, color: "bg-blue-50 text-blue-700 border-blue-200" },
                        { label: "المراجع", value: viewingDoA.reviewer, icon: Eye, color: "bg-purple-50 text-purple-700 border-purple-200" },
                        { label: "المعتمد", value: viewingDoA.approver, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                        { label: "الاعتماد النهائي", value: viewingDoA.finalApprover, icon: Shield, color: "bg-orange-50 text-orange-700 border-orange-200" },
                      ].filter(s => s.value && s.value !== "-").map((step, i) => (
                        <div key={i} className={cn("grid grid-cols-[auto_1fr] gap-3 items-center rounded-lg border p-3", step.color)}>
                          <div className="w-8 h-8 rounded-lg grid place-items-center bg-white/60">
                            <step.icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs opacity-70">{step.label}</p>
                            <p className="font-bold text-sm">{step.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {viewingDoA.notes && (
                    <div className="form-container">
                      <div className="section-title">
                        <span className="section-number">3</span>
                        ملاحظات
                      </div>
                      <p className="text-sm text-muted-foreground">{viewingDoA.notes}</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </>
          )}
        </SheetContent>
      </Sheet>
    </Layout>
  )
}
