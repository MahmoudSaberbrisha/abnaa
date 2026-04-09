import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Plus, Monitor, Car, Armchair, Package, Wrench, Smartphone, Printer, Building } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AddCategoryDialogProps {
  children: React.ReactNode
}

const iconOptions = [
  { value: "Monitor", label: "شاشة", icon: Monitor },
  { value: "Car", label: "سيارة", icon: Car },
  { value: "Armchair", label: "أثاث", icon: Armchair },
  { value: "Package", label: "طرد", icon: Package },
  { value: "Wrench", label: "أدوات", icon: Wrench },
  { value: "Smartphone", label: "هاتف", icon: Smartphone },
  { value: "Printer", label: "طابعة", icon: Printer },
  { value: "Building", label: "مبنى", icon: Building },
]

const colorOptions = [
  { value: "primary", label: "أخضر أساسي", class: "bg-primary text-primary-foreground" },
  { value: "secondary", label: "رمادي ثانوي", class: "bg-secondary text-secondary-foreground" },
  { value: "accent", label: "برتقالي", class: "bg-accent text-accent-foreground" },
  { value: "warning", label: "أصفر تحذيري", class: "bg-warning text-warning-foreground" },
  { value: "success", label: "أخضر نجاح", class: "bg-success text-success-foreground" },
]

export function AddCategoryDialog({ children }: AddCategoryDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    icon: "",
    color: "",
    defaultAge: "",
    depreciationRate: "",
    description: "",
    isActive: true,
  })
  const { toast } = useToast()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // التحقق من البيانات المطلوبة
    if (!formData.name || !formData.code || !formData.icon || !formData.color) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      })
      return
    }

    // محاكاة إضافة التصنيف
    console.log("إضافة تصنيف:", formData)
    
    toast({
      title: "تم إضافة التصنيف بنجاح",
      description: `تم إنشاء التصنيف "${formData.name}" بالكود ${formData.code}`,
    })
    
    // إعادة تعيين النموذج وإغلاق Dialog
    setFormData({
      name: "",
      code: "",
      icon: "",
      color: "",
      defaultAge: "",
      depreciationRate: "",
      description: "",
      isActive: true,
    })
    setOpen(false)
  }

  const generateCode = () => {
    if (formData.name) {
      // توليد كود تلقائي من الاسم
      const arabicToEnglish: { [key: string]: string } = {
        'أ': 'A', 'ب': 'B', 'ت': 'T', 'ث': 'TH', 'ج': 'J', 'ح': 'H', 'خ': 'KH',
        'د': 'D', 'ذ': 'DH', 'ر': 'R', 'ز': 'Z', 'س': 'S', 'ش': 'SH', 'ص': 'S',
        'ض': 'D', 'ط': 'T', 'ظ': 'Z', 'ع': 'A', 'غ': 'GH', 'ف': 'F', 'ق': 'Q',
        'ك': 'K', 'ل': 'L', 'م': 'M', 'ن': 'N', 'ه': 'H', 'و': 'W', 'ي': 'Y'
      }
      
      const code = formData.name
        .split(' ')
        .map(word => {
          const firstChar = word[0]
          return arabicToEnglish[firstChar] || firstChar.toUpperCase()
        })
        .join('')
        .substring(0, 4)
      
      setFormData(prev => ({ ...prev, code }))
    }
  }

  const selectedIcon = iconOptions.find(option => option.value === formData.icon)
  const selectedColor = colorOptions.find(option => option.value === formData.color)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-right flex items-center gap-2">
            <Plus className="h-5 w-5" />
            إضافة تصنيف جديد
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* معاينة التصنيف */}
          {formData.name && formData.icon && formData.color && (
            <div className="p-4 border border-border rounded-lg bg-muted/30">
              <Label className="text-sm font-medium mb-2 block">معاينة التصنيف</Label>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl ${selectedColor?.class} flex items-center justify-center`}>
                  {selectedIcon && <selectedIcon.icon className="h-6 w-6" />}
                </div>
                <div>
                  <div className="font-medium">{formData.name}</div>
                  <div className="text-sm text-muted-foreground">كود: {formData.code}</div>
                </div>
              </div>
            </div>
          )}

          <div className="form-section-header primary">البيانات الأساسية</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* اسم التصنيف */}
            <div className="space-y-2">
              <Label htmlFor="name">اسم التصنيف *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="مثال: أجهزة إلكترونية"
                required
              />
            </div>

            {/* كود التصنيف */}
            <div className="space-y-2">
              <Label htmlFor="code">كود التصنيف *</Label>
              <div className="flex gap-2">
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="ELEC"
                  required
                />
                <Button type="button" variant="outline" size="sm" onClick={generateCode}>
                  توليد
                </Button>
              </div>
            </div>

            {/* أيقونة التصنيف */}
            <div className="space-y-2">
              <Label>أيقونة التصنيف *</Label>
              <Select value={formData.icon} onValueChange={(value) => setFormData(prev => ({ ...prev, icon: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر أيقونة">
                    {selectedIcon && (
                      <div className="flex items-center gap-2">
                        <selectedIcon.icon className="h-4 w-4" />
                        {selectedIcon.label}
                      </div>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {iconOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="h-4 w-4" />
                        {option.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* لون التصنيف */}
            <div className="space-y-2">
              <Label>لون التصنيف *</Label>
              <Select value={formData.color} onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر لون">
                    {selectedColor && (
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded ${selectedColor.class}`}></div>
                        {selectedColor.label}
                      </div>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {colorOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded ${option.class}`}></div>
                        {option.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </div>
          <div className="form-section-header secondary">بيانات الإهلاك</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* العمر الافتراضي */}
            <div className="space-y-2">
              <Label htmlFor="defaultAge">العمر الافتراضي (بالسنوات)</Label>
              <Input
                id="defaultAge"
                type="number"
                value={formData.defaultAge}
                onChange={(e) => setFormData(prev => ({ ...prev, defaultAge: e.target.value }))}
                placeholder="5"
                min="1"
                max="50"
              />
            </div>

            {/* نسبة الإهلاك */}
            <div className="space-y-2">
              <Label htmlFor="depreciationRate">نسبة الإهلاك السنوية (%)</Label>
              <Input
                id="depreciationRate"
                type="number"
                value={formData.depreciationRate}
                onChange={(e) => setFormData(prev => ({ ...prev, depreciationRate: e.target.value }))}
                placeholder="20"
                min="0"
                max="100"
                step="0.1"
              />
            </div>
          </div>

          <div className="form-section-header accent">معلومات إضافية</div>
          {/* وصف التصنيف */}
          <div className="space-y-2">
            <Label htmlFor="description">وصف التصنيف</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="وصف مختصر للتصنيف..."
              rows={3}
            />
          </div>

          {/* حالة التصنيف */}
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <Label className="font-medium">حالة التصنيف</Label>
              <p className="text-sm text-muted-foreground">
                تفعيل أو إلغاء تفعيل التصنيف
              </p>
            </div>
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
            />
          </div>

          {/* أزرار التحكم */}
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              <Plus className="h-4 w-4 mr-2" />
              إضافة التصنيف
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}