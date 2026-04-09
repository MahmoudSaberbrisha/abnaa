import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { TasksAIPanel } from "@/components/tasks/TasksAIPanel"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { supabase } from "@/integrations/supabase/client"
import {
  ClipboardList, Plus, Edit2, Trash2, Search, Download, ChevronDown,
  Target, CheckCircle2, BarChart3, Shield, Wrench, Truck, GraduationCap,
  Building, Zap, Users, Sparkles, Eye, SlidersHorizontal, RotateCcw,
  Briefcase, Crown, FileText, Loader2
} from "lucide-react"

// ============ Types ============
interface KPI {
  id: string
  name: string
  description: string
  optional: boolean
}

interface JobRole {
  id: string
  title: string
  department: string
  level: "leadership" | "management" | "supervision" | "execution"
  icon: string
  color: string
  responsibilities: {
    id: string
    category: string
    categoryIcon: string
    tasks: string[]
  }[]
  kpis: KPI[]
}

const LEVEL_LABELS: Record<JobRole["level"], string> = {
  leadership: "قيادة",
  management: "إدارة",
  supervision: "إشراف",
  execution: "تنفيذ",
}

const LEVEL_COLORS: Record<JobRole["level"], string> = {
  leadership: "hsl(142, 44%, 28%)",
  management: "hsl(199, 50%, 40%)",
  supervision: "hsl(260, 40%, 45%)",
  execution: "hsl(33, 80%, 50%)",
}

const ICON_MAP: Record<string, typeof Building> = {
  Building, Shield, Wrench, Truck, GraduationCap, Zap, Users, Sparkles, Target, BarChart3, ClipboardList
}

// ============ Initial Data ============
const initialRoles: JobRole[] = [
  {
    id: "1",
    title: "مشرف وحدة كفاءة الإنفاق وترشيد الاستهلاك وإدارة المبنى",
    department: "الإدارة العليا",
    level: "leadership",
    icon: "Building",
    color: LEVEL_COLORS.leadership,
    responsibilities: [
      {
        id: "r1-1", category: "التخطيط والميزانية", categoryIcon: "Target",
        tasks: [
          "رفع للاعتماد ضمن السقف خطط التشغيل والصيانة والترشيد، وتحديد الأولويات والميزانيات التشغيلية وربطها بالاحتياج الفعلي.",
          "إدارة حوكمة الصرف التشغيلي وتطبيق مصفوفة الصلاحيات والاعتمادات (DoA) والتحقق من الالتزام بالسقوف والإجراءات قبل رفع الطلبات.",
        ]
      },
      {
        id: "r1-2", category: "التقارير والمتابعة", categoryIcon: "BarChart3",
        tasks: [
          "مراجعة واعتماد تقارير الأداء الشهرية وتحليل الانحرافات: (جاهزية المرافق، الوفورات، الاستهلاك، الجرد/الأصول التشغيلية، التزام الموردين) مع خطط تصحيحية واضحة.",
          "متابعة جودة الخدمات التشغيلية والمقاولين عبر زيارات تفتيش ومؤشرات أداء، واعتماد الاستلام التشغيلي وربط النتائج بقرارات التجديد/التعديل.",
        ]
      },
      {
        id: "r1-3", category: "المخاطر والتحسين", categoryIcon: "Shield",
        tasks: [
          "قيادة إدارة المخاطر التشغيلية: سجل مخاطر، ضوابط، خطط طوارئ، تصعيد للحوادث والإخلالات التعاقدية وتوصيات جزاءات/تحسين أداء الموردين.",
          "قيادة التحسين المستمر (CI): مبادرات ترشيد، رفع كفاءة العمليات، تقليل الهدر، وتطبيق قياس رضا المستفيدين وإغلاق الشكاوى ضمن SLA.",
        ]
      },
    ],
    kpis: [
      { id: "k1-1", name: "الوفورات المحققة", description: "قيمة/نسبة مقابل خط أساس وخطة معتمدة", optional: false },
      { id: "k1-2", name: "الالتزام بـ SLA", description: "نسبة الإغلاق في الوقت + متوسط زمن الإغلاق + الأوامر المتأخرة", optional: false },
      { id: "k1-3", name: "جاهزية المرافق", description: "نسبة توفر الأنظمة الحرجة / الانقطاعات غير المخططة", optional: false },
      { id: "k1-4", name: "خفض الاستهلاك", description: "كهرباء/مياه/مواد تشغيلية مقارنة بخط الأساس", optional: false },
      { id: "k1-5", name: "السلامة", description: "(حوادث جسيمة = 0) + نسبة إغلاق ملاحظات السلامة ضمن المدة", optional: false },
    ]
  },
  {
    id: "2",
    title: "مسؤول تشغيل المرافق والخدمات التشغيلية",
    department: "تشغيل المرافق",
    level: "management",
    icon: "Wrench",
    color: LEVEL_COLORS.management,
    responsibilities: [
      {
        id: "r2-1", category: "البلاغات وأوامر العمل", categoryIcon: "ClipboardList",
        tasks: [
          "إدارة البلاغات وأوامر العمل من الاستلام → التشخيص → الإسناد → التنفيذ → الإغلاق، وفق الأولويات (عادي/عاجل/طارئ).",
          "تنفيذ ومتابعة الصيانة الوقائية/التصحيحية/الطارئة مع الالتزام بخطط PM وجدولة الأعمال وتقليل التوقف.",
          "ربط أوامر العمل بسجل الأصول وتحديث بيانات الأصل (أعطال متكررة/قطع غيار/تاريخ صيانة/ضمان).",
        ]
      },
      {
        id: "r2-2", category: "التفتيش والمتابعة", categoryIcon: "Shield",
        tasks: [
          "تنفيذ جولات تفتيش دورية للمرافق (MEP/سلامة/نظافة فنية/أنظمة حرجة) وتسجيل الملاحظات وإغلاقها ضمن مدد محددة.",
          "متابعة مقاولي التشغيل والصيانة: مطابقة نطاق العمل، مراقبة الجودة، قياس الأداء، وتطبيق SLA والتصعيد عند الإخلال.",
          "توثيق أعمال الصيانة بصور قبل/بعد ومحاضر استلام/إغلاق، وتحديث الحالة الفنية في النظام.",
        ]
      },
      {
        id: "r2-3", category: "التحليل والسلامة", categoryIcon: "Target",
        tasks: [
          "طلب المواد وقطع الغيار اللازمة وتشغيل التذاكر المرتبطة بالمستودع بالتنسيق مع مسؤول الأصول/المشتريات.",
          "إعداد ملخصات أسبوعية/شهرية للأعطال الحرجة، أسباب الجذور (RCA) والتوصيات لمنع التكرار.",
          "الالتزام بإجراءات السلامة أثناء العمل (تصاريح عمل، LOTO عند الحاجة) والإبلاغ عن أي مخاطر فورية.",
        ]
      },
    ],
    kpis: [
      { id: "k2-1", name: "التزام الصيانة الوقائية", description: "نسبة تنفيذ الصيانة الوقائية في وقتها", optional: false },
      { id: "k2-2", name: "متوسط زمن الإصلاح", description: "متوسط زمن الإصلاح/الإغلاق للبلاغات", optional: false },
      { id: "k2-3", name: "معدل تكرار الأعطال", description: "معدل تكرار الأعطال لنفس الأصل خلال فترة محددة", optional: false },
      { id: "k2-4", name: "إغلاق أوامر العمل ضمن SLA", description: "نسبة إغلاق أوامر العمل ضمن SLA", optional: false },
      { id: "k2-5", name: "الأوامر المتأخرة", description: "نسبة الأوامر المتأخرة حسب العمر", optional: true },
      { id: "k2-6", name: "الإصلاح من أول زيارة", description: "نسبة الإصلاح من أول زيارة", optional: true },
    ]
  },
  {
    id: "3",
    title: "مسؤول الأصول وسلسلة الإمداد",
    department: "الأصول والإمداد",
    level: "management",
    icon: "Target",
    color: LEVEL_COLORS.management,
    responsibilities: [
      {
        id: "r3-1", category: "المشتريات والتوريد", categoryIcon: "Truck",
        tasks: [
          "إدارة دورة المشتريات من طلب شراء (PR) إلى استلام (GRN) مرورًا بـ RFQ/PO، مع الالتزام بسياسة المنافسة.",
          "إعداد نطاقات التوريد (SOW) والمواصفات الفنية بالتنسيق مع الإدارات المستفيدة، وضمان توحيد الأصناف وتقليل التكرار.",
          "إدارة الموردين: تأهيل/تصنيف/تقييم دوري (جودة، التزام، OTD، شكاوى) وتحديث قائمة الموردين المعتمدين.",
        ]
      },
      {
        id: "r3-2", category: "المخزون والأصول", categoryIcon: "Building",
        tasks: [
          "إدارة المخزون: الاستلام والفحص، الصرف، إعادة الطلب (ROP)، إدارة الأصناف الراكدة/التالفة/المنتهية.",
          "تنفيذ الجرد (دوري/مفاجئ) وإقفال الفروقات عبر تسويات نظامية مع توثيق الأسباب وخطة منع تكرار.",
          "إدارة الأصول طوال دورة حياتها: تكويد/وسم (QR/RFID)، عهد وتسليم، نقل مواقع، صيانة مرتبطة، إحلال وشطب.",
          "ربط الأصول بالمواقع (مبنى/طابق/غرفة) وإدارة السجلات وربطها بأوامر العمل والصيانة.",
        ]
      },
      {
        id: "r3-3", category: "التقارير", categoryIcon: "BarChart3",
        tasks: [
          "إصدار تقارير شهرية: حركة المشتريات، التزام الموردين، نفاد/قرب نفاد، فروقات الجرد، الأصول المفقودة/غير المستخدمة.",
          "مطابقة أمر الشراء ومحضر الاستلام وفاتورة المورد لتقليل أخطاء الفوترة.",
        ]
      },
    ],
    kpis: [
      { id: "k3-1", name: "مدة دورة الشراء", description: "من PR إلى PO/GRN حسب التعريف", optional: false },
      { id: "k3-2", name: "التوريد في الوقت", description: "نسبة التوريد في الوقت المتفق عليه (OTD)", optional: false },
      { id: "k3-3", name: "دقة الجرد", description: "نسبة الدقة أو قيمة/كمية الفروقات", optional: false },
      { id: "k3-4", name: "نفاد الأصناف الحرجة", description: "عدد/نسبة مرات النفاد للأصناف الحرجة", optional: false },
      { id: "k3-5", name: "قيمة الوفورات", description: "وفورات تفاوض/توحيد أصناف/بدائل معتمدة مقابل خط أساس", optional: false },
    ]
  },
  {
    id: "4",
    title: "مسؤول الخدمات اللوجستية والخدمات الميدانية",
    department: "الخدمات اللوجستية",
    level: "management",
    icon: "Truck",
    color: LEVEL_COLORS.management,
    responsibilities: [
      {
        id: "r4-1", category: "الفعاليات والتجهيز", categoryIcon: "Sparkles",
        tasks: [
          "استقبال طلبات الفعاليات وتحديد المتطلبات وإعداد خطة تنفيذ وجدول وتقدير تكلفة ورفعها للاعتماد.",
          "تنفيذ وتجهيز الفعالية ميدانيًا: نقل المعدات والمواد، تنسيق القاعة/الموقع، وتجهيز نقاط الاستقبال والضيافة.",
          "تأمين مشتريات الفعاليات المحدودة ضمن سقف الصلاحية وبفواتير نظامية وربطها بالفعالية.",
        ]
      },
      {
        id: "r4-2", category: "النقل والسكن", categoryIcon: "Truck",
        tasks: [
          "إدارة نقل المدعوين والسكن والضيافة: حجوزات السكن، تنظيم حركة النقل، متابعة السائقين.",
          "متابعة السيارات والباصات: جداول تشغيل، جاهزية المركبات، الوقود/النظافة/الأعطال، سجل الرحلات.",
          "إدارة عهد تجهيزات الفعالية قبل/بعد (تسليم/استلام/فحص/توثيق نقص أو تلف).",
        ]
      },
      {
        id: "r4-3", category: "الإقفال والتقارير", categoryIcon: "BarChart3",
        tasks: [
          "المراسلات والمهام الميدانية المرتبطة بالفعالية والتنسيق مع الإدارات ذات العلاقة.",
          "إقفال الفعالية: جرد العهد، تجميع الفواتير، إعداد تقرير تكلفة فعلي مقابل مخطط + تقييم أداء الموردين.",
        ]
      },
    ],
    kpis: [
      { id: "k4-1", name: "الالتزام بالميزانية", description: "انحراف التكلفة (المخطط مقابل الفعلي)", optional: false },
      { id: "k4-2", name: "الالتزام بالجدول", description: "نسبة تنفيذ المهام في وقتها / عدد التأخيرات الحرجة", optional: false },
      { id: "k4-3", name: "رضا الجهة الطالبة", description: "تقييم ما بعد الفعالية", optional: false },
      { id: "k4-4", name: "سلامة العُهد", description: "نسبة فقد/تلف التجهيزات لكل فعالية", optional: false },
      { id: "k4-5", name: "جاهزية النقل", description: "نسبة الرحلات المنفذة في وقتها / عدد الأعطال المؤثرة", optional: false },
    ]
  },
  {
    id: "5",
    title: "مسؤول الخدمات اللوجستية والتشغيل الأكاديمية",
    department: "التشغيل الأكاديمي",
    level: "management",
    icon: "GraduationCap",
    color: LEVEL_COLORS.management,
    responsibilities: [
      {
        id: "r5-1", category: "النقل المدرسي اليومي 🚌", categoryIcon: "Truck",
        tasks: [
          "إعداد وتحديث جداول النقل اليومية (مسارات/مواعيد/أعداد/نقاط تجمع) وتأكيدها مع شركة النقل.",
          "التأكد من جاهزية الباصات والسائقين (بديل/احتياطي عند الحاجة) والتنسيق لأي تغيير تشغيلي.",
          "متابعة الالتزام اليومي بالأداء ورفع التصعيد عند: تأخير متكرر/غياب سائق/عطل مؤثر/مخالفة سلامة.",
        ]
      },
      {
        id: "r5-2", category: "الحضور والاستثناءات ✅", categoryIcon: "Users",
        tasks: [
          "إدارة وربط حضور/انصراف الطلاب بالنقل عبر قوائم الركوب ونقاط التجمع.",
          "توثيق تسليم/استلام الطلاب (وقت – اسم المستلم – ملاحظة) حسب الإجراء المعتمد.",
          "إدارة الاستثناءات التشغيلية للنقل/الحضور/الوجبات وتوثيقها وتطبيق مصفوفة الموافقات المعتمدة.",
        ]
      },
      {
        id: "r5-3", category: "البلاغات والوجبات 🍱", categoryIcon: "ClipboardList",
        tasks: [
          "استقبال بلاغات النقل وتسجيلها وتحديد الأولوية ومتابعة المعالجة مع الشركة وإغلاق البلاغ ضمن SLA.",
          "تنسيق أعداد الوجبات يوميًا حسب الحضور ومراعاة الحالات الخاصة (حساسية/منع غذائي).",
          "استلام الوجبات والتحقق من الجودة والسلامة وتنظيم التوزيع ومعالجة النقص/الزيادة.",
        ]
      },
      {
        id: "r5-4", category: "التقارير 📊", categoryIcon: "BarChart3",
        tasks: [
          "تقارير يومية/أسبوعية عن: الالتزام بالجدول، الاستثناءات، البلاغات، جودة الوجبات، وملاحظات السلامة.",
          "تقرير شهري للإدارة يتضمن مؤشرات الأداء، المخالفات، والتحسينات المقترحة وخطة معالجة.",
        ]
      },
    ],
    kpis: [
      { id: "k5-1", name: "الالتزام بالمواعيد", description: "نسبة الرحلات في الوقت + متوسط دقائق التأخير", optional: false },
      { id: "k5-2", name: "اكتمال سجلات الحضور", description: "نسبة اكتمال (حضور/انصراف/ركوب/تسليم) دون نقص", optional: false },
      { id: "k5-3", name: "بلاغات النقل", description: "عدد البلاغات لكل 100 رحلة + نسبة الإغلاق ضمن SLA", optional: false },
      { id: "k5-4", name: "جودة الوجبات", description: "نسبة مطابقة الجودة + عدد حالات الرفض/الملاحظات الصحية", optional: false },
      { id: "k5-5", name: "سلامة التشغيل", description: "أيام تشغيل بدون حوادث جسيمة + نسبة إغلاق ملاحظات السلامة", optional: true },
    ]
  },
  {
    id: "6",
    title: "فني السلامة وأعمال الصيانة الخفيفة",
    department: "تشغيل المرافق",
    level: "execution",
    icon: "Shield",
    color: LEVEL_COLORS.execution,
    responsibilities: [
      {
        id: "r6-1", category: "السلامة وجاهزية المبنى 🛡️", categoryIcon: "Shield",
        tasks: [
          "تنفيذ تفتيش عناصر السلامة وفق قوائم تحقق (مخارج، طفايات، لوحات إرشادية، إنارة طوارئ، مسارات إخلاء).",
          "رصد المخاطر ورفعها فورًا، واتخاذ إجراء فوري للمخاطر الحرجة (عزل/إيقاف/تنبيه).",
          "متابعة تنفيذ متطلبات السلامة مع فرق الصيانة/المقاولين وإقفال الملاحظات ضمن المدد المحددة.",
        ]
      },
      {
        id: "r6-2", category: "الصيانة الخفيفة 🔧", categoryIcon: "Wrench",
        tasks: [
          "تنفيذ أعمال السباكة الخفيفة (تسريب بسيط، صنبور، سيفون، تبديل قطع استهلاكية).",
          "تنفيذ أعمال النجارة الخفيفة (أبواب، مفصلات، أقفال، مقابض، تثبيت رفوف بسيطة).",
          "صيانة الكراسي والأثاث لإصلاحات خفيفة أو تصعيدها للمقاول عند تجاوز النطاق.",
        ]
      },
      {
        id: "r6-3", category: "التشغيل اليومي والدعم 🏢", categoryIcon: "Building",
        tasks: [
          "متابعة فتح وإغلاق المبنى وفق الجداول المعتمدة والتأكد من جاهزية المداخل والمخارج.",
          "متابعة تشغيل/إيقاف الإنارة والمكيفات وفق خطة الترشيد ورصد أي أعطال أو هدر.",
          "متابعة عمال الصيانة/المقاولين ميدانيًا والتأكد من الالتزام بإجراءات السلامة.",
          "نقل وتجهيز المعارض والمطبوعات والأجهزة بين المواقع مع توثيق التسليم.",
        ]
      },
    ],
    kpis: [
      { id: "k6-1", name: "إغلاق ملاحظات السلامة", description: "نسبة الإغلاق ضمن المدة + عدد الملاحظات المتراكمة", optional: false },
      { id: "k6-2", name: "الالتزام بجداول التفتيش", description: "نسبة الجولات المنفذة في وقتها", optional: false },
      { id: "k6-3", name: "زمن الاستجابة للصيانة الخفيفة", description: "متوسط وقت بدء المعالجة بعد البلاغ", optional: true },
      { id: "k6-4", name: "تكرار الأعطال", description: "عدد الأعطال المتكررة لنفس الموقع/العنصر شهريًا", optional: true },
    ]
  },
  {
    id: "7",
    title: "فني كهرباء وصيانة عامة",
    department: "تشغيل المرافق",
    level: "execution",
    icon: "Zap",
    color: LEVEL_COLORS.execution,
    responsibilities: [
      {
        id: "r7-1", category: "الأعمال الكهربائية ⚡", categoryIcon: "Zap",
        tasks: [
          "تنفيذ أوامر العمل الكهربائية (قواطع/أفياش/إنارة/لوحات فرعية/توصيلات) وفق معايير السلامة.",
          "تطبيق إجراءات السلامة: عزل التغذية، اختبار عدم وجود تيار، استخدام PPE، وتأمين موقع العمل.",
          "معالجة الأعطال الطارئة وفق الأولوية والتصعيد عند المخاطر (تماس/سخونة/رائحة احتراق).",
        ]
      },
      {
        id: "r7-2", category: "الصيانة العامة والأسر 🛠️", categoryIcon: "Wrench",
        tasks: [
          "تنفيذ أعمال صيانة عامة مرتبطة بأوامر العمل (تثبيت/فك/تركيب، إصلاحات بسيطة).",
          "تنفيذ زيارات ميدانية للأسر المستفيدة لتقديم صيانة كهربائية/عامة بسيطة بناءً على طلب معتمد.",
          "الالتزام بقواعد الخصوصية والاحترام أثناء زيارات الأسر، وتصعيد المخاطر الجسيمة.",
        ]
      },
      {
        id: "r7-3", category: "التشخيص والتوثيق ✅", categoryIcon: "Target",
        tasks: [
          "تشخيص الأعطال وتحديد السبب الجذري وتقدير الاحتياج من قطع الغيار/المواد.",
          "اختبار التشغيل بعد الإصلاح (وظيفي + سلامة) قبل الإغلاق.",
          "توثيق التنفيذ وتسجيل: العطل، الإجراء، المواد المستخدمة، الزمن، التوصيات.",
        ]
      },
    ],
    kpis: [
      { id: "k7-1", name: "جودة الإصلاح", description: "نسبة الأعطال المرتجعة أو المتكررة خلال 30 يوم", optional: false },
      { id: "k7-2", name: "متوسط زمن الإغلاق", description: "متوسط زمن الإغلاق حسب الأولوية (طارئ/عادي)", optional: false },
      { id: "k7-3", name: "الالتزام بالسلامة", description: "عدد مخالفات السلامة/الحوادث = 0", optional: true },
      { id: "k7-4", name: "الإصلاح من أول زيارة", description: "نسبة الإصلاح من أول زيارة", optional: true },
    ]
  },
  {
    id: "8",
    title: "عمال النظافة / الضيافة / توزيع الوجبات",
    department: "الخدمات التشغيلية",
    level: "execution",
    icon: "Sparkles",
    color: LEVEL_COLORS.execution,
    responsibilities: [
      {
        id: "r8-1", category: "النظافة اليومية 🧹", categoryIcon: "Sparkles",
        tasks: [
          "تنفيذ خطة النظافة اليومية/الأسبوعية حسب الجداول (فصول، مكاتب، ممرات، دورات مياه).",
          "تنظيف وتعقيم نقاط اللمس العالية وإعادة ترتيب المكان بعد التنظيف.",
          "الإبلاغ عن أي أعطال/تلف/تسربات أو مخاطر سلامة تُلاحظ أثناء العمل.",
          "متابعة توفر المستهلكات وطلب إعادة التزويد عند قرب النفاد وإدارة النفايات.",
        ]
      },
      {
        id: "r8-2", category: "الضيافة والوجبات ☕🍱", categoryIcon: "Users",
        tasks: [
          "تجهيز وتقديم الضيافة للموظفين والضيوف والزوار وفق البروتوكول المعتمد.",
          "تجهيز قاعات الاجتماعات قبل وبعد الاجتماعات ودعم ضيافة الفعاليات.",
          "استلام وتوزيع الوجبات والتأكد من العدد والسلامة الظاهرية وتوثيق الملاحظات.",
        ]
      },
      {
        id: "r8-3", category: "السلامة والانضباط 🛡️", categoryIcon: "Shield",
        tasks: [
          "الالتزام بإجراءات السلامة (قفازات/كمامة، لافتات أرضية مبللة، تخزين المواد بشكل آمن).",
          "الالتزام بساعات العمل والزي المخصص واحترام خصوصية الفصول والمكاتب.",
        ]
      },
    ],
    kpis: [
      { id: "k8-1", name: "جودة النظافة", description: "نتائج التفتيش/قائمة التحقق + عدد الملاحظات المتكررة", optional: false },
      { id: "k8-2", name: "انتظام الضيافة/التوزيع", description: "نسبة التنفيذ في الوقت + عدد الشكاوى/الملاحظات", optional: false },
      { id: "k8-3", name: "زمن الاستجابة", description: "مدة معالجة ملاحظات النظافة أو طلبات الضيافة", optional: true },
    ]
  },
]

// ============ Main Component ============
export default function TasksResponsibilities() {
  const [roles, setRoles] = useState<JobRole[]>(initialRoles)
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [levelFilter, setLevelFilter] = useState<string>("all")
  const [deptFilter, setDeptFilter] = useState<string>("all")
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingRole, setEditingRole] = useState<JobRole | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [showDetail, setShowDetail] = useState<JobRole | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [isSmartFilling, setIsSmartFilling] = useState(false)

  // Simple form state for add/edit
  const [formTitle, setFormTitle] = useState("")
  const [formDept, setFormDept] = useState("")
  const [formLevel, setFormLevel] = useState<JobRole["level"]>("execution")
  const [formIcon, setFormIcon] = useState("Building")
  const [formResponsibilities, setFormResponsibilities] = useState("")
  const [formKpis, setFormKpis] = useState("")

  const departments = useMemo(() => [...new Set(roles.map(r => r.department))], [roles])

  const stats = useMemo(() => ({
    total: roles.length,
    totalTasks: roles.reduce((s, r) => s + r.responsibilities.reduce((s2, c) => s2 + c.tasks.length, 0), 0),
    totalKpis: roles.reduce((s, r) => s + r.kpis.length, 0),
    leadership: roles.filter(r => r.level === "leadership").length,
    management: roles.filter(r => r.level === "management").length,
    supervision: roles.filter(r => r.level === "supervision").length,
    execution: roles.filter(r => r.level === "execution").length,
  }), [roles])

  const filteredRoles = useMemo(() => {
    let result = roles
    if (levelFilter !== "all") result = result.filter(r => r.level === levelFilter)
    if (deptFilter !== "all") result = result.filter(r => r.department === deptFilter)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(r =>
        r.title.includes(q) || r.department.includes(q) ||
        r.responsibilities.some(c => c.tasks.some(t => t.includes(q))) ||
        r.kpis.some(k => k.name.includes(q))
      )
    }
    return result
  }, [roles, levelFilter, deptFilter, searchQuery])

  const hasActiveFilters = levelFilter !== "all" || deptFilter !== "all"
  const clearFilters = () => { setLevelFilter("all"); setDeptFilter("all"); setSearchQuery("") }

  const openAdd = () => {
    setEditingRole(null)
    setFormTitle("")
    setFormDept("")
    setFormLevel("execution")
    setFormIcon("Building")
    setFormResponsibilities("")
    setFormKpis("")
    setShowFormDialog(true)
  }

  const openEdit = (role: JobRole) => {
    setEditingRole(role)
    setFormTitle(role.title)
    setFormDept(role.department)
    setFormLevel(role.level)
    setFormIcon(role.icon)
    setFormResponsibilities(
      role.responsibilities.map(c => `[${c.category}]\n${c.tasks.join("\n")}`).join("\n\n")
    )
    setFormKpis(
      role.kpis.map(k => `${k.optional ? "(اختياري) " : ""}${k.name}: ${k.description}`).join("\n")
    )
    setShowFormDialog(true)
  }

  const handleSave = () => {
    if (!formTitle) { toast.error("يرجى إدخال المسمى الوظيفي"); return }

    // Parse responsibilities
    const respSections = formResponsibilities.split(/\n\n+/).filter(Boolean)
    const parsedResp = respSections.map((section, i) => {
      const lines = section.split("\n").filter(Boolean)
      const catMatch = lines[0]?.match(/^\[(.+?)\]$/)
      const category = catMatch ? catMatch[1] : `قسم ${i + 1}`
      const tasks = catMatch ? lines.slice(1) : lines
      return { id: `r-${Date.now()}-${i}`, category, categoryIcon: "ClipboardList", tasks }
    })

    // Parse KPIs
    const parsedKpis = formKpis.split("\n").filter(Boolean).map((line, i) => {
      const isOptional = line.startsWith("(اختياري)")
      const clean = line.replace("(اختياري) ", "").replace("(اختياري)", "")
      const [name, ...descParts] = clean.split(":")
      return { id: `k-${Date.now()}-${i}`, name: name.trim(), description: descParts.join(":").trim(), optional: isOptional }
    })

    if (editingRole) {
      setRoles(prev => prev.map(r => r.id === editingRole.id ? {
        ...r, title: formTitle, department: formDept, level: formLevel, icon: formIcon,
        color: LEVEL_COLORS[formLevel], responsibilities: parsedResp, kpis: parsedKpis
      } : r))
      toast.success("تم تحديث الوصف الوظيفي بنجاح")
    } else {
      setRoles(prev => [...prev, {
        id: String(Date.now()), title: formTitle, department: formDept, level: formLevel,
        icon: formIcon, color: LEVEL_COLORS[formLevel], responsibilities: parsedResp, kpis: parsedKpis
      }])
      toast.success("تمت إضافة الوصف الوظيفي بنجاح")
    }
    setShowFormDialog(false)
  }

  const handleDelete = () => {
    if (!deleteId) return
    setRoles(prev => prev.filter(r => r.id !== deleteId))
    setDeleteId(null)
    toast.success("تم حذف الوصف الوظيفي")
  }

  const handleExport = () => {
    const lines = roles.flatMap(r => [
      `=== ${r.title} (${r.department}) ===`,
      ...r.responsibilities.flatMap(c => [`\n-- ${c.category} --`, ...c.tasks.map(t => `• ${t}`)]),
      `\nمؤشرات الأداء:`,
      ...r.kpis.map(k => `${k.optional ? "(اختياري) " : ""}• ${k.name}: ${k.description}`),
      "\n"
    ])
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "المهام_والمسؤوليات.txt"
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير المهام والمسؤوليات")
  }

  return (
    <Layout title="المهام والمسؤوليات" subtitle="بطاقات الوصف الوظيفي ومؤشرات الأداء لجميع الأدوار">
      <div className="space-y-6" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الأدوار" value={stats.total} icon={ClipboardList} variant="primary" />
          <StatCard title="المهام والمسؤوليات" value={stats.totalTasks} icon={CheckCircle2} variant="secondary" />
          <StatCard title="مؤشرات الأداء" value={stats.totalKpis} icon={Target} variant="amber" />
          <div className="cursor-pointer" onClick={() => setLevelFilter("leadership")}>
            <StatCard title="قيادة" value={stats.leadership} icon={Crown} variant="emerald" />
          </div>
          <div className="cursor-pointer" onClick={() => setLevelFilter("management")}>
            <StatCard title="إدارة" value={stats.management} icon={Briefcase} variant="blue" />
          </div>
          <div className="cursor-pointer" onClick={() => setLevelFilter("execution")}>
            <StatCard title="تنفيذ" value={stats.execution} icon={Wrench} variant="peach" />
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث في المهام والمسؤوليات ومؤشرات الأداء..." className="pr-9" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <Button variant={showFilters ? "default" : "outline"} size="sm" onClick={() => setShowFilters(!showFilters)} className={cn("gap-1", hasActiveFilters && "ring-2 ring-primary/50")}>
            <SlidersHorizontal className="h-4 w-4" /> فلترة
            {hasActiveFilters && <Badge variant="secondary" className="h-4 px-1 text-[9px]">!</Badge>}
          </Button>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button onClick={openAdd} className="gap-1"><Plus className="h-4 w-4" /> إضافة وصف وظيفي</Button>
            <Button variant="outline" onClick={handleExport} className="gap-1"><Download className="h-4 w-4" /> تصدير</Button>
          </div>
        </div>

        {/* Filters Bar */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <Card className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <Label className="text-xs mb-1 block">المستوى الوظيفي</Label>
                    <Select value={levelFilter} onValueChange={setLevelFilter}>
                      <SelectTrigger><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="leadership">قيادة</SelectItem>
                        <SelectItem value="management">إدارة</SelectItem>
                        <SelectItem value="supervision">إشراف</SelectItem>
                        <SelectItem value="execution">تنفيذ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs mb-1 block">القسم</Label>
                    <Select value={deptFilter} onValueChange={setDeptFilter}>
                      <SelectTrigger><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 self-end">
                    <RotateCcw className="h-3.5 w-3.5" /> إعادة تعيين
                  </Button>
                </div>
                {hasActiveFilters && (
                  <p className="text-xs text-muted-foreground mt-3">عرض {filteredRoles.length} من {roles.length} وصف وظيفي</p>
                )}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Role Cards */}
        <div className="space-y-4">
          {filteredRoles.map((role) => {
            const IconComp = ICON_MAP[role.icon] || Building
            const isExpanded = expandedRoleId === role.id
            const taskCount = role.responsibilities.reduce((s, c) => s + c.tasks.length, 0)

            return (
              <motion.div key={role.id} layout>
                <Card className={cn("shadow-elegant overflow-hidden transition-all border-r-4")} style={{ borderRightColor: LEVEL_COLORS[role.level] }}>
                  {/* Header */}
                  <CardHeader
                    className="cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setExpandedRoleId(isExpanded ? null : role.id)}
                  >
                    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4">
                      <div className="w-12 h-12 rounded-xl grid place-items-center shrink-0" style={{ backgroundColor: LEVEL_COLORS[role.level] + "20" }}>
                        <IconComp className="h-6 w-6" style={{ color: LEVEL_COLORS[role.level] }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                          <CardTitle className="text-sm leading-tight">{role.title}</CardTitle>
                          <Badge className="text-[10px] px-1.5 py-0 text-white border-0" style={{ backgroundColor: LEVEL_COLORS[role.level] }}>
                            {LEVEL_LABELS[role.level]}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {role.department} • {taskCount} مهمة • {role.kpis.length} مؤشر أداء
                        </p>
                      </div>
                      <div className="grid grid-flow-col auto-cols-max items-center gap-1 shrink-0">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); setShowDetail(role) }} title="عرض">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); openEdit(role) }} title="تعديل">
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteId(role.id) }} title="حذف">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                      </div>
                    </div>
                  </CardHeader>

                  {/* Expanded Content */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <CardContent className="pt-0 space-y-6">
                          {/* Responsibilities */}
                          <div className="space-y-4">
                            <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                              <ClipboardList className="h-4 w-4 text-primary" />
                              المهام والمسؤوليات
                            </h4>
                            {role.responsibilities.map((cat) => {
                              const CatIcon = ICON_MAP[cat.categoryIcon] || ClipboardList
                              return (
                                <div key={cat.id} className="rounded-xl border bg-muted/10 p-4">
                                  <h5 className="font-medium text-sm grid grid-flow-col auto-cols-max items-center gap-2 mb-3" style={{ color: LEVEL_COLORS[role.level] }}>
                                    <CatIcon className="h-4 w-4" />
                                    {cat.category}
                                  </h5>
                                  <ul className="space-y-2">
                                    {cat.tasks.map((task, j) => (
                                      <li key={j} className="grid grid-cols-[auto_1fr] items-start gap-2 text-sm">
                                        <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" />
                                        <span className="leading-relaxed">{task}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )
                            })}
                          </div>

                          {/* KPIs */}
                          <div className="space-y-3">
                            <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                              <BarChart3 className="h-4 w-4 text-warning" />
                              مؤشرات الأداء (KPIs)
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {role.kpis.map((kpi) => (
                                <div
                                  key={kpi.id}
                                  className={cn(
                                    "p-3 rounded-xl border-2 transition-colors",
                                    kpi.optional ? "border-dashed border-muted-foreground/20 bg-muted/5" : "border-primary/15 bg-primary/5"
                                  )}
                                >
                                  <div className="grid grid-flow-col auto-cols-max items-center gap-2 mb-1">
                                    <Target className="h-3.5 w-3.5 shrink-0" style={{ color: kpi.optional ? "hsl(var(--muted-foreground))" : LEVEL_COLORS[role.level] }} />
                                    <p className="font-medium text-xs">{kpi.name}</p>
                                    {kpi.optional && <Badge variant="outline" className="text-[9px] px-1 py-0">اختياري</Badge>}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground leading-relaxed">{kpi.description}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            )
          })}

          {filteredRoles.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-12">لا توجد نتائج مطابقة</p>
          )}
        </div>
      </div>

      {/* ===== Add/Edit Dialog ===== */}
      <Dialog open={showFormDialog} onOpenChange={setShowFormDialog}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              {editingRole ? "تعديل الوصف الوظيفي" : "إضافة وصف وظيفي جديد"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>المسمى الوظيفي *</Label>
              <Input className="mt-1" value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="مثال: مشرف الصيانة" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>القسم</Label>
                <Input className="mt-1" value={formDept} onChange={e => setFormDept(e.target.value)} placeholder="القسم أو الإدارة" />
              </div>
              <div>
                <Label>المستوى الوظيفي</Label>
                <Select value={formLevel} onValueChange={v => setFormLevel(v as JobRole["level"])}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="leadership">قيادة</SelectItem>
                    <SelectItem value="management">إدارة</SelectItem>
                    <SelectItem value="supervision">إشراف</SelectItem>
                    <SelectItem value="execution">تنفيذ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>المهام والمسؤوليات</Label>
              <p className="text-[11px] text-muted-foreground mb-1">استخدم [اسم القسم] لتجميع المهام، وافصل بين الأقسام بسطر فارغ</p>
              <Textarea
                className="mt-1 min-h-[200px] text-sm leading-relaxed"
                value={formResponsibilities}
                onChange={e => setFormResponsibilities(e.target.value)}
                placeholder={"[التخطيط والميزانية]\nرفع خطط التشغيل والصيانة\nإدارة حوكمة الصرف التشغيلي\n\n[التقارير والمتابعة]\nمراجعة واعتماد تقارير الأداء الشهرية"}
                dir="rtl"
              />
            </div>
            <div>
              <Label>مؤشرات الأداء (KPIs)</Label>
              <p className="text-[11px] text-muted-foreground mb-1">سطر لكل مؤشر بالتنسيق: الاسم: الوصف — ابدأ بـ (اختياري) للمؤشرات غير الإلزامية</p>
              <Textarea
                className="mt-1 min-h-[120px] text-sm leading-relaxed"
                value={formKpis}
                onChange={e => setFormKpis(e.target.value)}
                placeholder={"الوفورات المحققة: قيمة/نسبة مقابل خط أساس\n(اختياري) الإصلاح من أول زيارة: نسبة الإصلاح من أول زيارة"}
                dir="rtl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFormDialog(false)}>إلغاء</Button>
            <Button onClick={handleSave}>{editingRole ? "حفظ التعديلات" : "إضافة"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation ===== */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={open => !open && setDeleteId(null)}
        title="حذف الوصف الوظيفي"
        description="هل أنت متأكد من حذف هذا الوصف الوظيفي وجميع المهام والمسؤوليات المرتبطة به؟"
        onConfirm={handleDelete}
      />

      {/* ===== AI Floating Button ===== */}
      <Button
        onClick={() => setShowAI(true)}
        className="fixed bottom-6 left-6 z-50 h-12 w-12 rounded-full shadow-lg bg-gradient-to-br from-primary to-secondary hover:from-primary/90 hover:to-secondary/90"
        size="icon"
      >
        <Sparkles className="h-5 w-5 text-white" />
      </Button>

      {/* ===== AI Panel ===== */}
      <TasksAIPanel open={showAI} onOpenChange={setShowAI} roles={roles} />

      {/* ===== Detail Sheet ===== */}
      <Sheet open={!!showDetail} onOpenChange={(open) => !open && setShowDetail(null)}>
        <SheetContent side="left" className="w-[520px] sm:max-w-[520px] p-0 flex flex-col">
          {showDetail && (() => {
            const role = showDetail
            const IconComp = ICON_MAP[role.icon] || Building
            const levelColor = LEVEL_COLORS[role.level]
            const taskCount = role.responsibilities.reduce((s, c) => s + c.tasks.length, 0)
            return (
              <>
                <div className="p-6 border-b text-center" style={{ background: `linear-gradient(135deg, ${levelColor}15, ${levelColor}05)` }}>
                  <div className="w-16 h-16 rounded-2xl grid place-items-center mx-auto mb-3" style={{ backgroundColor: levelColor + "20" }}>
                    <IconComp className="h-8 w-8" style={{ color: levelColor }} />
                  </div>
                  <Badge className="text-xs px-3 py-0.5 text-white border-0 mb-2" style={{ backgroundColor: levelColor }}>
                    {LEVEL_LABELS[role.level]}
                  </Badge>
                  <h3 className="font-bold text-lg" style={{ color: levelColor }}>{role.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{role.department}</p>
                  <div className="flex justify-center gap-4 mt-3">
                    <div className="text-center">
                      <p className="text-lg font-bold text-primary">{taskCount}</p>
                      <p className="text-[10px] text-muted-foreground">مهمة</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-secondary">{role.kpis.length}</p>
                      <p className="text-[10px] text-muted-foreground">مؤشر أداء</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-warning">{role.responsibilities.length}</p>
                      <p className="text-[10px] text-muted-foreground">قسم</p>
                    </div>
                  </div>
                </div>
                <ScrollArea className="flex-1 p-5" dir="ltr">
                  <div className="space-y-5" dir="rtl">
                    {/* Responsibilities */}
                    <div className="space-y-3">
                      <h4 className="font-bold text-sm flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-primary" /> المهام والمسؤوليات
                      </h4>
                      {role.responsibilities.map((cat) => {
                        const CatIcon = ICON_MAP[cat.categoryIcon] || ClipboardList
                        return (
                          <div key={cat.id} className="rounded-xl border bg-muted/10 p-3">
                            <h5 className="font-medium text-xs flex items-center gap-2 mb-2" style={{ color: levelColor }}>
                              <CatIcon className="h-3.5 w-3.5" /> {cat.category}
                            </h5>
                            <ul className="space-y-1.5">
                              {cat.tasks.map((task, j) => (
                                <li key={j} className="grid grid-cols-[auto_1fr] items-start gap-2 text-xs">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-success mt-0.5 shrink-0" />
                                  <span className="leading-relaxed">{task}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )
                      })}
                    </div>
                    {/* KPIs */}
                    <div className="space-y-3">
                      <h4 className="font-bold text-sm flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-warning" /> مؤشرات الأداء
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {role.kpis.map((kpi) => (
                          <div key={kpi.id} className={cn("p-2.5 rounded-lg border", kpi.optional ? "border-dashed border-muted-foreground/20" : "border-primary/15 bg-primary/5")}>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <Target className="h-3 w-3 shrink-0" style={{ color: kpi.optional ? "hsl(var(--muted-foreground))" : levelColor }} />
                              <p className="font-medium text-[11px]">{kpi.name}</p>
                              {kpi.optional && <Badge variant="outline" className="text-[8px] px-1 py-0">اختياري</Badge>}
                            </div>
                            <p className="text-[10px] text-muted-foreground leading-relaxed">{kpi.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </ScrollArea>
                <div className="border-t p-3 flex gap-2 justify-end">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => { setShowDetail(null); openEdit(role) }}>
                    <Edit2 className="h-3.5 w-3.5" /> تعديل
                  </Button>
                </div>
              </>
            )
          })()}
        </SheetContent>
      </Sheet>
    </Layout>
  )
}
