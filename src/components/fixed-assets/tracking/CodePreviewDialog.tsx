import { useEffect, useRef, useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Printer, Download, Copy, Check, Barcode, QrCode, Settings2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import JsBarcode from "jsbarcode"
import QRCodeLib from "qrcode"
import { type Asset } from "@/utils/assetHelpers"
import { LabelSizeSelector } from "./LabelSizeSelector"
import { LabelDesignControls } from "./LabelDesignControls"
import { type LabelSize, getLabelTemplate, getDefaultLabelSize } from "./labelTemplates"
import { type LabelDesignOptions, defaultLabelDesign } from "./labelDesignTypes"
import { SavedTemplatesManager } from "./SavedTemplatesManager"

interface CodePreviewDialogProps {
  asset: Asset | null
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTab?: "barcode" | "qrcode"
}

// Inline mini barcode for label preview
function MiniBarcode({ value, height = 18 }: { value: string; height?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!ref.current) return
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128", width: 0.8, height, displayValue: false,
        margin: 1, background: "transparent", lineColor: "#1a1a2e",
      })
    } catch { /* skip */ }
  }, [value, height])
  return <svg ref={ref} className="max-w-[60px]" />
}

function buildPrintHtml(
  asset: Asset, type: "barcode" | "qr", labelSize: LabelSize,
  design: LabelDesignOptions, svgData?: string, qrUrl?: string, miniSvg?: string
): string {
  const tpl = getLabelTemplate(labelSize)
  const scaleFactor = labelSize === "small" ? 2.5 : labelSize === "medium" ? 1.8 : 1.3
  const labelW = tpl.width * scaleFactor
  const fs = tpl.fontSize

  let codeBlock = ""
  if (design.showCode) {
    if (type === "barcode" && svgData) codeBlock = svgData
    else if (type === "qr" && qrUrl) codeBlock = `<img src="${qrUrl}" style="width:${tpl.qrSize}px;height:${tpl.qrSize}px;" />`
  }

  const lines: string[] = []

  if (design.showLogo) {
    lines.push(`<p style="font-size:${fs - 2}px;color:#666;margin:0 0 3px;font-weight:bold;">🏛️ جمعية أبناء</p>`)
  }
  if (design.showName) {
    lines.push(`<p style="font-size:${fs + 1}px;font-weight:bold;margin:2px 0;font-family:Arial,sans-serif;">${asset.name}</p>`)
  }
  if (design.showCategory) {
    lines.push(`<p style="font-size:${fs - 1}px;color:#888;margin:1px 0;">${asset.category}</p>`)
  }

  if (codeBlock) {
    lines.push(`<div style="margin:4px 0;">${codeBlock}</div>`)
  }

  if (design.showMiniCode && type === "qr" && miniSvg) {
    lines.push(`<div style="margin:2px 0;">${miniSvg}</div>`)
  }

  const metaItems: string[] = []
  if (design.showSerial && asset.serialNumber) metaItems.push(`S/N: ${asset.serialNumber}`)
  if (design.showDepartment && asset.department) metaItems.push(`🏢 ${asset.department}`)
  if (design.showLocation && asset.location) metaItems.push(`📍 ${asset.location}`)

  if (metaItems.length > 0) {
    lines.push(`<p style="font-size:${fs - 1}px;color:#555;margin:3px 0 0;">${metaItems.join(" | ")}</p>`)
  }

  const padding = labelSize === "small" ? "6px 8px" : "10px 14px"

  return `<div style="display:inline-block;text-align:center;padding:${padding};margin:4px;border:1px solid #ddd;border-radius:10px;width:${labelW}mm;box-sizing:border-box;background:#fff;">
    ${lines.join("\n")}
  </div>`
}

export function CodePreviewDialog({ asset, open, onOpenChange, defaultTab = "barcode" }: CodePreviewDialogProps) {
  const barcodeRef = useRef<SVGSVGElement>(null)
  const miniRef = useRef<SVGSVGElement>(null)
  const [qrDataUrl, setQrDataUrl] = useState("")
  const [copied, setCopied] = useState(false)
  const [labelSize, setLabelSize] = useState<LabelSize>("medium")
  const [design, setDesign] = useState<LabelDesignOptions>(defaultLabelDesign)
  const [showDesignPanel, setShowDesignPanel] = useState(false)

  useEffect(() => {
    if (asset) setLabelSize(getDefaultLabelSize(asset.category))
  }, [asset])

  const tpl = getLabelTemplate(labelSize)

  // Generate barcode
  useEffect(() => {
    if (!asset || !open || !barcodeRef.current) return
    try {
      JsBarcode(barcodeRef.current, asset.barcode, {
        format: "CODE128", width: tpl.barcodeWidth, height: tpl.barcodeHeight,
        displayValue: true, fontSize: tpl.fontSize + 1, font: "monospace",
        margin: 8, background: "#ffffff", lineColor: "#1a1a2e",
      })
    } catch { /* fallback */ }
  }, [asset, open, tpl])

  // Generate QR
  useEffect(() => {
    if (!asset || !open) return
    const qrData = JSON.stringify({
      id: asset.id, name: asset.name, barcode: asset.barcode,
      serial: asset.serialNumber, category: asset.category, location: asset.location,
    })
    QRCodeLib.toDataURL(qrData, {
      width: tpl.qrSize * 2, margin: 2,
      color: { dark: "#1a1a2e", light: "#ffffff" }, errorCorrectionLevel: "H",
    }).then(setQrDataUrl).catch(() => setQrDataUrl(""))
  }, [asset, open, tpl])

  const handleCopy = useCallback(() => {
    if (!asset) return
    navigator.clipboard.writeText(asset.barcode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success("تم نسخ الرمز")
  }, [asset])

  const handlePrint = useCallback((type: "barcode" | "qr") => {
    if (!asset) return
    const printWindow = window.open("", "_blank", "width=500,height=500")
    if (!printWindow) return

    const svgData = type === "barcode" && barcodeRef.current
      ? new XMLSerializer().serializeToString(barcodeRef.current) : undefined
    const miniSvg = miniRef.current
      ? new XMLSerializer().serializeToString(miniRef.current) : undefined
    const content = buildPrintHtml(asset, type, labelSize, design, svgData, qrDataUrl, miniSvg)

    printWindow.document.write(`<!DOCTYPE html><html dir="rtl"><head><title>طباعة ملصق - ${asset.id}</title>
      <style>
        body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: Arial, sans-serif; }
        @media print { @page { size: ${tpl.width + 10}mm ${tpl.height + 15}mm; margin: 2mm; } }
      </style>
    </head><body>${content}</body></html>`)
    printWindow.document.close()
    printWindow.onload = () => { printWindow.print(); printWindow.close() }
  }, [asset, qrDataUrl, labelSize, tpl, design])

  const handleDownload = useCallback((type: "barcode" | "qr") => {
    if (!asset) return
    if (type === "barcode" && barcodeRef.current) {
      const svgData = new XMLSerializer().serializeToString(barcodeRef.current)
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      const img = new Image()
      img.onload = () => {
        canvas.width = img.width; canvas.height = img.height
        ctx?.drawImage(img, 0, 0)
        const link = document.createElement("a")
        link.download = `barcode-${asset.id}-${labelSize}.png`
        link.href = canvas.toDataURL("image/png")
        link.click()
        toast.success("تم تنزيل الباركود")
      }
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)))
    } else if (type === "qr" && qrDataUrl) {
      const link = document.createElement("a")
      link.download = `qr-${asset.id}-${labelSize}.png`
      link.href = qrDataUrl
      link.click()
      toast.success("تم تنزيل رمز QR")
    }
  }, [asset, qrDataUrl, labelSize])

  if (!asset) return null

  // Live preview label
  const LiveLabelPreview = ({ type }: { type: "barcode" | "qr" }) => (
    <div className="flex justify-center p-4 bg-white rounded-xl border">
      <div className="text-center space-y-1 max-w-full">
        {design.showLogo && (
          <p className="text-[10px] text-muted-foreground font-bold">🏛️ جمعية أبناء</p>
        )}
        {design.showName && (
          <p className="text-sm font-bold text-foreground">{asset.name}</p>
        )}
        {design.showCategory && (
          <Badge variant="secondary" className="text-[9px]">{asset.category}</Badge>
        )}
        {design.showCode && type === "barcode" && (
          <div className="flex justify-center py-1">
            <svg ref={barcodeRef} />
          </div>
        )}
        {design.showCode && type === "qr" && (
          <div className="flex justify-center py-1">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR" style={{ width: tpl.qrSize, height: tpl.qrSize }} />
            ) : (
              <QrCode className="h-16 w-16 text-muted-foreground/30" />
            )}
          </div>
        )}
        {design.showMiniCode && type === "qr" && (
          <div className="flex justify-center">
            <MiniBarcode value={asset.barcode} height={16} />
          </div>
        )}
        {design.showMiniCode && type === "barcode" && qrDataUrl && (
          <div className="flex justify-center">
            <img src={qrDataUrl} alt="mini-qr" className="w-8 h-8 rounded" />
          </div>
        )}
        {!design.showCode && (
          <code className="text-xs font-mono text-muted-foreground block py-1">{asset.barcode}</code>
        )}
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
          {design.showSerial && asset.serialNumber && (
            <span>S/N: {asset.serialNumber}</span>
          )}
          {design.showDepartment && asset.department && (
            <span>🏢 {asset.department}</span>
          )}
          {design.showLocation && asset.location && (
            <span>📍 {asset.location}</span>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base">معاينة رموز الأصل</DialogTitle>
            <Button
              variant={showDesignPanel ? "default" : "outline"}
              size="sm"
              onClick={() => setShowDesignPanel(!showDesignPanel)}
              className="gap-1.5"
            >
              <Settings2 className="h-3.5 w-3.5" />
              تخصيص الملصق
            </Button>
          </div>
        </DialogHeader>

        {/* Asset Info */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border">
          <div className="space-y-0.5">
            <p className="text-sm font-bold">{asset.name}</p>
            <p className="text-xs text-muted-foreground font-mono">{asset.id}</p>
          </div>
          <div className="text-left space-y-0.5">
            <Badge variant="secondary" className="text-[10px]">{asset.category}</Badge>
            <p className="text-[10px] text-muted-foreground">{asset.location}</p>
          </div>
        </div>

        {/* Design Panel (collapsible) */}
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

        {/* Hidden mini barcode for print */}
        <div className="hidden">
          <svg ref={miniRef} />
          <MiniBarcode value={asset.barcode} height={14} />
        </div>

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="barcode" className="gap-1.5"><Barcode className="h-3.5 w-3.5" /> Barcode</TabsTrigger>
            <TabsTrigger value="qrcode" className="gap-1.5"><QrCode className="h-3.5 w-3.5" /> QR Code</TabsTrigger>
          </TabsList>

          <TabsContent value="barcode" className="space-y-3">
            <LiveLabelPreview type="barcode" />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5 ml-1 text-success" /> : <Copy className="h-3.5 w-3.5 ml-1" />}
                نسخ
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => handleDownload("barcode")}>
                <Download className="h-3.5 w-3.5 ml-1" /> تنزيل
              </Button>
              <Button size="sm" className="flex-1" onClick={() => handlePrint("barcode")}>
                <Printer className="h-3.5 w-3.5 ml-1" /> طباعة
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="qrcode" className="space-y-3">
            <LiveLabelPreview type="qr" />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5 ml-1 text-success" /> : <Copy className="h-3.5 w-3.5 ml-1" />}
                نسخ
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => handleDownload("qr")}>
                <Download className="h-3.5 w-3.5 ml-1" /> تنزيل
              </Button>
              <Button size="sm" className="flex-1" onClick={() => handlePrint("qr")}>
                <Printer className="h-3.5 w-3.5 ml-1" /> طباعة
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Asset Details */}
        <div className="grid grid-cols-2 gap-2 text-xs border-t pt-3">
          <div><span className="text-muted-foreground">الرقم التسلسلي:</span> <span className="font-mono">{asset.serialNumber}</span></div>
          <div><span className="text-muted-foreground">الموقع:</span> {asset.location}</div>
          <div><span className="text-muted-foreground">القسم:</span> {asset.department}</div>
          <div><span className="text-muted-foreground">المستخدم:</span> {asset.user}</div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
