// ─── Academy Types ───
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
  busStatus: "حاضر" | "غائب" | "متأخر";
  busTime: string | null; busDriver: string; busNotes: string;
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
