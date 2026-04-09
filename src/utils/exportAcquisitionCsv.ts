import type { AcquisitionRequest } from "@/utils/assetExtendedHelpers"

export function exportAcquisitionsCsv(data: AcquisitionRequest[], filename = "acquisition-requests-export") {
  const headers = [
    "رقم الطلب", "وصف الأصل", "التصنيف", "مركز التكلفة", "الكمية",
    "التكلفة المقدرة", "الأولوية", "الحالة", "مقدم الطلب", "التاريخ",
    "أمر الشراء", "المورد", "المبرر"
  ]
  const rows = data.map(r => [
    r.id, r.assetDescription, r.category, r.costCenter, String(r.quantity),
    String(r.estimatedCost), r.priority, r.status, r.requestedBy, r.requestDate,
    r.poNumber || "", r.supplier || "", r.justification
  ])
  const BOM = "\uFEFF"
  const csv = BOM + [
    headers.join(","),
    ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
  ].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = `${filename}.csv`; a.click()
  URL.revokeObjectURL(url)
}
