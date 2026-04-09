import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { QrCode, Barcode, Radio, Search, Printer, Download, Copy, Check, Filter, Layers, Eye, ChevronDown, ChevronLeft, ChevronsDownUp, ChevronsUpDown } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import JsBarcode from "jsbarcode"
import QRCodeLib from "qrcode"
import { type Asset, getStatusColor } from "@/utils/assetHelpers"
import { CodePreviewDialog } from "./CodePreviewDialog"
import { BulkPrintDialog } from "./BulkPrintDialog"

interface TrackingTabsProps {
  filteredAssets: Asset[]
  categories: string[]
  selectedCategory: string
  onCategoryChange: (cat: string) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  categoryStats: { category: string; total: number; withBarcode: number; withQR: number; withRFID: number }[]
}

// Inline barcode renderer
function InlineBarcode({ value, width = 1.2, height = 30 }: { value: string; width?: number; height?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!ref.current) return
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128", width, height, displayValue: false,
        margin: 2, background: "transparent", lineColor: "currentColor",
      })
    } catch { /* skip invalid */ }
  }, [value, width, height])
  return <svg ref={ref} className="text-foreground" />
}

// Inline QR renderer
function InlineQR({ data, size = 80 }: { data: string; size?: number }) {
  const [src, setSrc] = useState("")
  useEffect(() => {
    QRCodeLib.toDataURL(data, { width: size, margin: 1, errorCorrectionLevel: "M" })
      .then(setSrc).catch(() => setSrc(""))
  }, [data, size])
  if (!src) return <QrCode className="h-12 w-12 text-foreground/15" />
  return <img src={src} alt="QR" className="rounded" style={{ width: size, height: size }} />
}

export function TrackingTabs({
  filteredAssets, categories, selectedCategory, onCategoryChange,
  searchQuery, onSearchChange, categoryStats,
}: TrackingTabsProps) {
  const [selectedAssets, setSelectedAssets] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null)
  const [previewTab, setPreviewTab] = useState<"barcode" | "qrcode">("barcode")
  const [bulkPrintOpen, setBulkPrintOpen] = useState(false)
  const [bulkPrintType, setBulkPrintType] = useState<"barcode" | "qr">("barcode")
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())

  const selectedAssetObjects = filteredAssets.filter(a => selectedAssets.includes(a.id))

  const groupedAssets = filteredAssets.reduce<Record<string, Asset[]>>((acc, asset) => {
    if (!acc[asset.category]) acc[asset.category] = []
    acc[asset.category].push(asset)
    return acc
  }, {})

  const allCategories = Object.keys(groupedAssets)
  const allCollapsed = allCategories.length > 0 && allCategories.every(c => collapsedCategories.has(c))

  const toggleAll = () => {
    setCollapsedCategories(allCollapsed ? new Set() : new Set(allCategories))
  }

  const toggleCategory = (cat: string) => {
    setCollapsedCategories(prev => {
      const next = new Set(prev)
      next.has(cat) ? next.delete(cat) : next.add(cat)
      return next
    })
  }

  const handleCopyBarcode = (barcode: string, id: string) => {
    navigator.clipboard.writeText(barcode)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
    toast.success("تم نسخ الباركود")
  }

  const handlePreview = (asset: Asset, tab: "barcode" | "qrcode") => {
    setPreviewAsset(asset)
    setPreviewTab(tab)
  }

  const handlePrintSelected = (type: "barcode" | "qr") => {
    if (selectedAssets.length === 0) {
      toast.warning("يرجى تحديد أصول للطباعة")
      return
    }
    setBulkPrintType(type)
    setBulkPrintOpen(true)
  }

  const FilterBar = () => (
    <div className="flex flex-wrap items-center gap-3 flex-1">
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input placeholder="بحث بالاسم أو الكود أو الباركود..." className="pr-10" value={searchQuery} onChange={e => onSearchChange(e.target.value)} />
      </div>
      <Select value={selectedCategory} onValueChange={onCategoryChange}>
        <SelectTrigger className="w-[200px]">
          <Filter className="h-4 w-4 ml-2" />
          <SelectValue placeholder="جميع التصنيفات" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">جميع التصنيفات</SelectItem>
          {categories.map(cat => (
            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <>
      <Tabs defaultValue="barcode" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="barcode" className="gap-2"><Barcode className="h-4 w-4" /> Barcode</TabsTrigger>
          <TabsTrigger value="qrcode" className="gap-2"><QrCode className="h-4 w-4" /> QR Code</TabsTrigger>
          <TabsTrigger value="rfid" className="gap-2"><Radio className="h-4 w-4" /> RFID</TabsTrigger>
        </TabsList>

        {/* Barcode Tab */}
        <TabsContent value="barcode" className="space-y-4">
          <Card className="shadow-elegant">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="text-base">إدارة الباركود حسب التصنيف</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handlePrintSelected("barcode")}>
                    <Printer className="h-4 w-4 ml-1" /> طباعة المحدد ({selectedAssets.length})
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => toast.success("تم تصدير جميع الباركودات")}>
                    <Download className="h-4 w-4 ml-1" /> تصدير
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
               <div className="flex items-center justify-between mb-4">
                <FilterBar />
                <Button variant="outline" size="sm" onClick={toggleAll} className="shrink-0">
                  {allCollapsed ? <ChevronsUpDown className="h-4 w-4 ml-1" /> : <ChevronsDownUp className="h-4 w-4 ml-1" />}
                  {allCollapsed ? "توسيع الكل" : "طي الكل"}
                </Button>
              </div>
              {Object.entries(groupedAssets).map(([category, assets]) => {
                const isCollapsed = collapsedCategories.has(category)
                return (
                  <div key={category} className="mb-4 last:mb-0">
                    <button onClick={() => toggleCategory(category)} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg bg-primary/5 border-r-4 border-primary hover:bg-primary/10 transition-colors cursor-pointer">
                      {isCollapsed ? <ChevronLeft className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />}
                      <Layers className="h-4 w-4 text-primary" />
                      <span className="text-sm font-bold text-primary">{category}</span>
                      <Badge variant="secondary" className="text-[10px] mr-auto">{assets.length} أصل</Badge>
                    </button>
                    {!isCollapsed && (
                    <Table className="mt-1">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right w-10">
                          <input type="checkbox"
                            checked={assets.every(a => selectedAssets.includes(a.id))}
                            onChange={() => {
                              const ids = assets.map(a => a.id)
                              setSelectedAssets(prev =>
                                ids.every(id => prev.includes(id))
                                  ? prev.filter(id => !ids.includes(id))
                                  : [...prev, ...ids.filter(id => !prev.includes(id))]
                              )
                            }}
                          />
                        </TableHead>
                        <TableHead className="text-right">الكود</TableHead>
                        <TableHead className="text-right">اسم الأصل</TableHead>
                        <TableHead className="text-right">الباركود المولّد</TableHead>
                        <TableHead className="text-right">رقم الباركود</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assets.map(asset => (
                        <TableRow key={asset.id} className="group">
                          <TableCell>
                            <input type="checkbox" checked={selectedAssets.includes(asset.id)}
                              onChange={() => setSelectedAssets(p => p.includes(asset.id) ? p.filter(i => i !== asset.id) : [...p, asset.id])}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-primary text-xs">{asset.id}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-sm">{asset.name}</p>
                              <p className="text-[10px] text-muted-foreground">{asset.subCategory}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="max-w-[160px] overflow-hidden">
                              <InlineBarcode value={asset.barcode} width={1} height={28} />
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">{asset.barcode}</code>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleCopyBarcode(asset.barcode, asset.id)}>
                                {copiedId === asset.id ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={`${getStatusColor(asset.status)} text-[10px]`}>{asset.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="معاينة" onClick={() => handlePreview(asset, "barcode")}>
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" title="طباعة" onClick={() => { setPreviewAsset(asset); setPreviewTab("barcode") }}>
                                <Printer className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  )}
                </div>
              )})}

            </CardContent>
          </Card>
        </TabsContent>

        {/* QR Code Tab */}
        <TabsContent value="qrcode" className="space-y-4">
          <Card className="shadow-elegant">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="text-base">إدارة QR Code حسب التصنيف</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handlePrintSelected("qr")}>
                    <Printer className="h-4 w-4 ml-1" /> طباعة المحدد ({selectedAssets.length})
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => toast.success("تم تصدير جميع رموز QR")}>
                    <Download className="h-4 w-4 ml-1" /> تصدير PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <FilterBar />
                <Button variant="outline" size="sm" onClick={toggleAll} className="shrink-0">
                  {allCollapsed ? <ChevronsUpDown className="h-4 w-4 ml-1" /> : <ChevronsDownUp className="h-4 w-4 ml-1" />}
                  {allCollapsed ? "توسيع الكل" : "طي الكل"}
                </Button>
              </div>
              {Object.entries(groupedAssets).map(([category, assets]) => {
                const isCollapsed = collapsedCategories.has(category)
                return (
                  <div key={category} className="mb-4 last:mb-0">
                    <button onClick={() => toggleCategory(category)} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg bg-success/5 border-r-4 border-success hover:bg-success/10 transition-colors cursor-pointer">
                      {isCollapsed ? <ChevronLeft className="h-4 w-4 text-success" /> : <ChevronDown className="h-4 w-4 text-success" />}
                      <Layers className="h-4 w-4 text-success" />
                      <span className="text-sm font-bold text-success">{category}</span>
                      <Badge variant="secondary" className="text-[10px] mr-auto">{assets.length} أصل</Badge>
                    </button>
                    {!isCollapsed && (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 mt-2">
                      {assets.map(asset => {
                        const qrData = JSON.stringify({ id: asset.id, name: asset.name, barcode: asset.barcode, serial: asset.serialNumber })
                        return (
                          <div key={asset.id} className="border rounded-xl p-3 text-center space-y-2 hover:shadow-md transition-shadow bg-card cursor-pointer group"
                            onClick={() => handlePreview(asset, "qrcode")}
                          >
                            <div className="w-[88px] h-[88px] mx-auto rounded-lg flex items-center justify-center overflow-hidden bg-white">
                              <InlineQR data={qrData} size={80} />
                            </div>
                            <div>
                              <p className="text-xs font-medium truncate">{asset.name}</p>
                              <p className="text-[10px] text-muted-foreground font-mono">{asset.id}</p>
                              {(asset.quantity || 1) > 1 && (
                                <Badge variant="outline" className="text-[10px] mt-1">{asset.quantity} وحدة</Badge>
                              )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="outline" size="sm" className="flex-1 h-7 text-[10px]" onClick={e => { e.stopPropagation(); handlePreview(asset, "qrcode") }}>
                                <Eye className="h-3 w-3 ml-0.5" /> معاينة
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={e => { e.stopPropagation(); handleCopyBarcode(asset.barcode, asset.id) }}>
                                {copiedId === asset.id ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    )}
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* RFID Tab */}
        <TabsContent value="rfid" className="space-y-4">
          <Card className="shadow-elegant">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="text-base">إدارة RFID حسب التصنيف</CardTitle>
                <div className="flex gap-2">
                  <Button onClick={() => toast.info("جاري تطوير ميزة مسح RFID")}>
                    <Radio className="h-4 w-4 ml-1" /> بدء المسح
                  </Button>
                  <Button variant="outline" onClick={() => toast.info("إعدادات RFID")}>إعدادات القارئ</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <FilterBar />
              <div className="mb-6">
                <h4 className="text-sm font-bold mb-3">مصفوفة تغطية RFID</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">التصنيف</TableHead>
                      <TableHead className="text-right">إجمالي الأصول</TableHead>
                      <TableHead className="text-right">بعلامة RFID</TableHead>
                      <TableHead className="text-right">بدون RFID</TableHead>
                      <TableHead className="text-right">نسبة التغطية</TableHead>
                      <TableHead className="text-right">التوصية</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categoryStats.map(cat => {
                      const coverage = cat.total > 0 ? (cat.withRFID / cat.total) * 100 : 0
                      const recommendation = coverage >= 80 ? "ممتاز" : coverage >= 50 ? "يحتاج تحسين" : "أولوية عالية"
                      const recColor = coverage >= 80 ? "bg-success/10 text-success" : coverage >= 50 ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"
                      return (
                        <TableRow key={cat.category}>
                          <TableCell className="font-medium text-sm">{cat.category}</TableCell>
                          <TableCell>{cat.total}</TableCell>
                          <TableCell className="text-success font-medium">{cat.withRFID}</TableCell>
                          <TableCell className="text-destructive">{cat.total - cat.withRFID}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
                                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${coverage}%` }} />
                              </div>
                              <span className="text-xs font-mono">{coverage.toFixed(0)}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={`${recColor} text-[10px]`}>{recommendation}</Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { title: "الأصول عالية القيمة", desc: "ترميز RFID إلزامي للأصول التي تتجاوز قيمتها 5,000 ر.س", icon: "🏷️", color: "border-primary bg-primary/5" },
                  { title: "الأصول المتحركة", desc: "يُوصى باستخدام RFID للأصول المتنقلة بين المواقع بشكل متكرر", icon: "🔄", color: "border-warning bg-warning/5" },
                  { title: "المعدات الحساسة", desc: "RFID مع تتبع GPS للمعدات الحساسة والأجهزة الإلكترونية", icon: "📡", color: "border-success bg-success/5" },
                ].map((item, i) => (
                  <div key={i} className={`p-4 rounded-xl border-r-4 ${item.color} space-y-1`}>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{item.icon}</span>
                      <h4 className="text-sm font-bold">{item.title}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Preview Dialog */}
      <CodePreviewDialog
        asset={previewAsset}
        open={!!previewAsset}
        onOpenChange={(open) => { if (!open) setPreviewAsset(null) }}
        defaultTab={previewTab}
      />

      {/* Bulk Print Dialog */}
      <BulkPrintDialog
        assets={selectedAssetObjects}
        open={bulkPrintOpen}
        onOpenChange={setBulkPrintOpen}
        type={bulkPrintType}
      />
    </>
  )
}
