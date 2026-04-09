import { useEffect, useMemo, useRef, useState } from "react"
import type { ChangeEvent } from "react"
import type { LucideIcon } from "lucide-react"
import {
  Building,
  CheckCircle2,
  ChevronLeft,
  CircleOff,
  Copy,
  Download,
  Edit,
  Filter,
  GraduationCap,
  Layers,
  List,
  Monitor,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Tag,
  Trash2,
  Truck,
  Upload,
  Users,
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { cn } from "@/lib/utils"

interface FieldOption {
  id: string
  value: string
  label_ar: string
  label_en?: string
  is_active: boolean
  sort_order: number
}

interface FieldDefinition {
  id: string
  module: string
  field_key: string
  field_label: string
  description?: string
  icon: LucideIcon
  options: FieldOption[]
  is_system: boolean
  is_active: boolean
}

interface ModuleSeed {
  module: string
  icon: LucideIcon
  fields: Array<{
    field_key: string
    field_label: string
    description?: string
    options: Array<{ label_ar: string; label_en?: string }>
  }>
}

const moduleSeeds: ModuleSeed[] = [
  {
    module: "الأصول والإمداد",
    icon: Package,
    fields: [
      {
        field_key: "asset_category",
        field_label: "تصنيفات الأصول",
        description: "الفئات الرئيسية لتصنيف الأصول الثابتة",
        options: [
          { label_ar: "أثاث" },
          { label_ar: "أجهزة إلكترونية" },
          { label_ar: "مركبات" },
          { label_ar: "معدات مكتبية" },
          { label_ar: "أنظمة تقنية" },
          { label_ar: "مباني ومنشآت" },
          { label_ar: "تجهيزات أمنية" },
        ],
      },
      {
        field_key: "asset_condition",
        field_label: "حالة الأصل",
        description: "تصنيف الحالة الفيزيائية للأصل",
        options: [
          { label_ar: "ممتاز", label_en: "Excellent" },
          { label_ar: "جيد", label_en: "Good" },
          { label_ar: "مقبول", label_en: "Fair" },
          { label_ar: "يحتاج صيانة", label_en: "Needs Maintenance" },
          { label_ar: "تالف", label_en: "Damaged" },
        ],
      },
      {
        field_key: "asset_status",
        field_label: "حالة تشغيل الأصل",
        options: [
          { label_ar: "نشط" },
          { label_ar: "مخزّن" },
          { label_ar: "قيد الصيانة" },
          { label_ar: "مُعار" },
          { label_ar: "مستبعد" },
        ],
      },
      {
        field_key: "depreciation_method",
        field_label: "طريقة الإهلاك",
        options: [
          { label_ar: "القسط الثابت" },
          { label_ar: "القسط المتناقص" },
          { label_ar: "وحدات الإنتاج" },
        ],
      },
      {
        field_key: "disposal_type",
        field_label: "نوع الاستبعاد",
        options: [
          { label_ar: "بيع" },
          { label_ar: "تبرع" },
          { label_ar: "إتلاف" },
          { label_ar: "إعادة تدوير" },
          { label_ar: "نقل داخلي" },
        ],
      },
    ],
  },
  {
    module: "إدارة المرافق والصيانة",
    icon: Building,
    fields: [
      {
        field_key: "ticket_priority",
        field_label: "أولوية التذاكر",
        options: [
          { label_ar: "طارئ" },
          { label_ar: "عاجل" },
          { label_ar: "عادي" },
          { label_ar: "منخفض" },
        ],
      },
      {
        field_key: "maintenance_type",
        field_label: "نوع الصيانة",
        options: [
          { label_ar: "وقائية" },
          { label_ar: "تصحيحية" },
          { label_ar: "طارئة" },
          { label_ar: "تحسينية" },
        ],
      },
      {
        field_key: "facility_type",
        field_label: "نوع المنشأة",
        options: [
          { label_ar: "مبنى إداري" },
          { label_ar: "مستودع" },
          { label_ar: "أكاديمية" },
          { label_ar: "مسجد" },
          { label_ar: "مرفق رياضي" },
        ],
      },
      {
        field_key: "cleaning_shift",
        field_label: "فترات النظافة",
        options: [
          { label_ar: "صباحي" },
          { label_ar: "مسائي" },
          { label_ar: "ليلي" },
        ],
      },
    ],
  },
  {
    module: "العهد والمستهلكات",
    icon: Users,
    fields: [
      {
        field_key: "custody_category",
        field_label: "تصنيفات العهد",
        options: [
          { label_ar: "عهدة نقدية" },
          { label_ar: "عهدة عينية" },
          { label_ar: "أجهزة" },
          { label_ar: "مفاتيح وبطاقات" },
          { label_ar: "مركبات" },
        ],
      },
      {
        field_key: "consumable_category",
        field_label: "تصنيفات المستهلكات",
        options: [
          { label_ar: "قرطاسية" },
          { label_ar: "مواد تنظيف" },
          { label_ar: "مواد كهربائية" },
          { label_ar: "مواد سباكة" },
          { label_ar: "أحبار وطابعات" },
        ],
      },
      {
        field_key: "custody_condition",
        field_label: "حالة العهدة عند التسليم",
        options: [
          { label_ar: "جديد" },
          { label_ar: "جيد" },
          { label_ar: "مستعمل" },
          { label_ar: "يحتاج صيانة" },
        ],
      },
    ],
  },
  {
    module: "المشتريات والعقود",
    icon: ShoppingCart,
    fields: [
      {
        field_key: "purchase_type",
        field_label: "نوع الشراء",
        options: [
          { label_ar: "شراء مباشر" },
          { label_ar: "منافسة" },
          { label_ar: "أمر شراء" },
          { label_ar: "عقد إطاري" },
        ],
      },
      {
        field_key: "payment_method",
        field_label: "طريقة الدفع",
        options: [
          { label_ar: "تحويل بنكي" },
          { label_ar: "شيك" },
          { label_ar: "نقدي" },
          { label_ar: "بطاقة ائتمان" },
        ],
      },
      {
        field_key: "contract_type",
        field_label: "نوع العقد",
        options: [
          { label_ar: "توريد" },
          { label_ar: "خدمات" },
          { label_ar: "صيانة" },
          { label_ar: "استشارات" },
          { label_ar: "تشغيل" },
        ],
      },
    ],
  },
  {
    module: "الخدمات اللوجستية",
    icon: Truck,
    fields: [
      {
        field_key: "event_type",
        field_label: "نوع الفعالية",
        options: [
          { label_ar: "اجتماع" },
          { label_ar: "ورشة عمل" },
          { label_ar: "حفل" },
          { label_ar: "مؤتمر" },
          { label_ar: "تدريب" },
        ],
      },
      {
        field_key: "room_type",
        field_label: "نوع القاعة",
        options: [
          { label_ar: "قاعة اجتماعات" },
          { label_ar: "قاعة تدريب" },
          { label_ar: "قاعة مؤتمرات" },
          { label_ar: "مكتب مشترك" },
        ],
      },
      {
        field_key: "hospitality_items",
        field_label: "أصناف الضيافة",
        options: [
          { label_ar: "قهوة عربية" },
          { label_ar: "شاي" },
          { label_ar: "مياه" },
          { label_ar: "عصائر" },
          { label_ar: "وجبات خفيفة" },
          { label_ar: "بوفيه كامل" },
        ],
      },
      {
        field_key: "visitor_purpose",
        field_label: "غرض الزيارة",
        options: [
          { label_ar: "اجتماع عمل" },
          { label_ar: "صيانة" },
          { label_ar: "توصيل" },
          { label_ar: "زيارة رسمية" },
          { label_ar: "تفتيش" },
        ],
      },
    ],
  },
  {
    module: "تشغيل الأكاديميات",
    icon: GraduationCap,
    fields: [
      {
        field_key: "academy_name",
        field_label: "أسماء الأكاديميات",
        options: [
          { label_ar: "أكاديمية الرياض" },
          { label_ar: "أكاديمية جدة" },
          { label_ar: "أكاديمية الدمام" },
        ],
      },
      {
        field_key: "meal_type",
        field_label: "أنواع الوجبات",
        options: [
          { label_ar: "فطور" },
          { label_ar: "غداء" },
          { label_ar: "وجبة خفيفة" },
        ],
      },
      {
        field_key: "student_classification",
        field_label: "تصنيف الطلاب",
        options: [
          { label_ar: "داخلي" },
          { label_ar: "خارجي" },
          { label_ar: "نقل" },
        ],
      },
      {
        field_key: "prize_category",
        field_label: "تصنيفات الجوائز",
        options: [
          { label_ar: "جوائز تميز" },
          { label_ar: "هدايا تشجيعية" },
          { label_ar: "مكافآت" },
          { label_ar: "شهادات" },
        ],
      },
    ],
  },
  {
    module: "إدارة التقنية والدعم الفني",
    icon: Monitor,
    fields: [
      {
        field_key: "it_ticket_category",
        field_label: "تصنيفات تذاكر الدعم",
        options: [
          { label_ar: "أجهزة" },
          { label_ar: "شبكات" },
          { label_ar: "برمجيات" },
          { label_ar: "أمن معلومات" },
          { label_ar: "بريد إلكتروني" },
          { label_ar: "طابعات" },
        ],
      },
      {
        field_key: "equipment_type",
        field_label: "أنواع الأجهزة التقنية",
        options: [
          { label_ar: "حاسب محمول" },
          { label_ar: "حاسب مكتبي" },
          { label_ar: "طابعة" },
          { label_ar: "شاشة عرض" },
          { label_ar: "خادم" },
          { label_ar: "جهاز شبكات" },
        ],
      },
      {
        field_key: "project_status",
        field_label: "حالات المشاريع التقنية",
        options: [
          { label_ar: "مقترح" },
          { label_ar: "قيد الدراسة" },
          { label_ar: "معتمد" },
          { label_ar: "قيد التنفيذ" },
          { label_ar: "مكتمل" },
          { label_ar: "متوقف" },
        ],
      },
    ],
  },
  {
    module: "إدارة الأسطول",
    icon: Truck,
    fields: [
      {
        field_key: "vehicle_type",
        field_label: "أنواع المركبات",
        options: [
          { label_ar: "سيدان" },
          { label_ar: "دفع رباعي" },
          { label_ar: "فان" },
          { label_ar: "باص" },
          { label_ar: "شاحنة" },
        ],
      },
      {
        field_key: "fuel_type",
        field_label: "أنواع الوقود",
        options: [
          { label_ar: "بنزين 91" },
          { label_ar: "بنزين 95" },
          { label_ar: "ديزل" },
          { label_ar: "كهربائي" },
        ],
      },
    ],
  },
  {
    module: "المخزون والمستودعات",
    icon: Layers,
    fields: [
      {
        field_key: "warehouse_zone",
        field_label: "مناطق التخزين",
        options: [
          { label_ar: "منطقة أ" },
          { label_ar: "منطقة ب" },
          { label_ar: "منطقة ج" },
          { label_ar: "منطقة خارجية" },
        ],
      },
      {
        field_key: "inventory_unit",
        field_label: "وحدات القياس",
        options: [
          { label_ar: "قطعة" },
          { label_ar: "علبة" },
          { label_ar: "كرتون" },
          { label_ar: "لتر" },
          { label_ar: "كيلو" },
          { label_ar: "متر" },
          { label_ar: "رزمة" },
        ],
      },
    ],
  },
]

const createDefinitions = (): FieldDefinition[] => {
  let fieldIndex = 1

  return moduleSeeds.flatMap((moduleSeed) =>
    moduleSeed.fields.map((field) => ({
      id: `DEF-${String(fieldIndex++).padStart(3, "0")}`,
      module: moduleSeed.module,
      field_key: field.field_key,
      field_label: field.field_label,
      description: field.description,
      icon: moduleSeed.icon,
      options: field.options.map((option, optionIndex) => ({
        id: `${field.field_key}-${optionIndex + 1}`,
        value: option.label_ar,
        label_ar: option.label_ar,
        label_en: option.label_en,
        is_active: true,
        sort_order: optionIndex + 1,
      })),
      is_system: true,
      is_active: true,
    }))
  )
}

const downloadFile = (fileName: string, content: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

const parseImportedOptions = (content: string, isJson: boolean) => {
  if (isJson) {
    const parsed = JSON.parse(content)
    if (!Array.isArray(parsed)) return []

    return parsed
      .map((item) => {
        if (typeof item === "string") {
          return { label_ar: item.trim(), label_en: "" }
        }

        if (item && typeof item === "object") {
          const label = String(item.label_ar ?? item.label ?? item.value ?? "").trim()
          const labelEn = String(item.label_en ?? "").trim()
          return { label_ar: label, label_en: labelEn }
        }

        return { label_ar: "", label_en: "" }
      })
      .filter((item) => item.label_ar)
  }

  const rows = content
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter(Boolean)

  if (!rows.length) return []

  const hasComma = rows.some((row) => row.includes(","))
  const bodyRows = rows[0].includes("القيمة") || rows[0].includes("label") ? rows.slice(1) : rows

  return bodyRows
    .map((row) => {
      if (!hasComma) return { label_ar: row, label_en: "" }
      const [label_ar, label_en] = row.split(",")
      return { label_ar: (label_ar ?? "").trim(), label_en: (label_en ?? "").trim() }
    })
    .filter((item) => item.label_ar)
}

export default function FieldDefinitions() {
  const [definitions, setDefinitions] = useState<FieldDefinition[]>(createDefinitions())
  const [selectedModule, setSelectedModule] = useState("الكل")
  const [fieldSearchTerm, setFieldSearchTerm] = useState("")
  const [optionSearchTerm, setOptionSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<"الكل" | "مفعّل" | "معطّل">("الكل")
  const [selectedDefinitionId, setSelectedDefinitionId] = useState<string>(createDefinitions()[0]?.id ?? "")
  const [showOptionDialog, setShowOptionDialog] = useState(false)
  const [editingOption, setEditingOption] = useState<{ definitionId: string; optionId: string } | null>(null)
  const [optionForm, setOptionForm] = useState({ label_ar: "", label_en: "" })
  const importInputRef = useRef<HTMLInputElement | null>(null)

  const filteredDefinitions = useMemo(() => {
    return definitions.filter((definition) => {
      const matchesModule = selectedModule === "الكل" || definition.module === selectedModule
      const matchesFieldSearch =
        !fieldSearchTerm ||
        definition.field_label.includes(fieldSearchTerm) ||
        definition.module.includes(fieldSearchTerm) ||
        definition.options.some((option) => option.label_ar.includes(fieldSearchTerm))

      return matchesModule && matchesFieldSearch
    })
  }, [definitions, fieldSearchTerm, selectedModule])

  useEffect(() => {
    if (!filteredDefinitions.length) {
      setSelectedDefinitionId("")
      return
    }

    if (!filteredDefinitions.some((definition) => definition.id === selectedDefinitionId)) {
      setSelectedDefinitionId(filteredDefinitions[0].id)
    }
  }, [filteredDefinitions, selectedDefinitionId])

  const selectedDefinition = useMemo(
    () => definitions.find((definition) => definition.id === selectedDefinitionId) ?? null,
    [definitions, selectedDefinitionId]
  )

  const displayedOptions = useMemo(() => {
    if (!selectedDefinition) return []

    return selectedDefinition.options.filter((option) => {
      const matchesSearch =
        !optionSearchTerm ||
        option.label_ar.includes(optionSearchTerm) ||
        (option.label_en ?? "").toLowerCase().includes(optionSearchTerm.toLowerCase())

      const matchesStatus =
        statusFilter === "الكل" ||
        (statusFilter === "مفعّل" && option.is_active) ||
        (statusFilter === "معطّل" && !option.is_active)

      return matchesSearch && matchesStatus
    })
  }, [optionSearchTerm, selectedDefinition, statusFilter])

  const totalFields = definitions.length
  const totalOptions = definitions.reduce((sum, definition) => sum + definition.options.length, 0)
  const activeOptions = definitions.reduce(
    (sum, definition) => sum + definition.options.filter((option) => option.is_active).length,
    0
  )
  const inactiveOptions = totalOptions - activeOptions

  const selectedModuleCount = selectedDefinition?.options.length ?? 0
  const selectedActiveCount = selectedDefinition?.options.filter((option) => option.is_active).length ?? 0
  const selectedInactiveCount = selectedModuleCount - selectedActiveCount

  const openAddDialog = () => {
    if (!selectedDefinition) {
      toast.error("اختر تعريفاً أولاً")
      return
    }

    setEditingOption(null)
    setOptionForm({ label_ar: "", label_en: "" })
    setShowOptionDialog(true)
  }

  const openEditDialog = (optionId: string) => {
    if (!selectedDefinition) return

    const option = selectedDefinition.options.find((item) => item.id === optionId)
    if (!option) return

    setEditingOption({ definitionId: selectedDefinition.id, optionId })
    setOptionForm({ label_ar: option.label_ar, label_en: option.label_en ?? "" })
    setShowOptionDialog(true)
  }

  const handleSaveOption = () => {
    if (!selectedDefinition) return
    if (!optionForm.label_ar.trim()) {
      toast.error("أدخل اسم القيمة")
      return
    }

    setDefinitions((currentDefinitions) =>
      currentDefinitions.map((definition) => {
        if (definition.id !== selectedDefinition.id) return definition

        if (editingOption) {
          return {
            ...definition,
            options: definition.options.map((option) =>
              option.id === editingOption.optionId
                ? {
                    ...option,
                    value: optionForm.label_ar.trim(),
                    label_ar: optionForm.label_ar.trim(),
                    label_en: optionForm.label_en.trim(),
                  }
                : option
            ),
          }
        }

        const nextOrder = definition.options.length + 1
        return {
          ...definition,
          options: [
            ...definition.options,
            {
              id: `${definition.field_key}-${Date.now()}`,
              value: optionForm.label_ar.trim(),
              label_ar: optionForm.label_ar.trim(),
              label_en: optionForm.label_en.trim(),
              is_active: true,
              sort_order: nextOrder,
            },
          ],
        }
      })
    )

    toast.success(editingOption ? "تم تحديث القيمة" : "تمت إضافة القيمة")
    setShowOptionDialog(false)
  }

  const handleDeleteOption = (optionId: string) => {
    if (!selectedDefinition) return

    setDefinitions((currentDefinitions) =>
      currentDefinitions.map((definition) => {
        if (definition.id !== selectedDefinition.id) return definition

        return {
          ...definition,
          options: definition.options
            .filter((option) => option.id !== optionId)
            .map((option, index) => ({ ...option, sort_order: index + 1 })),
        }
      })
    )

    toast.success("تم حذف القيمة")
  }

  const handleToggleOption = (optionId: string) => {
    if (!selectedDefinition) return

    setDefinitions((currentDefinitions) =>
      currentDefinitions.map((definition) => {
        if (definition.id !== selectedDefinition.id) return definition

        return {
          ...definition,
          options: definition.options.map((option) =>
            option.id === optionId ? { ...option, is_active: !option.is_active } : option
          ),
        }
      })
    )
  }

  const handleExportCurrentDefinition = () => {
    if (!selectedDefinition) {
      toast.error("لا يوجد تعريف محدد للتصدير")
      return
    }

    const rows = selectedDefinition.options.map(
      (option, index) =>
        `${index + 1},${option.label_ar},${option.label_en ?? ""},${option.is_active ? "مفعّل" : "معطّل"},${option.sort_order}`
    )

    const content = ["الرقم,القيمة العربية,القيمة الإنجليزية,الحالة,الترتيب", ...rows].join("\n")
    downloadFile(`تعريف-${selectedDefinition.field_label}.csv`, `\uFEFF${content}`, "text/csv;charset=utf-8")
    toast.success("تم تصدير التعريف")
  }

  const handleCopyCurrentDefinition = async () => {
    if (!selectedDefinition) {
      toast.error("لا يوجد تعريف محدد للنسخ")
      return
    }

    const content = selectedDefinition.options
      .map((option, index) => `${index + 1}. ${option.label_ar}${option.label_en ? ` — ${option.label_en}` : ""}`)
      .join("\n")

    await navigator.clipboard.writeText(content)
    toast.success("تم نسخ قائمة القيم")
  }

  const handleImportClick = () => {
    if (!selectedDefinition) {
      toast.error("اختر تعريفاً أولاً")
      return
    }

    importInputRef.current?.click()
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file || !selectedDefinition) return

    try {
      const content = await file.text()
      const importedOptions = parseImportedOptions(content, file.name.endsWith(".json"))

      if (!importedOptions.length) {
        toast.error("لم يتم العثور على قيم صالحة للاستيراد")
        return
      }

      setDefinitions((currentDefinitions) =>
        currentDefinitions.map((definition) => {
          if (definition.id !== selectedDefinition.id) return definition

          const existingLabels = new Set(definition.options.map((option) => option.label_ar))
          const newOptions = importedOptions
            .filter((option) => !existingLabels.has(option.label_ar))
            .map((option, index) => ({
              id: `${definition.field_key}-import-${Date.now()}-${index}`,
              value: option.label_ar,
              label_ar: option.label_ar,
              label_en: option.label_en,
              is_active: true,
              sort_order: definition.options.length + index + 1,
            }))

          return {
            ...definition,
            options: [...definition.options, ...newOptions],
          }
        })
      )

      toast.success("تم استيراد القيم بنجاح")
    } catch {
      toast.error("تعذر قراءة الملف المستورد")
    }
  }

  return (
    <Layout title="تعريفات الحقول" subtitle="إدارة القيم المنسدلة والخيارات القابلة للتحديد وفق نمط موحد">
      <div className="space-y-5" dir="rtl">
        <div className="grid gap-2">
          <div className="grid grid-cols-[1fr_auto] items-center gap-3">
            <div>
              <div className="mb-1 flex items-center justify-end gap-2 text-xs text-muted-foreground">
                <span>تعريفات الحقول</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </div>
              <h1 className="text-3xl font-bold text-foreground">تعريفات الحقول والقيم المنسدلة</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                إدارة جميع القيم المستخدمة في القوائم المنسدلة عبر أقسام المنصة بنفس النمط المرجعي الموحد.
              </p>
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <List className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard title="الأقسام" value={moduleSeeds.length} icon={Building} variant="primary" />
          <StatCard title="الحقول المعرّفة" value={totalFields} icon={List} variant="emerald" />
          <StatCard title="إجمالي الخيارات" value={totalOptions} icon={Tag} variant="amber" />
          <StatCard title="الخيارات النشطة" value={activeOptions} icon={CheckCircle2} variant="violet" />
        </div>

        <div className="flex flex-col gap-4 xl:flex-row">
          <aside className="shrink-0 xl:w-[320px]">
            <Card className="border-border/60 xl:sticky xl:top-4">
              <CardHeader className="border-b border-border/50 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg font-bold">التعريفات العامة</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">إدارة أكثر من {totalFields} تعريف</p>
                  </div>
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <List className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={fieldSearchTerm}
                      onChange={(event) => setFieldSearchTerm(event.target.value)}
                      placeholder="بحث في التعريفات..."
                      className="pr-9"
                    />
                  </div>
                  <Select value={selectedModule} onValueChange={setSelectedModule}>
                    <SelectTrigger>
                      <SelectValue placeholder="جميع الأقسام" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="الكل">جميع الأقسام</SelectItem>
                      {moduleSeeds.map((moduleSeed) => (
                        <SelectItem key={moduleSeed.module} value={moduleSeed.module}>
                          {moduleSeed.module}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[540px]">
                  <div className="space-y-2 p-3">
                    {filteredDefinitions.map((definition, index) => {
                      const DefinitionIcon = definition.icon
                      const isSelected = definition.id === selectedDefinitionId

                      return (
                        <button
                          key={definition.id}
                          type="button"
                          onClick={() => setSelectedDefinitionId(definition.id)}
                          className={cn(
                            "w-full rounded-2xl border px-3 py-3 text-right transition-all",
                            isSelected
                              ? "border-primary/30 bg-primary/10 shadow-sm"
                              : "border-border/60 bg-card hover:bg-muted/40"
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                "grid h-10 w-10 place-items-center rounded-xl border",
                                isSelected ? "border-primary/20 bg-primary/10 text-primary" : "border-border bg-muted/40 text-muted-foreground"
                              )}>
                                <DefinitionIcon className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="text-sm font-bold text-foreground">{definition.field_label}</div>
                                <div className="mt-1 text-xs text-muted-foreground">{definition.module}</div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge className="bg-primary text-primary-foreground hover:bg-primary">
                                {definition.options.length}
                              </Badge>
                              <span className="text-xs text-muted-foreground">{index + 1}</span>
                            </div>
                          </div>
                        </button>
                      )
                    })}

                    {!filteredDefinitions.length && (
                      <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                        لا توجد تعريفات مطابقة.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </aside>

          <main className="min-w-0 flex-1">
            <Card className="border-border/60">
              <CardContent className="space-y-4 p-4">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-foreground">{selectedDefinition?.field_label ?? "لا يوجد تعريف محدد"}</h2>
                      {selectedDefinition && <Badge variant="secondary">{selectedDefinition.module}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {selectedDefinition?.description ?? "إدارة القيم المتاحة لهذا الحقل مع دعم البحث والتفعيل والتعطيل والاستيراد والتصدير."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={openAddDialog} className="gap-2">
                      <Plus className="h-4 w-4" />
                      إضافة
                    </Button>
                    <Button variant="outline" onClick={handleExportCurrentDefinition} className="gap-2">
                      <Download className="h-4 w-4" />
                      تصدير
                    </Button>
                    <Button variant="outline" onClick={handleImportClick} className="gap-2">
                      <Upload className="h-4 w-4" />
                      استيراد
                    </Button>
                    <Button variant="outline" onClick={handleCopyCurrentDefinition} className="gap-2">
                      <Copy className="h-4 w-4" />
                      نسخ
                    </Button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".csv,.txt,.json"
                      className="hidden"
                      onChange={handleImportFile}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-border/60 bg-muted/20 p-3">
                  <div className="flex flex-wrap items-center justify-end gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span>إجمالي</span>
                      <span className="font-bold text-foreground">{selectedModuleCount}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span>مفعّل</span>
                      <span className="font-bold text-foreground">{selectedActiveCount}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span>معطّل</span>
                      <span className="font-bold text-foreground">{selectedInactiveCount}</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={optionSearchTerm}
                      onChange={(event) => setOptionSearchTerm(event.target.value)}
                      placeholder="بحث بالاسم..."
                      className="pr-9"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-background p-1">
                    <span className="px-2 text-xs font-medium text-muted-foreground">
                      <Filter className="inline h-3.5 w-3.5" />
                    </span>
                    {(["الكل", "مفعّل", "معطّل"] as const).map((status) => (
                      <Button
                        key={status}
                        type="button"
                        variant={statusFilter === status ? "default" : "ghost"}
                        size="sm"
                        className="h-8 rounded-lg px-3 text-xs"
                        onClick={() => setStatusFilter(status)}
                      >
                        {status}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border/60">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-primary hover:bg-primary">
                        <TableHead className="w-16 text-right font-bold text-primary-foreground">#</TableHead>
                        <TableHead className="text-right font-bold text-primary-foreground">الاسم</TableHead>
                        <TableHead className="text-right font-bold text-primary-foreground">الحالة</TableHead>
                        <TableHead className="text-right font-bold text-primary-foreground">الترتيب</TableHead>
                        <TableHead className="text-right font-bold text-primary-foreground">الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedOptions.map((option, index) => (
                        <TableRow key={option.id} className="bg-background">
                          <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-semibold text-foreground">{option.label_ar}</div>
                              {option.label_en && <div className="text-xs text-muted-foreground">{option.label_en}</div>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                option.is_active
                                  ? "border-primary/20 bg-primary/10 text-primary"
                                  : "border-border bg-muted text-muted-foreground"
                              )}
                            >
                              {option.is_active ? "مفعّل" : "معطّل"}
                            </Badge>
                          </TableCell>
                          <TableCell>{option.sort_order}</TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(option.id)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleToggleOption(option.id)}>
                                {option.is_active ? <CircleOff className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteOption(option.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {!displayedOptions.length && (
                    <div className="grid min-h-[360px] place-items-center bg-background p-8 text-center">
                      <div className="space-y-3">
                        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-muted text-muted-foreground">
                          <Search className="h-7 w-7" />
                        </div>
                        <div className="text-lg font-semibold text-foreground">لا توجد بيانات مطابقة</div>
                        <div className="text-sm text-muted-foreground">جرّب تغيير البحث أو حالة العرض أو اختر تعريفاً آخر.</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </main>
        </div>
      </div>

      <Dialog open={showOptionDialog} onOpenChange={setShowOptionDialog}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingOption ? "تعديل قيمة" : "إضافة قيمة جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl border border-border/60 p-4">
              <div className="mb-3 text-sm font-semibold text-foreground">بيانات القيمة</div>
              <div className="space-y-3">
                <div>
                  <Label className="mb-2 block text-sm font-semibold text-foreground">الاسم العربي *</Label>
                  <Input
                    value={optionForm.label_ar}
                    onChange={(event) => setOptionForm((current) => ({ ...current, label_ar: event.target.value }))}
                    placeholder="مثال: نشط"
                  />
                </div>
                <div>
                  <Label className="mb-2 block text-sm font-semibold text-foreground">الاسم الإنجليزي</Label>
                  <Input
                    value={optionForm.label_en}
                    onChange={(event) => setOptionForm((current) => ({ ...current, label_en: event.target.value }))}
                    placeholder="يُستخدم عند الحاجة فقط"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setShowOptionDialog(false)}>إلغاء</Button>
              <Button onClick={handleSaveOption}>{editingOption ? "حفظ التعديلات" : "إضافة"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  )
}
