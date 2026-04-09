import { Layout } from "@/components/Layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table"
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2,
  Package,
  Monitor,
  Car,
  Armchair,
  Wrench, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AddCategoryDialog } from "@/components/AddCategoryDialog"
import { useToast } from "@/hooks/use-toast"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// بيانات وهمية للتصنيفات
const categories = [
  {
    id: "CAT-001",
    name: "أجهزة إلكترونية",
    code: "ELEC",
    icon: Monitor,
    color: "bg-primary text-primary-foreground",
    defaultAge: "3 سنوات",
    depreciationRate: "33%",
    assetCount: 45,
    status: "نشط",
    description: "جميع الأجهزة الإلكترونية والحاسوبية"
  },
  {
    id: "CAT-002",
    name: "أثاث مكتبي",
    code: "FURN",
    icon: Armchair,
    color: "bg-secondary text-secondary-foreground",
    defaultAge: "10 سنوات",
    depreciationRate: "10%",
    assetCount: 32,
    status: "نشط",
    description: "المكاتب والكراسي والخزائن"
  },
  {
    id: "CAT-003",
    name: "مركبات",
    code: "VEHI",
    icon: Car,
    color: "bg-accent text-accent-foreground",
    defaultAge: "5 سنوات",
    depreciationRate: "20%",
    assetCount: 12,
    status: "نشط",
    description: "السيارات والمركبات الرسمية"
  },
  {
    id: "CAT-004",
    name: "معدات وأدوات",
    code: "EQUI",
    icon: Wrench,
    color: "bg-warning text-warning-foreground",
    defaultAge: "7 سنوات",
    depreciationRate: "15%",
    assetCount: 8,
    status: "نشط",
    description: "المعدات والأدوات المختلفة"
  }
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "نشط":
      return "bg-success text-success-foreground"
    case "غير نشط":
      return "bg-muted text-muted-foreground"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export default function Categories() {
  const { toast } = useToast()

  const handleEdit = (categoryId: string) => {
    toast({
      title: "تعديل التصنيف",
      description: `سيتم فتح نموذج تعديل التصنيف ${categoryId}`,
    })
  }

  const handleDelete = (categoryId: string) => {
    toast({
      title: "حذف التصنيف",
      description: `تم حذف التصنيف ${categoryId}`,
      variant: "destructive",
    })
  }

  const handleViewAssets = (categoryId: string) => {
    toast({
      title: "عرض الأصول",
      description: `سيتم عرض جميع الأصول في التصنيف ${categoryId}`,
    })
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الفئات`



  return (
    <Layout 
      title="إدارة التصنيفات"
      subtitle="تصنيفات وأنواع الأصول الثابتة"
    >
      <div className="space-y-6" dir="rtl">
        {/* شريط الأدوات العلوي */}
        <Card className="shadow-elegant">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
              <div className="grid grid-flow-col auto-cols-max gap-4 items-center">
                <div className="relative min-w-[200px] max-w-md">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="البحث في التصنيفات..."
                    className="pr-10"
                  />
                </div>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  تصفية
                </Button>
              </div>
              
              <AddCategoryDialog>
                <Button size="sm" className="btn-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  إضافة تصنيف جديد
                </Button>
              </AddCategoryDialog>
            </div>
          </CardContent>
        </Card>

        {/* بطاقات التصنيفات */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => {
            const IconComponent = category.icon
            return (
              <Card key={category.id} className="shadow-elegant hover:shadow-strong transition-smooth">
                <CardContent className="p-6">
                   <div className="grid grid-cols-[1fr_auto] items-center mb-4">
                    <div className={`w-12 h-12 rounded-xl ${category.color} grid place-items-center`}>
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <Badge className={getStatusColor(category.status)}>
                      {category.status}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-bold text-lg">{category.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      كود: {category.code}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {category.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-border space-y-2">
                    <div className="grid grid-cols-2 text-sm">
                      <span className="text-muted-foreground">عدد الأصول:</span>
                      <span className="font-medium">{category.assetCount}</span>
                    </div>
                    <div className="grid grid-cols-2 text-sm">
                      <span className="text-muted-foreground">العمر الافتراضي:</span>
                      <span className="font-medium">{category.defaultAge}</span>
                    </div>
                    <div className="grid grid-cols-2 text-sm">
                      <span className="text-muted-foreground">معدل الإهلاك:</span>
                      <span className="font-medium">{category.depreciationRate}</span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <RowActionsMenu
                      onEdit={() => handleEdit(category.id)}
                      onDelete={() => handleDelete(category.id)}
                      extraActions={[
                        { label: "عرض الأصول", icon: <Package className="h-3.5 w-3.5" />, onClick: () => handleViewAssets(category.id) }
                      ]}
                    />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* جدول التصنيفات التفصيلي */}
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle>جدول التصنيفات التفصيلي</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">كود التصنيف</TableHead>
                    <TableHead className="text-right">اسم التصنيف</TableHead>
                    <TableHead className="text-right">الأيقونة</TableHead>
                    <TableHead className="text-right">العمر الافتراضي</TableHead>
                    <TableHead className="text-right">نسبة الإهلاك</TableHead>
                    <TableHead className="text-right">عدد الأصول</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((category) => {
                    const IconComponent = category.icon
                    return (
                      <TableRow key={category.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium text-primary">
                          {category.code}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{category.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {category.description}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={`w-8 h-8 rounded-lg ${category.color} grid place-items-center`}>
                            <IconComponent className="h-4 w-4" />
                          </div>
                        </TableCell>
                        <TableCell>{category.defaultAge}</TableCell>
                        <TableCell>{category.depreciationRate}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{category.assetCount}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(category.status)}>
                            {category.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onEdit={() => handleEdit(category.id)}
                            onDelete={() => handleDelete(category.id)}
                            extraActions={[
                              { label: "عرض الأصول", icon: <Package className="h-3.5 w-3.5" />, onClick: () => handleViewAssets(category.id) }
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات الفئات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}