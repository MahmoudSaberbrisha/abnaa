import { Branch } from "./types"

export const initialBranches: Branch[] = [
  {
    id: "BR-001", name: "المقر الرئيسي", code: "HQ", city: "الرياض",
    address: "حي العليا - شارع العروبة - مبنى رقم 45", manager: "عبدالله القحطاني",
    phone: "0112345678", email: "hq@company.sa", fax: "0112345679",
    postalCode: "12345", latitude: "24.7136", longitude: "46.6753",
    type: "مقر رئيسي", status: "نشط", employeeCount: 85, assetCount: 340,
    openingDate: "2015-01-15", workingHours: "08:00 - 17:00", notes: "المقر الرئيسي للشركة",
    createdAt: "2015-01-15", documents: [],
  },
  {
    id: "BR-002", name: "فرع جدة", code: "JED", city: "جدة",
    address: "حي الروضة - شارع التحلية - برج الأعمال", manager: "محمد الغامدي",
    phone: "0122345678", email: "jeddah@company.sa", fax: "0122345679",
    postalCode: "21577", latitude: "21.5433", longitude: "39.1728",
    type: "فرع", status: "نشط", employeeCount: 32, assetCount: 128,
    openingDate: "2018-06-01", workingHours: "08:00 - 16:00", notes: "",
    createdAt: "2018-06-01", documents: [],
  },
  {
    id: "BR-003", name: "فرع الدمام", code: "DMM", city: "الدمام",
    address: "حي الفيصلية - شارع الأمير محمد", manager: "سعود العتيبي",
    phone: "0132345678", email: "dammam@company.sa", fax: "0132345679",
    postalCode: "31411", latitude: "26.4207", longitude: "50.0888",
    type: "فرع", status: "نشط", employeeCount: 18, assetCount: 72,
    openingDate: "2020-03-15", workingHours: "08:00 - 16:00", notes: "",
    createdAt: "2020-03-15", documents: [],
  },
  {
    id: "BR-004", name: "مستودع الرياض", code: "RWH", city: "الرياض",
    address: "المنطقة الصناعية الثانية - مخزن رقم 12", manager: "فهد المطيري",
    phone: "0114567890", email: "warehouse@company.sa", fax: "",
    postalCode: "14333", latitude: "24.6500", longitude: "46.7100",
    type: "مستودع", status: "نشط", employeeCount: 8, assetCount: 560,
    openingDate: "2019-09-01", workingHours: "07:00 - 19:00", notes: "مستودع المعدات والأصول",
    createdAt: "2019-09-01", documents: [],
  },
  {
    id: "BR-005", name: "فرع أبها", code: "ABH", city: "أبها",
    address: "حي المنسك - شارع الملك فيصل", manager: "خالد الشهري",
    phone: "0172345678", email: "abha@company.sa", fax: "",
    postalCode: "61411", latitude: "18.2164", longitude: "42.5053",
    type: "فرع", status: "غير نشط", employeeCount: 0, assetCount: 15,
    openingDate: "2021-01-10", workingHours: "08:00 - 16:00", notes: "تم إيقاف العمل مؤقتاً",
    createdAt: "2021-01-10", documents: [],
  },
]
