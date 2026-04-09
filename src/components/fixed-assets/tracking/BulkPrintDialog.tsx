import { useRef, useEffect, useCallback, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Printer, Settings2 } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/sonner"
import JsBarcode from "jsbarcode"
import QRCodeLib from "qrcode"
import { type Asset } from "@/utils/assetHelpers"
import { LabelSizeSelector } from "./LabelSizeSelector"
import { LabelDesignControls } from "./LabelDesignControls"
import { type LabelSize, getLabelTemplate } from "./labelTemplates"
import { type LabelDesignOptions, defaultLabelDesign } from "./labelDesignTypes"
import { SavedTemplatesManager } from "./SavedTemplatesManager"

interface BulkPrintDialogProps {
  assets: Asset[]
  open: boolean
  onOpenChange: (open: boolean) => void
  type: "barcode" | "qr"
}

export function BulkPrintDialog({ assets, open, onOpenChange, type }: BulkPrintDialogProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [labelSize, setLabelSize] = useState<LabelSize>("medium")
  const [design, setDesign] = useState<LabelDesignOptions>(defaultLabelDesign)
  const [showDesignPanel, setShowDesignPanel] = useState(false)

  const tpl = getLabelTemplate(labelSize)

  useEffect(() => {
    if (!open || !containerRef.current || assets.length === 0) return
    const container = containerRef.current
    container.innerHTML = ""

    const scaleFactor = labelSize === "small" ? 2.5 : labelSize === "medium" ? 1.8 : 1.3
    const wrapperWidth = tpl.width * scaleFactor
    const fs = tpl.fontSize

    assets.forEach(asset => {
      const wrapper = document.createElement("div")
      wrapper.style.cssText = `display:inline-block;text-align:center;padding:${labelSize === "small" ? "4px 6px" : "8px 10px"};margin:4px;border:1px solid #ddd;border-radius:10px;width:${wrapperWidth}mm;vertical-align:top;box-sizing:border-box;background:#fff;`

      // Logo
      if (design.showLogo) {
        const logo = document.createElement("p")
        logo.style.cssText = `font-size:${fs - 2}px;margin:0 0 2px;color:#666;font-weight:bold;`
        logo.textContent = "🏛️ جمعية أبناء"
        wrapper.appendChild(logo)
      }

      // Name
      if (design.showName) {
        const name = document.createElement("p")
        name.style.cssText = `font-size:${fs + 1}px;margin:2px 0;font-weight:bold;font-family:Arial,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`
        name.textContent = asset.name
        wrapper.appendChild(name)
      }

      // Category
      if (design.showCategory) {
        const cat = document.createElement("p")
        cat.style.cssText = `font-size:${fs - 1}px;margin:1px 0 3px;color:#888;`
        cat.textContent = asset.category
        wrapper.appendChild(cat)
      }

      // Main code
      if (design.showCode) {
        if (type === "barcode") {
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
          wrapper.appendChild(svg)
          try {
            JsBarcode(svg, asset.barcode, {
              format: "CODE128", width: tpl.barcodeWidth, height: tpl.barcodeHeight,
              displayValue: true, fontSize: fs - 1, font: "monospace",
              margin: 4, background: "#ffffff", lineColor: "#1a1a2e",
            })
          } catch { /* skip */ }
        } else {
          const img = document.createElement("img")
          img.style.cssText = `width:${tpl.qrSize}px;height:${tpl.qrSize}px;`
          const qrData = JSON.stringify({ id: asset.id, name: asset.name, barcode: asset.barcode })
          QRCodeLib.toDataURL(qrData, { width: tpl.qrSize, margin: 1, errorCorrectionLevel: "M" })
            .then(url => { img.src = url }).catch(() => {})
          wrapper.appendChild(img)
        }
      }

      // Mini code (barcode under QR or mini QR under barcode)
      if (design.showMiniCode) {
        if (type === "qr") {
          const miniSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
          miniSvg.style.cssText = "max-width:80px;"
          try {
            JsBarcode(miniSvg, asset.barcode, {
              format: "CODE128", width: 0.8, height: 16,
              displayValue: false, margin: 1, background: "transparent", lineColor: "#1a1a2e",
            })
          } catch { /* skip */ }
          wrapper.appendChild(miniSvg)
        } else {
          const miniImg = document.createElement("img")
          miniImg.style.cssText = "width:30px;height:30px;margin-top:2px;"
          const qrData = JSON.stringify({ id: asset.id, barcode: asset.barcode })
          QRCodeLib.toDataURL(qrData, { width: 30, margin: 1, errorCorrectionLevel: "L" })
            .then(url => { miniImg.src = url }).catch(() => {})
          wrapper.appendChild(miniImg)
        }
      }

      // Meta line
      const metaParts: string[] = []
      if (design.showSerial && asset.serialNumber) metaParts.push(`S/N: ${asset.serialNumber}`)
      if (design.showDepartment && asset.department) metaParts.push(`🏢 ${asset.department}`)
      if (design.showLocation && asset.location) metaParts.push(`📍 ${asset.location}`)

      if (metaParts.length > 0) {
        const meta = document.createElement("p")
        meta.style.cssText = `font-size:${fs - 2}px;margin:3px 0 0;color:#555;`
        meta.textContent = metaParts.join(" | ")
        wrapper.appendChild(meta)
      }

      container.appendChild(wrapper)
    })
  }, [open, assets, type, labelSize, tpl, design])

  const handlePrint = useCallback(() => {
    if (!containerRef.current) return
    const printWindow = window.open("", "_blank", "width=800,height=600")
    if (!printWindow) return
    printWindow.document.write(`<!DOCTYPE html><html dir="rtl"><head><title>طباعة جماعية - ${type === "barcode" ? "باركود" : "QR"}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 10px; }
        @media print { @page { margin: 5mm; } }
        .header { text-align: center; margin-bottom: 15px; border-bottom: 2px solid #1a1a2e; padding-bottom: 10px; }
        .header h2 { margin: 0; font-size: 16px; }
        .header p { margin: 4px 0 0; font-size: 11px; color: #666; }
      </style>
    </head><body>
      <div class="header">
        <h2>جمعية أبناء - ملصقات ${type === "barcode" ? "الباركود" : "رموز QR"}</h2>
        <p>عدد الأصول: ${assets.length} | الحجم: ${tpl.nameAr} (${tpl.width}×${tpl.height} مم) | تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
      </div>
      ${containerRef.current.innerHTML}
    </body></html>`)
    printWindow.document.close()
    printWindow.onload = () => { printWindow.print(); printWindow.close() }
    toast.success(`تم إرسال ${assets.length} ملصق (${tpl.nameAr}) للطباعة`)
  }, [assets, type, tpl])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base">
              طباعة جماعية - {type === "barcode" ? "باركود" : "QR Code"} ({assets.length} أصل)
            </DialogTitle>
            <Button
              variant={showDesignPanel ? "default" : "outline"}
              size="sm"
              onClick={() => setShowDesignPanel(!showDesignPanel)}
              className="gap-1.5"
            >
              <Settings2 className="h-3.5 w-3.5" />
              تخصيص
            </Button>
          </div>
        </DialogHeader>

        {/* Design Panel */}
        {showDesignPanel && (
          <div className="space-y-3 p-3 rounded-xl bg-muted/20 border border-dashed animate-in fade-in slide-in-from-top-2">
            <p className="text-xs font-semibold text-muted-foreground">⚙️ تخصيص محتوى الملصق:</p>
            <LabelDesignControls options={design} onChange={setDesign} />
            <Separator />
            <p className="text-xs font-semibold text-muted-foreground">📐 حجم الملصق:</p>
            <LabelSizeSelector value={labelSize} onChange={setLabelSize} />
            <Separator />
            <SavedTemplatesManager
              currentDesign={design}
              currentSize={labelSize}
              onLoad={(d, s) => { setDesign(d); setLabelSize(s) }}
            />
          </div>
        )}

        <div ref={containerRef} className="max-h-[40vh] overflow-y-auto border rounded-xl p-3 bg-white" />

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إغلاق</Button>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 ml-1" /> طباعة الكل ({tpl.nameAr})
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
