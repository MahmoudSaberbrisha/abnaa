import { useState, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Home, Package, ShoppingCart, Warehouse, Package2, Users, Brain, List,
  Settings, ChevronDown, ChevronLeft, FileText, Barcode, Calculator, Car,
  RefreshCw, Wrench, Trash2, BarChart3, ClipboardList, Eye, ShoppingBag,
  FileCheck, PackageCheck, Building, FolderTree, ArrowUpDown, TrendingDown,
  UserCheck, Archive, Bell, PieChart, Bot, Zap, Shield, FileType, UserCog,
  AlertTriangle, CalendarDays, Handshake, Sparkles, Truck, GraduationCap,
  Monitor, MapPin, BookOpen, DollarSign, LayoutGrid, Smartphone, ArrowLeft,
  CheckCircle, Fuel, Receipt, Heart, CreditCard, Activity, Lock, Ban, Bus,
  UtensilsCrossed, ShieldCheck, Gift, ClipboardCheck, ArrowDownToLine,
} from "lucide-react"
import { NavLink, useLocation } from "react-router-dom"
import {
  Sidebar, SidebarContent, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth, type AppRole } from "@/contexts/AuthContext"

// Admin-only paths
const ADMIN_PATHS = ["/settings/users", "/settings/policies", "/facilities/workflows", "/fixed-assets/settings", "/fleet/settings"]
// Admin + Manager paths  
const MANAGER_PATHS = ["/audit-trail", "/org-structure", "/tasks-responsibilities"]

const departments = [
  {
    label: "إدارة تشغيل وصيانة المرافق",
    icon: Building,
    items: [
      { 
        title: "إدارة المرافق", url: "/facilities", icon: Building,
        subItems: [
          { title: "لوحة تحكم المرافق", url: "/facilities", icon: Building },
          { title: "سجل المرافق", url: "/facilities/register", icon: FileText },
          { title: "جدولة الصيانة", url: "/facilities/scheduling", icon: RefreshCw },
          { title: "طلبات الصيانة", url: "/facilities/requests", icon: ClipboardList },
          { title: "السلامة والصحة المهنية", url: "/facilities/safety", icon: Shield },
          { title: "النظافة والتعقيم", url: "/facilities/cleaning", icon: Sparkles },
          { title: "المقاولين والموردين", url: "/facilities/contractors", icon: UserCheck },
          { title: "ترشيد الموارد", url: "/facilities/energy", icon: Zap },
          { title: "رضا المستفيدين", url: "/facilities/satisfaction", icon: Users },
          { title: "المفاتيح والبطاقات", url: "/facilities/keys", icon: Eye },
          { title: "سجل الدخول خارج الدوام", url: "/facilities/after-hours-access", icon: Shield },
          { title: "الحوادث والإصابات (D4)", url: "/facilities/incidents", icon: AlertTriangle },
          { title: "البلاغات الأمنية (D1)", url: "/facilities/security-reports", icon: Shield },
          { title: "تدريبات الإخلاء", url: "/facilities/evacuation-drills", icon: Users },
          { title: "أنظمة المباني (MEP)", url: "/facilities/mep-systems", icon: Wrench },
          { title: "عقود إيجار المرافق", url: "/facilities/leases", icon: FileText },
          { title: "تقارير المرافق", url: "/facilities/reports", icon: BarChart3 }
        ]
      },
      { 
        title: "الصيانة والتشغيل", url: "/maintenance", icon: Wrench,
        subItems: [
          { title: "الصيانة الوقائية", url: "/maintenance/preventive", icon: Shield },
          { title: "الصيانة التصحيحية", url: "/maintenance/corrective", icon: AlertTriangle },
          { title: "الصيانة التنبؤية", url: "/maintenance/predictive", icon: Bot },
          { title: "أوامر العمل", url: "/maintenance/work-orders", icon: FileCheck },
          { title: "صيانة الطوارئ", url: "/maintenance/emergency", icon: AlertTriangle },
          { title: "تقارير الصيانة", url: "/maintenance/reports", icon: BarChart3 }
        ]
      },
    ]
  },
  {
    label: "الأصول والإمداد",
    icon: Package,
    items: [
      { 
        title: "إدارة الأصول الثابتة", url: "/fixed-assets", icon: Package,
        subItems: [
          { title: "لوحة التحكم", url: "/fixed-assets", icon: Monitor },
          { title: "سجل الأصول", url: "/fixed-assets/register", icon: FileText },
          { title: "الاقتناء والشراء", url: "/fixed-assets/acquisition", icon: ShoppingBag },
          { title: "الاستلام والتسجيل", url: "/fixed-assets/receiving", icon: PackageCheck },
          { title: "ترميز وتتبع الأصول", url: "/fixed-assets/tracking", icon: Barcode },
          { title: "المحاسبة والإهلاكات", url: "/fixed-assets/accounting", icon: Calculator, isSettingsGroup: true,
            settingsItems: [
              { title: "جدول الإهلاك", url: "/fixed-assets/accounting/depreciation-table", icon: Calculator },
              { title: "الجدولة السنوية", url: "/fixed-assets/accounting/schedule", icon: CalendarDays },
              { title: "القيود المحاسبية", url: "/fixed-assets/accounting/journal", icon: BookOpen },
              { title: "القيمة الدفترية", url: "/fixed-assets/accounting/book-value", icon: DollarSign },
              { title: "اختبار الاضمحلال", url: "/fixed-assets/accounting/impairment", icon: AlertTriangle },
              { title: "طرق الإهلاك", url: "/fixed-assets/accounting/methods", icon: BarChart3 },
              { title: "تقارير مجمّعة", url: "/fixed-assets/accounting/consolidated", icon: BarChart3 },
              { title: "إعادة التقييم (IAS 16)", url: "/fixed-assets/accounting/revaluation", icon: TrendingDown },
            ]
          },
          { title: "سجل التدقيق", url: "/fixed-assets/audit-trail", icon: Shield },
          { title: "دورة حياة الأصل", url: "/fixed-assets/lifecycle", icon: RefreshCw },
          { title: "الجرد والتحقق", url: "/fixed-assets/inventory", icon: ClipboardList },
          { title: "الحركات والتغييرات", url: "/fixed-assets/movements", icon: ArrowUpDown },
          { title: "العقود والضمان", url: "/fixed-assets/warranties", icon: Shield },
          { title: "إدارة الصيانة", url: "/fixed-assets/maintenance", icon: Wrench },
          { title: "استبعاد الأصول", url: "/fixed-assets/disposal", icon: Trash2 },
          { title: "تأمين الأصول", url: "/fixed-assets/insurance", icon: Shield },
          { title: "أصول المانحين والأوقاف", url: "/fixed-assets/donor-assets", icon: Heart },
          { title: "الميزانية الرأسمالية", url: "/fixed-assets/capex-budget", icon: DollarSign },
          { title: "تقارير الأصول", url: "/fixed-assets/reports", icon: BarChart3 },
          { title: "الإحصائيات والتحليل", url: "/fixed-assets/analytics", icon: PieChart },
          { title: "الإعدادات", url: "/fixed-assets/settings", icon: Settings, isSettingsGroup: true,
            settingsItems: [
              { title: "إعدادات الموردين", url: "/fixed-assets/settings/vendors", icon: Truck },
              { title: "إعدادات الفروع", url: "/fixed-assets/settings/branches", icon: Building },
              { title: "أماكن الأصول", url: "/fixed-assets/settings/locations", icon: MapPin },
              { title: "تصنيفات الأصول", url: "/fixed-assets/settings/classifications", icon: FolderTree },
              { title: "السياسات والموافقات", url: "/fixed-assets/settings/policies", icon: BookOpen },
              { title: "قوالب الطباعة", url: "/fixed-assets/settings/templates", icon: FileText },
            ]
          },
        ]
      },
      { 
        title: "إدارة المشتريات", url: "/procurement", icon: ShoppingCart,
        subItems: [
          { title: "لوحة تحكم المشتريات", url: "/procurement/dashboard", icon: ShoppingCart },
          { title: "طلبات الاحتياجات", url: "/procurement/requisitions", icon: ClipboardList },
          { title: "مراجعة واعتماد الطلبات", url: "/procurement/approvals", icon: Eye },
          { title: "أوامر الشراء", url: "/procurement/orders", icon: ShoppingBag },
          { title: "عقود الموردين", url: "/procurement/contracts", icon: FileCheck },
          { title: "استلام المواد", url: "/procurement/receiving", icon: PackageCheck },
          { title: "تقارير المشتريات", url: "/procurement/reports", icon: BarChart3 },
          { title: "مرتجعات الموردين", url: "/procurement/returns", icon: ArrowLeft },
          { title: "سلسلة الإمداد", url: "/procurement?tab=supply-chain", icon: Package }
        ]
      },
      { 
        title: "إدارة المخزون", url: "/inventory", icon: Warehouse,
        subItems: [
          { title: "لوحة تحكم المخزون", url: "/inventory/dashboard", icon: LayoutGrid },
          { title: "إدارة المستودعات", url: "/inventory/warehouses", icon: Building },
          { title: "تعريف الأصناف", url: "/inventory/items", icon: FolderTree },
          { title: "الاستلام", url: "/inventory/receiving", icon: PackageCheck },
          { title: "الصرف والتحويلات", url: "/inventory/dispensing", icon: ArrowUpDown },
          { title: "الجرد والتسويات", url: "/inventory/stocktaking", icon: TrendingDown },
          { title: "تقارير المخزون", url: "/inventory/reports", icon: BarChart3 }
        ]
      },
      { 
        title: "إدارة المستهلكات", url: "/consumables", icon: Package2,
        subItems: [
          { title: "لوحة التحكم", url: "/consumables/dashboard", icon: LayoutGrid },
          { title: "تعريف المستهلكات", url: "/consumables/definition", icon: FileType },
          { title: "طلبات الصرف", url: "/consumables/requests", icon: ClipboardList },
          { title: "مستويات إعادة الطلب", url: "/consumables/reorder", icon: Bell },
          { title: "تتبع الاستهلاك", url: "/consumables/tracking", icon: Eye },
          { title: "تقارير الاستهلاك", url: "/consumables/reports", icon: PieChart }
        ]
      },
      { 
        title: "إدارة العُهد", url: "/custody", icon: Users,
        subItems: [
          { title: "لوحة التحكم", url: "/custody/dashboard", icon: LayoutGrid },
          { title: "تعريف العهد", url: "/custody/definition", icon: FileType },
          { title: "تسليم العهد", url: "/custody/handover", icon: UserCheck },
          { title: "إرجاع العهد", url: "/custody/return", icon: Archive },
          { title: "سجل العهد الفردي", url: "/custody/individual", icon: FileText },
          { title: "جرد العهد اليدوي", url: "/custody/manual-inventory", icon: ClipboardList },
          { title: "التنبيهات", url: "/custody/alerts", icon: Bell },
          { title: "تقارير العهد", url: "/custody/reports", icon: BarChart3 }
        ]
      },
    ]
  },
  {
    label: "الخدمات اللوجستية",
    icon: Handshake,
    items: [
      {
        title: "طلبات الخدمات", url: "/services/requests", icon: ClipboardList,
        subItems: [
          { title: "لوحة التحكم", url: "/services/requests", icon: LayoutGrid },
          { title: "طلب خدمة", url: "/services/requests/service", icon: Wrench },
          { title: "طلب تأمين مواد", url: "/services/requests/materials", icon: Package },
          { title: "مراسلات", url: "/services/requests/correspondence", icon: FileText },
        ]
      },
      { 
        title: "الضيافة وقاعات الاجتماعات", url: "/services/hospitality", icon: Users,
        subItems: [
          { title: "لوحة التحكم", url: "/services/hospitality", icon: LayoutGrid },
          { title: "طلبات الضيافة", url: "/services/hospitality-requests", icon: Heart },
          { title: "حجز القاعات", url: "/services/room-bookings", icon: Building },
        ]
      },
      { 
        title: "إدارة الزوار والعلاقات", url: "/visitors", icon: Users,
        subItems: [
          { title: "لوحة التحكم", url: "/visitors/dashboard", icon: LayoutGrid },
          { title: "سجل وتسجيل الزوار", url: "/visitors/register", icon: UserCheck },
          { title: "جدولة الجولات", url: "/visitors/schedule", icon: CalendarDays },
          { title: "متابعة وتنفيذ الزيارات", url: "/visitors/tracking", icon: Eye },
          { title: "تقييم الزوار", url: "/visitors/evaluation", icon: BarChart3 },
          { title: "التقارير والتحليلات", url: "/visitors/reports", icon: PieChart },
        ]
      },
      { 
        title: "إدارة الفعاليات", url: "/events", icon: CalendarDays,
        subItems: [
          { title: "لوحة تحكم الفعاليات", url: "/events", icon: PieChart },
          { title: "طلبات الفعاليات", url: "/events/requests", icon: ClipboardList },
          { title: "التخطيط والاعتماد", url: "/events/planning", icon: FileText },
          { title: "التجهيز الميداني", url: "/events/operations", icon: Wrench },
          { title: "مشتريات الفعاليات", url: "/events/procurement", icon: ShoppingBag },
          { title: "التقييم والإقفال", url: "/events/evaluation", icon: BarChart3 }
        ]
      },
      { 
        title: "فواتير الخدمات", url: "/services/bills", icon: Receipt,
        subItems: [
          { title: "لوحة التحكم", url: "/services/bills", icon: LayoutGrid },
          { title: "قائمة الاشتراكات", url: "/services/bills/subscriptions", icon: CreditCard },
          { title: "الفواتير الصادرة", url: "/services/bills/list", icon: FileText },
          { title: "طلبات السداد", url: "/services/bills/payments", icon: DollarSign },
          { title: "تقارير الفواتير", url: "/services/bills/paid", icon: CheckCircle },
        ]
      },
      { 
        title: "إدارة النقل والمركبات", url: "/fleet", icon: Truck,
        subItems: [
          { title: "لوحة التحكم", url: "/fleet", icon: LayoutGrid },
          { title: "بيانات السيارات", url: "/fleet/vehicles", icon: Car },
          { title: "بيانات السائقين", url: "/fleet/drivers", icon: Users },
          { title: "طلبات النقل", url: "/fleet/transport-requests", icon: ArrowUpDown },
          { title: "سجل حركة السيارات", url: "/fleet/movements", icon: MapPin },
          { title: "إدارة الوقود", url: "/fleet/fuel", icon: Fuel, subItems: [
            { title: "لوحة التحكم", url: "/fleet/fuel", icon: LayoutGrid },
            { title: "شرائح الوقود", url: "/fleet/fuel/cards", icon: CreditCard },
            { title: "تسجيل تعبئة", url: "/fleet/fuel/fillings", icon: Fuel },
            { title: "شحن الشرائح", url: "/fleet/fuel/recharges", icon: RefreshCw },
            { title: "متابعة الاستهلاك", url: "/fleet/fuel/consumption", icon: Activity },
            { title: "تحليل الكفاءة", url: "/fleet/fuel/analysis", icon: BarChart3 },
            { title: "التقارير", url: "/fleet/fuel/reports", icon: FileText },
          ]},
          
          { title: "إدارة الصيانة", url: "/fleet/maintenance", icon: Wrench, subItems: [
            { title: "لوحة التحكم", url: "/fleet/maintenance", icon: LayoutGrid },
            { title: "بلاغ صيانة", url: "/fleet/maintenance-request", icon: ClipboardList },
            { title: "فحص المركبات", url: "/fleet/maintenance/inspection", icon: Activity },
            { title: "أوامر العمل", url: "/fleet/maintenance/work-orders", icon: Wrench },
            { title: "متابعة التنفيذ", url: "/fleet/maintenance-followup", icon: Eye },
            { title: "إغلاق أوامر العمل", url: "/fleet/maintenance/closure", icon: Lock },
            { title: "سجل الصيانة والأداء", url: "/fleet/maintenance/history", icon: Activity },
            { title: "قطع الغيار", url: "/fleet/spare-parts", icon: Package },
            { title: "الصيانة الدورية", url: "/fleet/periodic-maintenance", icon: RefreshCw },
            { title: "التقارير", url: "/fleet/maintenance/reports", icon: BarChart3 },
          ]},
          { title: "إدارة الحوادث", url: "/fleet/accidents", icon: AlertTriangle },
          { title: "المخالفات المرورية", url: "/fleet/violations", icon: Ban },
          { title: "التأمين والتراخيص", url: "/fleet/insurance-licensing", icon: Shield },
          { title: "الإعدادات والتعريفات", url: "/fleet/settings", icon: Settings },
        ]
      },
    ]
  },
  {
    label: "تشغيل الأكاديميات",
    icon: GraduationCap,
    items: [
      {
        title: "إدارة النقل", url: "/academies/transport/routes", icon: Truck,
        subItems: [
          { title: "سجل المسارات", url: "/academies/transport/routes", icon: MapPin },
          { title: "ربط الطلاب بالحافلات", url: "/academies/transport/students", icon: UserCheck },
          { title: "الرحلات اليومية", url: "/academies/transport/daily-trips", icon: Truck },
          { title: "تحضير الطلاب", url: "/academies/transport/attendance", icon: ClipboardList },
          { title: "المراجعة", url: "/academies/transport/review", icon: CheckCircle },
          { title: "الفواتير والمطالبات", url: "/academies/transport/invoices", icon: Receipt },
          { title: "البلاغات والاستثناءات", url: "/academies/transport/tickets", icon: AlertTriangle },
          { title: "التقارير والمؤشرات", url: "/academies/transport/reports", icon: BarChart3 },
        ]
      },
      {
        title: "إدارة الوجبات والتغذية", url: "/academies/meals/needs", icon: UtensilsCrossed,
        subItems: [
          { title: "طلبات الاحتياج", url: "/academies/meals/needs", icon: ClipboardList },
          { title: "استلام الوجبات", url: "/academies/meals/deliveries", icon: UtensilsCrossed },
          { title: "فحص الجودة", url: "/academies/meals/quality", icon: ShieldCheck },
          { title: "صرف الوجبات", url: "/academies/meals/dispensing", icon: Package },
          { title: "الفواتير والمطالبات", url: "/academies/meals/invoices", icon: Receipt },
          { title: "البلاغات والاستثناءات", url: "/academies/meals/tickets", icon: AlertTriangle },
          { title: "التقارير والمؤشرات", url: "/academies/meals/reports", icon: BarChart3 },
        ]
      },
      {
        title: "إدارة الجوائز والهدايا", url: "/academies/prizes/inventory", icon: Gift,
        subItems: [
          { title: "إدارة المخزون", url: "/academies/prizes/inventory", icon: Package },
          { title: "الاستلام", url: "/academies/prizes/receiving", icon: ArrowDownToLine },
          { title: "الصرف", url: "/academies/prizes/dispensing", icon: Gift },
          { title: "الجرد", url: "/academies/prizes/audit", icon: ClipboardCheck },
          { title: "التقارير", url: "/academies/prizes/reports", icon: BarChart3 },
        ]
      },
    ]
  },
  {
    label: "إدارة التقنية والدعم الفني",
    icon: Monitor,
    items: [
      { 
        title: "تذاكر الدعم الفني", url: "/it/tickets", icon: Monitor,
        subItems: [
          { title: "لوحة تحكم الدعم", url: "/it/dashboard", icon: Monitor },
          { title: "طلبات التذاكر", url: "/it/tickets/open", icon: AlertTriangle },
          { title: "تقارير الدعم", url: "/it/tickets/reports", icon: BarChart3 },
        ]
      },
      { 
        title: "التجهيزات التقنية", url: "/it/equipment", icon: Package,
        subItems: [
          { title: "سجل الأجهزة", url: "/it/equipment", icon: Package },
          { title: "طلبات التجهيز", url: "/it/equipment/requests", icon: ClipboardList },
          { title: "صرف وتسليم العهد", url: "/it/equipment/custody", icon: Shield },
          { title: "خطة الصيانة الوقائية", url: "/it/equipment/maintenance/plans", icon: Shield },
          { title: "عمليات الصيانة", url: "/it/equipment/maintenance/operations", icon: Wrench },
          { title: "الجرد التقني", url: "/it/equipment/inventory", icon: ClipboardList },
        ]
      },
      { 
        title: "المشاريع التقنية", url: "/it/projects", icon: LayoutGrid,
        subItems: [
          { title: "المشاريع الجارية", url: "/it/projects", icon: LayoutGrid },
          { title: "المراجعة الفنية", url: "/it/projects/tech-review", icon: ClipboardList },
          { title: "اعتماد المشاريع", url: "/it/projects/approval", icon: Shield },
          { title: "استشارة الشركات", url: "/it/projects/consulting", icon: Building },
          { title: "المواصفات الفنية", url: "/it/projects/specs", icon: FileText },
          { title: "طلبات عروض الأسعار", url: "/it/projects/rfq", icon: ClipboardList },
          { title: "تحليل العروض", url: "/it/projects/proposal-analysis", icon: BarChart3 },
          { title: "التعميد", url: "/it/projects/award", icon: Shield },
          { title: "محاضر التسليم والاستلام", url: "/it/projects/handover", icon: Shield },
          { title: "متابعة التنفيذ", url: "/it/projects/followup", icon: Activity },
          { title: "طلبات التطوير", url: "/it/projects/dev-requests", icon: FileText },
          { title: "تقارير المشاريع", url: "/it/projects/reports", icon: BarChart3 },
        ]
      },
      { 
        title: "إدارة المعرفة", url: "/it/knowledge-base", icon: FileText,
      },
      { 
        title: "إدارة التغيير", url: "/it/change-management", icon: Activity,
      },
    ]
  },
]

const utilityDepartments = [
  {
    label: "الشؤون الإدارية",
    icon: ClipboardList,
    items: [
      { 
        title: "محاضر الاجتماعات", url: "/meetings", icon: ClipboardList,
        subItems: [
          { title: "جميع المحاضر", url: "/meetings", icon: ClipboardList },
        ]
      },
    ]
  },
  {
    label: "الذكاء الاصطناعي والتحليلات",
    icon: Brain,
    items: [
      { 
        title: "التحليلات الذكية", url: "/ai-analytics", icon: Brain,
        subItems: [
          { title: "التنبؤ بالاحتياجات", url: "/ai-analytics/predictions", icon: Bot },
          { title: "الصيانة التنبؤية", url: "/ai-analytics/predictive", icon: Zap },
          { title: "إعادة الطلب التلقائي", url: "/ai-analytics/auto-reorder", icon: RefreshCw },
          { title: "لوحات التحكم الذكية", url: "/ai-analytics/dashboards", icon: PieChart },
          { title: "المساعد الذكي", url: "/ai-analytics/assistant", icon: Bot }
        ]
      },
    ]
  },
  {
    label: "الإعدادات والنظام",
    icon: Settings,
    items: [
      { 
        title: "الإعدادات والسياسات", url: "/settings", icon: Settings,
        subItems: [
          { title: "الهيكل التنظيمي", url: "/org-structure", icon: Building },
          { title: "المهام والمسؤوليات", url: "/tasks-responsibilities", icon: ClipboardList },
          { title: "اللوائح والسياسات", url: "/settings/policies", icon: FileCheck },
          { title: "تعريفات الحقول", url: "/settings/definitions", icon: List },
          { title: "النماذج الإدارية", url: "/facilities/forms", icon: ClipboardList },
          { title: "مسارات تدفق النماذج", url: "/facilities/workflows", icon: ArrowUpDown },
          { title: "سجل التدقيق", url: "/audit-trail", icon: Eye },
          { title: "إدارة الوثائق", url: "/settings/documents", icon: FileText },
          { title: "إدارة المستخدمين", url: "/settings/users", icon: UserCog },
          { title: "التنبيهات والإشعارات", url: "/settings/notifications", icon: Bell },
          { title: "التكامل", url: "/settings/integration", icon: Zap }
        ]
      },
    ]
  },
]

export function AssetSidebar() {
  const [expandedItem, setExpandedItem] = useState<string | null>(null)
  const [expandedDept, setExpandedDept] = useState<string | null>(null)
  const { toggleSidebar, state: sidebarState, isMobile } = useSidebar()
  const location = useLocation()
  const currentPath = location.pathname
  const { roles, isAdmin, isManager } = useAuth()

  // Filter sidebar items based on user roles
  const canAccess = (url: string) => {
    if (isAdmin) return true
    if (ADMIN_PATHS.some(p => url.startsWith(p))) return false
    if (isManager) return true
    if (MANAGER_PATHS.some(p => url.startsWith(p))) return false
    return true
  }

  const filteredDepartments = useMemo(() => {
    return departments.map(dept => ({
      ...dept,
      items: dept.items.map(item => ({
        ...item,
        subItems: item.subItems?.filter(sub => canAccess(sub.url))
      })).filter(item => {
        if (item.subItems && item.subItems.length === 0) return false
        return canAccess(item.url)
      })
    })).filter(dept => dept.items.length > 0)
  }, [roles])

  const normalizePath = (path: string) => {
    const normalized = path.replace(/\/+$/, "")
    return normalized || "/"
  }

  const isActive = (path: string) => {
    const current = normalizePath(currentPath)
    const target = normalizePath(path)

    if (target === "/") return current === "/"
    return current === target || current.startsWith(`${target}/`)
  }

  const isExpanded = (item: { title: string }) => expandedItem === item.title

  const toggleExpanded = (title: string, currentlyExpanded: boolean) => {
    setExpandedItem(currentlyExpanded ? null : title)
  }

  useEffect(() => {
    for (const dept of departments) {
      for (const item of dept.items) {
        const hasActiveChild = item.subItems?.some(sub => isActive(sub.url))
        if (hasActiveChild) {
          setExpandedItem(item.title)
          setExpandedDept(dept.label)
          return
        }
      }
    }
    for (const dept of utilityDepartments) {
      for (const item of dept.items) {
        const hasActiveChild = item.subItems?.some(sub => isActive(sub.url))
        if (hasActiveChild) {
          setExpandedItem(item.title)
          setExpandedDept(dept.label)
          return
        }
      }
    }
  }, [currentPath])

  const toggleDept = (label: string) => {
    setExpandedDept(prev => prev === label ? null : label)
  }
  const isDeptExpanded = (label: string) => expandedDept === label

  /* ========== Nested Settings ========== */
  const NestedSettingsGroup = ({ sub, index, isActive: checkActive }: { sub: any; index: number; isActive: (path: string) => boolean }) => {
    const [settingsOpen, setSettingsOpen] = useState(() => 
      sub.settingsItems?.some((s: any) => checkActive(s.url)) || false
    )
    const hasActiveChild = sub.settingsItems?.some((s: any) => checkActive(s.url))

    return (
      <motion.div
        key={sub.url}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.04, duration: 0.2 }}
      >
        <button
          onClick={() => setSettingsOpen(!settingsOpen)}
          className={cn(
            "w-full flex flex-row-reverse items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-extrabold transition-all duration-150",
            hasActiveChild
              ? "bg-[#A9D86E] text-white font-black"
              : "text-white hover:bg-[#A9D86E]/70 hover:text-white"
          )}
        >
          <div className="flex flex-row-reverse items-center gap-2 min-w-0">
            <sub.icon className="h-3.5 w-3.5 flex-shrink-0 text-white" />
            <span className="truncate text-right">{sub.title}</span>
          </div>
          <ChevronDown className={cn("h-4 w-4 flex-shrink-0 transition-transform duration-200 text-white", (settingsOpen || hasActiveChild) ? "rotate-180" : "")} />
        </button>
        <AnimatePresence initial={false}>
          {(settingsOpen || hasActiveChild) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-0.5 pr-3 mr-2 mt-1 border-r border-sidebar-border/50">
                {sub.settingsItems.map((s: any, si: number) => (
                  <motion.div key={s.url} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: si * 0.03 }}>
                    <NavLink
                      to={s.url}
                      className={({ isActive: navActive }) => cn(
                        "flex flex-row-reverse items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all duration-150",
                        (navActive || checkActive(s.url))
                          ? "bg-[#A9D86E] text-white font-extrabold"
                          : "text-white hover:bg-[#A9D86E]/60 hover:text-white"
                      )}
                    >
                      <s.icon className="h-3 w-3 flex-shrink-0 text-white" />
                      <span className="truncate text-right">{s.title}</span>
                    </NavLink>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )
  }

  /* ========== Nested SubItems Group (e.g. Fuel Management) ========== */
  const NestedSubItemsGroup = ({ sub, index, isActive: checkActive }: { sub: any; index: number; isActive: (path: string) => boolean }) => {
    const hasActiveChild = sub.subItems?.some((s: any) => checkActive(s.url))
    const [nestedOpen, setNestedOpen] = useState(() => hasActiveChild || false)

    useEffect(() => {
      if (hasActiveChild) setNestedOpen(true)
    }, [hasActiveChild])

    return (
      <motion.div
        key={sub.url}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.04, duration: 0.2 }}
      >
        <button
          onClick={() => setNestedOpen(!nestedOpen)}
          className={cn(
            "w-full flex flex-row-reverse items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-[11.5px] font-bold transition-all duration-150",
            hasActiveChild
              ? "bg-[#A9D86E] text-white font-extrabold"
              : "text-white hover:bg-[#A9D86E]/60 hover:text-white"
          )}
        >
          <div className="flex flex-row-reverse items-center gap-1.5 min-w-0">
            <sub.icon className="h-3 w-3 flex-shrink-0 opacity-70" />
            <span className="truncate text-right">{sub.title}</span>
          </div>
          <ChevronDown className={cn("h-3 w-3 flex-shrink-0 transition-transform duration-200 text-white/60", (nestedOpen || hasActiveChild) ? "rotate-180 text-white" : "")} />
        </button>
        <AnimatePresence initial={false}>
          {(nestedOpen || hasActiveChild) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-0.5 pr-2 mr-1.5 mt-0.5 border-r border-white/10">
                {sub.subItems.map((s: any, si: number) => (
                  <motion.div key={s.url} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: si * 0.03 }}>
                    <NavLink
                      to={s.url}
                      className={({ isActive: navActive }) => cn(
                        "flex flex-row-reverse items-center gap-1.5 px-2 py-1 rounded-md text-[10.5px] transition-all duration-150",
                        (navActive || checkActive(s.url))
                          ? "bg-[#A9D86E] text-white font-extrabold"
                          : "text-white hover:bg-[#A9D86E]/50 hover:text-white font-bold"
                      )}
                    >
                      <s.icon className="h-2.5 w-2.5 flex-shrink-0 opacity-60" />
                      <span className="truncate text-right">{s.title}</span>
                    </NavLink>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )
  }

  /* ========== Level 2: Menu Item (الأوسط) ========== */
  const renderMenuItem = (item: typeof departments[0]['items'][0]) => {
    const active = isActive(item.url)
    const expanded = isExpanded(item)

    const hasSubItems = item.subItems && item.subItems.length > 0

    // If no subItems, render as a direct NavLink
    if (!hasSubItems) {
      return (
        <div key={item.title}>
          <NavLink
            to={item.url}
            className={({ isActive: navActive }) => cn(
              "w-full flex flex-row-reverse items-center gap-2 px-3 py-2 rounded-lg text-[12.5px] font-extrabold transition-all duration-150",
              (navActive || active)
                ? "bg-[#A9D86E] text-white" 
                : "text-white hover:bg-[#A9D86E]/70 hover:text-white"
            )}
          >
            <item.icon className={cn("h-3.5 w-3.5 flex-shrink-0", active ? "text-secondary" : "text-white")} />
            <span className="truncate text-right">{item.title}</span>
          </NavLink>
        </div>
      )
    }

    return (
      <div key={item.title}>
        <button
          onClick={() => toggleExpanded(item.title, expanded)}
          className={cn(
            "w-full flex flex-row-reverse items-center justify-between gap-2 px-3 py-2 rounded-lg text-[12.5px] font-extrabold transition-all duration-150",
            active 
              ? "bg-[#A9D86E] text-white" 
              : "text-white hover:bg-[#A9D86E]/70 hover:text-white"
          )}
        >
          <div className="flex flex-row-reverse items-center gap-2 min-w-0">
            <item.icon className={cn("h-3.5 w-3.5 flex-shrink-0", active ? "text-secondary" : "text-white")} />
            <span className="truncate text-right">{item.title}</span>
          </div>
          <ChevronDown className={cn(
            "h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200",
            expanded ? "rotate-180 text-secondary" : "text-white/50"
          )} />
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              {/* ===== Level 3: Sub Items (الأصغر) ===== */}
              <div className="mt-0.5 space-y-px pe-3 me-1.5 border-e border-white/10">
                {item.subItems.map((sub: any, index: number) => (
                  sub.isSettingsGroup ? (
                    <NestedSettingsGroup key={sub.url} sub={sub} index={index} isActive={isActive} />
                  ) : sub.subItems ? (
                    <NestedSubItemsGroup key={sub.url} sub={sub} index={index} isActive={isActive} />
                  ) : (
                  <motion.div
                    key={sub.url}
                    initial={{ opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02, duration: 0.12 }}
                  >
                    <NavLink
                      to={sub.url}
                      className={({ isActive: navActive }) => cn(
                        "flex flex-row-reverse items-center gap-1.5 px-2 py-1.5 rounded-md text-[11.5px] transition-all duration-150",
                        (navActive || isActive(sub.url))
                          ? "bg-[#A9D86E] text-white font-extrabold"
                          : "text-white hover:bg-[#A9D86E]/60 hover:text-white font-bold"
                      )}
                    >
                       <sub.icon className="h-3 w-3 flex-shrink-0 opacity-70" />
                      <span className="truncate text-right">{sub.title}</span>
                    </NavLink>
                  </motion.div>
                  )
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  return (
    <>
    <Sidebar
      className="border-l-0 h-screen"
      collapsible="offcanvas"
      side="right"
      dir="rtl"
    >
      {/* Header */}
      <SidebarHeader className="p-0 shrink-0">
        <div className="px-4 py-4 border-b border-sidebar-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-card flex items-center justify-center overflow-hidden shadow-sm flex-shrink-0">
              <img 
                src="/lovable-uploads/419b1936-0ebf-4c4d-bdc5-35f8dc5813d9.png" 
                alt="شعار أبناء" 
                className="w-8 h-8 object-contain" 
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-white leading-tight truncate">
                إدارة المباني والأصول والخدمات
              </h2>
              <p className="text-[10px] text-white/90 font-semibold mt-0.5 truncate">
                جمعية أبناء الخيرية
              </p>
            </div>
          </div>
        </div>
      </SidebarHeader>

      {/* Dashboard Button */}
      <div className="px-3 pt-3 pb-1">
        <NavLink
          to="/"
          className={cn(
            "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-black transition-all duration-200",
            isActive("/")
              ? "bg-secondary text-white shadow-sm"
              : "text-white/80 hover:bg-secondary/80 hover:text-white"
          )}
        >
          <div className={cn(
            "w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0",
            isActive("/")
              ? "bg-white/20"
              : "bg-white/10"
          )}>
            <LayoutGrid className="h-4 w-4" />
          </div>
          <span className="text-right flex-1">لوحة التحكم</span>
        </NavLink>
      </div>

      {/* Scrollable Content */}
      <SidebarContent className="px-2 py-1 relative overflow-x-hidden">
        <ScrollArea className="h-full [&>div>div[style]]:!block">
          <div className="space-y-1">
            {filteredDepartments.map((dept) => {
              const isDeptActive = dept.items.some(item => isActive(item.url) || item.subItems?.some((sub: any) => isActive(sub.url) || sub.subItems?.some((s: any) => isActive(s.url))))
              return (
              <div key={dept.label}>
                {/* ===== Level 1: Department (الأكبر) ===== */}
                <button
                  onClick={() => toggleDept(dept.label)}
                  className={cn(
                    "w-full flex flex-row-reverse items-center justify-between gap-2.5 px-3 py-3 rounded-lg text-[14px] font-extrabold tracking-wide transition-all duration-150",
                    isDeptActive
                      ? "bg-secondary text-white"
                      : "text-white hover:bg-secondary/80 hover:text-white"
                  )}
                >
                  <div className="flex flex-row-reverse items-center gap-2.5 min-w-0">
                    <div className={cn(
                      "w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0",
                      isDeptActive ? "bg-white/20" : "bg-white/10"
                    )}>
                      <dept.icon className="h-4 w-4 flex-shrink-0 text-white" />
                    </div>
                    <span className="truncate text-right">{dept.label}</span>
                  </div>
                  <ChevronDown className={cn(
                    "h-4 w-4 flex-shrink-0 transition-transform duration-200 text-white",
                    isDeptExpanded(dept.label) ? "rotate-180" : "opacity-60"
                  )} />
                </button>
                <AnimatePresence initial={false}>
                  {isDeptExpanded(dept.label) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-0.5 py-0.5 pe-3 me-1 border-e border-white/15">
                        {dept.items.map(renderMenuItem)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              )
            })}

            {/* Separator */}
            <div className="px-3 py-2">
              <div className="h-px bg-secondary/30" />
            </div>

            {utilityDepartments.map((dept) => {
              const isDeptActive = dept.items.some(item => isActive(item.url) || item.subItems?.some(sub => isActive(sub.url)))
              return (
              <div key={dept.label}>
                <button
                  onClick={() => toggleDept(dept.label)}
                  className={cn(
                    "w-full flex flex-row-reverse items-center justify-between gap-2.5 px-3 py-3 rounded-lg text-[14px] font-extrabold tracking-wide transition-all duration-150",
                    isDeptActive
                      ? "bg-secondary text-white"
                      : "text-white hover:bg-secondary/80 hover:text-white"
                  )}
                >
                  <div className="flex flex-row-reverse items-center gap-2.5 min-w-0">
                    <div className={cn(
                      "w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0",
                      isDeptActive ? "bg-white/20" : "bg-white/10"
                    )}>
                      <dept.icon className="h-4 w-4 flex-shrink-0 text-white" />
                    </div>
                    <span className="truncate text-right">{dept.label}</span>
                  </div>
                  <ChevronDown className={cn(
                    "h-4 w-4 flex-shrink-0 transition-transform duration-200 text-white",
                    isDeptExpanded(dept.label) ? "rotate-180" : "opacity-60"
                  )} />
                </button>
                <AnimatePresence initial={false}>
                  {isDeptExpanded(dept.label) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-0.5 py-0.5 pe-3 me-1 border-e border-white/15">
                        {dept.items.map(renderMenuItem)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              )
            })}

            {/* Field Inventory App */}
            <div className="px-2 pt-2 pb-1">
              <a
                href="/field-inventory"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-2.5 px-3 py-3 rounded-xl bg-[hsl(82,35%,30%)] hover:bg-[hsl(82,35%,25%)] transition-all duration-200 shadow-sm"
              >
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center flex-shrink-0">
                  <Smartphone className="h-4.5 w-4.5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-extrabold text-white">حصر وتسجيل العُهد</p>
                  <p className="text-[10px] text-white font-medium">تطبيق جوال للحصر الميداني</p>
                </div>
                <ArrowLeft className="h-3.5 w-3.5 text-white/40 group-hover:text-secondary transition-colors flex-shrink-0" />
              </a>
            </div>
          </div>
        </ScrollArea>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-2.5 border-t border-sidebar-border/30">
        <p className="text-[9px] text-white/80 text-center font-medium">
          © {new Date().getFullYear()} جمعية أبناء الخيرية
        </p>
      </SidebarFooter>
    </Sidebar>

    {/* Collapse Toggle - outside sidebar to avoid clipping */}
    {!isMobile && sidebarState === "expanded" && (
      <button
        onClick={toggleSidebar}
        className="fixed top-1/2 -translate-y-1/2 z-50 w-6 h-12 bg-secondary text-secondary-foreground rounded-l-lg flex items-center justify-center shadow-lg hover:bg-secondary/90 transition-all"
        style={{ right: '18rem' }}
        title="طي القائمة"
        aria-label="طي القائمة"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
    )}
    </>
  )
}
