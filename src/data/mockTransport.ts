// ─── Types ───
export type RouteRecord = {
  id: string; routeName: string; academy: string; driver: string; driverPhone: string;
  vehicle: string; vehiclePlate: string; totalStudents: number; pickupPoints: number;
  distanceKm: number; estimatedDuration: number; startTime: string; endTime: string;
  status: string; supervisor: string; supervisorPhone: string; companyName: string;
  contractNumber: string; pricePerTrip: number; notes: string;
  pickupStops: { name: string; studentsCount: number; time: string }[];
  isActive: boolean; createdDate: string;
}

export type StudentLink = {
  id: string; studentName: string; idNumber: string; educationLevel: string;
  grade: string; classification: string; neighborhood: string;
  routeId: string; routeName: string; busId: string; busName: string;
  pickupStop: string; parentPhone: string; status: string;
}

export type AttendanceRecord = {
  id: string; date: string; studentName: string; idNumber: string;
  routeId: string; routeName: string; classification: string;
  // Bus attendance (driver)
  busStatus: "حاضر" | "غائب" | "متأخر";
  busTime: string | null; busDriver: string; busNotes: string;
  // Arrival attendance (supervisor)
  arrivalStatus: "مُسلَّم" | "لم يُسلَّم" | "بانتظار";
  arrivalTime: string | null; supervisor: string; receivedBy: string; arrivalNotes: string;
}

export type DailyTrip = {
  id: string; date: string; routeId: string; routeName: string;
  academy: string; driver: string; vehicle: string;
  studentsBoarded: number; studentsExpected: number; absentStudents: string[];
  departureTime: string; arrivalTime: string; onTimeStatus: string;
  odometerStart: number; odometerEnd: number; distanceKm: number;
  tripType: string; period: string; status: string;
  notes: string; reviewStatus: string; reviewedBy: string;
}

export type TransportInvoice = {
  id: string; invoiceNumber: string; companyName: string;
  period: string; totalTrips: number; totalStudents: number;
  unitPrice: number; totalAmount: number; vatAmount: number; grandTotal: number;
  status: string; submissionDate: string; approvalDate: string; paymentDate: string;
  routes: string[]; notes: string; claimStatus: string;
}

// ─── Mock Data ───
export const initialRoutes: RouteRecord[] = [
  {
    id: "RT-001", routeName: "المسار الشمالي", academy: "أكاديمية الأمل",
    driver: "سعد القحطاني", driverPhone: "0551234567",
    vehicle: "حافلة HN-4521", vehiclePlate: "أ ب ج 4521",
    totalStudents: 28, pickupPoints: 6, distanceKm: 35, estimatedDuration: 60,
    startTime: "06:15", endTime: "07:15", status: "نشط",
    supervisor: "خالد المحمدي", supervisorPhone: "0559876543",
    companyName: "شركة النقل المتكامل", contractNumber: "CN-2026-001",
    pricePerTrip: 150, notes: "مسار رئيسي يخدم الحي الشمالي",
    pickupStops: [
      { name: "محطة حي النخيل", studentsCount: 5, time: "06:15" },
      { name: "محطة حي الروضة", studentsCount: 6, time: "06:22" },
      { name: "محطة حي الياسمين", studentsCount: 4, time: "06:30" },
      { name: "محطة حي العليا", studentsCount: 5, time: "06:38" },
      { name: "محطة حي الملك فهد", studentsCount: 4, time: "06:45" },
      { name: "محطة حي الورود", studentsCount: 4, time: "06:52" },
    ],
    isActive: true, createdDate: "2026-01-15",
  },
  {
    id: "RT-002", routeName: "المسار الجنوبي", academy: "أكاديمية النور",
    driver: "فهد العتيبي", driverPhone: "0557654321",
    vehicle: "حافلة HN-3892", vehiclePlate: "د هـ و 3892",
    totalStudents: 22, pickupPoints: 5, distanceKm: 28, estimatedDuration: 55,
    startTime: "06:30", endTime: "07:25", status: "نشط",
    supervisor: "أحمد السالم", supervisorPhone: "0553456789",
    companyName: "شركة النقل المتكامل", contractNumber: "CN-2026-001",
    pricePerTrip: 130, notes: "يخدم المنطقة الجنوبية",
    pickupStops: [
      { name: "محطة حي السلام", studentsCount: 5, time: "06:30" },
      { name: "محطة حي الفيحاء", studentsCount: 5, time: "06:38" },
      { name: "محطة حي الربوة", studentsCount: 4, time: "06:45" },
      { name: "محطة حي الشفاء", studentsCount: 4, time: "06:52" },
      { name: "محطة حي الأندلس", studentsCount: 4, time: "07:00" },
    ],
    isActive: true, createdDate: "2026-01-15",
  },
]

export const initialStudentLinks: StudentLink[] = [
  { id: "SL-001", studentName: "عبدالله محمد", idNumber: "1122334455", educationLevel: "ابتدائي", grade: "3/أ", classification: "أيتام", neighborhood: "حي النسيم", routeId: "RT-001", routeName: "المسار الشمالي", busId: "BUS-001", busName: "حافلة 1", pickupStop: "محطة حي النخيل", parentPhone: "0551112222", status: "مرتبط" },
  { id: "SL-002", studentName: "يوسف أحمد", idNumber: "2233445566", educationLevel: "ابتدائي", grade: "4/ب", classification: "غير أيتام", neighborhood: "حي الروضة", routeId: "RT-001", routeName: "المسار الشمالي", busId: "BUS-001", busName: "حافلة 1", pickupStop: "محطة حي الروضة", parentPhone: "0553334444", status: "مرتبط" },
]

export const initialAttendance: AttendanceRecord[] = [
  { id: "ATT-001", date: "2026-03-16", studentName: "عبدالله محمد", idNumber: "1122334455", routeId: "RT-001", routeName: "المسار الشمالي", classification: "أيتام", busStatus: "حاضر", busTime: "06:18", busDriver: "سعد القحطاني", busNotes: "", arrivalStatus: "مُسلَّم", arrivalTime: "07:12", supervisor: "خالد المحمدي", receivedBy: "المشرف خالد", arrivalNotes: "" },
  { id: "ATT-002", date: "2026-03-16", studentName: "يوسف أحمد", idNumber: "2233445566", routeId: "RT-001", routeName: "المسار الشمالي", classification: "غير أيتام", busStatus: "غائب", busTime: null, busDriver: "سعد القحطاني", busNotes: "غياب بعذر - اتصل ولي الأمر", arrivalStatus: "لم يُسلَّم", arrivalTime: null, supervisor: "خالد المحمدي", receivedBy: "", arrivalNotes: "لم يركب الحافلة" },
]

export const mockDailyTrips: DailyTrip[] = [
  {
    id: "DT-001", date: "2026-03-16", routeId: "RT-001", routeName: "المسار الشمالي",
    academy: "أكاديمية الأمل", driver: "سعد القحطاني", vehicle: "حافلة HN-4521",
    studentsBoarded: 27, studentsExpected: 28, absentStudents: ["يوسف أحمد"],
    departureTime: "06:18", arrivalTime: "07:12", onTimeStatus: "في الوقت",
    odometerStart: 45230, odometerEnd: 45265, distanceKm: 35,
    tripType: "ذهاب", period: "صباحي", status: "مكتمل",
    notes: "", reviewStatus: "تمت المراجعة", reviewedBy: "خالد المحمدي",
  },
  {
    id: "DT-002", date: "2026-03-16", routeId: "RT-002", routeName: "المسار الجنوبي",
    academy: "أكاديمية النور", driver: "فهد العتيبي", vehicle: "حافلة HN-3892",
    studentsBoarded: 22, studentsExpected: 22, absentStudents: [],
    departureTime: "06:35", arrivalTime: "07:28", onTimeStatus: "تأخير 3 دقائق",
    odometerStart: 32100, odometerEnd: 32128, distanceKm: 28,
    tripType: "ذهاب", period: "صباحي", status: "مكتمل",
    notes: "ازدحام بسيط عند المدخل الرئيسي", reviewStatus: "بانتظار المراجعة", reviewedBy: "",
  },
]

export const mockTransportInvoices: TransportInvoice[] = [
  {
    id: "TI-001", invoiceNumber: "INV-TR-2026-001", companyName: "شركة النقل المتكامل",
    period: "1-15 مارس 2026", totalTrips: 30, totalStudents: 750,
    unitPrice: 15, totalAmount: 11250, vatAmount: 1687.5, grandTotal: 12937.5,
    status: "مسودة", submissionDate: "", approvalDate: "", paymentDate: "",
    routes: ["المسار الشمالي", "المسار الجنوبي"], notes: "",
    claimStatus: "قيد الإعداد",
  },
  {
    id: "TI-002", invoiceNumber: "INV-TR-2026-002", companyName: "شركة النقل المتكامل",
    period: "16-28 فبراير 2026", totalTrips: 26, totalStudents: 650,
    unitPrice: 15, totalAmount: 9750, vatAmount: 1462.5, grandTotal: 11212.5,
    status: "مدفوعة", submissionDate: "2026-03-01", approvalDate: "2026-03-05", paymentDate: "2026-03-10",
    routes: ["المسار الشمالي", "المسار الجنوبي"], notes: "تم احتساب رحلات الإياب",
    claimStatus: "مسددة",
  },
]

// ─── Helpers ───
export const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "نشط": "bg-emerald-100 text-emerald-700", "مكتمل": "bg-emerald-100 text-emerald-700",
    "تمت المراجعة": "bg-emerald-100 text-emerald-700", "معتمدة": "bg-emerald-100 text-emerald-700",
    "في الوقت": "bg-emerald-100 text-emerald-700", "مسودة": "bg-slate-100 text-slate-700",
    "بانتظار المراجعة": "bg-amber-100 text-amber-700", "مرفوعة للمالية": "bg-blue-100 text-blue-700",
    "مدفوعة": "bg-emerald-100 text-emerald-700", "مسددة": "bg-emerald-100 text-emerald-700",
    "متوقف": "bg-red-100 text-red-700", "غير نشط": "bg-slate-100 text-slate-700",
    "تأخير 3 دقائق": "bg-amber-100 text-amber-700", "مرتبط": "bg-emerald-100 text-emerald-700",
    "حاضر": "bg-emerald-100 text-emerald-700", "غائب": "bg-red-100 text-red-700",
    "متأخر": "bg-amber-100 text-amber-700", "مُسلَّم": "bg-emerald-100 text-emerald-700",
    "لم يُسلَّم": "bg-red-100 text-red-700", "بانتظار": "bg-amber-100 text-amber-700",
    "قيد الإعداد": "bg-slate-100 text-slate-700", "مرفوعة": "bg-blue-100 text-blue-700",
    "معتمد": "bg-emerald-100 text-emerald-700",
    "مرفوضة": "bg-red-100 text-red-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

export const printRouteCard = (route: RouteRecord) => {
  const stopsHtml = route.pickupStops.map((s, i) => `<tr><td>${i + 1}</td><td>${s.name}</td><td>${s.studentsCount}</td><td>${s.time}</td></tr>`).join("")
  const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>بطاقة المسار - ${route.routeName}</title>
  <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;direction:rtl;font-size:13px}
  h1{color:#1a5632;text-align:center;font-size:20px;border-bottom:3px solid #d4af37;padding-bottom:10px}
  h2{color:#1a5632;font-size:14px;margin:15px 0 8px}
  table{width:100%;border-collapse:collapse;margin:8px 0}
  th,td{border:1px solid #999;padding:6px 10px;text-align:right}
  th{background:#e8f5e9;font-weight:bold;color:#1a5632}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
  .info-item{border:1px solid #ddd;padding:8px 12px;border-radius:6px}
  .info-label{font-size:11px;color:#666}.info-value{font-weight:bold;color:#1a5632}
  @media print{body{padding:15px}}</style></head>
  <body>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="font-size:18px;font-weight:bold;color:#1a5632">جمعية أبناء الخيرية</span><span style="color:#666;font-size:12px">${new Date().toLocaleDateString("ar-SA")}</span></div>
  <h1>بطاقة المسار: ${route.routeName}</h1>
  <div class="info-grid">
    <div class="info-item"><div class="info-label">رقم المسار</div><div class="info-value">${route.id}</div></div>
    <div class="info-item"><div class="info-label">الأكاديمية</div><div class="info-value">${route.academy}</div></div>
    <div class="info-item"><div class="info-label">السائق</div><div class="info-value">${route.driver} (${route.driverPhone})</div></div>
    <div class="info-item"><div class="info-label">المشرف</div><div class="info-value">${route.supervisor} (${route.supervisorPhone})</div></div>
    <div class="info-item"><div class="info-label">المركبة</div><div class="info-value">${route.vehicle} - ${route.vehiclePlate}</div></div>
    <div class="info-item"><div class="info-label">المسافة / المدة</div><div class="info-value">${route.distanceKm} كم / ${route.estimatedDuration} دقيقة</div></div>
  </div>
  <h2>محطات التجميع (${route.pickupPoints} محطات)</h2>
  <table><tr><th>م</th><th>المحطة</th><th>عدد الطلاب</th><th>الوقت</th></tr>${stopsHtml}</table>
  <h2>التواقيع</h2>
  <table><tr><th>المرحلة</th><th>التوقيع</th><th>الاسم</th><th>التاريخ</th></tr>
  <tr><td>إعداد</td><td>________</td><td>________</td><td>__/__/____</td></tr>
  <tr><td>اعتماد</td><td>________</td><td>________</td><td>__/__/____</td></tr></table>
  </body></html>`
  const w = window.open("", "_blank")
  if (w) { w.document.write(html); w.document.close(); w.print() }
}
