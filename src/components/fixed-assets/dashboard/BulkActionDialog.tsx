import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/hooks/use-toast"
import { locations, departments } from "@/utils/assetHelpers"
import { CheckCircle } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: string
  assets: { id: string; name: string; detail: string }[]
}

export function BulkActionDialog({ open, onOpenChange, type, assets }: Props) {
  const [value, setValue] = useState("")

  const isLocation = type === "no-location"
  const title = isLocation ? "تعيين موقع جماعي" : "إنشاء محضر عهدة جماعي"
  const label = isLocation ? "الموقع" : "المستحفظ"
  const options = isLocation ? locations : [
    "أحمد محمد علي", "سارة عبد الله", "خالد إبراهيم",
    "فاطمة الزهراني", "محمد العتيبي", "نورة السعيد"
  ]

  const handleApply = () => {
    if (!value) return
    toast({
      title: "تم التنفيذ بنجاح ✓",
      description: `تم ${isLocation ? "تعيين الموقع" : "تعيين المستحفظ"} «${value}» لـ ${assets.length} أصل`,
    })
    setValue("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            سيتم تطبيق القيمة المختارة على {assets.length} أصل دفعة واحدة
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">{label}</label>
            <Select value={value} onValueChange={setValue}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder={`اختر ${label}`} />
              </SelectTrigger>
              <SelectContent>
                {options.map(o => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-2">الأصول المتأثرة ({assets.length})</p>
            <ScrollArea className="max-h-[200px] border rounded-lg p-2">
              <div className="space-y-1.5">
                {assets.map(a => (
                  <div key={a.id} className="flex items-center gap-2 text-xs">
                    <Badge variant="outline" className="text-[10px] font-mono">{a.id}</Badge>
                    <span className="truncate">{a.name}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleApply} disabled={!value} className="gap-1">
            <CheckCircle className="h-4 w-4" /> تطبيق على الكل
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
