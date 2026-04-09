import { useState, useEffect, useRef, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/sonner"
import { Printer, QrCode, Barcode, Download, Tag } from "lucide-react"

interface LabelCode {
  code: string
  type: string
  facility: string
  location: string
  assignedTo?: string
}

interface KeyLabelPrintDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  codes: LabelCode[]
  mode: "single" | "bulk"
}

type LabelSize = "small" | "medium" | "large"
type LabelFormat = "barcode" | "qr" | "both"

const labelSizeConfig: Record<LabelSize, { w: number; h: number; label: string }> = {
  small: { w: 200, h: 100, label: "صغير (50×25 مم)" },
  medium: { w: 300, h: 150, label: "متوسط (75×38 مم)" },
  large: { w: 400, h: 200, label: "كبير (100×50 مم)" },
}

export default function KeyLabelPrintDialog({ open, onOpenChange, codes, mode }: KeyLabelPrintDialogProps) {
  const [labelSize, setLabelSize] = useState<LabelSize>("medium")
  const [labelFormat, setLabelFormat] = useState<LabelFormat>("both")
  const [showDetails, setShowDetails] = useState(true)
  const [showLogo, setShowLogo] = useState(true)
  const previewRef = useRef<HTMLDivElement>(null)
  const [renderedLabels, setRenderedLabels] = useState<string[]>([])
  const [genErrors, setGenErrors] = useState<{ barcode: number; qr: number }>({ barcode: 0, qr: 0 })
  const [libsLoaded, setLibsLoaded] = useState<{ qr: boolean; barcode: boolean }>({ qr: true, barcode: true })

  const generateLabels = useCallback(async () => {
    const results: string[] = []
    const cfg = labelSizeConfig[labelSize]
    let barcodeFailCount = 0
    let qrFailCount = 0

    let QRCodeLib: any = null
    let JsBarcodeLib: any = null

    try {
      const qrModule = await import("qrcode")
      QRCodeLib = qrModule?.default ?? null
    } catch {
      QRCodeLib = null
    }

    try {
      const barcodeModule = await import("jsbarcode")
      JsBarcodeLib = barcodeModule?.default ?? null
    } catch {
      JsBarcodeLib = null
    }

    const qrAvailable = !!QRCodeLib
    const barcodeAvailable = !!JsBarcodeLib
    setLibsLoaded({ qr: qrAvailable, barcode: barcodeAvailable })

    if (!qrAvailable && (labelFormat === "qr" || labelFormat === "both")) {
      toast.error("تعذّر تحميل مكتبة QR Code — لن يتم توليد رموز QR")
    }
    if (!barcodeAvailable && (labelFormat === "barcode" || labelFormat === "both")) {
      toast.error("تعذّر تحميل مكتبة الباركود — لن يتم توليد الباركود")
    }

    for (const c of codes) {
      let barcodeDataUrl = ""
      let qrDataUrl = ""

      if ((labelFormat === "barcode" || labelFormat === "both") && JsBarcodeLib) {
        try {
          const canvas = document.createElement("canvas")
          JsBarcodeLib(canvas, c.code, {
            format: "CODE128",
            width: 1.5,
            height: cfg.h * 0.25,
            displayValue: false,
            margin: 0,
          })
          barcodeDataUrl = canvas.toDataURL("image/png")
        } catch {
          barcodeFailCount++
        }
      }

      if ((labelFormat === "qr" || labelFormat === "both") && QRCodeLib) {
        try {
          qrDataUrl = await QRCodeLib.toDataURL(c.code, {
            width: Math.min(cfg.w * 0.3, cfg.h * 0.6),
            margin: 0,
            color: { dark: "#1e293b", light: "#ffffff" },
          })
        } catch {
          qrFailCount++
        }
      }

      const html = buildLabelHTML(c, cfg, barcodeDataUrl, qrDataUrl, showDetails, showLogo)
      results.push(html)
    }

    setGenErrors({ barcode: barcodeFailCount, qr: qrFailCount })

    if (barcodeFailCount > 0) {
      toast.warning(`فشل توليد الباركود لـ ${barcodeFailCount} كود من أصل ${codes.length}`)
    }
    if (qrFailCount > 0) {
      toast.warning(`فشل توليد QR لـ ${qrFailCount} كود من أصل ${codes.length}`)
    }

    setRenderedLabels(results)
  }, [codes, labelSize, labelFormat, showDetails, showLogo])

  useEffect(() => {
    if (open && codes.length > 0) generateLabels()
  }, [open, codes, generateLabels])

  const handlePrint = () => {
    const win = window.open("", "_blank", "width=800,height=600")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    const cfg = labelSizeConfig[labelSize]
    win.document.write(buildPrintPage(renderedLabels, cfg))
    win.document.close()
    setTimeout(() => win.print(), 400)
  }

  const handleDownload = () => {
    const cfg = labelSizeConfig[labelSize]
    const html = buildPrintPage(renderedLabels, cfg)
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `labels-${codes[0]?.code || "keys"}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تنزيل الملصقات بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" />
            طباعة ملصقات {mode === "bulk" ? `(${codes.length} كود)` : codes[0]?.code}
          </DialogTitle>
          <DialogDescription>اختر حجم وتنسيق الملصقات ثم قم بالطباعة</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Settings */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">حجم الملصق</Label>
              <Select value={labelSize} onValueChange={v => setLabelSize(v as LabelSize)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(labelSizeConfig).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">نوع الكود</Label>
              <Select value={labelFormat} onValueChange={v => setLabelFormat(v as LabelFormat)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="barcode"><span className="flex items-center gap-1"><Barcode className="h-3 w-3" /> باركود فقط</span></SelectItem>
                  <SelectItem value="qr"><span className="flex items-center gap-1"><QrCode className="h-3 w-3" /> QR فقط</span></SelectItem>
                  <SelectItem value="both"><span className="flex items-center gap-1"><Tag className="h-3 w-3" /> باركود + QR</span></SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 flex items-end gap-2 pb-1">
              <Switch checked={showDetails} onCheckedChange={setShowDetails} id="show-details" />
              <Label htmlFor="show-details" className="text-xs">إظهار التفاصيل</Label>
            </div>
            <div className="space-y-1.5 flex items-end gap-2 pb-1">
              <Switch checked={showLogo} onCheckedChange={setShowLogo} id="show-logo" />
              <Label htmlFor="show-logo" className="text-xs">إظهار الشعار</Label>
            </div>
          </div>

          <Separator />

          {/* Warning banners */}
          {(!libsLoaded.barcode && (labelFormat === "barcode" || labelFormat === "both")) && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <Barcode className="h-4 w-4 shrink-0" />
              <span>تعذّر تحميل مكتبة الباركود — الملصقات ستُطبع بدون باركود</span>
            </div>
          )}
          {(!libsLoaded.qr && (labelFormat === "qr" || labelFormat === "both")) && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <QrCode className="h-4 w-4 shrink-0" />
              <span>تعذّر تحميل مكتبة QR Code — الملصقات ستُطبع بدون رمز QR</span>
            </div>
          )}
          {(genErrors.barcode > 0 || genErrors.qr > 0) && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning-foreground text-xs">
              <Tag className="h-4 w-4 shrink-0 text-warning" />
              <span>
                {genErrors.barcode > 0 && `فشل توليد الباركود لـ ${genErrors.barcode} كود. `}
                {genErrors.qr > 0 && `فشل توليد QR لـ ${genErrors.qr} كود.`}
                {" "}سيتم طباعة الملصقات المتوفرة فقط.
              </span>
            </div>
          )}

          {/* Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">معاينة الملصقات</span>
              <Badge variant="outline" className="text-[10px]">{codes.length} ملصق</Badge>
            </div>
            <div ref={previewRef} className="flex flex-wrap gap-4 justify-center p-4 bg-muted/20 rounded-lg border border-border/30 min-h-[120px]">
              {renderedLabels.map((html, i) => (
                <div
                  key={i}
                  className="shadow-md rounded bg-white"
                  style={{ width: labelSizeConfig[labelSize].w * 0.8, height: labelSizeConfig[labelSize].h * 0.8, overflow: "hidden", transform: "scale(0.8)", transformOrigin: "top right" }}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إغلاق</Button>
          <Button variant="outline" onClick={handleDownload}>
            <Download className="h-4 w-4 ml-1" /> تنزيل
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 ml-1" /> طباعة الملصقات
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function buildLabelHTML(
  c: LabelCode,
  cfg: { w: number; h: number },
  barcodeUrl: string,
  qrUrl: string,
  showDetails: boolean,
  showLogo: boolean,
): string {
  const hasBarcode = !!barcodeUrl
  const hasQR = !!qrUrl
  const bothCodes = hasBarcode && hasQR

  return `
<div style="width:${cfg.w}px;height:${cfg.h}px;font-family:'Cairo',sans-serif;direction:rtl;padding:8px 10px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #e2e8f0;border-radius:6px;background:#fff;overflow:hidden">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
    <div style="display:flex;align-items:center;gap:4px">
      ${showLogo ? `<img src="/lovable-uploads/419b1936-0ebf-4c4d-bdc5-35f8dc5813d9.png" style="width:18px;height:18px;object-fit:contain" onerror="this.style.display='none'" />` : ""}
      <span style="font-size:7px;color:#5a8a32;font-weight:700">جمعية أبناء</span>
    </div>
    <span style="font-size:6px;color:#94a3b8">${c.type}</span>
  </div>
  <div style="display:flex;align-items:center;justify-content:center;gap:${bothCodes ? "8" : "0"}px;flex:1;padding:2px 0">
    ${hasBarcode ? `<div style="display:flex;flex-direction:column;align-items:center"><img src="${barcodeUrl}" style="max-width:${bothCodes ? cfg.w * 0.45 : cfg.w * 0.8}px;height:auto" /></div>` : ""}
    ${hasQR ? `<img src="${qrUrl}" style="width:${bothCodes ? cfg.h * 0.35 : cfg.h * 0.45}px;height:${bothCodes ? cfg.h * 0.35 : cfg.h * 0.45}px" />` : ""}
  </div>
  <div style="text-align:center">
    <p style="font-size:${cfg.w > 300 ? 11 : 9}px;font-weight:800;font-family:monospace;color:#1e293b;letter-spacing:1px;margin:0">${c.code}</p>
    ${showDetails ? `<p style="font-size:6px;color:#94a3b8;margin:1px 0 0">${c.facility}${c.assignedTo ? ` — ${c.assignedTo}` : ""}</p>` : ""}
  </div>
</div>`
}

function buildPrintPage(labels: string[], cfg: { w: number; h: number }): string {
  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8"/>
<title>طباعة ملصقات المفاتيح</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Cairo',sans-serif;background:#fff;padding:10mm}
.labels-grid{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.label-item{page-break-inside:avoid}
@media print{
  body{padding:5mm}
  @page{size:A4;margin:8mm}
}
</style>
</head>
<body>
<div class="labels-grid">
  ${labels.map(l => `<div class="label-item">${l}</div>`).join("\n")}
</div>
</body>
</html>`
}
