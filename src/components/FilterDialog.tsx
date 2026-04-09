import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Filter, X } from "lucide-react"

interface FilterDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApplyFilter: (filters: any) => void
}

const categories = [
  { id: "ELEC", name: "أجهزة إلكترونية" },
  { id: "FURN", name: "أثاث مكتبي" },
  { id: "VEHI", name: "مركبات" },
  { id: "EQUI", name: "معدات وأدوات" }
]

const locations = [
  { id: "B1F1", name: "المبنى الرئيسي - الطابق الأول" },
  { id: "B1F2", name: "المبنى الرئيسي - الطابق الثاني" },
  { id: "B2F1", name: "المبنى الإداري - الطابق الأول" },
  { id: "STORE", name: "المستودع" }
]

const statuses = [
  { id: "نشط", name: "نشط" },
  { id: "صيانة", name: "قيد الصيانة" },
  { id: "معطل", name: "معطل" },
  { id: "مستودع", name: "في المستودع" }
]

export function FilterDialog({ open, onOpenChange, onApplyFilter }: FilterDialogProps) {
  const [filters, setFilters] = useState({
    category: "",
    location: "",
    status: "",
    purchaseDateFrom: "",
    purchaseDateTo: "",
    valueFrom: "",
    valueTo: ""
  })

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleApply = () => {
    onApplyFilter(filters)
    onOpenChange(false)
  }

  const handleReset = () => {
    const emptyFilters = {
      category: "",
      location: "",
      status: "",
      purchaseDateFrom: "",
      purchaseDateTo: "",
      valueFrom: "",
      valueTo: ""
    }
    setFilters(emptyFilters)
    onApplyFilter(emptyFilters)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            تصفية الأصول
          </DialogTitle>
          <DialogDescription>
            استخدم المرشحات أدناه لتصفية قائمة الأصول
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">معايير التصفية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">التصنيف</Label>
                  <Select value={filters.category} onValueChange={(value) => handleFilterChange("category", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="جميع التصنيفات" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">الموقع</Label>
                  <Select value={filters.location} onValueChange={(value) => handleFilterChange("location", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="جميع المواقع" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">الحالة</Label>
                  <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="جميع الحالات" />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((status) => (
                        <SelectItem key={status.id} value={status.id}>
                          {status.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>تاريخ الشراء من</Label>
                  <Input
                    type="date"
                    value={filters.purchaseDateFrom}
                    onChange={(e) => handleFilterChange("purchaseDateFrom", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>تاريخ الشراء إلى</Label>
                  <Input
                    type="date"
                    value={filters.purchaseDateTo}
                    onChange={(e) => handleFilterChange("purchaseDateTo", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>القيمة من (ريال)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={filters.valueFrom}
                    onChange={(e) => handleFilterChange("valueFrom", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>القيمة إلى (ريال)</Label>
                  <Input
                    type="number"
                    placeholder="999999"
                    value={filters.valueTo}
                    onChange={(e) => handleFilterChange("valueTo", e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="flex items-center justify-between">
          <Button variant="outline" onClick={handleReset}>
            <X className="h-4 w-4 mr-2" />
            إعادة تعيين
          </Button>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button onClick={handleApply}>
              تطبيق المرشحات
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}