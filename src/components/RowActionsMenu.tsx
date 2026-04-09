import { useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreVertical, Eye, Pencil, Trash2, Paperclip, Printer, Share2, FileDown, Copy, Download } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { buildPrintHTML } from "@/components/PrintFormView"

export interface RowActionsMenuProps {
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
  onAttachments?: () => void
  onPrint?: () => void
  printConfig?: {
    title: string
    formCode?: string
    getContentHTML: () => string
  }
  extraActions?: { label: string; icon?: React.ReactNode; onClick: () => void; destructive?: boolean }[]
  hide?: ("view" | "edit" | "delete" | "attachments" | "print" | "share" | "pdf")[]
}

export function RowActionsMenu({
  onView,
  onEdit,
  onDelete,
  onAttachments,
  onPrint,
  printConfig,
  extraActions,
  hide = [],
}: RowActionsMenuProps) {
  const isHidden = (key: string) => hide.includes(key as any)

  const handlePrint = useCallback(() => {
    if (onPrint) { onPrint(); return }
    if (!printConfig) return
    const html = buildPrintHTML(printConfig.title, printConfig.formCode, printConfig.getContentHTML())
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [onPrint, printConfig])

  const handleDownloadHTML = useCallback(() => {
    if (!printConfig) return
    const html = buildPrintHTML(printConfig.title, printConfig.formCode, printConfig.getContentHTML())
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${printConfig.formCode || "form"}-${printConfig.title.replace(/\s+/g, "-")}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تنزيل النموذج بنجاح")
  }, [printConfig])

  const handleExportPDF = useCallback(async () => {
    if (!printConfig) return
    const html = buildPrintHTML(printConfig.title, printConfig.formCode, printConfig.getContentHTML())
    try {
      const html2pdf = (await import("html2pdf.js")).default
      const container = document.createElement("div")
      container.innerHTML = html
      const bodyContent = container.querySelector(".print-page") || container
      document.body.appendChild(bodyContent as Node)
      await html2pdf().set({
        margin: [10, 10, 10, 10],
        filename: `${printConfig.formCode || "form"}-${printConfig.title.replace(/\s+/g, "-")}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      }).from(bodyContent).save()
      document.body.removeChild(bodyContent as Node)
      toast.success("تم تصدير PDF بنجاح")
    } catch {
      toast.error("فشل تصدير PDF")
    }
  }, [printConfig])

  const handleShareWhatsApp = useCallback(() => {
    if (!printConfig) return
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = printConfig.getContentHTML()
    const text = tempDiv.textContent || tempDiv.innerText
    const msg = `📋 *${printConfig.formCode ? `[${printConfig.formCode}] ` : ""}${printConfig.title}*\n${text.substring(0, 1000)}`
    window.open(`whatsapp://send?text=${encodeURIComponent(msg)}`, "_self")
  }, [printConfig])

  const handleShareEmail = useCallback(() => {
    if (!printConfig) return
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = printConfig.getContentHTML()
    const text = tempDiv.textContent || tempDiv.innerText
    const subject = `${printConfig.formCode ? `[${printConfig.formCode}] ` : ""}${printConfig.title}`
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.substring(0, 2000))}`, "_blank")
  }, [printConfig])

  const handleCopyText = useCallback(() => {
    if (!printConfig) return
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = printConfig.getContentHTML()
    const text = tempDiv.textContent || tempDiv.innerText
    navigator.clipboard.writeText(`${printConfig.formCode ? `[${printConfig.formCode}] ` : ""}${printConfig.title}\n${"=".repeat(40)}\n${text}`)
      .then(() => toast.success("تم نسخ المحتوى"))
      .catch(() => toast.error("فشل النسخ"))
  }, [printConfig])

  const hasPrintFeatures = !!printConfig || !!onPrint
  const hasSecondaryActions = hasPrintFeatures || (extraActions && extraActions.length > 0)

  return (
    <div className="grid grid-flow-col auto-cols-auto gap-1 items-center" dir="rtl" onClick={e => e.stopPropagation()}>
      {/* Primary inline action icons */}
      {!isHidden("view") && onView && (
        <button className="action-icon view" title="معاينة" onClick={onView}>
          <Eye className="h-3.5 w-3.5" />
        </button>
      )}
      {!isHidden("edit") && onEdit && (
        <button className="action-icon edit" title="تعديل" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {!isHidden("attachments") && onAttachments && (
        <button className="action-icon start" title="المرفقات" onClick={onAttachments}>
          <Paperclip className="h-3.5 w-3.5" />
        </button>
      )}
      {!isHidden("print") && hasPrintFeatures && (
        <button className="action-icon print" title="طباعة" onClick={handlePrint}>
          <Printer className="h-3.5 w-3.5" />
        </button>
      )}
      {/* Extra actions as inline icons */}
      {extraActions && extraActions.map((action, i) => (
        <button
          key={i}
          className={`action-icon ${action.destructive ? 'delete' : 'start'}`}
          title={action.label}
          onClick={action.onClick}
        >
          {action.icon || <MoreVertical className="h-3.5 w-3.5" />}
        </button>
      ))}
      {!isHidden("delete") && onDelete && (
        <button className="action-icon delete" title="حذف" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Overflow dropdown for secondary actions (PDF, share, etc.) */}
      {printConfig && !isHidden("share") && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="action-icon view" title="المزيد">
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[160px]">
            {!isHidden("pdf") && (
              <DropdownMenuItem onClick={handleExportPDF}>
                <FileDown className="h-4 w-4 ml-2" /> تصدير PDF
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleDownloadHTML}>
              <Download className="h-4 w-4 ml-2" /> تنزيل كملف
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCopyText}>
              <Copy className="h-4 w-4 ml-2" /> نسخ النص
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleShareWhatsApp}>
              <Share2 className="h-4 w-4 ml-2" /> واتساب
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleShareEmail}>
              <Share2 className="h-4 w-4 ml-2" /> بريد إلكتروني
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
