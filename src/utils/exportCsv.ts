import { Asset } from "@/utils/assetHelpers"

export function exportAssetsCsv(assets: Asset[], filename = "assets-export.csv") {
  const headers = [
    "الكود", "اسم الأصل", "التصنيف", "التصنيف الفرعي", "الرقم التسلسلي", "الباركود",
    "الموقع", "القسم", "المستخدم", "تاريخ الشراء", "قيمة الشراء", "القيمة الحالية",
    "القيمة المتبقية", "العمر الإنتاجي", "الإهلاك المتراكم", "نوع الاقتناء",
    "الحالة", "الحالة الفنية", "مرحلة دورة الحياة", "الشركة المصنعة", "الموديل",
    "رقم الفاتورة", "المورد", "الكمية", "ملاحظات"
  ]

  const rows = assets.map(a => [
    a.id, a.name, a.category, a.subCategory, a.serialNumber, a.barcode,
    a.location, a.department, a.user, a.purchaseDate, a.purchaseValue, a.currentValue,
    a.salvageValue, a.usefulLife, a.accumulatedDepreciation, a.acquisitionType,
    a.status, a.condition, a.lifecycleStage, a.manufacturer, a.model,
    a.invoiceNumber, a.supplier, a.quantity || 1, a.notes
  ])

  const bom = "\uFEFF"
  const csvContent = bom + [headers.join(","), ...rows.map(r =>
    r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
  )].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
