import { useState, useCallback, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { TrackingStats } from "@/components/fixed-assets/tracking/TrackingStats"
import { TrackingTabs } from "@/components/fixed-assets/tracking/TrackingTabs"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import { Tag, TrendingUp, AlertTriangle, BarChart3 } from "lucide-react"

const trackingAIActions: AIQuickAction[] = [
  { id: "coverage", label: "تحليل تغطية الترميز", icon: Tag, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل نسبة تغطية ترميز الأصول (باركود، QR، RFID) وحدد الأصول غير المرمزة واقترح خطة ترميز شاملة حسب التصنيفات" },
  { id: "tracking", label: "كفاءة التتبع", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "قيّم كفاءة نظام تتبع الأصول لكل تصنيف وقدم توصيات لتحسين التتبع باستخدام التقنيات المناسبة" },
  { id: "gaps", label: "فجوات الترميز", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد فجوات الترميز والتتبع حسب التصنيف واقترح حلولاً عملية لسدها" },
  { id: "best-practices", label: "أفضل الممارسات", icon: BarChart3, color: "text-info", bgColor: "bg-info/10", prompt: "قدم توصيات بأفضل الممارسات لترميز وتتبع الأصول حسب نوع التصنيف (إلكترونيات، أثاث، معدات، مركبات)" },
]

export default function AssetTracking() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const categories = useMemo(() => {
    const cats = [...new Set(allAssets.map(a => a.category))]
    return cats.sort()
  }, [allAssets])

  const categoryStats = useMemo(() => {
    return categories.map(cat => {
      const assets = allAssets.filter(a => a.category === cat)
      const totalUnits = assets.reduce((s, a) => s + (a.quantity || 1), 0)
      const withBarcode = assets.filter(a => a.barcode).length
      const withRFID = Math.floor(assets.length * 0.6)
      return { category: cat, total: assets.length, totalUnits, withBarcode, withQR: assets.length, withRFID, untagged: Math.max(0, assets.length - withBarcode) }
    })
  }, [categories, allAssets])

  const stats = useMemo(() => ({
    totalAssets: allAssets.length,
    totalUnits: allAssets.reduce((s, a) => s + (a.quantity || 1), 0),
    withBarcode: allAssets.filter(a => a.barcode).length,
    withQR: allAssets.length,
    withRFID: Math.floor(allAssets.length * 0.6),
    untagged: Math.floor(allAssets.length * 0.1),
    coverageRate: allAssets.length > 0 ? ((allAssets.filter(a => a.barcode).length / allAssets.length) * 100) : 0,
  }), [allAssets])

  const filteredAssets = useMemo(() => {
    return allAssets.filter(a => {
      const matchesSearch = !searchQuery || a.name.includes(searchQuery) || a.id.includes(searchQuery) || a.barcode.includes(searchQuery)
      const matchesCategory = selectedCategory === "all" || a.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [searchQuery, selectedCategory, allAssets])

  const buildTrackingAIContext = useCallback(() => {
    return JSON.stringify({
      totalAssets: stats.totalAssets,
      totalUnits: stats.totalUnits,
      withBarcode: stats.withBarcode,
      withQR: stats.withQR,
      withRFID: stats.withRFID,
      untagged: stats.untagged,
      coverageRate: stats.coverageRate.toFixed(1) + "%",
      categoryBreakdown: categoryStats,
      assets: allAssets.slice(0, 15).map(a => ({
        id: a.id, name: a.name, barcode: a.barcode, status: a.status,
        location: a.location, category: a.category, subCategory: a.subCategory,
        quantity: a.quantity || 1,
      })),
    }, null, 2)
  }, [stats, categoryStats])

  return (
    <Layout title="ترميز وتتبع الأصول" subtitle="إدارة Barcode / QR Code / RFID حسب التصنيفات">
      <div className="space-y-6">
        <TrackingStats stats={stats} categoryStats={categoryStats} />

        <TrackingTabs
          filteredAssets={filteredAssets}
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryStats={categoryStats}
        />

        <PageAIAnalysisPanel
          title="تحليلات التتبع الذكية"
          actions={trackingAIActions}
          buildContext={buildTrackingAIContext}
        />
      </div>
    </Layout>
  )
}
