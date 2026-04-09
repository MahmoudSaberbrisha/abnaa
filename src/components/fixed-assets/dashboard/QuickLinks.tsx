import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Package, ShieldCheck, ArrowRight, Clock, TrendingDown } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Asset } from "@/utils/assetHelpers"
import { useAcquisitions, useMovements, useWarranties } from "@/hooks/useAssetsData"

interface Props {
  assets: Asset[]
  depPercent: number
}

export function QuickLinks({ assets, depPercent }: Props) {
  const navigate = useNavigate()
  const { data: acquisitions = [] } = useAcquisitions()
  const { data: movements = [] } = useMovements()
  const { data: warranties = [] } = useWarranties()

  const links = [
    { title: "سجل الأصول", icon: FileText, url: "/fixed-assets/register", count: assets.length },
    { title: "طلبات الاقتناء", icon: Package, url: "/fixed-assets/acquisition", count: acquisitions.length },
    { title: "الجرد", icon: ShieldCheck, url: "/fixed-assets/inventory", count: 0 },
    { title: "الحركات", icon: ArrowRight, url: "/fixed-assets/movements", count: movements.length },
    { title: "العقود والضمان", icon: Clock, url: "/fixed-assets/warranties", count: warranties.length },
    { title: "الإهلاك", icon: TrendingDown, url: "/fixed-assets/accounting", count: `${depPercent.toFixed(0)}%` },
  ]

  return (
    <Card className="shadow-elegant h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">الوصول السريع</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {links.map(link => (
            <button
              key={link.url}
              onClick={() => navigate(link.url)}
              className="flex items-center gap-3 p-3.5 rounded-xl border hover:border-primary/40 hover:bg-primary/5 transition-all text-right"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 grid place-items-center flex-shrink-0">
                <link.icon className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium">{link.title}</p>
                <p className="text-lg font-bold text-primary">{link.count}</p>
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
