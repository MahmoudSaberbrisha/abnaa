// بيانات تجريبية لإدارة العُهد التفصيلية

export type CustodyType = "أصل ثابت" | "جهاز إلكتروني" | "مفتاح/بطاقة" | "أدوات" | "أثاث" | "مركبة"
export type HandoverStatus = "نشط" | "مُرجع" | "تالف" | "مفقود" | "محوّل"
export type ReturnCondition = "ممتاز" | "جيد" | "مقبول" | "تالف"
export type CustodyAlertType = "انتهاء مدة" | "صيانة مستحقة" | "عهدة متأخرة" | "تفتيش مطلوب" | "ضمان قارب على الانتهاء"
export type TransferReason = "نقل إداري" | "ترقية" | "إعارة مؤقتة" | "إحلال" | "إعادة توزيع"

export interface CustodyDefinition {
  id: string
  type: CustodyType
  name: string
  description: string
  returnPolicy: string
  maxDuration: string
  requiresApproval: boolean
  inspectionRequired: boolean
  depreciationCategory?: string
  insuranceRequired?: boolean
  maintenanceCycle?: string
  responsibleDept?: string
}

export interface CustodyHandover {
  id: string
  assetId: string
  assetName: string
  assetType: CustodyType
  employeeId: string
  employeeName: string
  department: string
  handoverDate: string
  expectedReturn?: string
  status: HandoverStatus
  handedBy: string
  serialNumber?: string
  condition: ReturnCondition
  acknowledgment: boolean
  notes?: string
  inventoryItemId?: string
  location?: string
  approvedBy?: string
  approvalDate?: string
}

export interface CustodyReturn {
  id: string
  handoverId: string
  assetId: string
  assetName: string
  employeeName: string
  returnDate: string
  receivedBy: string
  conditionBefore: ReturnCondition
  conditionAfter: ReturnCondition
  damageNotes?: string
  inspected: boolean
  inspectedBy?: string
}

export interface CustodyTransfer {
  id: string
  handoverId: string
  assetId: string
  assetName: string
  fromEmployeeId: string
  fromEmployeeName: string
  fromDepartment: string
  toEmployeeId: string
  toEmployeeName: string
  toDepartment: string
  transferDate: string
  reason: TransferReason
  approvedBy: string
  condition: ReturnCondition
  notes?: string
}

export interface EmployeeCustodyCard {
  employeeId: string
  employeeName: string
  department: string
  jobTitle: string
  totalItems: number
  activeItems: number
  returnedItems: number
  items: CustodyHandover[]
}

export interface CustodyAlert {
  id: string
  type: CustodyAlertType
  handoverId: string
  assetName: string
  employeeName: string
  message: string
  dueDate: string
  severity: "عالي" | "متوسط" | "منخفض"
  acknowledged: boolean
  escalated?: boolean
  escalatedTo?: string
  actionTaken?: string
}

export const mockCustodyDefinitions: CustodyDefinition[] = [
  { id: "CD-001", type: "جهاز إلكتروني", name: "جهاز حاسب محمول", description: "أجهزة اللابتوب المخصصة للموظفين", returnPolicy: "يُرجع عند انتهاء الخدمة أو النقل", maxDuration: "مدة الخدمة", requiresApproval: true, inspectionRequired: true, depreciationCategory: "أجهزة حاسب", insuranceRequired: true, maintenanceCycle: "سنوي", responsibleDept: "تقنية المعلومات" },
  { id: "CD-002", type: "مفتاح/بطاقة", name: "بطاقة دخول المبنى", description: "بطاقات الوصول الإلكترونية", returnPolicy: "يُرجع فوراً عند انتهاء الخدمة", maxDuration: "مدة الخدمة", requiresApproval: false, inspectionRequired: false, responsibleDept: "الأمن والسلامة" },
  { id: "CD-003", type: "أدوات", name: "عدة صيانة", description: "أدوات الصيانة العامة للفنيين", returnPolicy: "يُرجع نهاية كل يوم عمل", maxDuration: "يوم عمل", requiresApproval: false, inspectionRequired: true, maintenanceCycle: "شهري", responsibleDept: "إدارة الصيانة" },
  { id: "CD-004", type: "مركبة", name: "مركبة خدمة", description: "مركبات الجمعية المخصصة للمهام", returnPolicy: "يُرجع بعد المهمة مع تقرير", maxDuration: "حسب المهمة", requiresApproval: true, inspectionRequired: true, depreciationCategory: "مركبات", insuranceRequired: true, maintenanceCycle: "ربع سنوي", responsibleDept: "الخدمات المساندة" },
  { id: "CD-005", type: "أثاث", name: "أثاث مكتبي", description: "المكاتب والكراسي والخزائن", returnPolicy: "يُرجع عند النقل أو إعادة التأثيث", maxDuration: "مدة الخدمة", requiresApproval: false, inspectionRequired: true, depreciationCategory: "أثاث", responsibleDept: "الشؤون الإدارية" },
  { id: "CD-006", type: "أصل ثابت", name: "طابعة شبكية", description: "طابعات مكتبية للأقسام", returnPolicy: "يُرجع عند الاستبدال أو العطل", maxDuration: "3 سنوات", requiresApproval: true, inspectionRequired: true, depreciationCategory: "أجهزة مكتبية", maintenanceCycle: "نصف سنوي", responsibleDept: "تقنية المعلومات" },
  { id: "CD-007", type: "جهاز إلكتروني", name: "هاتف ذكي", description: "هواتف العمل المخصصة للمديرين", returnPolicy: "يُرجع عند تغيير المنصب", maxDuration: "مدة الخدمة", requiresApproval: true, inspectionRequired: true, insuranceRequired: true, responsibleDept: "تقنية المعلومات" },
]

export const mockCustodyHandovers: CustodyHandover[] = [
  { id: "CH-001", assetId: "AST-L001", assetName: "لابتوب Dell Latitude 5540", assetType: "جهاز إلكتروني", employeeId: "EMP-001", employeeName: "أحمد محمد العتيبي", department: "الشؤون الإدارية", handoverDate: "2024-01-15T09:00:00Z", status: "نشط", handedBy: "خالد الغامدي", serialNumber: "DL5540-2024-001", condition: "ممتاز", acknowledgment: true, location: "المبنى الرئيسي - الطابق 2", approvedBy: "فهد الدوسري", approvalDate: "2024-01-14T15:00:00Z" },
  { id: "CH-002", assetId: "AST-L002", assetName: "لابتوب HP ProBook 450", assetType: "جهاز إلكتروني", employeeId: "EMP-002", employeeName: "سلطان عبدالله القحطاني", department: "إدارة المرافق", handoverDate: "2024-02-01T10:00:00Z", status: "نشط", handedBy: "خالد الغامدي", serialNumber: "HP450-2024-002", condition: "جيد", acknowledgment: true, location: "المبنى الرئيسي - الطابق 1" },
  { id: "CH-003", assetId: "AST-K015", assetName: "بطاقة دخول رئيسية", assetType: "مفتاح/بطاقة", employeeId: "EMP-001", employeeName: "أحمد محمد العتيبي", department: "الشؤون الإدارية", handoverDate: "2024-01-15T09:30:00Z", status: "نشط", handedBy: "محمد الأمن", condition: "ممتاز", acknowledgment: true, location: "بوابة المبنى الرئيسي" },
  { id: "CH-004", assetId: "AST-T001", assetName: "عدة صيانة كهربائية", assetType: "أدوات", employeeId: "EMP-003", employeeName: "عمر فني الكهرباء", department: "إدارة الصيانة", handoverDate: "2024-03-01T07:00:00Z", expectedReturn: "2024-03-01T16:00:00Z", status: "نشط", handedBy: "سلطان القحطاني", condition: "جيد", acknowledgment: true, location: "مستودع الصيانة" },
  { id: "CH-005", assetId: "AST-V001", assetName: "مركبة تويوتا هايلكس", assetType: "مركبة", employeeId: "EMP-004", employeeName: "سعد السائق", department: "الخدمات المساندة", handoverDate: "2024-03-20T06:00:00Z", expectedReturn: "2024-03-20T18:00:00Z", status: "مُرجع", handedBy: "فهد الدوسري", serialNumber: "لوحة: أ ب ت 1234", condition: "جيد", acknowledgment: true, location: "موقف المركبات" },
  { id: "CH-006", assetId: "AST-L003", assetName: "لابتوب Lenovo ThinkPad", assetType: "جهاز إلكتروني", employeeId: "EMP-005", employeeName: "فهد ناصر الدوسري", department: "الشؤون الإدارية", handoverDate: "2023-06-01T09:00:00Z", status: "مُرجع", handedBy: "خالد الغامدي", serialNumber: "LN-TP-2023-003", condition: "مقبول", acknowledgment: true, notes: "تم إرجاعه بسبب ترقية الجهاز", location: "المبنى الرئيسي - الطابق 3" },
  { id: "CH-007", assetId: "AST-D001", assetName: "مكتب مدير تنفيذي", assetType: "أثاث", employeeId: "EMP-006", employeeName: "عبدالرحمن المدير العام", department: "الإدارة العليا", handoverDate: "2023-01-01T09:00:00Z", status: "نشط", handedBy: "فهد الدوسري", condition: "ممتاز", acknowledgment: true, location: "مكتب المدير العام" },
  { id: "CH-008", assetId: "AST-P001", assetName: "طابعة HP LaserJet Pro", assetType: "أصل ثابت", employeeId: "EMP-002", employeeName: "سلطان عبدالله القحطاني", department: "إدارة المرافق", handoverDate: "2024-04-10T08:00:00Z", status: "نشط", handedBy: "خالد الغامدي", serialNumber: "HP-LJ-2024-001", condition: "ممتاز", acknowledgment: true, approvedBy: "فهد الدوسري", location: "قسم إدارة المرافق" },
  { id: "CH-009", assetId: "AST-M001", assetName: "هاتف iPhone 15 Pro", assetType: "جهاز إلكتروني", employeeId: "EMP-006", employeeName: "عبدالرحمن المدير العام", department: "الإدارة العليا", handoverDate: "2024-05-01T09:00:00Z", status: "نشط", handedBy: "خالد الغامدي", serialNumber: "IP15P-2024-001", condition: "ممتاز", acknowledgment: true, approvedBy: "فهد الدوسري", location: "مكتب المدير العام" },
  { id: "CH-010", assetId: "AST-K016", assetName: "بطاقة دخول VIP", assetType: "مفتاح/بطاقة", employeeId: "EMP-006", employeeName: "عبدالرحمن المدير العام", department: "الإدارة العليا", handoverDate: "2023-01-01T09:30:00Z", status: "نشط", handedBy: "محمد الأمن", condition: "ممتاز", acknowledgment: true },
  { id: "CH-011", assetId: "AST-T002", assetName: "عدة صيانة تكييف", assetType: "أدوات", employeeId: "EMP-007", employeeName: "يوسف فني التكييف", department: "إدارة الصيانة", handoverDate: "2024-06-15T07:00:00Z", expectedReturn: "2024-06-15T16:00:00Z", status: "نشط", handedBy: "سلطان القحطاني", condition: "جيد", acknowledgment: true, location: "مستودع الصيانة" },
  { id: "CH-012", assetId: "AST-V002", assetName: "مركبة تويوتا كامري", assetType: "مركبة", employeeId: "EMP-008", employeeName: "ماجد السائق", department: "الخدمات المساندة", handoverDate: "2024-07-01T06:00:00Z", status: "نشط", handedBy: "فهد الدوسري", serialNumber: "لوحة: ه و ز 5678", condition: "جيد", acknowledgment: true, location: "موقف المركبات", approvedBy: "المدير العام" },
]

export const mockCustodyReturns: CustodyReturn[] = [
  { id: "CR-001", handoverId: "CH-005", assetId: "AST-V001", assetName: "مركبة تويوتا هايلكس", employeeName: "سعد السائق", returnDate: "2024-03-20T17:30:00Z", receivedBy: "فهد الدوسري", conditionBefore: "جيد", conditionAfter: "جيد", inspected: true, inspectedBy: "سلطان القحطاني" },
  { id: "CR-002", handoverId: "CH-006", assetId: "AST-L003", assetName: "لابتوب Lenovo ThinkPad", employeeName: "فهد ناصر الدوسري", returnDate: "2024-03-15T14:00:00Z", receivedBy: "خالد الغامدي", conditionBefore: "جيد", conditionAfter: "مقبول", damageNotes: "خدوش طفيفة على الغطاء - بطارية ضعيفة", inspected: true, inspectedBy: "خالد الغامدي" },
  { id: "CR-003", handoverId: "CH-004", assetId: "AST-T001", assetName: "عدة صيانة كهربائية", employeeName: "عمر فني الكهرباء", returnDate: "2024-03-01T15:45:00Z", receivedBy: "سلطان القحطاني", conditionBefore: "جيد", conditionAfter: "جيد", inspected: true, inspectedBy: "سلطان القحطاني" },
]

export const mockCustodyTransfers: CustodyTransfer[] = [
  { id: "CT-001", handoverId: "CH-001", assetId: "AST-L001", assetName: "لابتوب Dell Latitude 5540", fromEmployeeId: "EMP-001", fromEmployeeName: "أحمد محمد العتيبي", fromDepartment: "الشؤون الإدارية", toEmployeeId: "EMP-002", toEmployeeName: "سلطان عبدالله القحطاني", toDepartment: "إدارة المرافق", transferDate: "2024-08-01T10:00:00Z", reason: "نقل إداري", approvedBy: "فهد الدوسري", condition: "جيد", notes: "تحويل مؤقت لحين توفر جهاز بديل" },
  { id: "CT-002", handoverId: "CH-007", assetId: "AST-D001", assetName: "مكتب مدير تنفيذي", fromEmployeeId: "EMP-006", fromEmployeeName: "عبدالرحمن المدير العام", fromDepartment: "الإدارة العليا", toEmployeeId: "EMP-005", toEmployeeName: "فهد ناصر الدوسري", toDepartment: "الشؤون الإدارية", transferDate: "2024-09-15T08:00:00Z", reason: "إعادة توزيع", approvedBy: "المدير العام", condition: "ممتاز" },
]

export const mockCustodyAlerts: CustodyAlert[] = [
  { id: "CA-001", type: "عهدة متأخرة", handoverId: "CH-004", assetName: "عدة صيانة كهربائية", employeeName: "عمر فني الكهرباء", message: "لم يتم إرجاع العدة في الموعد المحدد", dueDate: "2024-03-01T16:00:00Z", severity: "عالي", acknowledged: false, escalated: true, escalatedTo: "مدير الصيانة" },
  { id: "CA-002", type: "صيانة مستحقة", handoverId: "CH-001", assetName: "لابتوب Dell Latitude 5540", employeeName: "أحمد محمد العتيبي", message: "الجهاز مستحق للصيانة الدورية", dueDate: "2024-04-15T09:00:00Z", severity: "متوسط", acknowledged: false },
  { id: "CA-003", type: "تفتيش مطلوب", handoverId: "CH-007", assetName: "مكتب مدير تنفيذي", employeeName: "عبدالرحمن المدير العام", message: "تفتيش سنوي للأثاث المكتبي", dueDate: "2024-01-01T09:00:00Z", severity: "منخفض", acknowledged: true },
  { id: "CA-004", type: "انتهاء مدة", handoverId: "CH-002", assetName: "لابتوب HP ProBook 450", employeeName: "سلطان عبدالله القحطاني", message: "الجهاز تجاوز 3 سنوات - يحتاج تقييم للإحلال", dueDate: "2027-02-01T10:00:00Z", severity: "منخفض", acknowledged: false },
  { id: "CA-005", type: "ضمان قارب على الانتهاء", handoverId: "CH-008", assetName: "طابعة HP LaserJet Pro", employeeName: "سلطان عبدالله القحطاني", message: "ضمان الطابعة ينتهي خلال 30 يوم", dueDate: "2025-04-10T00:00:00Z", severity: "متوسط", acknowledged: false },
  { id: "CA-006", type: "عهدة متأخرة", handoverId: "CH-011", assetName: "عدة صيانة تكييف", employeeName: "يوسف فني التكييف", message: "العدة لم تُرجع منذ أكثر من المدة المحددة", dueDate: "2024-06-15T16:00:00Z", severity: "عالي", acknowledged: false, escalated: false },
  { id: "CA-007", type: "صيانة مستحقة", handoverId: "CH-012", assetName: "مركبة تويوتا كامري", employeeName: "ماجد السائق", message: "المركبة مستحقة للصيانة الدورية (10,000 كم)", dueDate: "2024-10-01T00:00:00Z", severity: "متوسط", acknowledged: false },
]

export const getHandoverStatusColor = (status: HandoverStatus) => {
  const map: Record<HandoverStatus, string> = {
    "نشط": "bg-success/15 text-success border-success/30",
    "مُرجع": "bg-primary/15 text-primary border-primary/30",
    "تالف": "bg-destructive/15 text-destructive border-destructive/30",
    "مفقود": "bg-destructive/15 text-destructive border-destructive/30",
    "محوّل": "bg-warning/15 text-warning border-warning/30",
  }
  return map[status]
}

export const getConditionColor = (condition: ReturnCondition) => {
  const map: Record<ReturnCondition, string> = {
    "ممتاز": "bg-success/15 text-success border-success/30",
    "جيد": "bg-primary/15 text-primary border-primary/30",
    "مقبول": "bg-warning/15 text-warning border-warning/30",
    "تالف": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[condition]
}

export const getAlertSeverityColor = (severity: string) => {
  const map: Record<string, string> = {
    "عالي": "bg-destructive/15 text-destructive border-destructive/30",
    "متوسط": "bg-warning/15 text-warning border-warning/30",
    "منخفض": "bg-muted text-muted-foreground",
  }
  return map[severity] || "bg-muted text-muted-foreground"
}

export const formatDate = (date: string) => {
  if (!date) return "—"
  return new Intl.DateTimeFormat("ar-SA", { year: "numeric", month: "short", day: "numeric" }).format(new Date(date))
}
