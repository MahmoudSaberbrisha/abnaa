// ─── Types ───
export type MealDelivery = {
  id: string; date: string; academy: string; mealType: string;
  supplier: string; expectedQty: number; receivedQty: number;
  deliveryTime: string; expectedTime: string; temperature: string;
  qualityCheck: string; packaging: string; inspector: string;
  receivedBy: string; status: string; items: string; notes: string;
}

export type MealInvoice = {
  id: string; invoiceNumber: string; supplier: string;
  period: string; totalDays: number; totalMeals: number;
  unitPrice: number; totalAmount: number; vatAmount: number; grandTotal: number;
  status: string; submissionDate: string; approvalDate: string;
  academies: string[]; notes: string;
}

// ─── Mock Data ───
export const mockMealDeliveries: MealDelivery[] = [
  {
    id: "MD-001", date: "2026-03-15", academy: "أكاديمية الأمل", mealType: "غداء",
    supplier: "شركة الغذاء المتكامل", expectedQty: 120, receivedQty: 120,
    deliveryTime: "11:30", expectedTime: "11:30", temperature: "65°C",
    qualityCheck: "مطابق", packaging: "جيد", inspector: "أحمد السالم",
    receivedBy: "محمد العلي", status: "مُستلم",
    items: "أرز بالدجاج، سلطة، عصير، فاكهة", notes: "",
  },
  {
    id: "MD-002", date: "2026-03-15", academy: "أكاديمية النور", mealType: "غداء",
    supplier: "شركة الغذاء المتكامل", expectedQty: 95, receivedQty: 93,
    deliveryTime: "11:50", expectedTime: "11:30", temperature: "58°C",
    qualityCheck: "ملاحظات بسيطة", packaging: "مقبول", inspector: "سعود الحربي",
    receivedBy: "فهد المالكي", status: "مُستلم بملاحظات",
    items: "أرز بالدجاج، سلطة، عصير، فاكهة", notes: "نقص 2 وجبة + تأخير 20 دقيقة + حرارة أقل من المطلوب",
  },
]

export const mockMealInvoices: MealInvoice[] = [
  {
    id: "MI-001", invoiceNumber: "INV-ML-2026-001", supplier: "شركة الغذاء المتكامل",
    period: "1-15 مارس 2026", totalDays: 10, totalMeals: 2150,
    unitPrice: 12, totalAmount: 25800, vatAmount: 3870, grandTotal: 29670,
    status: "مسودة", submissionDate: "", approvalDate: "",
    academies: ["أكاديمية الأمل", "أكاديمية النور"], notes: "",
  },
  {
    id: "MI-002", invoiceNumber: "INV-ML-2026-002", supplier: "شركة الغذاء المتكامل",
    period: "16-28 فبراير 2026", totalDays: 9, totalMeals: 1935,
    unitPrice: 12, totalAmount: 23220, vatAmount: 3483, grandTotal: 26703,
    status: "مرفوعة للمالية", submissionDate: "2026-03-01", approvalDate: "",
    academies: ["أكاديمية الأمل", "أكاديمية النور"], notes: "تم خصم 5 وجبات بسبب ملاحظات الجودة",
  },
]

// ─── Helpers ───
export const mealStatusColor = (s: string) => {
  const map: Record<string, string> = {
    "مُستلم": "bg-emerald-100 text-emerald-700", "مطابق": "bg-emerald-100 text-emerald-700",
    "مُستلم بملاحظات": "bg-amber-100 text-amber-700", "ملاحظات بسيطة": "bg-amber-100 text-amber-700",
    "مرفوض": "bg-rose-100 text-rose-700", "مسودة": "bg-slate-100 text-slate-700",
    "مرفوعة للمالية": "bg-blue-100 text-blue-700", "مدفوعة": "bg-emerald-100 text-emerald-700",
    "جيد": "bg-emerald-100 text-emerald-700", "مقبول": "bg-amber-100 text-amber-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

export const printMealDoc = (title: string, content: string) => {
  const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
  <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
  h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
  table{width:100%;border-collapse:collapse;margin-top:20px}
  th,td{border:1px solid #ddd;padding:10px;text-align:right}
  th{background:#f0f9f0;font-weight:bold}
  @media print{body{padding:20px}}</style></head>
  <body><h1>${title}</h1>${content}</body></html>`
  const w = window.open("", "_blank")
  if (w) { w.document.write(html); w.document.close(); w.print() }
}
