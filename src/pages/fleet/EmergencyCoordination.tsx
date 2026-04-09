import { useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Phone, Shield, Clock, FileText, Users, Siren, CheckCircle, BarChart3, Lightbulb, TrendingUp} from "lucide-react";
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const emergencyContacts = [
  { name: "الدفاع المدني", phone: "998", type: "حكومي" },
  { name: "المرور", phone: "993", type: "حكومي" },
  { name: "الإسعاف", phone: "997", type: "حكومي" },
  { name: "شركة التأمين - التعاونية", phone: "920001177", type: "تأمين" },
  { name: "النجدة على الطريق", phone: "0500000000", type: "خدمات" },
  { name: "مدير النقل - أحمد السبيعي", phone: "0551234567", type: "داخلي" },
  { name: "مشرف السلامة - سعود الحربي", phone: "0559876543", type: "داخلي" },
];

const incidents = [
  { id: 1, date: "2026-03-10", vehicle: "باص 02", type: "حادث مروري بسيط", location: "تقاطع الملك فهد", driver: "سالم القحطاني", injuries: "لا يوجد", authorities: "المرور + التأمين", status: "مغلق", actions: "تم التبليغ وتوثيق الحادث وإصلاح الضرر" },
  { id: 2, date: "2026-02-15", vehicle: "سيارة 03", type: "عطل مفاجئ على الطريق", location: "طريق الدمام السريع", driver: "عمر المطيري", injuries: "لا يوجد", authorities: "النجدة على الطريق", status: "مغلق", actions: "تم سحب السيارة وإصلاحها في الوكالة" },
  { id: 3, date: "2026-01-20", vehicle: "باص 01", type: "إطار مثقوب أثناء الرحلة", location: "طريق الأمير سلطان", driver: "محمد العتيبي", injuries: "لا يوجد", authorities: "-", status: "مغلق", actions: "تم تغيير الإطار ميدانياً واستكمال الرحلة" },
];

const protocols = [
  { title: "حادث مروري", steps: ["إيقاف المركبة بأمان", "التأكد من سلامة الركاب", "الاتصال بالمرور (993)", "إبلاغ مدير النقل", "توثيق الحادث بالصور", "تعبئة نموذج البلاغ"] },
  { title: "عطل ميكانيكي", steps: ["التوقف في مكان آمن", "تشغيل أضواء الطوارئ", "الاتصال بخدمة النجدة", "إبلاغ مدير النقل", "ترتيب بديل للركاب", "توثيق العطل"] },
  { title: "حالة طبية طارئة", steps: ["التوقف فوراً", "الاتصال بالإسعاف (997)", "تقديم الإسعافات الأولية", "إبلاغ مدير النقل", "توثيق الحالة", "متابعة المصاب"] },
];

const EmergencyCoordination = () => {

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة مع توصيات تحسينية" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات في البيانات وحدد الانحرافات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية لتحسين الأداء والكفاءة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات التنسيق الطارئ`


  return (
    <Layout title="تنسيق الطوارئ">
      <div className="space-y-6 p-6" dir="rtl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">التنسيق مع جهات الطوارئ</h1>
          <p className="text-muted-foreground mt-1">بروتوكولات الطوارئ وسجل الحوادث وجهات الاتصال</p>
        </div>

        {/* Emergency Contacts */}
        <Card className="border-destructive/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg text-destructive">
              <Phone className="h-5 w-5" />
              جهات الاتصال في حالات الطوارئ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {emergencyContacts.map((c, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                  <div>
                    <p className="font-medium text-sm">{c.name}</p>
                    <Badge variant="outline" className="mt-1 text-xs">{c.type}</Badge>
                  </div>
                  <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-primary font-bold text-lg">
                    <Phone className="h-4 w-4" />
                    {c.phone}
                  </a>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Protocols */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" />
              بروتوكولات الطوارئ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {protocols.map((p, i) => (
                <div key={i} className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                    <Siren className="h-4 w-4 text-destructive" />
                    {p.title}
                  </h3>
                  <ol className="space-y-2">
                    {p.steps.map((step, j) => (
                      <li key={j} className="flex items-start gap-2 text-xs">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">{j + 1}</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Incidents Log */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              سجل الحوادث والبلاغات
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">المركبة</TableHead>
                  <TableHead className="text-right">نوع الحادث</TableHead>
                  <TableHead className="text-right">الموقع</TableHead>
                  <TableHead className="text-right">السائق</TableHead>
                  <TableHead className="text-right">إصابات</TableHead>
                  <TableHead className="text-right">الجهات المبلّغة</TableHead>
                  <TableHead className="text-right">الإجراءات</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.map(inc => (
                  <TableRow key={inc.id}>
                    <TableCell className="text-xs">{inc.date}</TableCell>
                    <TableCell className="font-medium">{inc.vehicle}</TableCell>
                    <TableCell>{inc.type}</TableCell>
                    <TableCell className="text-xs">{inc.location}</TableCell>
                    <TableCell>{inc.driver}</TableCell>
                    <TableCell>
                      <Badge variant={inc.injuries === "لا يوجد" ? "outline" : "destructive"}>{inc.injuries}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{inc.authorities}</TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate">{inc.actions}</TableCell>
                    <TableCell><Badge variant="default"><CheckCircle className="h-3 w-3 ml-1" />{inc.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات التنسيق الطارئ" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  );
};

export default EmergencyCoordination;
