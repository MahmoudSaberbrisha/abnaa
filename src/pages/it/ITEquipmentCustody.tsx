import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Shield, Search, Package, CheckCircle2, Clock, AlertTriangle,
  FileText, User, Monitor, Laptop, Printer, Server, Smartphone,
  HardDrive, Wifi, Eye, Play, ShieldCheck, Loader2, DollarSign, Zap,
  FilePlus2, SearchCheck, Stamp, Star, Lock, CalendarClock, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import {
  useITEquipmentRequests, useUpdateITEquipmentRequest,
  type ITEquipmentRequest
} from "@/hooks/useITEquipmentRequests"
import { supabase } from "@/integrations/supabase/client"
import { CustodyHandoverDialog, type CustodyFormData } from "@/components/it/CustodyHandoverDialog"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const custodyWorkflowStages: WorkflowStage[] = [
  { key: "approved", label: "طلب معتمد", icon: Stamp, desc: "الطلبات المعتمدة الجاهزة للصرف", responsible: "مدير القسم" },
  { key: "custody", label: "تعبئة نموذج العهدة", icon: FileText, desc: "تعبئة بيانات الجهاز والمستلم", responsible: "فني التقنية" },
  { key: "handover", label: "تسليم الجهاز", icon: Play, desc: "صرف وتسليم الجهاز فعلياً", responsible: "المستودع / التقنية" },
  { key: "confirm", label: "تأكيد الاستلام", icon: CheckCircle2, desc: "تأكيد استلام الموظف للعهدة", responsible: "المستلم" },
  { key: "close", label: "إقفال العهدة", icon: Lock, desc: "تسجيل العهدة في سجل الأصول", responsible: "مدير الأصول" },
]

const statusColors: Record<string, string> = {
  "معتمد": "bg-success/15 text-success",
  "قيد التنفيذ": "bg-primary/15 text-primary",
  "مكتمل": "bg-success/15 text-success",
}

const typeIcons: Record<string, React.ElementType> = {
  "حاسب مكتبي": Monitor, "حاسب محمول": Laptop, "طابعة": Printer,
  "خادم": Server, "شبكات": Wifi, "هاتف IP": Smartphone,
  "شاشة": Monitor, "ماسح ضوئي": Printer, "أخرى": HardDrive,
}

export default function ITEquipmentCustody() {
  const { data: allRequests = [], isLoading } = useITEquipmentRequests()
  const updateMutation = useUpdateITEquipmentRequest()
  

  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [custodyItem, setCustodyItem] = useState<ITEquipmentRequest | null>(null)
  const [detailItem, setDetailItem] = useState<ITEquipmentRequest | null>(null)

  // Only show approved, in-progress, completed requests
  const requests = useMemo(() =>
    allRequests.filter(r => ["معتمد", "قيد التنفيذ", "مكتمل"].includes(r.status)),
    [allRequests]
  )

  const stats = useMemo(() => ({
    total: requests.length,
    approved: requests.filter(r => r.status === "معتمد").length,
    inProgress: requests.filter(r => r.status === "قيد التنفيذ").length,
    completed: requests.filter(r => r.status === "مكتمل").length,
    totalCost: requests.reduce((s, r) => s + (r.approvedCost || r.estimatedCost || 0), 0),
  }), [requests])

  const filtered = useMemo(() => {
    let list = requests
    if (activeTab !== "all") list = list.filter(r => r.status === activeTab)
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(r =>
        r.title.toLowerCase().includes(s) ||
        r.requestNumber.toLowerCase().includes(s) ||
        r.requester?.toLowerCase().includes(s) ||
        r.assignedTo?.toLowerCase().includes(s)
      )
    }
    return list
  }, [requests, activeTab, search])

  const tabCounts = useMemo(() => ({
    all: requests.length,
    "معتمد": stats.approved,
    "قيد التنفيذ": stats.inProgress,
    "مكتمل": stats.completed,
  }), [requests, stats])

  const getCustodyData = (item: ITEquipmentRequest) => {
    const custody = (item.specs as any)?.custody
    return custody || null
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات تقنية المعلومات" },
    { id: "performance", label: "تحليل الأداء", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مؤشرات الأداء وحدد نقاط التحسين" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين الخدمات التقنية" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات عهد الأجهزة`



  return (
    <Layout title="صرف وتسليم العهد">
      <div className="p-6 space-y-5" dir="rtl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10">
            <Shield className="h-6 w-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">صرف وتسليم العهد</h1>
            <p className="text-sm text-muted-foreground">إدارة صرف الأجهزة وإصدار نماذج العهد للطلبات المعتمدة</p>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={Package} variant="info" />
          <StatCard title="بانتظار الصرف" value={stats.approved} icon={Clock} variant="warning" />
          <StatCard title="قيد التسليم" value={stats.inProgress} icon={Play} variant="blue" />
          <StatCard title="تم التسليم" value={stats.completed} icon={CheckCircle2} variant="success" />
          <StatCard title="إجمالي التكلفة" value={stats.totalCost.toLocaleString()} unit="ر.س" icon={DollarSign} variant="amber" />
        </div>

        {/* Content */}
        <Card className="border-border/50">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1" dir="rtl">
                <TabsList className="grid grid-cols-4 w-full [direction:rtl]">
                  <TabsTrigger value="all" className="text-xs gap-1">
                    الكل <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts.all}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="معتمد" className="text-xs gap-1">
                    بانتظار الصرف <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["معتمد"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="قيد التنفيذ" className="text-xs gap-1">
                    قيد التسليم <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["قيد التنفيذ"]}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="مكتمل" className="text-xs gap-1">
                    تم التسليم <Badge variant="secondary" className="text-[9px] h-4 px-1">{tabCounts["مكتمل"]}</Badge>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <Shield className="h-12 w-12 mx-auto text-muted-foreground/30" />
                <p className="text-muted-foreground">لا توجد طلبات معتمدة للصرف</p>
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-right text-xs font-bold">رقم الطلب</TableHead>
                      <TableHead className="text-right text-xs font-bold">الجهاز</TableHead>
                      <TableHead className="text-right text-xs font-bold">النوع</TableHead>
                      <TableHead className="text-right text-xs font-bold">مقدم الطلب</TableHead>
                      <TableHead className="text-right text-xs font-bold">القسم</TableHead>
                      <TableHead className="text-right text-xs font-bold">طريقة التأمين</TableHead>
                      <TableHead className="text-right text-xs font-bold">المستلم</TableHead>
                      <TableHead className="text-right text-xs font-bold">الحالة</TableHead>
                      <TableHead className="text-right text-xs font-bold w-[50px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(req => {
                      const Icon = typeIcons[req.category] || HardDrive
                      const custody = getCustodyData(req)
                      return (
                        <TableRow key={req.id} className="hover:bg-muted/20 cursor-pointer" onClick={() => setDetailItem(req)}>
                          <TableCell className="font-mono text-xs text-info">{req.requestNumber}</TableCell>
                          <TableCell className="font-bold text-sm max-w-[180px] truncate">{req.title}</TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1.5 text-xs">
                              <Icon className="h-3.5 w-3.5 text-muted-foreground" /> {req.category}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs">{req.requester || "-"}</TableCell>
                          <TableCell className="text-xs">{req.department || "-"}</TableCell>
                          <TableCell className="text-xs">{req.provisionMethod || "-"}</TableCell>
                          <TableCell className="text-xs">{req.assignedTo || custody?.recipientName || "-"}</TableCell>
                          <TableCell>
                            <Badge className={cn("text-[10px]", statusColors[req.status] || "bg-muted text-muted-foreground")}>
                              {req.status === "معتمد" ? "بانتظار الصرف" : req.status === "قيد التنفيذ" ? "تم التسليم" : "مكتمل"}
                            </Badge>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setDetailItem(req)}
                              extraActions={[
                                ...(req.status === "معتمد" ? [{
                                  label: "صرف وتسليم العهدة",
                                  icon: <Shield className="h-4 w-4 text-emerald-600" />,
                                  onClick: () => setCustodyItem(req)
                                }] : []),
                                ...(req.status === "قيد التنفيذ" ? [{
                                  label: "تأكيد الإكمال",
                                  icon: <CheckCircle2 className="h-4 w-4 text-success" />,
                                  onClick: async () => {
                                    await updateMutation.mutateAsync({
                                      id: req.id,
                                      status: "مكتمل",
                                      updated_at: new Date().toISOString(),
                                    })
                                    toast.success("تم إكمال التسليم")
                                  }
                                }] : []),
                              ]}
                              hide={["edit", "delete", "attachments"]}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl p-0 flex flex-col" dir="rtl">
            {detailItem && (() => {
              const custody = getCustodyData(detailItem)
              return (
                <>
                  <SheetHeader className="p-5 pb-3 bg-gradient-to-l from-emerald-500/10 via-primary/5 to-transparent border-b shrink-0">
                    <SheetTitle className="text-lg font-bold flex items-center gap-2">
                      <Shield className="h-5 w-5 text-emerald-600" />
                      {detailItem.title}
                    </SheetTitle>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-[10px] font-mono">{detailItem.requestNumber}</Badge>
                      <Badge className={cn("text-[10px]", statusColors[detailItem.status])}>
                        {detailItem.status === "معتمد" ? "بانتظار الصرف" : detailItem.status}
                      </Badge>
                    </div>
                  </SheetHeader>

                  <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5" dir="rtl">
                    <div>
                      <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><FileText className="h-4 w-4 text-info" /> بيانات الطلب</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <InfoCell label="النوع" value={detailItem.category} />
                        <InfoCell label="الكمية" value={String(detailItem.quantity)} />
                        <InfoCell label="مقدم الطلب" value={detailItem.requester} />
                        <InfoCell label="القسم" value={detailItem.department} />
                        <InfoCell label="طريقة التأمين" value={detailItem.provisionMethod} />
                        <InfoCell label="التكلفة المعتمدة" value={detailItem.approvedCost ? `${detailItem.approvedCost.toLocaleString()} ر.س` : null} />
                      </div>
                    </div>

                    {custody && (
                      <div>
                        <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-600" /> بيانات العهدة</h3>
                        <div className="grid grid-cols-2 gap-3">
                          <InfoCell label="نوع العهدة" value={`عهدة ${custody.custodyType}`} />
                          <InfoCell label="نوع الجهاز" value={custody.deviceType} />
                          <InfoCell label="مسمى الجهاز" value={custody.deviceName} />
                          <InfoCell label="الرقم التسلسلي" value={custody.serialNumber} />
                          <InfoCell label="الماركة" value={custody.brand} />
                          <InfoCell label="الموديل" value={custody.model} />
                          <InfoCell label="الحالة" value={custody.condition} />
                          <InfoCell label="القيمة" value={custody.value ? `${Number(custody.value).toLocaleString()} ر.س` : null} />
                        </div>
                      </div>
                    )}

                    {custody && (
                      <div>
                        <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><User className="h-4 w-4 text-primary" /> بيانات المستلم</h3>
                        <div className="grid grid-cols-2 gap-3">
                          <InfoCell label="الاسم" value={custody.recipientName} />
                          <InfoCell label="الرقم الوظيفي" value={custody.recipientId} />
                          <InfoCell label="المسمى" value={custody.recipientTitle} />
                          <InfoCell label="الإدارة" value={custody.recipientDepartment} />
                          <InfoCell label="القسم" value={custody.recipientSection} />
                          <InfoCell label="الموقع" value={custody.recipientLocation} />
                          <InfoCell label="تاريخ الاستلام" value={custody.receiveDate} />
                          {custody.custodyType === "مؤقتة" && (
                            <>
                              <InfoCell label="تاريخ التسليم المتوقع" value={custody.expectedReturnDate} />
                              {custody.receiveDate && custody.expectedReturnDate && (
                                <InfoCell label="مدة العهدة" value={`${Math.ceil((new Date(custody.expectedReturnDate).getTime() - new Date(custody.receiveDate).getTime()) / (1000 * 60 * 60 * 24))} يوم`} />
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 pt-2">
                      {detailItem.status === "معتمد" && (
                        <Button size="sm" className="gap-2 w-full bg-emerald-600 hover:bg-emerald-700" onClick={() => setCustodyItem(detailItem)}>
                          <Shield className="h-4 w-4" /> صرف الجهاز وتسليم العهدة
                        </Button>
                      )}
                      {detailItem.status === "قيد التنفيذ" && (
                        <Button size="sm" className="gap-2 w-full bg-success hover:bg-success/90" onClick={async () => {
                          await updateMutation.mutateAsync({ id: detailItem.id, status: "مكتمل", updated_at: new Date().toISOString() })
                          setDetailItem(null)
                          toast.success("تم إكمال التسليم")
                        }}>
                          <CheckCircle2 className="h-4 w-4" /> تأكيد إكمال التسليم
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              )
            })()}
          </SheetContent>
        </Sheet>

        {/* Custody Handover Dialog */}
        <CustodyHandoverDialog
          open={!!custodyItem}
          onOpenChange={open => !open && setCustodyItem(null)}
          requestNumber={custodyItem?.requestNumber}
          requestTitle={custodyItem?.title}
          category={custodyItem?.category}
          requester={custodyItem?.requester || undefined}
          department={custodyItem?.department || undefined}
          isPending={updateMutation.isPending}
          onSubmit={async (data) => {
            if (!custodyItem) return
            await updateMutation.mutateAsync({
              id: custodyItem.id,
              status: "قيد التنفيذ",
              assigned_to: data.recipientName,
              specs: {
                ...(custodyItem.specs || {}),
                custody: {
                  custodyType: data.custodyType,
                  deviceType: data.deviceType,
                  serialNumber: data.serialNumber,
                  deviceName: data.deviceName,
                  brand: data.brand,
                  model: data.model,
                  accessories: data.accessories,
                  specs: data.specs,
                  condition: data.condition,
                  value: data.value,
                  recipientName: data.recipientName,
                  recipientId: data.recipientId,
                  recipientTitle: data.recipientTitle,
                  recipientDepartment: data.recipientDepartment,
                  recipientSection: data.recipientSection,
                  recipientLocation: data.recipientLocation,
                  receiveDate: data.receiveDate,
                  expectedReturnDate: data.expectedReturnDate,
                  notes: data.notes,
                }
              },
              updated_at: new Date().toISOString(),
            })

            // Create alerts for temporary custody
            if (data.custodyType === "مؤقتة" && data.expectedReturnDate) {
              const returnDate = new Date(data.expectedReturnDate)
              const reminderDate = new Date(returnDate)
              reminderDate.setDate(reminderDate.getDate() - 3)

              // Alert: 3 days before return
              await supabase.from("it_custody_alerts" as any).insert({
                request_id: custodyItem.id,
                alert_type: "تذكير قبل موعد التسليم",
                title: `تذكير: عهدة مؤقتة تستحق التسليم خلال 3 أيام`,
                message: `العهدة المؤقتة "${data.deviceName}" المسلّمة لـ "${data.recipientName}" تستحق التسليم بتاريخ ${data.expectedReturnDate}`,
                severity: "متوسط",
                due_date: reminderDate.toISOString().split("T")[0],
              })

              // Alert: on return date
              await supabase.from("it_custody_alerts" as any).insert({
                request_id: custodyItem.id,
                alert_type: "موعد تسليم عهدة",
                title: `موعد تسليم عهدة مؤقتة اليوم`,
                message: `يجب استلام العهدة المؤقتة "${data.deviceName}" من "${data.recipientName}" - تاريخ التسليم: ${data.expectedReturnDate}`,
                severity: "عالي",
                due_date: data.expectedReturnDate,
              })
            }

            setCustodyItem(null)
            setDetailItem(null)
            toast.success("تم تسليم العهدة بنجاح")
          }}
        />
      </div>
      <WorkflowMapButton title="خريطة تدفق العمل — صرف وتسليم العهد" stages={custodyWorkflowStages} />
        <PageAIAnalysisPanel title="تحليلات عهد الأجهزة" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

function InfoCell({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="bg-muted/30 rounded-lg p-2.5">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || "-"}</p>
    </div>
  )
}
