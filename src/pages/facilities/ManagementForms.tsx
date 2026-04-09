import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useNavigate } from "react-router-dom"
import {
  ClipboardCheck, Sparkles, Wrench, AlertTriangle, FileCheck, Shield,
  Key, RotateCcw, Bell, CheckCircle2, FireExtinguisher, Users, MessageSquareWarning, GripVertical,
  Search, Pencil, Hash, FileText, Settings2, Filter, LayoutGrid, List, ExternalLink,
  Plus, Building2, Thermometer, Droplets, Zap, Truck, Phone, Briefcase, Heart,
  Star, Eye, MapPin, Clock, Calendar, Archive, BookOpen, Clipboard, FolderOpen,
  Package, ShieldCheck, Trash2, Link, Brain, Loader2, GraduationCap, DollarSign,
  Monitor, Laptop, Headphones, Code2, BarChart3, TrendingUp} from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { PrintShareButtons, buildTableHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { useCallback, useState, useRef, useEffect, useMemo } from "react"
import { toast } from "@/components/ui/sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
const getSupabaseClient = async () => {
  const { supabase } = await import("@/integrations/supabase/client")
  return supabase
}

// Icon registry for custom forms
const iconRegistry: Record<string, React.ElementType> = {
  ClipboardCheck, Sparkles, Wrench, AlertTriangle, FileCheck, Shield,
  Key, RotateCcw, Bell, CheckCircle2, FireExtinguisher, Users, MessageSquareWarning,
  FileText, Settings2, Building2, Thermometer, Droplets, Zap, Truck, Phone,
  Briefcase, Heart, Star, Eye, MapPin, Clock, Calendar, Archive, BookOpen,
  Clipboard, FolderOpen, Package, ShieldCheck, Hash, Monitor, Laptop, Headphones, Code2
}

const iconOptions = Object.keys(iconRegistry)

export interface FormDefinition {
  id: number
  code: string
  title: string
  description: string
  icon: React.ElementType
  iconName?: string
  url: string
  color: string
  bg: string
  category: string
  isCustom?: boolean
}

interface CustomFormData {
  id: number
  code: string
  title: string
  description: string
  iconName: string
  url: string
  color: string
  bg: string
  category: string
}

const defaultForms: FormDefinition[] = [
  { id: 1, code: "-", title: "قائمة تحقق تفتيش يومي", description: "نموذج التفتيش اليومي على المرافق والمباني", icon: ClipboardCheck, url: "/facilities/safety", color: "text-primary", bg: "bg-primary/10", category: "تفتيش وسلامة" },
  { id: 2, code: "-", title: "سجل نظافة يومي", description: "نموذج تسجيل ومتابعة جولات النظافة اليومية", icon: Sparkles, url: "/facilities/cleaning", color: "text-success", bg: "bg-success/10", category: "نظافة وضيافة" },
  { id: 3, code: "F-01", title: "طلب خدمة / بلاغ صيانة", description: "نموذج تقديم طلب خدمة أو بلاغ صيانة وتتبع حالته", icon: MessageSquareWarning, url: "/facilities/tickets", color: "text-info", bg: "bg-info/10", category: "صيانة" },
  { id: 4, code: "F-02", title: "أمر عمل صيانة", description: "نموذج إصدار ومتابعة أوامر عمل الصيانة", icon: Wrench, url: "/maintenance/work-orders", color: "text-warning", bg: "bg-warning/10", category: "صيانة" },
  { id: 5, code: "D4", title: "حادث / إصابة / مخالفة", description: "نموذج تسجيل الحوادث والإصابات والمخالفات", icon: AlertTriangle, url: "/facilities/incidents", color: "text-destructive", bg: "bg-destructive/10", category: "تفتيش وسلامة" },
  { id: 6, code: "-", title: "إذن عمل للمقاول", description: "نموذج إصدار إذن عمل للمقاولين داخل المرافق", icon: FileCheck, url: "/facilities/contractors", color: "text-primary", bg: "bg-primary/10", category: "مقاولين" },
  { id: 7, code: "-", title: "قائمة تحقق سلامة المقاول", description: "قائمة التحقق من متطلبات السلامة للمقاول قبل بدء العمل", icon: Shield, url: "/facilities/contractors", color: "text-warning", bg: "bg-warning/10", category: "مقاولين" },
  { id: 8, code: "F-08", title: "خطة صيانة وقائية", description: "نموذج إعداد ومتابعة خطط الصيانة الوقائية", icon: CheckCircle2, url: "/facilities/safety", color: "text-success", bg: "bg-success/10", category: "صيانة" },
  { id: 9, code: "A1/A2", title: "طلب مفتاح / بطاقة", description: "نموذج طلب مفتاح أو بطاقة دخول", icon: Key, url: "/facilities/keys", color: "text-primary", bg: "bg-primary/10", category: "مفاتيح وبطاقات" },
  { id: 10, code: "A3", title: "استرجاع مفتاح / بطاقة", description: "نموذج استرجاع المفاتيح والبطاقات", icon: RotateCcw, url: "/facilities/keys", color: "text-muted-foreground", bg: "bg-muted", category: "مفاتيح وبطاقات" },
  { id: 11, code: "D1", title: "بلاغ أمني وسلامة", description: "نموذج تسجيل البلاغات الأمنية وبلاغات السلامة", icon: Bell, url: "/facilities/security-reports", color: "text-destructive", bg: "bg-destructive/10", category: "تفتيش وسلامة" },
  { id: 12, code: "-", title: "قائمة تحقق نظافة / ضيافة", description: "نموذج التحقق من معايير النظافة والضيافة", icon: Users, url: "/facilities/hospitality", color: "text-success", bg: "bg-success/10", category: "نظافة وضيافة" },
  { id: 13, code: "D3", title: "سجل تفتيش طفايات الحريق", description: "نموذج تفتيش ومتابعة طفايات الحريق ومعدات السلامة", icon: FireExtinguisher, url: "/facilities/safety", color: "text-destructive", bg: "bg-destructive/10", category: "تفتيش وسلامة" },
  { id: 14, code: "-", title: "تتبع استهلاك الموارد", description: "نموذج تسجيل ومتابعة استهلاك الكهرباء والمياه والوقود", icon: ClipboardCheck, url: "/facilities/energy", color: "text-warning", bg: "bg-warning/10", category: "تشغيل" },
  { id: 15, code: "-", title: "استبيان رضا المستفيدين", description: "نموذج قياس رضا المستفيدين عن الخدمات التشغيلية", icon: Users, url: "/facilities/satisfaction", color: "text-success", bg: "bg-success/10", category: "تشغيل" },
  { id: 16, code: "AC-01", title: "جدول النقل اليومي للأكاديمية", description: "نموذج إعداد وإصدار جدول رحلات النقل اليومي للطلاب مع تحديد المسارات والسائقين", icon: Truck, url: "/facilities/management-forms", color: "text-primary", bg: "bg-primary/10", category: "أكاديمية" },
  { id: 17, code: "AC-02", title: "سجل رحلة نقل يومي", description: "نموذج توثيق تفاصيل كل رحلة نقل يومية شاملاً الأوقات والمسافات والملاحظات", icon: MapPin, url: "/facilities/management-forms", color: "text-info", bg: "bg-info/10", category: "أكاديمية" },
  { id: 18, code: "AC-03", title: "سجل حضور/انصراف الطلاب (النقل)", description: "نموذج تسجيل حضور وانصراف الطلاب المرتبط بخدمة النقل اليومية", icon: Users, url: "/facilities/management-forms", color: "text-success", bg: "bg-success/10", category: "أكاديمية" },
  { id: 19, code: "AC-05", title: "سجل بلاغات النقل والتصعيد SLA", description: "نموذج استقبال بلاغات النقل وتصنيفها حسب الأولوية مع آلية التصعيد التلقائي", icon: Bell, url: "/facilities/management-forms", color: "text-warning", bg: "bg-warning/10", category: "أكاديمية" },
  { id: 20, code: "AC-06", title: "سجل زوار الأكاديمية", description: "نموذج تسجيل بيانات الزوار وأوقات الدخول والخروج والجهة المستضيفة", icon: Eye, url: "/facilities/management-forms", color: "text-primary", bg: "bg-primary/10", category: "أكاديمية" },
  { id: 21, code: "-", title: "قائمة تحقق جاهزية الأكاديمية اليومية", description: "قائمة فحص جاهزية مرافق الأكاديمية يومياً لقسمي البنين والبنات", icon: CheckCircle2, url: "/facilities/management-forms", color: "text-success", bg: "bg-success/10", category: "أكاديمية" },
  { id: 22, code: "D2", title: "سجل تدريبات الإخلاء", description: "نموذج توثيق تدريبات الإخلاء الدورية شاملاً التوقيت والمشاركين والملاحظات", icon: FireExtinguisher, url: "/facilities/management-forms", color: "text-destructive", bg: "bg-destructive/10", category: "تفتيش وسلامة" },
  { id: 23, code: "F-17", title: "سجل وقود / مركبة", description: "نموذج تسجيل ومتابعة استهلاك الوقود وصيانة المركبات التشغيلية", icon: Truck, url: "/facilities/management-forms", color: "text-warning", bg: "bg-warning/10", category: "تشغيل" },
  // ─── سلسلة الإمداد ───
  { id: 24, code: "B2", title: "محضر استلام (Taking-Over)", description: "نموذج محضر استلام التوريدات والمشتريات مع فحص المطابقة والتوثيق", icon: Package, url: "/facilities/management-forms", color: "text-primary", bg: "bg-primary/10", category: "سلسلة الإمداد" },
  { id: 25, code: "F-06", title: "إذن تمرير/جلب مستلزمات", description: "نموذج إذن إدخال أو إخراج مستلزمات ومواد من وإلى المنشأة", icon: ShieldCheck, url: "/facilities/management-forms", color: "text-info", bg: "bg-info/10", category: "سلسلة الإمداد" },
  // ─── الجرد ───
  { id: 26, code: "F-15A", title: "محضر فروقات جرد وتسوية", description: "نموذج توثيق فروقات الجرد والتسوية بين الرصيد الفعلي والدفتري مع تحليل الأسباب", icon: Clipboard, url: "/facilities/management-forms", color: "text-warning", bg: "bg-warning/10", category: "جرد" },
  // ─── الفعاليات ───
  { id: 27, code: "EV-01", title: "طلب دعم فعالية/لقاء", description: "نموذج تقديم طلب دعم تشغيلي لفعالية أو لقاء مع تحديد المتطلبات", icon: Star, url: "/facilities/events", color: "text-primary", bg: "bg-primary/10", category: "فعاليات" },
  { id: 28, code: "EV-02", title: "خطة تشغيل فعالية", description: "نموذج إعداد خطة التشغيل التفصيلية للفعالية شاملاً الموارد والجدول الزمني", icon: Calendar, url: "/facilities/events", color: "text-info", bg: "bg-info/10", category: "فعاليات" },
  { id: 29, code: "EV-03", title: "سجل حجوزات (قاعات/فنادق/تذاكر/تنقلات)", description: "نموذج إدارة وتتبع حجوزات القاعات والفنادق والتذاكر والتنقلات للفعاليات", icon: BookOpen, url: "/facilities/events", color: "text-success", bg: "bg-success/10", category: "فعاليات" },
  { id: 30, code: "EV-04", title: "محضر استلام/تسليم عهد الفعالية", description: "نموذج توثيق استلام وتسليم العهد والمعدات المخصصة للفعالية", icon: Archive, url: "/facilities/events", color: "text-warning", bg: "bg-warning/10", category: "فعاليات" },
  { id: 31, code: "EV-05", title: "تقرير إقفال فعالية", description: "نموذج إقفال الفعالية شاملاً التكلفة الفعلية والتقييم والدروس المستفادة", icon: FileCheck, url: "/facilities/events", color: "text-destructive", bg: "bg-destructive/10", category: "فعاليات" },
  { id: 32, code: "-", title: "قائمة تحقق جاهزية موقع الفعالية", description: "قائمة فحص جاهزية موقع الفعالية قبل الانطلاق شاملاً السلامة والتجهيزات", icon: CheckCircle2, url: "/facilities/events", color: "text-success", bg: "bg-success/10", category: "فعاليات" },
  // ─── تشغيل ───
  { id: 33, code: "AC-04", title: "محضر استلام وجبات + سجل جودة", description: "نموذج استلام الوجبات وتوثيق جودتها ودرجة الحرارة والكمية", icon: ClipboardCheck, url: "/facilities/management-forms", color: "text-success", bg: "bg-success/10", category: "تشغيل" },
  { id: 34, code: "F-16", title: "طلب رحلة/مهمة ميدانية", description: "نموذج طلب رحلة أو مهمة ميدانية مع تحديد الوجهة والمدة والمتطلبات", icon: Briefcase, url: "/facilities/management-forms", color: "text-primary", bg: "bg-primary/10", category: "تشغيل" },
  // ─── أصول ───
  { id: 35, code: "F-10", title: "بلاغ فقد/تلف أصل", description: "نموذج الإبلاغ عن فقدان أو تلف أصل مع التوثيق والتحقيق", icon: AlertTriangle, url: "/facilities/management-forms", color: "text-destructive", bg: "bg-destructive/10", category: "أصول" },
  // ─── مالية ───
  { id: 36, code: "F-22", title: "قائمة تحقق قبل السداد الشهري", description: "قائمة مراجعة وتحقق من المتطلبات قبل اعتماد السداد الشهري للمقاولين", icon: FileCheck, url: "/facilities/management-forms", color: "text-warning", bg: "bg-warning/10", category: "مالية" },
  // ─── أصول ثابتة ───
  { id: 37, code: "FA-01", title: "طلب اقتناء أصل ثابت", description: "نموذج تقديم طلب اقتناء أصل رأسمالي جديد مع المبررات والمواصفات", icon: Package, url: "/fixed-assets/acquisition", color: "text-primary", bg: "bg-primary/10", category: "أصول ثابتة" },
  { id: 38, code: "FA-02", title: "محضر استلام أصل ثابت", description: "نموذج توثيق استلام الأصل الثابت والفحص الفني ومطابقة المواصفات", icon: ClipboardCheck, url: "/fixed-assets/receiving", color: "text-success", bg: "bg-success/10", category: "أصول ثابتة" },
  { id: 39, code: "FA-03", title: "نموذج حركة أصل ثابت", description: "نموذج توثيق نقل أو تحويل أصل بين المواقع أو الإدارات", icon: Truck, url: "/fixed-assets/movements", color: "text-info", bg: "bg-info/10", category: "أصول ثابتة" },
  { id: 40, code: "FA-04", title: "محضر جرد الأصول الثابتة", description: "نموذج إجراء الجرد الدوري للأصول الثابتة ومطابقة الأرصدة", icon: Clipboard, url: "/fixed-assets/inventory", color: "text-warning", bg: "bg-warning/10", category: "أصول ثابتة" },
  { id: 41, code: "FA-05", title: "نموذج استبعاد أصل ثابت", description: "نموذج طلب شطب أو بيع أو إتلاف أصل مع الموافقات اللازمة", icon: Trash2, url: "/fixed-assets/disposal", color: "text-destructive", bg: "bg-destructive/10", category: "أصول ثابتة" },
  { id: 42, code: "FA-06", title: "طلب صيانة أصل ثابت", description: "نموذج طلب صيانة دورية أو طارئة لأصل ثابت مع تقدير التكلفة", icon: Wrench, url: "/fixed-assets/maintenance", color: "text-warning", bg: "bg-warning/10", category: "أصول ثابتة" },
  // ─── مشتريات ───
  { id: 43, code: "PR-01", title: "طلب احتياج (طلب شراء)", description: "نموذج تقديم طلب احتياج مع تحديد المواصفات والكميات والميزانية", icon: FolderOpen, url: "/procurement/requisitions", color: "text-primary", bg: "bg-primary/10", category: "مشتريات" },
  { id: 44, code: "PR-02", title: "أمر شراء", description: "نموذج إصدار أمر شراء رسمي للمورد مع الشروط والأحكام", icon: Briefcase, url: "/procurement/orders", color: "text-info", bg: "bg-info/10", category: "مشتريات" },
  { id: 45, code: "PR-03", title: "عقد توريد", description: "نموذج إعداد ومتابعة عقود التوريد مع الموردين المعتمدين", icon: FileText, url: "/procurement/contracts", color: "text-warning", bg: "bg-warning/10", category: "مشتريات" },
  { id: 46, code: "PR-04", title: "محضر استلام مشتريات", description: "نموذج استلام وفحص المشتريات ومطابقتها مع أمر الشراء", icon: CheckCircle2, url: "/procurement/receiving", color: "text-success", bg: "bg-success/10", category: "مشتريات" },
  // ─── عُهد ───
  { id: 47, code: "CU-01", title: "محضر تسليم عُهدة", description: "نموذج توثيق تسليم عُهدة للموظف مع الشروط والإقرار بالاستلام", icon: Users, url: "/custody/handover", color: "text-primary", bg: "bg-primary/10", category: "عُهد" },
  { id: 48, code: "CU-02", title: "محضر إرجاع عُهدة", description: "نموذج توثيق إرجاع العُهدة وفحص حالتها عند الإعادة", icon: RotateCcw, url: "/custody/return", color: "text-success", bg: "bg-success/10", category: "عُهد" },
  { id: 49, code: "CU-03", title: "نموذج نقل عُهدة", description: "نموذج نقل العُهدة من موظف لآخر مع التوثيق والموافقات", icon: Truck, url: "/custody/handover", color: "text-warning", bg: "bg-warning/10", category: "عُهد" },
  // ─── تقنية المعلومات ───
  { id: 50, code: "IT-01", title: "طلب دعم فني / تذكرة IT", description: "نموذج تقديم طلب دعم فني أو فتح تذكرة لحل مشكلة تقنية", icon: Headphones, url: "/it/tickets", color: "text-info", bg: "bg-info/10", category: "تقنية المعلومات" },
  { id: 51, code: "IT-02", title: "طلب صلاحيات / حساب مستخدم", description: "نموذج طلب إنشاء حساب مستخدم أو تعديل صلاحيات الوصول للأنظمة", icon: Users, url: "/it/tickets", color: "text-primary", bg: "bg-primary/10", category: "تقنية المعلومات" },
  { id: 52, code: "IT-03", title: "طلب جهاز أو تجهيز تقني", description: "نموذج طلب توفير جهاز حاسب أو معدات تقنية مع المبررات", icon: Laptop, url: "/it/equipment", color: "text-success", bg: "bg-success/10", category: "تقنية المعلومات" },
  { id: 53, code: "IT-04", title: "نموذج صيانة / إعادة تهيئة جهاز", description: "نموذج طلب صيانة أو إعادة تهيئة جهاز تقني مع وصف المشكلة", icon: Wrench, url: "/it/equipment", color: "text-warning", bg: "bg-warning/10", category: "تقنية المعلومات" },
  { id: 54, code: "IT-05", title: "سجل حوادث أمن المعلومات", description: "نموذج توثيق حوادث أمن المعلومات والتهديدات السيبرانية وإجراءات المعالجة", icon: Shield, url: "/it/tickets", color: "text-destructive", bg: "bg-destructive/10", category: "تقنية المعلومات" },
  { id: 55, code: "IT-06", title: "طلب تطوير / تعديل نظام", description: "نموذج تقديم طلب تطوير نظام جديد أو تعديل نظام قائم مع المتطلبات", icon: Code2, url: "/it/projects", color: "text-info", bg: "bg-info/10", category: "تقنية المعلومات" },
  { id: 56, code: "IT-07", title: "محضر استلام أجهزة تقنية", description: "نموذج توثيق استلام الأجهزة التقنية وفحصها ومطابقتها مع أمر الشراء", icon: ClipboardCheck, url: "/it/equipment", color: "text-success", bg: "bg-success/10", category: "تقنية المعلومات" },
  // ─── إدارة الخدمات ───
  { id: 57, code: "SV-01", title: "طلب خدمة", description: "نموذج تقديم طلب خدمة داخلية مع تحديد النوع والأولوية والموقع", icon: MessageSquareWarning, url: "/services/requests/service", color: "text-primary", bg: "bg-primary/10", category: "إدارة الخدمات" },
  { id: 58, code: "SV-02", title: "طلب تأمين مواد", description: "نموذج طلب تأمين مواد ومستلزمات تشغيلية مع تحديد الكميات والمواصفات", icon: Package, url: "/services/requests/materials", color: "text-info", bg: "bg-info/10", category: "إدارة الخدمات" },
  { id: 59, code: "SV-03", title: "مراسلات", description: "نموذج إدارة المراسلات الصادرة والواردة وتتبع الردود والمواعيد", icon: FileText, url: "/services/requests/correspondence", color: "text-warning", bg: "bg-warning/10", category: "إدارة الخدمات" },
  // ─── حجز القاعات ───
  { id: 60, code: "RM-01", title: "طلب حجز قاعة اجتماعات", description: "نموذج حجز قاعة اجتماعات مع تحديد الموعد والمتطلبات التجهيزية", icon: Building2, url: "/services/room-bookings", color: "text-success", bg: "bg-success/10", category: "إدارة الخدمات" },
  // ─── الزوار ───
  { id: 61, code: "VR-01", title: "سجل زيارة", description: "نموذج تسجيل بيانات الزائر والغرض من الزيارة وأوقات الدخول والخروج", icon: Users, url: "/visitors/register", color: "text-primary", bg: "bg-primary/10", category: "زوار" },
  { id: 62, code: "VR-02", title: "جدولة جولة ميدانية", description: "نموذج جدولة جولة ميدانية للزوار مع تحديد المسار والمرافق", icon: MapPin, url: "/visitors/schedule", color: "text-info", bg: "bg-info/10", category: "زوار" },
  // ─── الاجتماعات ───
  { id: 63, code: "MT-01", title: "محضر اجتماع", description: "نموذج توثيق محاضر الاجتماعات مع القرارات والتكليفات والمتابعة", icon: BookOpen, url: "/meetings", color: "text-primary", bg: "bg-primary/10", category: "اجتماعات" },
  // ─── الأسطول ───
  { id: 64, code: "FL-01", title: "طلب مركبة / رحلة", description: "نموذج طلب تخصيص مركبة أو رحلة ميدانية مع تحديد الوجهة والمدة", icon: Truck, url: "/fleet/trip-log", color: "text-primary", bg: "bg-primary/10", category: "أسطول" },
  { id: 65, code: "FL-02", title: "طلب صيانة مركبة", description: "نموذج طلب صيانة دورية أو طارئة لمركبة مع وصف العطل", icon: Wrench, url: "/fleet/maintenance-request", color: "text-warning", bg: "bg-warning/10", category: "أسطول" },
  // ─── المستهلكات ───
  { id: 66, code: "CN-01", title: "طلب صرف مستهلكات", description: "نموذج طلب صرف مواد مستهلكة من المستودع مع تحديد الكميات", icon: Package, url: "/consumables/requests", color: "text-info", bg: "bg-info/10", category: "مستهلكات" },
  { id: 67, code: "CN-02", title: "طلب إعادة طلب مستهلكات", description: "نموذج طلب إعادة تزويد المخزون من المستهلكات عند الوصول لحد إعادة الطلب", icon: RotateCcw, url: "/consumables/reorder", color: "text-warning", bg: "bg-warning/10", category: "مستهلكات" },
  // ─── أمني ───
  { id: 68, code: "AH-01", title: "تصريح دخول/خروج خارج الدوام", description: "نموذج تسجيل ومتابعة الدخول والخروج خارج أوقات العمل الرسمية مع الاعتمادات والمرافقين", icon: Shield, url: "/facilities/after-hours-access", color: "text-destructive", bg: "bg-destructive/10", category: "تفتيش وسلامة" },
]

const colorOptions = [
  { label: "أزرق", value: "text-primary", bg: "bg-primary/10" },
  { label: "أخضر", value: "text-success", bg: "bg-success/10" },
  { label: "أصفر", value: "text-warning", bg: "bg-warning/10" },
  { label: "أحمر", value: "text-destructive", bg: "bg-destructive/10" },
  { label: "رمادي", value: "text-muted-foreground", bg: "bg-muted" },
  { label: "سماوي", value: "text-info", bg: "bg-info/10" },
]

const categories = [...new Set(defaultForms.map(f => f.category))]

function applyOrder(savedOrder: number[]): FormDefinition[] {

  if (!savedOrder || savedOrder.length === 0) return defaultForms
  const map = new Map(defaultForms.map(f => [f.id, f]))
  const ordered = savedOrder.map(id => map.get(id)).filter(Boolean) as FormDefinition[]
  defaultForms.forEach(f => { if (!savedOrder.includes(f.id)) ordered.push(f) })
  return ordered
}

function applyCodes(forms: FormDefinition[], savedCodes: Record<string, string>): FormDefinition[] {
  if (!savedCodes || Object.keys(savedCodes).length === 0) return forms
  return forms.map(f => {
    const customCode = savedCodes[String(f.id)]
    return customCode !== undefined ? { ...f, code: customCode } : f
  })
}

export default function ManagementForms() {
  const navigate = useNavigate()
  const [orderedForms, setOrderedForms] = useState(defaultForms)
  const [formCodes, setFormCodes] = useState<Record<string, string>>({})
  const [customForms, setCustomForms] = useState<CustomFormData[]>([])
  const dragItem = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [editForm, setEditForm] = useState<FormDefinition | null>(null)
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")
  const [addFormOpen, setAddFormOpen] = useState(false)
  const [analyzeOpen, setAnalyzeOpen] = useState(false)

  const allCategories = useMemo(() => {
    const customCats = customForms.map(f => f.category).filter(c => !categories.includes(c))
    return [...categories, ...new Set(customCats)]
  }, [customForms])

  const buildAllForms = useCallback((baseOrder: FormDefinition[], codes: Record<string, string>, customs: CustomFormData[]) => {
    let forms = applyCodes(baseOrder, codes)
    const customFormDefs: FormDefinition[] = customs.map(cf => ({
      ...cf,
      icon: iconRegistry[cf.iconName] || FileText,
      isCustom: true,
    }))
    // Add custom forms that aren't already in the list
    const existingIds = new Set(forms.map(f => f.id))
    customFormDefs.forEach(cf => {
      if (!existingIds.has(cf.id)) forms.push(cf)
    })
    return forms
  }, [])

  // Load saved order, codes, and custom forms
  useEffect(() => {
    let isMounted = true
    const loadSettings = async () => {
      try {
        const supabase = await getSupabaseClient()
        const { data } = await supabase.from("app_settings").select("form_order, form_codes, custom_forms").eq("id", "default").single()
        if (!isMounted) return
        
        let forms = defaultForms
        if (data?.form_order && Array.isArray(data.form_order) && data.form_order.length > 0) {
          forms = applyOrder(data.form_order as number[])
        }
        const codes = (data as any)?.form_codes as Record<string, string> || {}
        const customs = ((data as any)?.custom_forms as CustomFormData[]) || []
        setFormCodes(codes)
        setCustomForms(customs)
        setOrderedForms(buildAllForms(forms, codes, customs))
      } catch (error) {
        console.error("Failed to load settings:", error)
      }
    }
    void loadSettings()


    return () => { isMounted = false }
  }, [buildAllForms])

  const saveCustomFormsToDb = useCallback(async (customs: CustomFormData[]) => {
    try {
      const supabase = await getSupabaseClient()
      await supabase.from("app_settings").update({
        custom_forms: customs as unknown as any,
        updated_at: new Date().toISOString()
      }).eq("id", "default")
    } catch (error) {
      console.error("Failed to save custom forms:", error)
    }
  }, [])

  const addCustomForm = useCallback(async (formData: Omit<CustomFormData, "id">) => {
    const newId = Date.now()
    const newCustom: CustomFormData = { ...formData, id: newId }
    const updatedCustoms = [...customForms, newCustom]
    setCustomForms(updatedCustoms)
    const newFormDef: FormDefinition = {
      ...newCustom,
      icon: iconRegistry[newCustom.iconName] || FileText,
      isCustom: true,
    }
    setOrderedForms(prev => [...prev, newFormDef])
    await saveCustomFormsToDb(updatedCustoms)
    toast.success("تم إضافة النموذج المخصص بنجاح")
  }, [customForms, saveCustomFormsToDb])

  const deleteCustomForm = useCallback(async (formId: number) => {
    const updatedCustoms = customForms.filter(f => f.id !== formId)
    setCustomForms(updatedCustoms)
    setOrderedForms(prev => prev.filter(f => f.id !== formId))
    await saveCustomFormsToDb(updatedCustoms)
    toast.success("تم حذف النموذج")
  }, [customForms, saveCustomFormsToDb])

  const saveOrder = useCallback(async (forms: FormDefinition[]) => {
    try {
      const supabase = await getSupabaseClient()
      const order = forms.map(f => f.id)
      await supabase.from("app_settings").update({
        form_order: order as unknown as any,
        updated_at: new Date().toISOString()
      }).eq("id", "default")
    } catch (error) {
      console.error("Failed to save order:", error)
    }
  }, [])

  const saveFormCode = useCallback(async (formId: number, newCode: string, newTitle?: string, newDescription?: string) => {
    try {
      const updatedCodes = { ...formCodes, [String(formId)]: newCode }
      setFormCodes(updatedCodes)
      setOrderedForms(prev => prev.map(f => {
        if (f.id !== formId) return f
        return {
          ...f,
          code: newCode,
          ...(newTitle ? { title: newTitle } : {}),
          ...(newDescription ? { description: newDescription } : {}),
        }
      }))

      const supabase = await getSupabaseClient()
      await supabase.from("app_settings").update({
        form_codes: updatedCodes as unknown as any,
        updated_at: new Date().toISOString()
      }).eq("id", "default")
      toast.success("تم حفظ تحديث النموذج")
    } catch (error) {
      console.error("Failed to save form code:", error)
      toast.error("فشل في حفظ الترميز")
    }
  }, [formCodes])

  const handleDragStart = (idx: number) => {
    dragItem.current = idx
    setDraggingIdx(idx)
  }
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    dragOverItem.current = idx
    setDragOverIdx(idx)
  }
  const handleDrop = () => {
    if (dragItem.current === null || dragOverItem.current === null || dragItem.current === dragOverItem.current) {
      setDraggingIdx(null); setDragOverIdx(null); return
    }
    const updated = [...orderedForms]
    const [removed] = updated.splice(dragItem.current, 1)
    updated.splice(dragOverItem.current, 0, removed)
    setOrderedForms(updated)
    saveOrder(updated)
    toast.success("تم حفظ الترتيب الجديد")
    dragItem.current = null; dragOverItem.current = null
    setDraggingIdx(null); setDragOverIdx(null)
  }
  const handleDragEnd = () => { setDraggingIdx(null); setDragOverIdx(null) }

  const filteredForms = useMemo(() => {
    let result = orderedForms
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(f =>
        f.title.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
      )
    }
    if (categoryFilter !== "all") {
      result = result.filter(f => f.category === categoryFilter)
    }
    return result
  }, [orderedForms, searchQuery, categoryFilter])

  // ─── Category grouping with icons & colors ───
  const categoryMeta: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
    "تفتيش وسلامة": { icon: Shield, color: "text-destructive", bg: "bg-destructive/10" },
    "نظافة وضيافة": { icon: Sparkles, color: "text-success", bg: "bg-success/10" },
    "صيانة": { icon: Wrench, color: "text-warning", bg: "bg-warning/10" },
    "مقاولين": { icon: FileCheck, color: "text-primary", bg: "bg-primary/10" },
    "تشغيل": { icon: Settings2, color: "text-info", bg: "bg-info/10" },
    "مفاتيح وبطاقات": { icon: Key, color: "text-primary", bg: "bg-primary/10" },
    "أكاديمية": { icon: GraduationCap, color: "text-info", bg: "bg-info/10" },
    "جرد": { icon: Clipboard, color: "text-warning", bg: "bg-warning/10" },
    "سلسلة الإمداد": { icon: Package, color: "text-primary", bg: "bg-primary/10" },
    "فعاليات": { icon: Star, color: "text-warning", bg: "bg-warning/10" },
    "أصول": { icon: Package, color: "text-destructive", bg: "bg-destructive/10" },
    "مالية": { icon: DollarSign, color: "text-success", bg: "bg-success/10" },
    "أصول ثابتة": { icon: Package, color: "text-primary", bg: "bg-primary/10" },
    "مشتريات": { icon: Briefcase, color: "text-warning", bg: "bg-warning/10" },
    "عُهد": { icon: Users, color: "text-info", bg: "bg-info/10" },
    "تقنية المعلومات": { icon: Monitor, color: "text-info", bg: "bg-info/10" },
  }

  const groupedForms = useMemo(() => {
    const groups: { category: string; forms: FormDefinition[] }[] = []
    const catOrder = [...new Set(filteredForms.map(f => f.category))]
    catOrder.forEach(cat => {
      groups.push({ category: cat, forms: filteredForms.filter(f => f.category === cat) })
    })
    return groups
  }, [filteredForms])

  const [groupByDept, setGroupByDept] = useState(true)

  const codedFormsCount = orderedForms.filter(f => f.code !== "-").length
  const uncodedFormsCount = orderedForms.filter(f => f.code === "-").length

  const getPrintContent = useCallback(() => {
    const rows = orderedForms.map((f, i) => [
      String(i + 1),
      f.code !== "-" ? f.code : "—",
      f.title,
      f.category,
      f.description,
    ])
    return `
      <div class="section">
        <h3 class="section-title">فهرس النماذج الإدارية المعتمدة (${orderedForms.length} نموذج)</h3>
        ${buildTableHTML(["#", "رمز النموذج", "اسم النموذج", "التصنيف", "الوصف"], rows)}
      </div>
      <div class="section">
        <h3 class="section-title">النماذج ذات الترميز الرسمي (${codedFormsCount} نموذج)</h3>
        ${buildTableHTML(
          ["رمز النموذج", "اسم النموذج", "التصنيف", "الوصف"],
          orderedForms.filter(f => f.code !== "-").map(f => [f.code, f.title, f.category, f.description])
        )}
      </div>
      ${buildSignaturesHTML(["مدير التشغيل", "مشرف المرافق", "مسؤول الجودة", "المدير العام"])}
    `
  }, [orderedForms, codedFormsCount])

  return (
    <Layout title="النماذج الإدارية" subtitle="جميع النماذج الإدارية المعتمدة لتشغيل المباني والمرافق مع إمكانية تعديل الترميز">
      <div className="space-y-5">
        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">{orderedForms.length}</p>
                <p className="text-[11px] text-muted-foreground">إجمالي النماذج</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-success/5 border-success/20">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                <Hash className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold text-success">{codedFormsCount}</p>
                <p className="text-[11px] text-muted-foreground">نماذج مرمّزة</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-warning/5 border-warning/20">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <Settings2 className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold text-warning">{uncodedFormsCount}</p>
                <p className="text-[11px] text-muted-foreground">بدون ترميز</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-muted/50">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                <Filter className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{categories.length}</p>
                <p className="text-[11px] text-muted-foreground">تصنيفات</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو الرمز..."
                className="pr-9 text-sm"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px] text-sm">
                <SelectValue placeholder="كل التصنيفات" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل التصنيفات</SelectItem>
                {allCategories.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate("/facilities/workflows")} className="gap-1.5">
              <Settings2 className="h-4 w-4" />
              مسارات التدفق
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAnalyzeOpen(true)} className="gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
              <Brain className="h-4 w-4" />
              تحليل ذكي
            </Button>
            <Button size="sm" onClick={() => setAddFormOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              إضافة نموذج
            </Button>
            {/* View toggle */}
            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
              <button
                onClick={() => setViewMode("grid")}
                className={cn("p-1.5 rounded-md transition-colors", viewMode === "grid" ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}
                title="عرض بطاقات"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={cn("p-1.5 rounded-md transition-colors", viewMode === "table" ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}
                title="عرض جدول"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            {/* Group toggle */}
            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
              <button
                onClick={() => setGroupByDept(true)}
                className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-colors", groupByDept ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                تجميع حسب الإدارة
              </button>
              <button
                onClick={() => setGroupByDept(false)}
                className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-colors", !groupByDept ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                عرض مسطّح
              </button>
            </div>
            <PrintShareButtons
              title="فهرس النماذج الإدارية"
              formCode="IDX-FORMS"
              getPrintContent={getPrintContent}
            />
          </div>
        </div>

        {viewMode === "grid" ? (
          /* Forms Grid */
          groupByDept && categoryFilter === "all" ? (
            <div className="space-y-8">
              {groupedForms.map(group => {
                const meta = categoryMeta[group.category] || { icon: FileText, color: "text-muted-foreground", bg: "bg-muted" }
                const CatIcon = meta.icon
                return (
                  <div key={group.category}>
                    {/* Section Header */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", meta.bg)}>
                        <CatIcon className={cn("h-5 w-5", meta.color)} />
                      </div>
                      <div>
                        <h2 className="font-bold text-base text-foreground">{group.category}</h2>
                        <p className="text-xs text-muted-foreground">{group.forms.length} نموذج</p>
                      </div>
                      <div className="flex-1 h-px bg-border mr-2" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {group.forms.map((form, i) => (
                        <motion.div
                          key={form.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.03 }}
                          draggable
                          onDragStart={() => handleDragStart(orderedForms.indexOf(form))}
                          onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent, orderedForms.indexOf(form))}
                          onDrop={handleDrop}
                          onDragEnd={handleDragEnd}
                          className={cn(
                            "transition-all duration-200",
                            draggingIdx === orderedForms.indexOf(form) && "opacity-40 scale-95",
                            dragOverIdx === orderedForms.indexOf(form) && draggingIdx !== orderedForms.indexOf(form) && "ring-2 ring-primary ring-offset-2 rounded-xl"
                          )}
                        >
                          <Card className="shadow-elegant hover:shadow-strong transition-all cursor-pointer group h-full relative overflow-hidden">
                            <div className="absolute top-2 left-2 p-1.5 rounded-lg bg-muted/60 hover:bg-muted cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                              <GripVertical className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                              <div className="p-1.5 rounded-lg bg-muted/60 hover:bg-primary/20 hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); setEditForm(form) }} title="تعديل ترميز النموذج">
                                <Pencil className="h-3.5 w-3.5" />
                              </div>
                              {form.isCustom && (
                                <div className="p-1.5 rounded-lg bg-muted/60 hover:bg-destructive/20 hover:text-destructive cursor-pointer" onClick={(e) => { e.stopPropagation(); deleteCustomForm(form.id) }} title="حذف النموذج">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </div>
                              )}
                            </div>
                            <CardContent className="p-5 flex flex-col items-center text-center gap-3 h-full" onClick={() => navigate(form.url)}>
                              <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", form.bg)}>
                                <form.icon className={cn("h-7 w-7", form.color)} />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-bold text-sm group-hover:text-primary transition-colors leading-snug mb-1.5">{form.title}</h3>
                                <p className="text-xs text-muted-foreground leading-relaxed mb-2">{form.description}</p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {form.code !== "-" ? (
                                  <Badge className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20 hover:bg-primary/15">{form.code}</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px] text-muted-foreground/60 border-dashed">بدون ترميز</Badge>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredForms.map((form, i) => (
                <motion.div
                  key={form.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  draggable
                  onDragStart={() => handleDragStart(orderedForms.indexOf(form))}
                  onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent, orderedForms.indexOf(form))}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    "transition-all duration-200",
                    draggingIdx === orderedForms.indexOf(form) && "opacity-40 scale-95",
                    dragOverIdx === orderedForms.indexOf(form) && draggingIdx !== orderedForms.indexOf(form) && "ring-2 ring-primary ring-offset-2 rounded-xl"
                  )}
                >
                  <Card className="shadow-elegant hover:shadow-strong transition-all cursor-pointer group h-full relative overflow-hidden">
                    <div className="absolute top-2 left-2 p-1.5 rounded-lg bg-muted/60 hover:bg-muted cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                      <div className="p-1.5 rounded-lg bg-muted/60 hover:bg-primary/20 hover:text-primary cursor-pointer" onClick={(e) => { e.stopPropagation(); setEditForm(form) }} title="تعديل ترميز النموذج">
                        <Pencil className="h-3.5 w-3.5" />
                      </div>
                      {form.isCustom && (
                        <div className="p-1.5 rounded-lg bg-muted/60 hover:bg-destructive/20 hover:text-destructive cursor-pointer" onClick={(e) => { e.stopPropagation(); deleteCustomForm(form.id) }} title="حذف النموذج">
                          <Trash2 className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-5 flex flex-col items-center text-center gap-3 h-full" onClick={() => navigate(form.url)}>
                      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", form.bg)}>
                        <form.icon className={cn("h-7 w-7", form.color)} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-sm group-hover:text-primary transition-colors leading-snug mb-1.5">{form.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed mb-2">{form.description}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {form.code !== "-" ? (
                          <Badge className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20 hover:bg-primary/15">{form.code}</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] text-muted-foreground/60 border-dashed">بدون ترميز</Badge>
                        )}
                        <Badge variant="secondary" className="text-[9px]">{form.category}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          /* Forms Table */
          groupByDept && categoryFilter === "all" ? (
            <div className="space-y-6">
              {groupedForms.map(group => {
                const meta = categoryMeta[group.category] || { icon: FileText, color: "text-muted-foreground", bg: "bg-muted" }
                const CatIcon = meta.icon
                return (
                  <div key={group.category}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", meta.bg)}>
                        <CatIcon className={cn("h-4 w-4", meta.color)} />
                      </div>
                      <h2 className="font-bold text-sm text-foreground">{group.category}</h2>
                      <Badge variant="secondary" className="text-[10px]">{group.forms.length}</Badge>
                      <div className="flex-1 h-px bg-border mr-2" />
                    </div>
                    <Card>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-12 text-center">#</TableHead>
                              <TableHead className="w-24">الرمز</TableHead>
                              <TableHead>اسم النموذج</TableHead>
                              <TableHead className="hidden md:table-cell">الوصف</TableHead>
                              <TableHead className="w-24 text-center">إجراءات</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {group.forms.map((form, i) => (
                              <TableRow key={form.id} className="cursor-pointer hover:bg-muted/50 transition-colors group" onClick={() => navigate(form.url)}>
                                <TableCell className="text-center text-muted-foreground text-xs font-mono">{i + 1}</TableCell>
                                <TableCell>
                                  {form.code !== "-" ? (
                                    <Badge className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20">{form.code}</Badge>
                                  ) : (
                                    <span className="text-[10px] text-muted-foreground/50">—</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2.5">
                                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", form.bg)}>
                                      <form.icon className={cn("h-4 w-4", form.color)} />
                                    </div>
                                    <span className="font-medium text-sm">{form.title}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-xs truncate">{form.description}</TableCell>
                                <TableCell className="text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button onClick={(e) => { e.stopPropagation(); setEditForm(form) }} className="p-1.5 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="تعديل">
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); navigate(form.url) }} className="p-1.5 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="فتح">
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </button>
                                    {form.isCustom && (
                                      <button onClick={(e) => { e.stopPropagation(); deleteCustomForm(form.id) }} className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="حذف">
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  </div>
                )
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead className="w-24">الرمز</TableHead>
                      <TableHead>اسم النموذج</TableHead>
                      <TableHead className="hidden md:table-cell">الوصف</TableHead>
                      <TableHead className="w-28">التصنيف</TableHead>
                      <TableHead className="w-24 text-center">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredForms.map((form, i) => (
                      <TableRow key={form.id} className="cursor-pointer hover:bg-muted/50 transition-colors group" onClick={() => navigate(form.url)}>
                        <TableCell className="text-center text-muted-foreground text-xs font-mono">{i + 1}</TableCell>
                        <TableCell>
                          {form.code !== "-" ? (
                            <Badge className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20">{form.code}</Badge>
                          ) : (
                            <span className="text-[10px] text-muted-foreground/50">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", form.bg)}>
                              <form.icon className={cn("h-4 w-4", form.color)} />
                            </div>
                            <span className="font-medium text-sm">{form.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-xs truncate">{form.description}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[9px]">{form.category}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={(e) => { e.stopPropagation(); setEditForm(form) }} className="p-1.5 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="تعديل">
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); navigate(form.url) }} className="p-1.5 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="فتح">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                            {form.isCustom && (
                              <button onClick={(e) => { e.stopPropagation(); deleteCustomForm(form.id) }} className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="حذف">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )
        )}

        {filteredForms.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Search className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">لا توجد نماذج تطابق البحث</p>
          </div>
        )}
      </div>

      {/* Edit Form Code Dialog */}
      <EditFormCodeDialog
        form={editForm}
        open={!!editForm}
        onOpenChange={(open) => { if (!open) setEditForm(null) }}
        onSave={(id, code, title, desc) => {
          saveFormCode(id, code, title, desc)
          setEditForm(null)
        }}
      />

      {/* Add Custom Form Dialog */}
      <AddFormDialog
        open={addFormOpen}
        onOpenChange={setAddFormOpen}
        onAdd={(data) => {
          addCustomForm(data)
          setAddFormOpen(false)
        }}
        existingCategories={allCategories}
      />

      {/* AI Analysis Dialog */}
      <FormsAnalysisDialog
        open={analyzeOpen}
        onOpenChange={setAnalyzeOpen}
        existingForms={orderedForms.map(f => ({
          code: f.code,
          title: f.title,
          description: f.description,
          category: f.category,
        }))}
        onAddForm={(data) => {
          addCustomForm(data)
          toast.success(`تم إضافة نموذج: ${data.title}`)
        }}
      />
      </Layout>
  )
}

interface EditFormCodeDialogProps {
  form: FormDefinition | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (formId: number, code: string, title?: string, description?: string) => void
}

function EditFormCodeDialog({ form, open, onOpenChange, onSave }: EditFormCodeDialogProps) {
  if (!form) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            تعديل بيانات النموذج
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const code = (fd.get("code") as string).trim() || "-"
          const title = (fd.get("title") as string).trim()
          const desc = (fd.get("description") as string).trim()
          onSave(form.id, code, title || undefined, desc || undefined)
        }} className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", form.bg)}>
              <form.icon className={cn("h-5 w-5", form.color)} />
            </div>
            <div>
              <p className="font-semibold text-sm">{form.title}</p>
              <p className="text-xs text-muted-foreground">{form.category}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              رمز النموذج
            </Label>
            <Input
              name="code"
              defaultValue={form.code === "-" ? "" : form.code}
              placeholder="مثال: F-01, D3, A1..."
              className="font-mono text-center text-lg tracking-wider"
              dir="ltr"
            />
            <p className="text-[10px] text-muted-foreground">اتركه فارغاً إذا لم يكن هناك ترميز رسمي</p>
          </div>

          <div className="space-y-2">
            <Label>اسم النموذج</Label>
            <Input name="title" defaultValue={form.title} placeholder="اسم النموذج" />
          </div>

          <div className="space-y-2">
            <Label>وصف النموذج</Label>
            <Textarea name="description" defaultValue={form.description} placeholder="وصف مختصر للنموذج..." rows={2} />
          </div>

          <Button type="submit" className="w-full">حفظ التعديلات</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface AddFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (data: Omit<CustomFormData, "id">) => void
  existingCategories: string[]
}

function AddFormDialog({ open, onOpenChange, onAdd, existingCategories }: AddFormDialogProps) {
  const [selectedIcon, setSelectedIcon] = useState("FileText")
  const [selectedColor, setSelectedColor] = useState(colorOptions[0])
  const [customCategory, setCustomCategory] = useState("")
  const [categoryMode, setCategoryMode] = useState<"existing" | "new">("existing")
  const [selectedCategory, setSelectedCategory] = useState(existingCategories[0] || "")
  const [aiPrompt, setAiPrompt] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<string>("")
  const formRef = useRef<HTMLFormElement>(null)

  const aiPresets = [
    "أنشئ نموذج متابعة صيانة التكييف والتبريد",
    "صمم نموذج تسجيل زوار المبنى",
    "أنشئ نموذج تقييم أداء مقاولي النظافة",
    "صمم نموذج فحص السلامة الشهري للمبنى",
  ]

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) { toast.error("أدخل وصفاً للنموذج المطلوب"); return }
    setAiLoading(true)
    setAiResult("")
    try {
      const supabase = await getSupabaseClient()
      const { data, error } = await supabase.functions.invoke("forms-ai", {
        body: { prompt: aiPrompt.trim() }
      })
      if (error) throw error

      if (data?.result) setAiResult(data.result)
      if (data?.structured) {
        const s = data.structured
        // Auto-fill form fields
        if (formRef.current) {
          const titleInput = formRef.current.querySelector<HTMLInputElement>('input[name="title"]')
          const codeInput = formRef.current.querySelector<HTMLInputElement>('input[name="code"]')
          const descInput = formRef.current.querySelector<HTMLTextAreaElement>('textarea[name="description"]')
          if (titleInput) titleInput.value = s.title || ""
          if (codeInput) codeInput.value = s.code || ""
          if (descInput) descInput.value = s.description || ""
        }
        if (s.iconName) setSelectedIcon(s.iconName)
        if (s.color) {
          const matched = colorOptions.find(c => c.value === s.color)
          if (matched) setSelectedColor(matched)
        }
        if (s.category) {
          if (existingCategories.includes(s.category)) {
            setCategoryMode("existing")
            setSelectedCategory(s.category)
          } else {
            setCategoryMode("new")
            setCustomCategory(s.category)
          }
        }
        toast.success("تم تعبئة البيانات من الذكاء الاصطناعي")
      }
    } catch (err: any) {
      console.error("AI error:", err)
      toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" />
            إضافة نموذج مخصص جديد
          </DialogTitle>
        </DialogHeader>

        {/* AI Section */}
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-warning" />
            <p className="text-sm font-semibold">إنشاء بالذكاء الاصطناعي</p>
          </div>
          <Textarea
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="صف النموذج المطلوب... مثال: نموذج متابعة صيانة المصاعد"
            rows={2}
            className="text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {aiPresets.map((p, i) => (
              <Badge
                key={i}
                variant="outline"
                className="cursor-pointer hover:bg-warning/10 text-[10px] transition-colors"
                onClick={() => setAiPrompt(p)}
              >
                {p.slice(0, 40)}...
              </Badge>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleAiGenerate}
            disabled={aiLoading}
            className="w-full gap-2 bg-warning hover:bg-warning/90 text-warning-foreground"
          >
            {aiLoading ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? "جاري التوليد..." : "توليد بالذكاء الاصطناعي"}
          </Button>
          {aiResult && (
            <div className="text-xs bg-background/60 rounded-lg p-2.5 border max-h-28 overflow-y-auto whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {aiResult}
            </div>
          )}
        </div>

        <div className="relative">
          <div className="absolute inset-x-0 top-0 h-px bg-border" />
          <p className="text-center text-[10px] text-muted-foreground bg-background px-2 relative -top-2 w-fit mx-auto">أو أدخل البيانات يدوياً</p>
        </div>

        <form ref={formRef} onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const title = (fd.get("title") as string).trim()
          const description = (fd.get("description") as string).trim()
          const code = (fd.get("code") as string).trim() || "-"
          const url = (fd.get("url") as string).trim() || "#"
          const category = categoryMode === "new" ? customCategory.trim() : selectedCategory

          if (!title) { toast.error("يرجى إدخال اسم النموذج"); return }
          if (!category) { toast.error("يرجى اختيار أو إدخال التصنيف"); return }

          onAdd({
            code,
            title,
            description,
            iconName: selectedIcon,
            url: url.startsWith("/") ? url : `/${url}`,
            color: selectedColor.value,
            bg: selectedColor.bg,
            category,
          })
        }} className="space-y-4">
          {/* Preview */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-dashed">
            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", selectedColor.bg)}>
              {(() => { const Icon = iconRegistry[selectedIcon] || FileText; return <Icon className={cn("h-6 w-6", selectedColor.value)} /> })()}
            </div>
            <p className="text-sm text-muted-foreground">معاينة الأيقونة واللون</p>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label>اسم النموذج <span className="text-destructive">*</span></Label>
            <Input name="title" placeholder="مثال: نموذج متابعة المخزون" required />
          </div>

          {/* Code */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              رمز النموذج
            </Label>
            <Input name="code" placeholder="مثال: F-16, C-01..." className="font-mono text-center" dir="ltr" />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>وصف النموذج</Label>
            <Textarea name="description" placeholder="وصف مختصر للنموذج..." rows={2} />
          </div>

          {/* URL */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Link className="h-3.5 w-3.5 text-muted-foreground" />
              رابط النموذج
            </Label>
            <Input name="url" placeholder="/facilities/custom-form" dir="ltr" className="font-mono text-sm" />
            <p className="text-[10px] text-muted-foreground">أدخل مسار الصفحة المرتبطة بالنموذج</p>
          </div>

          {/* Icon Selection */}
          <div className="space-y-2">
            <Label>اختر الأيقونة</Label>
            <div className="grid grid-cols-8 gap-1.5 p-2 rounded-lg border bg-muted/20 max-h-32 overflow-y-auto">
              {iconOptions.map(name => {
                const Icon = iconRegistry[name]
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedIcon(name)}
                    className={cn(
                      "p-2 rounded-lg transition-all flex items-center justify-center",
                      selectedIcon === name
                        ? "bg-primary/15 ring-2 ring-primary text-primary"
                        : "hover:bg-muted text-muted-foreground hover:text-foreground"
                    )}
                    title={name}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Color Selection */}
          <div className="space-y-2">
            <Label>اختر اللون</Label>
            <div className="flex items-center gap-2 flex-wrap">
              {colorOptions.map(co => (
                <button
                  key={co.value}
                  type="button"
                  onClick={() => setSelectedColor(co)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    co.bg, co.value,
                    selectedColor.value === co.value ? "ring-2 ring-offset-1 ring-primary" : "opacity-70 hover:opacity-100"
                  )}
                >
                  {co.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label>التصنيف <span className="text-destructive">*</span></Label>
            <div className="flex items-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => setCategoryMode("existing")}
                className={cn("text-xs px-3 py-1 rounded-full transition-colors", categoryMode === "existing" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
              >
                تصنيف موجود
              </button>
              <button
                type="button"
                onClick={() => setCategoryMode("new")}
                className={cn("text-xs px-3 py-1 rounded-full transition-colors", categoryMode === "new" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
              >
                تصنيف جديد
              </button>
            </div>
            {categoryMode === "existing" ? (
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="اختر التصنيف" />
                </SelectTrigger>
                <SelectContent>
                  {existingCategories.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
                placeholder="أدخل اسم التصنيف الجديد..."
              />
            )}
          </div>

          <Button type="submit" className="w-full gap-2">
            <Plus className="h-4 w-4" />
            إضافة النموذج
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface FormsAnalysisDialogProps {
  open: boolean
  onOpenChange: (o: boolean) => void
  existingForms: { code: string; title: string; description: string; category: string }[]
  onAddForm: (data: Omit<CustomFormData, "id">) => void
}

function FormsAnalysisDialog({ open, onOpenChange, existingForms, onAddForm }: FormsAnalysisDialogProps) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState("")
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set())

  const handleAnalyze = async () => {
    setLoading(true)
    setResult("")
    setSuggestions([])
    setAddedIds(new Set())
    try {
      const supabase = await getSupabaseClient()
      const { data, error } = await supabase.functions.invoke("forms-ai", {
        body: {
          type: "analyze",
          prompt: `حلل النماذج الحالية (${existingForms.length} نموذج) واقترح النماذج المفقودة بناءً على أفضل الممارسات العالمية ومعايير ISO 41001`,
          existingForms,
        }
      })
      if (error) throw error
      if (data?.result) setResult(data.result)
      if (data?.structured?.suggestions) setSuggestions(data.structured.suggestions)
    } catch (err: any) {
      console.error("AI analysis error:", err)
      toast.error("فشل في تحليل النماذج")
    } finally {
      setLoading(false)
    }
  }

  const handleAddSuggestion = (s: any, idx: number) => {
    onAddForm({
      code: s.code || "-",
      title: s.title,
      description: s.description || "",
      iconName: s.iconName || "FileText",
      url: "#",
      color: s.color || "text-primary",
      bg: s.bg || "bg-primary/10",
      category: s.category || "تشغيل",
    })
    setAddedIds(prev => new Set(prev).add(idx))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            تحليل ذكي للنماذج
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl bg-muted/30 p-3 space-y-1.5">
            <p className="text-sm text-muted-foreground">
              سيقوم الذكاء الاصطناعي بتحليل <strong className="text-foreground">{existingForms.length}</strong> نموذجاً حالياً ومقارنتها بأفضل الممارسات العالمية ومعايير ISO 41001 لاقتراح النماذج المفقودة.
            </p>
          </div>

          <Button onClick={handleAnalyze} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
            {loading ? "جاري التحليل..." : "بدء التحليل الذكي"}
          </Button>

          {result && (
            <Card className="border-primary/20">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  نتائج التحليل
                </h4>
                <div className="text-sm whitespace-pre-wrap leading-relaxed bg-background/50 rounded-lg p-3 border max-h-64 overflow-y-auto">
                  {result}
                </div>
              </CardContent>
            </Card>
          )}

          {suggestions.length > 0 && (
            <Card className="border-warning/20 bg-warning/5">
              <CardContent className="p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-warning" />
                  النماذج المقترحة ({suggestions.length})
                </h4>
                <div className="space-y-2">
                  {suggestions.map((s, i) => {
                    const Icon = iconRegistry[s.iconName] || FileText
                    const isAdded = addedIds.has(i)
                    return (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg border bg-background">
                        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", s.bg || "bg-primary/10")}>
                          <Icon className={cn("h-4.5 w-4.5", s.color || "text-primary")} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="font-semibold text-sm">{s.title}</p>
                            {s.code && s.code !== "-" && (
                              <Badge variant="outline" className="text-[9px] font-mono">{s.code}</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{s.description}</p>
                          <Badge variant="secondary" className="text-[9px] mt-1">{s.category}</Badge>
                        </div>
                        <Button
                          size="sm"
                          variant={isAdded ? "secondary" : "default"}
                          disabled={isAdded}
                          onClick={() => handleAddSuggestion(s, i)}
                          className="shrink-0 gap-1 text-xs"
                        >
                          {isAdded ? (
                            <><CheckCircle2 className="h-3.5 w-3.5" /> تمت الإضافة</>
                          ) : (
                            <><Plus className="h-3.5 w-3.5" /> إضافة</>
                          )}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
