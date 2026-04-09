import type { Ticket, WorkOrder } from "@/utils/facilitiesHelpers"

function downloadCsv(headers: string[], rows: string[][], filename: string) {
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

export function exportTicketsCsv(data: Ticket[], filename = "tickets-export") {
  const headers = ["رقم البلاغ", "العنوان", "المصدر", "الأولوية", "الحالة", "المرفق", "الموقع", "التصنيف", "المُبلِّغ", "تاريخ البلاغ", "الأثر", "أمر العمل المرتبط"]
  const rows = data.map(t => [
    t.id, t.title, t.source, t.priority, t.status, t.facility, t.location,
    t.category, t.reportedBy, t.reportedAt, t.impact, t.relatedWO || ""
  ])
  downloadCsv(headers, rows, filename)
}

export function exportWorkOrdersCsv(data: WorkOrder[], filename = "work-orders-export") {
  const headers = ["رقم الأمر", "العنوان", "النوع", "التصنيف", "الأولوية", "الحالة", "المرفق", "الموقع", "المُسنَد إليه", "التكلفة المقدرة", "التكلفة الفعلية", "SLA الاستجابة", "SLA الحل", "تاريخ الإنشاء"]
  const rows = data.map(w => [
    w.id, w.title, w.type, w.category, w.priority, w.status, w.facility, w.location,
    w.assignedTo, String(w.estimatedCost), String(w.actualCost || 0),
    String(w.slaResponseTime), String(w.slaResolutionTime), w.createdAt
  ])
  downloadCsv(headers, rows, filename)
}
