import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Edit, Trash2, Plus, Thermometer, Layers, ArrowUpDown, Package, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import { type Warehouse, type WarehouseZone } from "@/utils/inventoryHelpers"

const zoneColorMap: Record<string, { bg: string; border: string; accent: string; icon: string }> = {
  "تخزين عام": { bg: "bg-primary/8", border: "border-primary/30", accent: "text-primary", icon: "📦" },
  "تبريد": { bg: "bg-blue-500/8", border: "border-blue-500/30", accent: "text-blue-600", icon: "❄️" },
  "مواد خطرة": { bg: "bg-destructive/8", border: "border-destructive/30", accent: "text-destructive", icon: "⚠️" },
  "تخزين ثقيل": { bg: "bg-warning/8", border: "border-warning/30", accent: "text-warning", icon: "🏗️" },
  "مواد حساسة": { bg: "bg-purple-500/8", border: "border-purple-500/30", accent: "text-purple-600", icon: "🔬" },
}

const getUtilColor = (pct: number) => {
  if (pct > 90) return { text: "text-destructive", bar: "[&>div]:bg-destructive", bg: "bg-destructive/10", ring: "ring-destructive/40" }
  if (pct > 75) return { text: "text-warning", bar: "[&>div]:bg-warning", bg: "bg-warning/10", ring: "ring-warning/40" }
  if (pct > 50) return { text: "text-primary", bar: "[&>div]:bg-primary", bg: "bg-primary/10", ring: "ring-primary/40" }
  return { text: "text-success", bar: "[&>div]:bg-success", bg: "bg-success/10", ring: "ring-success/40" }
}

interface Props {
  warehouse: Warehouse
  onAddZone: () => void
  onEditZone: (zone: WarehouseZone) => void
  onDeleteZone: (zoneId: string, zoneName: string) => void
}

export function WarehouseZoneMap({ warehouse, onAddZone, onEditZone, onDeleteZone }: Props) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null)
  const [selectedZone, setSelectedZone] = useState<string | null>(null)

  const totalZoneCapacity = warehouse.zones.reduce((s, z) => s + z.capacity, 0)
  const totalZoneLoad = warehouse.zones.reduce((s, z) => s + z.currentLoad, 0)
  const overallUtil = totalZoneCapacity > 0 ? Math.round(totalZoneLoad / totalZoneCapacity * 100) : 0
  const totalShelves = warehouse.zones.reduce((s, z) => s + z.aisles * z.shelvesPerAisle, 0)

  const sel = warehouse.zones.find(z => z.id === selectedZone)

  return (
    <div className="space-y-4">
      {/* Overview Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">إجمالي المناطق</p>
            <p className="text-xl font-bold text-primary">{warehouse.zones.length}</p>
          </CardContent>
        </Card>
        <Card className={cn("border", getUtilColor(overallUtil).bg)}>
          <CardContent className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">الإشغال الكلي</p>
            <p className={cn("text-xl font-bold", getUtilColor(overallUtil).text)}>{overallUtil}%</p>
          </CardContent>
        </Card>
        <Card className="bg-success/5 border-success/20">
          <CardContent className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">إجمالي الأرفف</p>
            <p className="text-xl font-bold text-success">{totalShelves}</p>
          </CardContent>
        </Card>
        <Card className="bg-warning/5 border-warning/20">
          <CardContent className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">الحمل / السعة</p>
            <p className="text-lg font-bold text-warning">{totalZoneLoad} / {totalZoneCapacity}</p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Map */}
      <Card className="border-2 border-dashed border-muted-foreground/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-sm flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              خريطة المستودع التفاعلية
            </h4>
            <Button size="sm" variant="outline" onClick={onAddZone}>
              <Plus className="h-3.5 w-3.5 ml-1" />إضافة منطقة
            </Button>
          </div>

          {warehouse.zones.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <TooltipProvider>
                {warehouse.zones.map(z => {
                  const zUtil = z.capacity > 0 ? Math.round(z.currentLoad / z.capacity * 100) : 0
                  const colors = zoneColorMap[z.type] || zoneColorMap["تخزين عام"]
                  const utilColors = getUtilColor(zUtil)
                  const isHovered = hoveredZone === z.id
                  const isSelected = selectedZone === z.id

                  return (
                    <Tooltip key={z.id}>
                      <TooltipTrigger asChild>
                        <div
                          className={cn(
                            "rounded-xl border-2 p-3 cursor-pointer transition-all duration-200",
                            colors.bg, colors.border,
                            isHovered && "scale-[1.02] shadow-lg",
                            isSelected && "ring-2 shadow-md",
                            isSelected && utilColors.ring,
                          )}
                          onMouseEnter={() => setHoveredZone(z.id)}
                          onMouseLeave={() => setHoveredZone(null)}
                          onClick={() => setSelectedZone(isSelected ? null : z.id)}
                        >
                          {/* Zone Header */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg">{colors.icon}</span>
                              <span className={cn("text-xs font-bold", colors.accent)}>{z.type}</span>
                            </div>
                            {zUtil > 85 && <AlertTriangle className="h-3.5 w-3.5 text-destructive animate-pulse" />}
                          </div>
                          <h5 className="font-bold text-sm mb-2">{z.name}</h5>

                          {/* Shelf Grid Visualization */}
                          <div className="mb-2">
                            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(z.aisles, 6)}, 1fr)` }}>
                              {Array.from({ length: Math.min(z.aisles, 6) }).map((_, aIdx) => (
                                <div key={aIdx} className="space-y-0.5">
                                  {Array.from({ length: Math.min(z.shelvesPerAisle, 5) }).map((_, sIdx) => {
                                    const shelfIdx = aIdx * z.shelvesPerAisle + sIdx
                                    const totalSh = z.aisles * z.shelvesPerAisle
                                    const filledShelves = Math.round(totalSh * zUtil / 100)
                                    const isFilled = shelfIdx < filledShelves
                                    return (
                                      <div
                                        key={sIdx}
                                        className={cn(
                                          "h-2.5 rounded-sm border transition-colors",
                                          isFilled
                                            ? zUtil > 85 ? "bg-destructive/60 border-destructive/40" : zUtil > 70 ? "bg-warning/60 border-warning/40" : "bg-success/60 border-success/40"
                                            : "bg-muted/30 border-muted-foreground/10"
                                        )}
                                      />
                                    )
                                  })}
                                </div>
                              ))}
                            </div>
                            {z.aisles > 6 && <p className="text-[9px] text-muted-foreground mt-0.5">+{z.aisles - 6} ممرات أخرى</p>}
                          </div>

                          {/* Occupancy Bar */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-muted-foreground">{z.currentLoad}/{z.capacity}</span>
                              <span className={cn("font-bold", utilColors.text)}>{zUtil}%</span>
                            </div>
                            <Progress value={zUtil} className={cn("h-1.5", utilColors.bar)} />
                          </div>

                          {/* Temperature & Meta */}
                          <div className="flex items-center gap-2 mt-2 text-[10px] text-muted-foreground">
                            <span className="flex items-center gap-0.5"><ArrowUpDown className="h-2.5 w-2.5" />{z.aisles} ممر</span>
                            <span>{z.aisles * z.shelvesPerAisle} رف</span>
                            {z.temperature && <span className="flex items-center gap-0.5"><Thermometer className="h-2.5 w-2.5" />{z.temperature}</span>}
                          </div>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        <p className="font-bold">{z.name}</p>
                        <p>الإشغال: {zUtil}% ({z.currentLoad}/{z.capacity})</p>
                        <p>الأرفف: {z.aisles * z.shelvesPerAisle} ({z.aisles} ممر × {z.shelvesPerAisle} رف)</p>
                      </TooltipContent>
                    </Tooltip>
                  )
                })}
              </TooltipProvider>
            </div>
          ) : (
            <div className="text-center py-10 text-muted-foreground">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>لا توجد مناطق - أضف منطقة جديدة</p>
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t text-[10px]">
            {Object.entries(zoneColorMap).map(([type, c]) => (
              <span key={type} className="flex items-center gap-1">
                <span>{c.icon}</span>
                <span className={c.accent}>{type}</span>
              </span>
            ))}
            <span className="mr-3 border-r pr-3" />
            <span className="flex items-center gap-1"><div className="w-3 h-2 rounded-sm bg-success/60" />متاح</span>
            <span className="flex items-center gap-1"><div className="w-3 h-2 rounded-sm bg-warning/60" />مرتفع</span>
            <span className="flex items-center gap-1"><div className="w-3 h-2 rounded-sm bg-destructive/60" />حرج</span>
            <span className="flex items-center gap-1"><div className="w-3 h-2 rounded-sm bg-muted/30 border border-muted-foreground/10" />فارغ</span>
          </div>
        </CardContent>
      </Card>

      {/* Selected Zone Detail */}
      {sel && (
        <Card className="border-primary/30 bg-primary/3 animate-in slide-in-from-top-2 duration-200">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-bold flex items-center gap-2">
                  <span className="text-lg">{zoneColorMap[sel.type]?.icon}</span>
                  {sel.name}
                </h4>
                <p className="text-xs text-muted-foreground font-mono">{sel.id}</p>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => onEditZone(sel)}><Edit className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => onDeleteZone(sel.id, sel.name)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>

            {/* Detailed shelf visualization */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4">
              <div className="bg-background rounded-lg p-2 text-center border">
                <p className="text-[10px] text-muted-foreground">النوع</p>
                <Badge className={cn("mt-1 text-[10px]", 
                  sel.type === "تخزين عام" ? "bg-primary/15 text-primary" : 
                  sel.type === "تبريد" ? "bg-blue-500/15 text-blue-600" :
                  sel.type === "مواد خطرة" ? "bg-destructive/15 text-destructive" :
                  sel.type === "تخزين ثقيل" ? "bg-warning/15 text-warning" : "bg-purple-500/15 text-purple-600"
                )}>{sel.type}</Badge>
              </div>
              <div className="bg-background rounded-lg p-2 text-center border">
                <p className="text-[10px] text-muted-foreground">الممرات</p>
                <p className="font-bold text-lg">{sel.aisles}</p>
              </div>
              <div className="bg-background rounded-lg p-2 text-center border">
                <p className="text-[10px] text-muted-foreground">الأرفف</p>
                <p className="font-bold text-lg">{sel.aisles * sel.shelvesPerAisle}</p>
              </div>
              <div className="bg-background rounded-lg p-2 text-center border">
                <p className="text-[10px] text-muted-foreground">الحمل</p>
                <p className={cn("font-bold text-lg", getUtilColor(sel.capacity > 0 ? Math.round(sel.currentLoad / sel.capacity * 100) : 0).text)}>
                  {sel.currentLoad}/{sel.capacity}
                </p>
              </div>
            </div>

            {/* Full shelf grid for selected zone */}
            <div className="bg-background rounded-lg p-3 border">
              <p className="text-xs font-bold mb-2">مخطط الأرفف التفصيلي (ممرات × أرفف)</p>
              <div className="overflow-x-auto">
                <div className="inline-grid gap-1.5" style={{ gridTemplateColumns: `auto repeat(${sel.shelvesPerAisle}, 1fr)` }}>
                  {/* Header */}
                  <div className="text-[9px] text-muted-foreground p-1" />
                  {Array.from({ length: sel.shelvesPerAisle }).map((_, s) => (
                    <div key={s} className="text-[9px] text-muted-foreground text-center p-1">رف {s + 1}</div>
                  ))}
                  {/* Rows */}
                  {Array.from({ length: sel.aisles }).map((_, a) => (
                    <>
                      <div key={`label-${a}`} className="text-[9px] text-muted-foreground p-1 whitespace-nowrap">ممر {a + 1}</div>
                      {Array.from({ length: sel.shelvesPerAisle }).map((_, s) => {
                        const idx = a * sel.shelvesPerAisle + s
                        const total = sel.aisles * sel.shelvesPerAisle
                        const filled = Math.round(total * (sel.capacity > 0 ? sel.currentLoad / sel.capacity : 0))
                        const isFilled = idx < filled
                        const zUtil = sel.capacity > 0 ? Math.round(sel.currentLoad / sel.capacity * 100) : 0
                        return (
                          <div
                            key={`${a}-${s}`}
                            className={cn(
                              "h-5 w-10 rounded border text-[8px] flex items-center justify-center transition-colors",
                              isFilled
                                ? zUtil > 85 ? "bg-destructive/50 border-destructive/30 text-destructive-foreground" : zUtil > 70 ? "bg-warning/50 border-warning/30" : "bg-success/50 border-success/30"
                                : "bg-muted/20 border-muted-foreground/10"
                            )}
                          >
                            {isFilled ? "■" : "□"}
                          </div>
                        )
                      })}
                    </>
                  ))}
                </div>
              </div>
            </div>

            {sel.temperature && (
              <div className="flex items-center gap-2 mt-3 text-sm bg-blue-500/5 rounded-lg p-2 border border-blue-500/20">
                <Thermometer className="h-4 w-4 text-blue-500" />
                <span className="text-muted-foreground">درجة الحرارة المطلوبة:</span>
                <span className="font-bold text-blue-600">{sel.temperature}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
