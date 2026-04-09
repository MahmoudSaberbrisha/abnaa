import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import {
  Brain, AlertTriangle, TrendingUp, Shield, Search, Download,
  Activity, Clock, Wrench, ThermometerSun, Zap, Settings2,
  CheckCircle2, XCircle, MinusCircle, Eye, BarChart3, History,
  BellRing, Target, DollarSign, ChevronLeft, ChevronRight, Printer, FileText
} from "lucide-react";
import { PrintShareButtons, buildPrintHTML, buildTableHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart, Line, Area
} from "recharts";
import { formatDate, formatCurrencySAR } from "@/utils/facilitiesHelpers";
import { useFacilities, useFacilityWorkOrders, usePreventiveMaintenance } from "@/hooks/useFacilitiesData";
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ============ Types ============
interface Prediction {
  id: string;
  assetName: string;
  assetType: string;
  facility: string;
  riskScore: number; // 0-100
  failureProbability: number; // 0-100
  estimatedTTF: number; // days to failure
  lastMaintenance: string;
  totalFailures: number;
  assetAge: number; // years
  recommendedAction: string;
  urgency: "حرج" | "مرتفع" | "متوسط" | "منخفض";
  category: string;
  trend: "تصاعدي" | "مستقر" | "تنازلي";
  confidenceLevel: number; // 0-100
}

interface PredictionHistory {
  id: string;
  assetName: string;
  predictedDate: string;
  predictedRisk: number;
  actualOutcome: "تحقق" | "لم يتحقق" | "قيد المراقبة";
  notes: string;
}

interface AlertConfig {
  criticalThreshold: number;
  highThreshold: number;
  autoNotify: boolean;
  notifyEmail: boolean;
  analysisCycle: "يومي" | "أسبوعي" | "شهري";
}

// ============ Mock AI Prediction Engine ============
function generatePredictions(): Prediction[] {
  const assets = [
    { name: "نظام التكييف المركزي", type: "تكييف", facility: "المبنى الرئيسي", age: 8, failures: 5, lastMaint: "2026-02-25", cat: "تكييف وتبريد" },
    { name: "المصعد رقم 1", type: "مصاعد", facility: "المبنى الرئيسي", age: 8, failures: 2, lastMaint: "2026-02-20", cat: "مصاعد" },
    { name: "المصعد رقم 2", type: "مصاعد", facility: "المبنى الرئيسي", age: 8, failures: 4, lastMaint: "2026-02-20", cat: "مصاعد" },
    { name: "المولد الاحتياطي", type: "كهرباء", facility: "المبنى الرئيسي", age: 6, failures: 1, lastMaint: "2026-01-15", cat: "كهرباء" },
    { name: "نظام إنذار الحريق", type: "سلامة", facility: "المبنى الرئيسي", age: 8, failures: 3, lastMaint: "2026-02-01", cat: "سلامة وإطفاء" },
    { name: "وحدات تكييف سبليت", type: "تكييف", facility: "مبنى الأكاديمية", age: 5, failures: 2, lastMaint: "2026-02-10", cat: "تكييف وتبريد" },
    { name: "نظام الصوت الاحترافي", type: "أنظمة ذكية", facility: "مركز الفعاليات", age: 7, failures: 6, lastMaint: "2026-01-05", cat: "أنظمة ذكية" },
    { name: "مضخات المياه", type: "سباكة", facility: "المبنى الرئيسي", age: 7, failures: 3, lastMaint: "2026-02-15", cat: "سباكة" },
    { name: "نظام BMS", type: "أنظمة ذكية", facility: "المبنى الرئيسي", age: 5, failures: 1, lastMaint: "2026-02-20", cat: "أنظمة ذكية" },
    { name: "نظام الرفوف الآلي", type: "لوجستيات", facility: "المستودع المركزي", age: 11, failures: 7, lastMaint: "2026-01-20", cat: "أنظمة ذكية" },
    { name: "إضاءة المسرح", type: "كهرباء", facility: "مركز الفعاليات", age: 7, failures: 4, lastMaint: "2026-01-10", cat: "كهرباء" },
    { name: "شبكة الألياف الضوئية", type: "شبكات", facility: "مبنى الأكاديمية", age: 5, failures: 0, lastMaint: "2026-02-18", cat: "شبكات" },
  ];

  return assets.map((a, i) => {
    const daysSinceMaint = Math.floor((Date.now() - new Date(a.lastMaint).getTime()) / 86400000);
    const ageFactor = Math.min(a.age / 15, 1) * 30;
    const failureFactor = Math.min(a.failures / 5, 1) * 35;
    const maintFactor = Math.min(daysSinceMaint / 90, 1) * 25;
    const randomNoise = (Math.sin(i * 13.7) * 0.5 + 0.5) * 10;
    const riskScore = Math.min(Math.round(ageFactor + failureFactor + maintFactor + randomNoise), 100);
    const failureProb = Math.min(Math.round(riskScore * 0.85 + randomNoise * 0.5), 100);
    const ttf = Math.max(Math.round((100 - riskScore) * 1.8 + 5), 3);
    const confidence = Math.min(Math.round(65 + a.failures * 4 + Math.min(a.age, 10) * 1.5), 98);

    let urgency: Prediction["urgency"];
    if (riskScore >= 80) urgency = "حرج";
    else if (riskScore >= 60) urgency = "مرتفع";
    else if (riskScore >= 40) urgency = "متوسط";
    else urgency = "منخفض";

    let trend: Prediction["trend"];
    if (a.failures >= 4) trend = "تصاعدي";
    else if (a.failures <= 1) trend = "تنازلي";
    else trend = "مستقر";

    const actions: Record<string, string> = {
      "حرج": "صيانة فورية مطلوبة - جدولة خلال 48 ساعة",
      "مرتفع": "جدولة صيانة وقائية خلال أسبوعين",
      "متوسط": "مراقبة مستمرة وفحص دوري",
      "منخفض": "ضمن الحدود الطبيعية - متابعة روتينية",
    };

    return {
      id: `PRED-${String(i + 1).padStart(3, "0")}`,
      assetName: a.name,
      assetType: a.type,
      facility: a.facility,
      riskScore,
      failureProbability: failureProb,
      estimatedTTF: ttf,
      lastMaintenance: a.lastMaint,
      totalFailures: a.failures,
      assetAge: a.age,
      recommendedAction: actions[urgency],
      urgency,
      category: a.cat,
      trend,
      confidenceLevel: confidence,
    };
  });
}

function generateHistory(): PredictionHistory[] {
  return [
    { id: "H-001", assetName: "نظام التكييف المركزي", predictedDate: "2026-01-15", predictedRisk: 72, actualOutcome: "تحقق", notes: "حدث عطل في الضاغط كما توقع النظام" },
    { id: "H-002", assetName: "المصعد رقم 2", predictedDate: "2026-01-20", predictedRisk: 65, actualOutcome: "تحقق", notes: "تم اكتشاف تآكل في الحساسات أثناء الصيانة الوقائية" },
    { id: "H-003", assetName: "المولد الاحتياطي", predictedDate: "2026-02-01", predictedRisk: 35, actualOutcome: "لم يتحقق", notes: "الأصل يعمل بشكل طبيعي بعد الفحص" },
    { id: "H-004", assetName: "نظام الصوت الاحترافي", predictedDate: "2026-02-05", predictedRisk: 88, actualOutcome: "تحقق", notes: "عطل في مكبر الصوت الرئيسي - تم الاستبدال" },
    { id: "H-005", assetName: "مضخات المياه", predictedDate: "2026-02-10", predictedRisk: 55, actualOutcome: "قيد المراقبة", notes: "لوحظ اهتزاز خفيف - تحت المراقبة" },
    { id: "H-006", assetName: "نظام الرفوف الآلي", predictedDate: "2026-01-25", predictedRisk: 91, actualOutcome: "تحقق", notes: "توقف المحرك الرئيسي - كان متوقعاً بدقة عالية" },
    { id: "H-007", assetName: "إضاءة المسرح", predictedDate: "2026-02-12", predictedRisk: 60, actualOutcome: "لم يتحقق", notes: "تم إجراء صيانة وقائية قبل حدوث العطل" },
    { id: "H-008", assetName: "نظام إنذار الحريق", predictedDate: "2026-02-15", predictedRisk: 70, actualOutcome: "تحقق", notes: "كاشف دخان معيب في غرفة الخوادم" },
  ];
}

// ============ Helpers ============
const urgencyColors: Record<string, string> = {
  "حرج": "bg-destructive text-destructive-foreground",
  "مرتفع": "bg-secondary text-secondary-foreground",
  "متوسط": "bg-accent text-accent-foreground",
  "منخفض": "bg-primary text-primary-foreground",
};

const trendIcons: Record<string, JSX.Element> = {
  "تصاعدي": <TrendingUp className="h-4 w-4 text-destructive" />,
  "مستقر": <MinusCircle className="h-4 w-4 text-muted-foreground" />,
  "تنازلي": <TrendingUp className="h-4 w-4 text-primary rotate-180" />,
};

const outcomeColors: Record<string, string> = {
  "تحقق": "bg-destructive/10 text-destructive border-destructive/30",
  "لم يتحقق": "bg-primary/10 text-primary border-primary/30",
  "قيد المراقبة": "bg-accent/10 text-accent-foreground border-accent/30",
};

function getRiskColor(score: number) {
  if (score >= 80) return "hsl(var(--destructive))";
  if (score >= 60) return "hsl(var(--secondary))";
  if (score >= 40) return "hsl(var(--accent))";
  return "hsl(var(--primary))";
}

function getRiskProgressColor(score: number) {
  if (score >= 80) return "[&>div]:bg-destructive";
  if (score >= 60) return "[&>div]:bg-secondary";
  if (score >= 40) return "[&>div]:bg-accent";
  return "[&>div]:bg-primary";
}

function exportCSV(predictions: Prediction[]) {
  const BOM = "\uFEFF";
  const headers = ["الرقم", "الأصل", "المرفق", "درجة الخطورة", "احتمال العطل%", "الوقت المتوقع (أيام)", "الأولوية", "الإجراء الموصى", "الثقة%"];
  const rows = predictions.map(p => [
    p.id, p.assetName, p.facility, p.riskScore, p.failureProbability,
    p.estimatedTTF, p.urgency, p.recommendedAction, p.confidenceLevel
  ]);
  const csv = BOM + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `تنبؤات_الصيانة_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  toast.success("تم تصدير التنبؤات بنجاح");
}

// ============ PDF Report Builder ============
function buildPredictiveReportContent(
  predictions: Prediction[],
  history: PredictionHistory[],
  stats: { criticalCount: number; highRiskCount: number; estimatedSavings: number; historyAccuracy: number; avgConfidence: number },
  costData: { name: string; وقائية: number; تصحيحية: number; متوقع_توفير: number }[],
  facilityRisk: { name: string; avgRisk: number; maxRisk: number; assets: number }[]
): string {
  const riskBadge = (score: number) => {
    if (score >= 80) return `<span class="badge badge-red">${score}% حرج</span>`;
    if (score >= 60) return `<span class="badge badge-yellow">${score}% مرتفع</span>`;
    if (score >= 40) return `<span class="badge badge-blue">${score}% متوسط</span>`;
    return `<span class="badge badge-green">${score}% منخفض</span>`;
  };

  const outcomeBadge = (o: string) => {
    if (o === "تحقق") return '<span class="badge badge-red">تحقق</span>';
    if (o === "لم يتحقق") return '<span class="badge badge-green">لم يتحقق</span>';
    return '<span class="badge badge-blue">قيد المراقبة</span>';
  };

  // KPI Summary
  const kpiHTML = `
    <div class="section">
      <h3 class="section-title">ملخص مؤشرات الأداء</h3>
      ${buildInfoGridHTML([
        { label: "أعطال حرجة متوقعة", value: `${stats.criticalCount}` },
        { label: "أصول عالية الخطورة", value: `${stats.highRiskCount}` },
        { label: "وفر التكاليف المقدّر", value: `${stats.estimatedSavings.toLocaleString()} ريال` },
        { label: "دقة التنبؤ", value: `${stats.historyAccuracy}%` },
      ])}
    </div>`;

  // Predictions Table
  const predHeaders = ["#", "الأصل", "المرفق", "الخطورة", "احتمال العطل", "الوقت المتوقع", "الاتجاه", "الثقة", "الإجراء الموصى"];
  const predRows = predictions.sort((a, b) => b.riskScore - a.riskScore).map((p, i) => [
    String(i + 1), p.assetName, p.facility, riskBadge(p.riskScore),
    `${p.failureProbability}%`, `${p.estimatedTTF} يوم`, p.trend,
    `${p.confidenceLevel}%`, p.recommendedAction
  ]);
  const predictionsHTML = `
    <div class="section">
      <h3 class="section-title">جدول التنبؤات (${predictions.length} أصل)</h3>
      ${buildTableHTML(predHeaders, predRows)}
    </div>`;

  // Risk Distribution Summary
  const riskGroups = { حرج: 0, مرتفع: 0, متوسط: 0, منخفض: 0 };
  predictions.forEach(p => {
    if (p.riskScore >= 80) riskGroups["حرج"]++;
    else if (p.riskScore >= 60) riskGroups["مرتفع"]++;
    else if (p.riskScore >= 40) riskGroups["متوسط"]++;
    else riskGroups["منخفض"]++;
  });

  const riskDistHTML = `
    <div class="section">
      <h3 class="section-title">توزيع مستويات الخطورة</h3>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px">
        <div style="text-align:center;padding:12px;background:#fee2e2;border-radius:8px">
          <div style="font-size:24px;font-weight:800;color:#991b1b">${riskGroups["حرج"]}</div>
          <div style="font-size:11px;color:#991b1b;font-weight:600">حرج (80%+)</div>
          <div class="progress-bar" style="margin-top:6px"><div class="fill" style="width:${predictions.length ? Math.round((riskGroups["حرج"] / predictions.length) * 100) : 0}%;background:#dc2626"></div></div>
        </div>
        <div style="text-align:center;padding:12px;background:#fef3c7;border-radius:8px">
          <div style="font-size:24px;font-weight:800;color:#854d0e">${riskGroups["مرتفع"]}</div>
          <div style="font-size:11px;color:#854d0e;font-weight:600">مرتفع (60-79%)</div>
          <div class="progress-bar" style="margin-top:6px"><div class="fill" style="width:${predictions.length ? Math.round((riskGroups["مرتفع"] / predictions.length) * 100) : 0}%;background:#d97706"></div></div>
        </div>
        <div style="text-align:center;padding:12px;background:#dbeafe;border-radius:8px">
          <div style="font-size:24px;font-weight:800;color:#1e40af">${riskGroups["متوسط"]}</div>
          <div style="font-size:11px;color:#1e40af;font-weight:600">متوسط (40-59%)</div>
          <div class="progress-bar" style="margin-top:6px"><div class="fill" style="width:${predictions.length ? Math.round((riskGroups["متوسط"] / predictions.length) * 100) : 0}%;background:#2563eb"></div></div>
        </div>
        <div style="text-align:center;padding:12px;background:#dcfce7;border-radius:8px">
          <div style="font-size:24px;font-weight:800;color:#166534">${riskGroups["منخفض"]}</div>
          <div style="font-size:11px;color:#166534;font-weight:600">منخفض (<40%)</div>
          <div class="progress-bar" style="margin-top:6px"><div class="fill" style="width:${predictions.length ? Math.round((riskGroups["منخفض"] / predictions.length) * 100) : 0}%;background:#16a34a"></div></div>
        </div>
      </div>
    </div>`;

  // Facility Comparison
  const facHeaders = ["المرفق", "عدد الأصول", "متوسط الخطورة", "أعلى خطورة"];
  const facRows = facilityRisk.map(f => [f.name, String(f.assets), riskBadge(f.avgRisk), riskBadge(f.maxRisk)]);
  const facilityHTML = `
    <div class="section">
      <h3 class="section-title">مقارنة المرافق</h3>
      ${buildTableHTML(facHeaders, facRows)}
    </div>`;

  // Cost Comparison
  const costHeaders = ["المرفق", "تكلفة وقائية", "تكلفة تصحيحية", "التوفير المتوقع"];
  const costRows = costData.map(c => [c.name, `${c.وقائية.toLocaleString()} ريال`, `${c.تصحيحية.toLocaleString()} ريال`, `${c.متوقع_توفير.toLocaleString()} ريال`]);
  const costHTML = `
    <div class="section">
      <h3 class="section-title">مقارنة التكاليف: وقائية مقابل تصحيحية</h3>
      ${buildTableHTML(costHeaders, costRows)}
      <div style="text-align:left;font-size:11px;color:#64748b;margin-top:4px">
        إجمالي التوفير المتوقع: <strong style="color:#166534">${costData.reduce((s, c) => s + c.متوقع_توفير, 0).toLocaleString()} ريال</strong>
      </div>
    </div>`;

  // Prediction History
  const histHeaders = ["الأصل", "تاريخ التنبؤ", "الخطورة المتوقعة", "النتيجة", "ملاحظات"];
  const histRows = history.map(h => [h.assetName, h.predictedDate, riskBadge(h.predictedRisk), outcomeBadge(h.actualOutcome), h.notes]);
  const historyHTML = `
    <div class="section" style="page-break-before:always">
      <h3 class="section-title">سجل التنبؤات السابقة (دقة: ${stats.historyAccuracy}%)</h3>
      ${buildTableHTML(histHeaders, histRows)}
    </div>`;

  // Critical alerts section
  const criticalPreds = predictions.filter(p => p.riskScore >= 80);
  const alertsHTML = criticalPreds.length > 0 ? `
    <div class="section" style="border:2px solid #dc2626;border-radius:8px;padding:12px;margin-bottom:20px;background:#fef2f2">
      <h3 style="color:#991b1b;font-size:14px;font-weight:700;margin-bottom:8px">⚠️ تنبيهات حرجة تتطلب تدخل فوري (${criticalPreds.length})</h3>
      <ul style="list-style:none;padding:0;margin:0">
        ${criticalPreds.map(p => `
          <li style="padding:6px 0;border-bottom:1px solid #fecaca;font-size:12px">
            <strong>${p.assetName}</strong> — ${p.facility} — خطورة ${riskBadge(p.riskScore)} — ${p.recommendedAction}
          </li>
        `).join("")}
      </ul>
    </div>` : "";

  return alertsHTML + kpiHTML + riskDistHTML + predictionsHTML + facilityHTML + costHTML + historyHTML;
}

// ============ Charts Data ============
const CHART_COLORS = [
  "hsl(var(--destructive))",
  "hsl(var(--secondary))",
  "hsl(var(--accent))",
  "hsl(var(--primary))",
];

// ============ Component ============
export default function PredictiveMaintenance() {
  const facilitiesQuery = useFacilities();
  const [tab, setTab] = useState("predictions");
  const [search, setSearch] = useState("");
  const [facilityFilter, setFacilityFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [selectedPrediction, setSelectedPrediction] = useState<Prediction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState<AlertConfig>({
    criticalThreshold: 80,
    highThreshold: 60,
    autoNotify: true,
    notifyEmail: false,
    analysisCycle: "أسبوعي",
  });

  const predictions = useMemo(() => generatePredictions(), []);
  const history = useMemo(() => generateHistory(), []);

  const filtered = useMemo(() => {
    return predictions.filter(p => {
      if (search && !p.assetName.includes(search) && !p.facility.includes(search)) return false;
      if (facilityFilter !== "all" && p.facility !== facilityFilter) return false;
      if (urgencyFilter !== "all" && p.urgency !== urgencyFilter) return false;
      return true;
    }).sort((a, b) => b.riskScore - a.riskScore);
  }, [predictions, search, facilityFilter, urgencyFilter]);

  const criticalCount = predictions.filter(p => p.riskScore >= 80).length;
  const highRiskCount = predictions.filter(p => p.riskScore >= 60).length;
  const avgConfidence = Math.round(predictions.reduce((s, p) => s + p.confidenceLevel, 0) / predictions.length);
  const estimatedSavings = predictions.filter(p => p.riskScore >= 60).length * 3500;

  const historyAccuracy = useMemo(() => {
    const resolved = history.filter(h => h.actualOutcome !== "قيد المراقبة");
    const correct = resolved.filter(h => h.actualOutcome === "تحقق").length;
    return resolved.length ? Math.round((correct / resolved.length) * 100) : 0;
  }, [history]);

  // Chart data
  const riskDistribution = useMemo(() => {
    const groups = { "حرج (80+)": 0, "مرتفع (60-79)": 0, "متوسط (40-59)": 0, "منخفض (<40)": 0 };
    predictions.forEach(p => {
      if (p.riskScore >= 80) groups["حرج (80+)"]++;
      else if (p.riskScore >= 60) groups["مرتفع (60-79)"]++;
      else if (p.riskScore >= 40) groups["متوسط (40-59)"]++;
      else groups["منخفض (<40)"]++;
    });
    return Object.entries(groups).map(([name, value], i) => ({ name, value, fill: CHART_COLORS[i] }));
  }, [predictions]);

  const facilityRisk = useMemo(() => {
    const map: Record<string, { total: number; count: number; max: number }> = {};
    predictions.forEach(p => {
      if (!map[p.facility]) map[p.facility] = { total: 0, count: 0, max: 0 };
      map[p.facility].total += p.riskScore;
      map[p.facility].count++;
      map[p.facility].max = Math.max(map[p.facility].max, p.riskScore);
    });
    return Object.entries(map).map(([name, d]) => ({
      name: name.replace("المبنى الرئيسي", "الرئيسي").replace("مبنى الأكاديمية", "الأكاديمية").replace("المستودع المركزي", "المستودع").replace("مركز الفعاليات", "الفعاليات"),
      avgRisk: Math.round(d.total / d.count),
      maxRisk: d.max,
      assets: d.count,
    }));
  }, [predictions]);

  const monthlyTrend = [
    { month: "سبتمبر", أعطال_فعلية: 3, أعطال_متوقعة: 4 },
    { month: "أكتوبر", أعطال_فعلية: 5, أعطال_متوقعة: 4 },
    { month: "نوفمبر", أعطال_فعلية: 2, أعطال_متوقعة: 3 },
    { month: "ديسمبر", أعطال_فعلية: 4, أعطال_متوقعة: 5 },
    { month: "يناير", أعطال_فعلية: 6, أعطال_متوقعة: 5 },
    { month: "فبراير", أعطال_فعلية: 3, أعطال_متوقعة: 4 },
  ];

  const costComparison = [
    { name: "الرئيسي", وقائية: 12000, تصحيحية: 28000, متوقع_توفير: 8000 },
    { name: "الأكاديمية", وقائية: 8000, تصحيحية: 15000, متوقع_توفير: 5000 },
    { name: "المستودع", وقائية: 4000, تصحيحية: 9000, متوقع_توفير: 3000 },
    { name: "الفعاليات", وقائية: 6000, تصحيحية: 22000, متوقع_توفير: 7000 },
  ];

  const criticalAlerts = predictions.filter(p => p.riskScore >= alertConfig.criticalThreshold);

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الصيانة التنبؤية`



  return (
    <Layout title="الصيانة التنبؤية" subtitle="تحليل ذكي بالذكاء الاصطناعي للتنبؤ بالأعطال قبل حدوثها">
      {/* Critical Alerts Banner */}
      {criticalAlerts.length > 0 && (
        <div className="mb-4 p-4 rounded-lg border-2 border-destructive/30 bg-destructive/5" dir="rtl">
          <div className="grid grid-flow-col auto-cols-max items-center gap-2 mb-2">
            <BellRing className="h-5 w-5 text-destructive animate-pulse" />
            <span className="font-bold text-destructive">تنبيهات حرجة ({criticalAlerts.length})</span>
          </div>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            {criticalAlerts.map(a => (
              <Badge key={a.id} variant="destructive" className="cursor-pointer text-xs" onClick={() => setSelectedPrediction(a)}>
                {a.assetName} - خطورة {a.riskScore}%
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" dir="rtl">
        <Card className="border-r-4 border-r-destructive">
          <CardContent className="pt-4">
            <div className="grid grid-cols-[1fr_auto] items-center">
              <div>
                <p className="text-xs text-muted-foreground">أعطال متوقعة (حرجة)</p>
                <p className="text-3xl font-bold text-destructive">{criticalCount}</p>
              </div>
              <AlertTriangle className="h-10 w-10 text-destructive/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-1">تحتاج تدخل خلال 48 ساعة</p>
          </CardContent>
        </Card>
        <Card className="border-r-4 border-r-secondary">
          <CardContent className="pt-4">
            <div className="grid grid-cols-[1fr_auto] items-center">
              <div>
                <p className="text-xs text-muted-foreground">أصول عالية الخطورة</p>
                <p className="text-3xl font-bold text-secondary">{highRiskCount}</p>
              </div>
              <Shield className="h-10 w-10 text-secondary/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-1">خطورة 60% فأعلى</p>
          </CardContent>
        </Card>
        <Card className="border-r-4 border-r-primary">
          <CardContent className="pt-4">
            <div className="grid grid-cols-[1fr_auto] items-center">
              <div>
                <p className="text-xs text-muted-foreground">وفر التكاليف المقدّر</p>
                <p className="text-3xl font-bold text-primary">{estimatedSavings.toLocaleString()}</p>
              </div>
              <DollarSign className="h-10 w-10 text-primary/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-1">ريال / بالصيانة الاستباقية</p>
          </CardContent>
        </Card>
        <Card className="border-r-4 border-r-info">
          <CardContent className="pt-4">
            <div className="grid grid-cols-[1fr_auto] items-center">
              <div>
                <p className="text-xs text-muted-foreground">دقة التنبؤ</p>
                <p className="text-3xl font-bold" style={{ color: "hsl(var(--info))" }}>{historyAccuracy}%</p>
              </div>
              <Target className="h-10 w-10" style={{ color: "hsl(var(--info) / 0.3)" }} />
            </div>
            <Progress value={historyAccuracy} className="mt-2 h-2 [&>div]:bg-info" />
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} dir="rtl">
        <div className="grid grid-cols-[1fr_auto] items-center mb-4 gap-2">
          <TabsList>
            <TabsTrigger value="predictions" className="gap-1"><Brain className="h-4 w-4" /> التنبؤات</TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1"><BarChart3 className="h-4 w-4" /> تحليل الأداء</TabsTrigger>
            <TabsTrigger value="history" className="gap-1"><History className="h-4 w-4" /> سجل التنبؤات</TabsTrigger>
            <TabsTrigger value="settings" className="gap-1"><Settings2 className="h-4 w-4" /> الإعدادات</TabsTrigger>
          </TabsList>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            {tab === "predictions" && (
              <Button variant="outline" size="sm" onClick={() => exportCSV(filtered)}>
                <Download className="h-4 w-4 ml-1" /> تصدير CSV
              </Button>
            )}
            <PrintShareButtons
              title="تقرير الصيانة التنبؤية بالذكاء الاصطناعي"
              formCode="F-PM-AI"
              getPrintContent={() => buildPredictiveReportContent(
                predictions, history,
                { criticalCount, highRiskCount, estimatedSavings, historyAccuracy, avgConfidence },
                costComparison, facilityRisk
              )}
            />
          </div>
        </div>
        {/* ===== Predictions Tab ===== */}
        <TabsContent value="predictions" className="space-y-4" dir="rtl">
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 items-center">
            <div className="relative">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالأصل أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={facilityFilter} onValueChange={setFacilityFilter}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="المرفق" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع المرافق</SelectItem>
                {(facilitiesQuery.data || []).map((f: any) => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="حرج">حرج</SelectItem>
                <SelectItem value="مرتفع">مرتفع</SelectItem>
                <SelectItem value="متوسط">متوسط</SelectItem>
                <SelectItem value="منخفض">منخفض</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الأصل</TableHead>
                    <TableHead>المرفق</TableHead>
                    <TableHead className="text-center">درجة الخطورة</TableHead>
                    <TableHead className="text-center">احتمال العطل</TableHead>
                    <TableHead className="text-center">الوقت المتوقع</TableHead>
                    <TableHead className="text-center">الاتجاه</TableHead>
                    <TableHead className="text-center">الثقة</TableHead>
                    <TableHead className="text-center">الأولوية</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(p => (
                    <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedPrediction(p)}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{p.assetName}</p>
                          <p className="text-xs text-muted-foreground">{p.category}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{p.facility}</TableCell>
                      <TableCell>
                        <div className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
                          <Progress value={p.riskScore} className={`h-2 w-16 ${getRiskProgressColor(p.riskScore)}`} />
                          <span className="text-sm font-bold" style={{ color: getRiskColor(p.riskScore) }}>{p.riskScore}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-sm font-medium">{p.failureProbability}%</TableCell>
                      <TableCell className="text-center">
                        <span className="text-sm">{p.estimatedTTF} يوم</span>
                      </TableCell>
                      <TableCell className="text-center">{trendIcons[p.trend]}</TableCell>
                      <TableCell className="text-center text-sm">{p.confidenceLevel}%</TableCell>
                      <TableCell className="text-center">
                        <Badge className={urgencyColors[p.urgency]}>{p.urgency}</Badge>
                      </TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setSelectedPrediction(p)}
                          hide={["edit", "delete", "attachments", "print", "share", "pdf"]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== Analytics Tab ===== */}
        <TabsContent value="analytics" className="space-y-6" dir="rtl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk Distribution Pie */}
            <Card>
              <CardHeader><CardTitle className="text-base">توزيع مستويات الخطورة</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={riskDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {riskDistribution.map((d, i) => <Cell key={i} fill={d.fill} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Monthly Trend */}
            <Card>
              <CardHeader><CardTitle className="text-base">اتجاه الأعطال: فعلية vs متوقعة</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="أعطال_فعلية" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="أعطال_متوقعة" fill="hsl(var(--info))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Facility Comparison */}
            <Card>
              <CardHeader><CardTitle className="text-base">مقارنة المرافق: متوسط وأعلى خطورة</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={facilityRisk}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="avgRisk" name="متوسط الخطورة" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                    <Line dataKey="maxRisk" name="أعلى خطورة" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Cost Comparison */}
            <Card>
              <CardHeader><CardTitle className="text-base">مقارنة التكاليف: وقائية vs تصحيحية (ريال)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={costComparison}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="وقائية" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="تصحيحية" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                    <Area dataKey="متوقع_توفير" name="التوفير المتوقع" fill="hsl(var(--info) / 0.2)" stroke="hsl(var(--info))" />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ===== History Tab ===== */}
        <TabsContent value="history" className="space-y-4" dir="rtl">
          <div className="grid grid-cols-[1fr_auto] items-center mb-2">
            <h3 className="font-semibold">سجل التنبؤات السابقة ومدى دقتها</h3>
            <div className="grid grid-flow-col auto-cols-max items-center gap-2 text-sm text-muted-foreground">
              <Target className="h-4 w-4" />
              دقة التنبؤ الإجمالية: <span className="font-bold text-foreground">{historyAccuracy}%</span>
            </div>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الأصل</TableHead>
                    <TableHead>تاريخ التنبؤ</TableHead>
                    <TableHead className="text-center">درجة الخطورة المتوقعة</TableHead>
                    <TableHead className="text-center">النتيجة</TableHead>
                    <TableHead>ملاحظات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map(h => (
                    <TableRow key={h.id}>
                      <TableCell className="font-medium">{h.assetName}</TableCell>
                      <TableCell>{h.predictedDate}</TableCell>
                      <TableCell className="text-center">
                        <span className="font-bold" style={{ color: getRiskColor(h.predictedRisk) }}>{h.predictedRisk}%</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={outcomeColors[h.actualOutcome]}>
                          {h.actualOutcome === "تحقق" && <XCircle className="h-3 w-3 ml-1" />}
                          {h.actualOutcome === "لم يتحقق" && <CheckCircle2 className="h-3 w-3 ml-1" />}
                          {h.actualOutcome === "قيد المراقبة" && <Clock className="h-3 w-3 ml-1" />}
                          {h.actualOutcome}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[300px]">{h.notes}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== Settings Tab ===== */}
        <TabsContent value="settings" className="space-y-6" dir="rtl">
          <Card>
            <CardHeader><CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2"><Settings2 className="h-5 w-5" /> إعدادات التنبيهات والتحليل</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>عتبة التنبيه الحرج: <span className="font-bold text-destructive">{alertConfig.criticalThreshold}%</span></Label>
                <Slider value={[alertConfig.criticalThreshold]} onValueChange={v => setAlertConfig(c => ({ ...c, criticalThreshold: v[0] }))} min={50} max={100} step={5} />
              </div>
              <Separator />
              <div className="space-y-3">
                <Label>عتبة التنبيه المرتفع: <span className="font-bold text-secondary">{alertConfig.highThreshold}%</span></Label>
                <Slider value={[alertConfig.highThreshold]} onValueChange={v => setAlertConfig(c => ({ ...c, highThreshold: v[0] }))} min={30} max={80} step={5} />
              </div>
              <Separator />
              <div className="grid grid-cols-[1fr_auto] items-center">
                <div>
                  <Label>إشعارات تلقائية عند تجاوز العتبة</Label>
                  <p className="text-xs text-muted-foreground">إرسال إشعار فوري عند تجاوز أصل لعتبة الخطورة</p>
                </div>
                <Switch checked={alertConfig.autoNotify} onCheckedChange={v => setAlertConfig(c => ({ ...c, autoNotify: v }))} />
              </div>
              <Separator />
              <div className="grid grid-cols-[1fr_auto] items-center">
                <div>
                  <Label>إشعارات بريد إلكتروني</Label>
                  <p className="text-xs text-muted-foreground">إرسال ملخص دوري بالتنبؤات عبر البريد</p>
                </div>
                <Switch checked={alertConfig.notifyEmail} onCheckedChange={v => setAlertConfig(c => ({ ...c, notifyEmail: v }))} />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>دورية التحليل</Label>
                <Select value={alertConfig.analysisCycle} onValueChange={(v: AlertConfig["analysisCycle"]) => setAlertConfig(c => ({ ...c, analysisCycle: v }))}>
                  <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="يومي">يومي</SelectItem>
                    <SelectItem value="أسبوعي">أسبوعي</SelectItem>
                    <SelectItem value="شهري">شهري</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="mt-4" onClick={() => toast.success("تم حفظ الإعدادات بنجاح")}>
                حفظ الإعدادات
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ===== Prediction Detail Dialog ===== */}
      <Dialog open={!!selectedPrediction} onOpenChange={() => setSelectedPrediction(null)}>
        <DialogContent className="max-w-lg" dir="rtl">
          {selectedPrediction && (
            <>
              <DialogHeader>
                <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
                  <Brain className="h-5 w-5 text-primary" />
                  تفاصيل التنبؤ - {selectedPrediction.assetName}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-xs text-muted-foreground">درجة الخطورة</p>
                    <p className="text-3xl font-bold" style={{ color: getRiskColor(selectedPrediction.riskScore) }}>{selectedPrediction.riskScore}%</p>
                    <Progress value={selectedPrediction.riskScore} className={`h-2 mt-2 ${getRiskProgressColor(selectedPrediction.riskScore)}`} />
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-xs text-muted-foreground">الوقت المتوقع للعطل</p>
                    <p className="text-3xl font-bold text-foreground">{selectedPrediction.estimatedTTF}</p>
                    <p className="text-xs text-muted-foreground">يوم</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">المرفق:</span> <span className="font-medium">{selectedPrediction.facility}</span></div>
                  <div><span className="text-muted-foreground">التصنيف:</span> <span className="font-medium">{selectedPrediction.category}</span></div>
                  <div><span className="text-muted-foreground">عمر الأصل:</span> <span className="font-medium">{selectedPrediction.assetAge} سنة</span></div>
                  <div><span className="text-muted-foreground">أعطال سابقة:</span> <span className="font-medium">{selectedPrediction.totalFailures}</span></div>
                  <div><span className="text-muted-foreground">آخر صيانة:</span> <span className="font-medium">{selectedPrediction.lastMaintenance}</span></div>
                  <div><span className="text-muted-foreground">الاتجاه:</span> <span className="inline-grid grid-flow-col auto-cols-max items-center gap-1">{trendIcons[selectedPrediction.trend]} {selectedPrediction.trend}</span></div>
                  <div><span className="text-muted-foreground">مستوى الثقة:</span> <span className="font-medium">{selectedPrediction.confidenceLevel}%</span></div>
                  <div><span className="text-muted-foreground">احتمال العطل:</span> <span className="font-medium">{selectedPrediction.failureProbability}%</span></div>
                </div>

                <div className="p-3 rounded-lg border bg-muted/30">
                  <p className="text-xs text-muted-foreground mb-1 grid grid-flow-col auto-cols-max items-center gap-1"><Wrench className="h-3 w-3" /> الإجراء الموصى به</p>
                  <p className="text-sm font-medium">{selectedPrediction.recommendedAction}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" onClick={() => { setSelectedPrediction(null); toast.success("تم إنشاء أمر صيانة وقائية"); }}>
                    <Wrench className="h-4 w-4 ml-1" /> إنشاء أمر صيانة
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setSelectedPrediction(null); toast.info("تم إضافة الأصل لقائمة المراقبة"); }}>
                    <Eye className="h-4 w-4 ml-1" /> إضافة للمراقبة
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
        <PageAIAnalysisPanel title="تحليلات الصيانة التنبؤية" actions={aiActions} buildContext={buildContext} />
      </Layout>
  );
}
