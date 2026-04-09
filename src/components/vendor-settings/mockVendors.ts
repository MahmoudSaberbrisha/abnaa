import { Vendor } from "./types"

export const initialVendors: Vendor[] = [
  {
    id: "VND-001", name: "شركة التقنية المتحدة", type: "مورد أجهزة",
    phone: "0112345678", email: "info@unitedtech.sa", address: "حي العليا - شارع العليا العام", city: "الرياض",
    rating: 4.5, status: "نشط", qualificationStatus: "معتمد", specialization: "أجهزة كمبيوتر وملحقات",
    taxNumber: "300012345600003", crNumber: "1010123456",
    contactPerson: "محمد العتيبي", contactPhone: "0551234567",
    bankName: "البنك الأهلي", iban: "SA0380000000608010167519",
    contractStart: "2024-01-01", contractEnd: "2025-12-31",
    paymentTerms: "30 يوم", notes: "مورد معتمد للأجهزة التقنية",
    createdAt: "2023-06-15", totalOrders: 45, totalAmount: 1250000,
    evaluations: [
      { id: "EV-001", date: "2024-12-01", qualityScore: 4.5, deliveryScore: 4, priceScore: 4.5, communicationScore: 5, overallScore: 4.5, evaluator: "عبدالله القحطاني", notes: "أداء ممتاز في التوريد" },
      { id: "EV-002", date: "2024-06-15", qualityScore: 4, deliveryScore: 4.5, priceScore: 4, communicationScore: 4.5, overallScore: 4.25, evaluator: "فهد الشمري", notes: "التزام بالمواعيد" },
    ]
  },
  {
    id: "VND-002", name: "مكتبة جرير", type: "مورد أجهزة وقرطاسية",
    phone: "0112345679", email: "b2b@jarir.com", address: "طريق الملك فهد", city: "الرياض",
    rating: 4.8, status: "نشط", qualificationStatus: "معتمد", specialization: "أجهزة إلكترونية وقرطاسية",
    taxNumber: "300012345600004", crNumber: "1010654321",
    contactPerson: "خالد المالكي", contactPhone: "0559876543",
    bankName: "مصرف الراجحي", iban: "SA4420000001234567891234",
    contractStart: "2024-03-01", contractEnd: "2026-02-28",
    paymentTerms: "30 يوم", notes: "عقد إطاري للقرطاسية والأجهزة",
    createdAt: "2022-01-10", totalOrders: 120, totalAmount: 3500000,
    evaluations: [
      { id: "EV-003", date: "2024-11-20", qualityScore: 5, deliveryScore: 4.5, priceScore: 4.5, communicationScore: 5, overallScore: 4.75, evaluator: "سارة الحربي", notes: "خدمة عملاء متميزة" },
    ]
  },
  {
    id: "VND-003", name: "شركة الأثاث الحديث", type: "مورد أثاث",
    phone: "0112345680", email: "sales@modernfurniture.sa", address: "حي الصناعية - المنطقة الثانية", city: "الرياض",
    rating: 4.2, status: "نشط", qualificationStatus: "معتمد", specialization: "أثاث مكتبي",
    taxNumber: "300012345600005", crNumber: "1010111222",
    contactPerson: "أحمد الدوسري", contactPhone: "0541112233",
    bankName: "البنك السعودي الفرنسي", iban: "SA5545000000001234567890",
    contractStart: "2024-06-01", contractEnd: "2025-05-31",
    paymentTerms: "45 يوم", notes: "متخصص في الأثاث المكتبي الفاخر",
    createdAt: "2023-03-20", totalOrders: 28, totalAmount: 890000,
    evaluations: [
      { id: "EV-004", date: "2024-10-10", qualityScore: 4.5, deliveryScore: 3.5, priceScore: 4, communicationScore: 4.5, overallScore: 4.13, evaluator: "محمد الغامدي", notes: "جودة ممتازة لكن التسليم يتأخر أحياناً" },
    ]
  },
  {
    id: "VND-004", name: "عبداللطيف جميل", type: "مورد سيارات",
    phone: "0112345681", email: "fleet@alj.sa", address: "طريق خريص", city: "الرياض",
    rating: 4.7, status: "نشط", qualificationStatus: "معتمد", specialization: "سيارات ومركبات",
    taxNumber: "300012345600006", crNumber: "1010333444",
    contactPerson: "سعود الحربي", contactPhone: "0553334444",
    bankName: "بنك الرياض", iban: "SA6660000000005555666677",
    contractStart: "2024-01-01", contractEnd: "2026-12-31",
    paymentTerms: "60 يوم", notes: "عقد أسطول سيارات",
    createdAt: "2021-08-01", totalOrders: 15, totalAmount: 4500000,
    evaluations: [
      { id: "EV-005", date: "2024-09-01", qualityScore: 5, deliveryScore: 4.5, priceScore: 4, communicationScore: 5, overallScore: 4.63, evaluator: "يوسف المالكي", notes: "خدمات ما بعد البيع ممتازة" },
    ]
  },
  {
    id: "VND-005", name: "شركة التبريد الحديث", type: "مورد تكييف",
    phone: "0112345682", email: "info@moderncooling.sa", address: "حي السلي", city: "الرياض",
    rating: 3.8, status: "معلق", qualificationStatus: "تقييم أولي", specialization: "أنظمة تكييف وتبريد",
    taxNumber: "300012345600007", crNumber: "1010555666",
    contactPerson: "فيصل العمري", contactPhone: "0555556666",
    bankName: "البنك السعودي البريطاني", iban: "SA7780000000007777888899",
    contractStart: "2024-04-01", contractEnd: "2025-03-31",
    paymentTerms: "30 يوم", notes: "العقد معلق بسبب مشاكل في الأداء",
    createdAt: "2023-11-01", totalOrders: 8, totalAmount: 320000,
    evaluations: [
      { id: "EV-006", date: "2024-08-15", qualityScore: 3.5, deliveryScore: 3, priceScore: 4, communicationScore: 4, overallScore: 3.63, evaluator: "عبدالله القحطاني", notes: "تأخر في التوريد وجودة متوسطة" },
    ]
  },
  {
    id: "VND-006", name: "شركة النظافة المتكاملة", type: "مزود خدمات نظافة",
    phone: "0112345683", email: "info@cleanpro.sa", address: "حي الروضة", city: "جدة",
    rating: 4.0, status: "نشط", qualificationStatus: "معتمد", specialization: "خدمات نظافة وتعقيم",
    taxNumber: "300012345600008", crNumber: "4030777888",
    contactPerson: "عادل الشهري", contactPhone: "0567778888",
    bankName: "البنك الأهلي", iban: "SA8890000000009999000011",
    contractStart: "2024-07-01", contractEnd: "2025-06-30",
    paymentTerms: "15 يوم", notes: "عقد خدمات نظافة شهري",
    createdAt: "2024-07-01", totalOrders: 12, totalAmount: 180000,
    evaluations: []
  },
]
