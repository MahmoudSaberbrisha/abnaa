import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  Users, Plus, Pencil, Shield, Eye, UserCog,
  CheckCircle2, XCircle, Search, Lock, Key, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ─── Roles ───
interface Role {
  id: string
  name: string
  description: string
  usersCount: number
  permissions: string[]
  isSystem: boolean
  status: "نشط" | "معطّل"
}

const mockRoles: Role[] = [
  {
    id: "ROLE-001", name: "مدير الأصول", description: "صلاحيات كاملة لإدارة الأصول الثابتة",
    usersCount: 2, isSystem: true, status: "نشط",
    permissions: ["عرض الأصول", "إضافة أصل", "تعديل أصل", "حذف أصل", "إدارة العهد", "إدارة الجرد", "إدارة الاستبعاد", "التقارير", "الإعدادات"]
  },
  {
    id: "ROLE-002", name: "محاسب الأصول", description: "إدارة الإهلاكات والقيود المحاسبية",
    usersCount: 3, isSystem: true, status: "نشط",
    permissions: ["عرض الأصول", "إدارة الإهلاك", "إقفال شهري", "التقارير المالية", "إعادة التقييم"]
  },
  {
    id: "ROLE-003", name: "مسؤول الجرد", description: "إجراء عمليات الجرد ومسح الأصول",
    usersCount: 5, isSystem: false, status: "نشط",
    permissions: ["عرض الأصول", "مسح QR", "تسجيل الجرد", "تقارير الجرد"]
  },
  {
    id: "ROLE-004", name: "مسؤول المستودع", description: "استلام الأصول الجديدة وتسليمها",
    usersCount: 2, isSystem: false, status: "نشط",
    permissions: ["عرض الأصول", "استلام أصل", "تسليم عهدة", "تقارير المستودع"]
  },
  {
    id: "ROLE-005", name: "مدير القسم", description: "عرض أصول القسم وطلب الحركات",
    usersCount: 12, isSystem: true, status: "نشط",
    permissions: ["عرض أصول القسم", "طلب نقل", "طلب صيانة", "تقارير القسم"]
  },
  {
    id: "ROLE-006", name: "عارض فقط", description: "صلاحية العرض فقط بدون أي تعديل",
    usersCount: 8, isSystem: true, status: "نشط",
    permissions: ["عرض الأصول", "عرض التقارير"]
  },
]

// ─── Users ───
interface SystemUser {
  id: string
  name: string
  email: string
  department: string
  role: string
  lastLogin: string
  status: "نشط" | "معلّق" | "غير نشط"
}

const mockUsers: SystemUser[] = [
  { id: "USR-001", name: "عبدالله القحطاني", email: "a.qahtani@abnaa.org", department: "إدارة الأصول", role: "مدير الأصول", lastLogin: "2024-12-28 09:30", status: "نشط" },
  { id: "USR-002", name: "فهد الشمري", email: "f.shamri@abnaa.org", department: "تقنية المعلومات", role: "مدير الأصول", lastLogin: "2024-12-28 08:15", status: "نشط" },
  { id: "USR-003", name: "خالد العمري", email: "k.omari@abnaa.org", department: "المالية", role: "محاسب الأصول", lastLogin: "2024-12-27 14:00", status: "نشط" },
  { id: "USR-004", name: "سارة الحربي", email: "s.harbi@abnaa.org", department: "المالية", role: "محاسب الأصول", lastLogin: "2024-12-28 07:45", status: "نشط" },
  { id: "USR-005", name: "محمد الغامدي", email: "m.ghamdi@abnaa.org", department: "العمليات", role: "مسؤول الجرد", lastLogin: "2024-12-26 11:00", status: "نشط" },
  { id: "USR-006", name: "سعود العتيبي", email: "s.otaibi@abnaa.org", department: "المستودعات", role: "مسؤول المستودع", lastLogin: "2024-12-28 10:00", status: "نشط" },
  { id: "USR-007", name: "أحمد الزهراني", email: "a.zahrani@abnaa.org", department: "الصيانة", role: "مسؤول الجرد", lastLogin: "2024-12-25 16:30", status: "معلّق" },
  { id: "USR-008", name: "يوسف المالكي", email: "y.malki@abnaa.org", department: "المشاريع", role: "مدير القسم", lastLogin: "2024-12-20 09:00", status: "نشط" },
]

const statusColors: Record<string, string> = {
  "نشط": "bg-success/10 text-success border-success/20",
  "معلّق": "bg-warning/10 text-warning border-warning/20",
  "معطّل": "bg-muted text-muted-foreground",
  "غير نشط": "bg-muted text-muted-foreground",
}

export default function UserRoleSettings() {
  const [userSearch, setUserSearch] = useState("")
  const filteredUsers = mockUsers.filter(u =>
    u.name.includes(userSearch) || u.email.includes(userSearch) || u.department.includes(userSearch)
  )

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات UserRoleSettings الذكية`



  return (
    <Layout title="المستخدمين والصلاحيات" subtitle="إدارة الأدوار والصلاحيات ومستخدمي نظام الأصول الثابتة">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <StatCard title="إجمالي المستخدمين" value={mockUsers.length} icon={Users} variant="blue" />
          <StatCard title="مستخدمون نشطون" value={mockUsers.filter(u => u.status === "نشط").length} icon={CheckCircle2} variant="green" />
          <StatCard title="الأدوار" value={mockRoles.length} icon={Shield} variant="yellow" />
          <StatCard title="أدوار النظام" value={mockRoles.filter(r => r.isSystem).length} icon={Lock} variant="info" />
        </div>

        <Tabs defaultValue="roles" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 h-auto">
            <TabsTrigger value="roles" className="gap-2 py-2.5">
              <Shield className="h-4 w-4" /> الأدوار والصلاحيات
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2 py-2.5">
              <Users className="h-4 w-4" /> المستخدمون
            </TabsTrigger>
          </TabsList>

          {/* ─── Roles Tab ─── */}
          <TabsContent value="roles" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => toast.info("إضافة دور قيد التطوير")}>
                <Plus className="h-4 w-4 ml-1" /> إضافة دور
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockRoles.map(role => (
                <Card key={role.id} className="shadow-elegant hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Shield className="h-4 w-4 text-primary" />
                          {role.name}
                        </CardTitle>
                        <p className="text-[10px] text-muted-foreground mt-1">{role.id}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {role.isSystem && <Badge variant="outline" className="text-[10px] bg-primary/5"><Lock className="h-2.5 w-2.5 ml-0.5" /> نظام</Badge>}
                        <Badge variant="outline" className={statusColors[role.status]}>{role.status}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">{role.description}</p>

                    <div>
                      <span className="text-xs font-medium text-muted-foreground">الصلاحيات:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {role.permissions.map(p => (
                          <Badge key={p} variant="secondary" className="text-[10px]">
                            <Key className="h-2.5 w-2.5 ml-0.5" />
                            {p}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        <span>{role.usersCount} مستخدم</span>
                      </div>
                      <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => toast.info("تعديل الدور قيد التطوير")}>
                        <Pencil className="h-3 w-3 ml-1" /> تعديل
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* ─── Users Tab ─── */}
          <TabsContent value="users" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو البريد أو القسم..." value={userSearch} onChange={e => setUserSearch(e.target.value)} className="pr-9" />
              </div>
              <Button onClick={() => toast.info("إضافة مستخدم قيد التطوير")}>
                <Plus className="h-4 w-4 ml-1" /> إضافة مستخدم
              </Button>
            </div>
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الكود</TableHead>
                      <TableHead className="text-right">الاسم</TableHead>
                      <TableHead className="text-right">البريد</TableHead>
                      <TableHead className="text-right">القسم</TableHead>
                      <TableHead className="text-right">الدور</TableHead>
                      <TableHead className="text-right">آخر دخول</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right w-[80px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-mono text-primary text-xs">{u.id}</TableCell>
                        <TableCell className="font-medium text-sm">{u.name}</TableCell>
                        <TableCell className="text-sm" dir="ltr">{u.email}</TableCell>
                        <TableCell className="text-sm">{u.department}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs bg-primary/5">{u.role}</Badge></TableCell>
                        <TableCell className="text-xs text-muted-foreground" dir="ltr">{u.lastLogin}</TableCell>
                        <TableCell><Badge variant="outline" className={statusColors[u.status]}>{u.status}</Badge></TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onEdit={() => toast.info("تعديل المستخدم قيد التطوير")}
                            onView={() => toast.info("عرض الصلاحيات قيد التطوير")}
                            hide={["delete", "attachments", "print"]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      
        <PageAIAnalysisPanel title="تحليلات UserRoleSettings الذكية" actions={aiActions} buildContext={buildContext} />
</div>
      </Layout>
  )
}
