import { AssetLocation } from "./types"

export const mockLocations: AssetLocation[] = [
  {
    id: "LOC-001", code: "HQ-F2-201", name: "مكتب المدير العام", branch: "المقر الرئيسي",
    floor: "الطابق الثاني", room: "201",
    type: "مكتب", capacity: 4, assetCount: 12, status: "نشط",
    responsiblePerson: "أحمد محمد"
  },
  {
    id: "LOC-002", code: "HQ-F1-102", name: "مكتب الموارد البشرية", branch: "المقر الرئيسي",
    floor: "الطابق الأول", room: "102",
    type: "مكتب", capacity: 6, assetCount: 8, status: "نشط",
    responsiblePerson: "سارة العلي"
  },
  {
    id: "LOC-003", code: "HQ-F2-202", name: "قاعة الاجتماعات الكبرى", branch: "المقر الرئيسي",
    floor: "الطابق الثاني", room: "202",
    type: "قاعة", capacity: 30, assetCount: 15, status: "نشط",
    responsiblePerson: "خالد الشهري"
  },
  {
    id: "LOC-004", code: "HQ-G-G01", name: "غرفة الخوادم", branch: "المقر الرئيسي",
    floor: "الطابق الأرضي", room: "G01",
    type: "غرفة خدمية", capacity: 0, assetCount: 22, status: "نشط",
    responsiblePerson: "محمد التقني"
  },
  {
    id: "LOC-005", code: "HQ-G-S01", name: "المستودع الرئيسي", branch: "المقر الرئيسي",
    floor: "الطابق الأرضي", room: "S01",
    type: "مستودع", capacity: 200, assetCount: 45, status: "نشط",
    responsiblePerson: "فهد المستودعات"
  },
  {
    id: "LOC-006", code: "HQ-P01", name: "موقف المركبات", branch: "المقر الرئيسي",
    floor: "-", room: "-",
    type: "موقف", capacity: 50, assetCount: 3, status: "نشط",
    responsiblePerson: "عبدالله الأمن"
  },
  {
    id: "LOC-007", code: "HQ-F1-T101", name: "مختبر الجودة", branch: "المقر الرئيسي",
    floor: "الطابق الأول", room: "T101",
    type: "مختبر", capacity: 10, assetCount: 18, status: "نشط",
    responsiblePerson: "نورة الجودة"
  },
  {
    id: "LOC-008", code: "HQ-G-S02", name: "ورشة الصيانة", branch: "المقر الرئيسي",
    floor: "الطابق الأرضي", room: "S02",
    type: "ورشة", capacity: 15, assetCount: 28, status: "صيانة",
    responsiblePerson: "ماجد الصيانة"
  },
  {
    id: "LOC-009", code: "JED-F1-J101", name: "مكتب تقنية المعلومات", branch: "فرع جدة",
    floor: "الطابق الأول", room: "J101",
    type: "مكتب", capacity: 8, assetCount: 14, status: "نشط",
    responsiblePerson: "علي الجدة"
  },
  {
    id: "LOC-010", code: "DMM-G-D01", name: "مستودع فرع الدمام", branch: "فرع الدمام",
    floor: "الطابق الأرضي", room: "D01",
    type: "مستودع", capacity: 120, assetCount: 32, status: "نشط",
    responsiblePerson: "سعد الدمام"
  },
]
