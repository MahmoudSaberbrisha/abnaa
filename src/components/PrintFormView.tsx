import { useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/sonner"
import { Printer, Share2, Copy, Download } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface PrintFormViewProps {
  title: string
  formCode?: string
  children: React.ReactNode
  printRef?: React.RefObject<HTMLDivElement>
}

/** يولّد محتوى HTML كامل للطباعة مع تنسيق احترافي */
function buildPrintHTML(title: string, formCode: string | undefined, contentHTML: string) {
  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8"/>
<title>${formCode ? `${formCode} — ` : ""}${title}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Cairo',sans-serif;direction:rtl;color:#1e293b;padding:0;background:#fff;font-size:11.5px}
  .print-page{padding:20px 28px;max-width:210mm;margin:0 auto}
  .print-header{display:flex;align-items:center;justify-content:space-between;border-bottom:2.5px solid #5a8a32;padding-bottom:10px;margin-bottom:16px}
  .print-header h1{font-size:18px;font-weight:800;color:#5a8a32}
  .print-header .form-code{font-size:12px;font-weight:700;color:#e8772e;background:#fef3e2;padding:2px 8px;border-radius:4px;border:1px solid #e8772e40}
  .print-header .print-date{font-size:10px;color:#64748b}
  .print-header .org-name{font-size:14px;color:#5a8a32;font-weight:700}
  .print-header .org-sub{font-size:10px;color:#64748b;font-weight:600}
  .print-logo{width:48px;height:48px;object-fit:contain;margin-left:12px}
  .header-right{display:flex;align-items:center;gap:12px}
  .section{margin-bottom:14px}
  .section-title{font-size:12px;font-weight:700;color:#5a8a32;border-right:3px solid #5a8a32;padding-right:8px;margin-bottom:8px}
  table{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:11.5px}
  th{background:#f1f5f9;color:#334155;font-weight:700;padding:5px 8px;text-align:right;border:1px solid #e2e8f0}
  td{padding:4px 8px;border:1px solid #e2e8f0;text-align:right}
  tr:nth-child(even){background:#fafafa}
  .badge{display:inline-block;padding:2px 7px;border-radius:3px;font-size:10px;font-weight:700}
  .badge-green{background:#dcfce7;color:#166534}
  .badge-red{background:#fee2e2;color:#991b1b}
  .badge-yellow{background:#fef9c3;color:#854d0e}
  .badge-blue{background:#dbeafe;color:#1e40af}
  .badge-gray{background:#f1f5f9;color:#475569}
  .checklist-item{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid #f1f5f9}
  .checklist-item .num{width:18px;height:18px;border-radius:50%;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#64748b;flex-shrink:0}
  .checklist-item .check{width:14px;height:14px;border:2px solid #cbd5e1;border-radius:3px;flex-shrink:0}
  .checklist-item .check.done{background:#5a8a32;border-color:#5a8a32;position:relative}
  .checklist-item .check.done::after{content:"✓";color:#fff;position:absolute;top:-2px;left:0px;font-size:10px}
  .checklist-item .label{font-size:11.5px;flex:1}
  .checklist-item .meta{font-size:9px;color:#94a3b8}
  .approval-row{display:grid;grid-template-columns:1fr 1fr 1fr 1fr 80px;gap:6px;padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:11.5px}
  .flow-step{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:6px;font-size:10px;font-weight:600;margin-left:3px}
  .flow-step.done{background:#dcfce7;color:#166534}
  .flow-step.current{background:#dbeafe;color:#1e40af;border:2px solid #3b82f6}
  .flow-step.pending{background:#f1f5f9;color:#94a3b8}
  .flow-arrow{color:#cbd5e1;margin:0 2px}
  .info-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
  .info-item label{font-size:9.5px;color:#94a3b8;display:block;margin-bottom:1px}
  .info-item span{font-size:11.5px;font-weight:600}
  .signatures{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:20px;border-top:2px solid #e2e8f0;padding-top:12px}
  .sig-box{text-align:center;padding:12px 6px;border:1px dashed #cbd5e1;border-radius:6px}
  .sig-box .sig-label{font-size:10px;color:#64748b;font-weight:600}
  .sig-box .sig-line{margin-top:22px;border-top:1px solid #94a3b8;padding-top:3px;font-size:9px;color:#94a3b8}
  .footer{text-align:center;margin-top:16px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:9px;color:#94a3b8}
  .progress-bar{height:6px;background:#f1f5f9;border-radius:3px;overflow:hidden;margin-top:3px}
  .progress-bar .fill{height:100%;background:#5a8a32;border-radius:3px}
  @media print{
    body{padding:0}
    .print-page{padding:14px 22px}
    @page{size:A4;margin:10mm}
  }
</style>
</head>
<body>
<div class="print-page">
  <div class="print-header">
    <div class="header-right">
      <img src="/lovable-uploads/419b1936-0ebf-4c4d-bdc5-35f8dc5813d9.png" class="print-logo" alt="شعار الجمعية" onerror="this.style.display='none'" />
      <div>
        <p class="org-name">جمعية أبناء</p>
        <h1>${title}</h1>
        <p class="org-sub">نظام إدارة تشغيل المباني والمرافق</p>
      </div>
    </div>
    <div style="text-align:left">
      
      <p class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}</p>
    </div>
  </div>
  ${contentHTML}
  <div class="footer">
    تم إنشاء هذا النموذج بواسطة نظام إدارة تشغيل المباني والمرافق — جمعية أبناء — ${new Date().toLocaleDateString("ar-SA")} — سري وخاص بالمنشأة
  </div>
</div>
</body>
</html>`
}

/** أزرار الطباعة والمشاركة */
export function PrintShareButtons({ 
  title, 
  formCode, 
  getPrintContent 
}: { 
  title: string
  formCode?: string
  getPrintContent: () => string 
}) {
  const handlePrint = useCallback(() => {
    const html = buildPrintHTML(title, formCode, getPrintContent())
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [title, formCode, getPrintContent])

  const handleDownloadHTML = useCallback(() => {
    const html = buildPrintHTML(title, formCode, getPrintContent())
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${formCode || "form"}-${title.replace(/\s+/g, "-")}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تنزيل النموذج بنجاح")
  }, [title, formCode, getPrintContent])

  const handleCopyText = useCallback(() => {
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = getPrintContent()
    const text = tempDiv.textContent || tempDiv.innerText
    navigator.clipboard.writeText(`${formCode ? `[${formCode}] ` : ""}${title}\n${"=".repeat(40)}\n${text}`)
      .then(() => toast.success("تم نسخ المحتوى إلى الحافظة"))
      .catch(() => toast.error("فشل النسخ"))
  }, [title, formCode, getPrintContent])

  const handleShareWhatsApp = useCallback(() => {
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = getPrintContent()
    const text = tempDiv.textContent || tempDiv.innerText
    const msg = `📋 *${formCode ? `[${formCode}] ` : ""}${title}*\n${text.substring(0, 1000)}`
    window.open(`whatsapp://send?text=${encodeURIComponent(msg)}`, "_self")
  }, [title, formCode, getPrintContent])

  const handleShareEmail = useCallback(() => {
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = getPrintContent()
    const text = tempDiv.textContent || tempDiv.innerText
    const subject = `${formCode ? `[${formCode}] ` : ""}${title}`
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.substring(0, 2000))}`, "_blank")
  }, [title, formCode, getPrintContent])

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={handlePrint}>
        <Printer className="h-4 w-4 ml-1" /> طباعة
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 ml-1" /> مشاركة
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleDownloadHTML}>
            <Download className="h-4 w-4 ml-2" /> تنزيل كملف
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopyText}>
            <Copy className="h-4 w-4 ml-2" /> نسخ النص
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleShareWhatsApp}>
            💬 مشاركة عبر واتساب
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleShareEmail}>
            📧 إرسال بالبريد
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

// ===== مساعدات توليد HTML لأقسام النماذج =====

export function buildInfoGridHTML(items: { label: string; value: string }[]) {
  return `<div class="info-grid">${items.map(i => `<div class="info-item"><label>${i.label}</label><span>${i.value}</span></div>`).join("")}</div>`
}

export function buildChecklistHTML(items: { item: string; completed: boolean; completedBy?: string; completedAt?: string }[]) {
  const completed = items.filter(i => i.completed).length
  return `
    <div class="section">
      <h3 class="section-title">قائمة التحقق (${completed}/${items.length})</h3>
      <div class="progress-bar"><div class="fill" style="width:${items.length ? Math.round((completed / items.length) * 100) : 0}%"></div></div>
      <div style="margin-top:12px">
        ${items.map((it, i) => `
          <div class="checklist-item">
            <span class="num">${i + 1}</span>
            <span class="check ${it.completed ? "done" : ""}"></span>
            <span class="label" style="${it.completed ? "text-decoration:line-through;color:#94a3b8" : ""}">${it.item}</span>
            ${it.completedBy ? `<span class="meta">✓ ${it.completedBy}</span>` : ""}
          </div>
        `).join("")}
      </div>
    </div>`
}

export function buildApprovalsHTML(approvals: { stage: string; name?: string; role?: string; date?: string; status: string }[]) {
  return `
    <div class="section">
      <h3 class="section-title">الاعتمادات والتواقيع</h3>
      <table>
        <thead><tr><th>المرحلة</th><th>الاسم/الصفة</th><th>التوقيع</th><th>التاريخ</th><th>الحالة</th></tr></thead>
        <tbody>
          ${approvals.map(a => `
            <tr>
              <td style="font-weight:600">${a.stage}</td>
              <td>${a.name || "—"}${a.role ? `<br><span style="font-size:10px;color:#94a3b8">${a.role}</span>` : ""}</td>
              <td>${a.status === "معتمد" ? '<span class="badge badge-green">✓ موقّع</span>' : "—"}</td>
              <td>${a.date || "—"}</td>
              <td><span class="badge ${a.status === "معتمد" ? "badge-green" : a.status === "مرفوض" ? "badge-red" : "badge-gray"}">${a.status}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`
}

export function buildWorkflowHTML(steps: { label: string; status: "done" | "current" | "pending" }[]) {
  return `
    <div class="section">
      <h3 class="section-title">خريطة التدفق</h3>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:8px">
        ${steps.map((s, i) => `
          <span class="flow-step ${s.status}">${s.status === "done" ? "✓ " : s.status === "current" ? "● " : "○ "}${s.label}</span>
          ${i < steps.length - 1 ? '<span class="flow-arrow">←</span>' : ""}
        `).join("")}
      </div>
    </div>`
}

export function buildSignaturesHTML(labels: string[]) {
  return `
    <div class="signatures">
      ${labels.map(l => `<div class="sig-box"><p class="sig-label">${l}</p><p class="sig-line">التوقيع / التاريخ</p></div>`).join("")}
    </div>`
}

export function buildTableHTML(headers: string[], rows: string[][]) {
  return `
    <table>
      <thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>`
}

export { buildPrintHTML }
