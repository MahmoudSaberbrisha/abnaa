export type DepreciationMethod = "straight-line" | "declining-balance" | "sum-of-years" | "units-of-production"
export type DepreciationType = "percentage" | "years"

export interface AssetClassification {
  id: string
  name: string
  code: string
  parentId: string | null
  depMethod: DepreciationMethod
  depType: DepreciationType
  usefulLife: number
  residualValue: number // %
  assetCount: number
  isActive: boolean
  description?: string
  glAccountCode?: string
  depAccountCode?: string
  accumDepAccountCode?: string
  children?: AssetClassification[]
}

export const depMethodLabels: Record<DepreciationMethod, string> = {
  "straight-line": "قسط ثابت",
  "declining-balance": "قسط متناقص",
  "sum-of-years": "مجموع السنوات",
  "units-of-production": "وحدات الإنتاج",
}

export const depMethodDescriptions: Record<DepreciationMethod, string> = {
  "straight-line": "يوزّع تكلفة الأصل بالتساوي على العمر الافتراضي",
  "declining-balance": "نسبة ثابتة من القيمة الدفترية المتبقية سنوياً",
  "sum-of-years": "إهلاك متسارع بناءً على مجموع أرقام السنوات",
  "units-of-production": "الإهلاك حسب الاستخدام الفعلي أو الإنتاج",
}

export const depTypeLabels: Record<DepreciationType, string> = {
  "percentage": "نسبة مئوية",
  "years": "عدد سنوات",
}

export const mockClassifications: AssetClassification[] = [
  {
    id: "CAT-01", name: "أجهزة إلكترونية وتقنية", code: "ELC", parentId: null,
    depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 0, isActive: true,
    description: "تشمل كافة الأجهزة الإلكترونية والتقنية المستخدمة في بيئة العمل",
    glAccountCode: "1520", depAccountCode: "6820", accumDepAccountCode: "1520-99",
    children: [
      {
        id: "CAT-01-01", name: "أجهزة حاسب آلي", code: "ELC-PC", parentId: "CAT-01",
        depMethod: "straight-line", depType: "years", usefulLife: 4, residualValue: 5, assetCount: 0, isActive: true,
        glAccountCode: "1521", depAccountCode: "6821", accumDepAccountCode: "1521-99",
        children: [
          { id: "CAT-01-01-01", name: "حاسب مكتبي", code: "ELC-PC-DT", parentId: "CAT-01-01", depMethod: "straight-line", depType: "years", usefulLife: 4, residualValue: 5, assetCount: 28, isActive: true },
          { id: "CAT-01-01-02", name: "حاسب محمول", code: "ELC-PC-LP", parentId: "CAT-01-01", depMethod: "straight-line", depType: "years", usefulLife: 3, residualValue: 5, assetCount: 45, isActive: true },
          { id: "CAT-01-01-03", name: "محطة عمل", code: "ELC-PC-WS", parentId: "CAT-01-01", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 8, isActive: true },
        ]
      },
      {
        id: "CAT-01-02", name: "طابعات وماسحات", code: "ELC-PR", parentId: "CAT-01",
        depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 0, isActive: true,
        glAccountCode: "1522", depAccountCode: "6822", accumDepAccountCode: "1522-99",
        children: [
          { id: "CAT-01-02-01", name: "طابعة ليزر", code: "ELC-PR-LS", parentId: "CAT-01-02", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 15, isActive: true },
          { id: "CAT-01-02-02", name: "طابعة متعددة الوظائف", code: "ELC-PR-MF", parentId: "CAT-01-02", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 8, isActive: true },
          { id: "CAT-01-02-03", name: "ماسح ضوئي", code: "ELC-PR-SC", parentId: "CAT-01-02", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 6, isActive: true },
        ]
      },
      {
        id: "CAT-01-03", name: "شاشات عرض", code: "ELC-MN", parentId: "CAT-01",
        depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 32, isActive: true,
        glAccountCode: "1523", depAccountCode: "6823", accumDepAccountCode: "1523-99",
      },
      {
        id: "CAT-01-04", name: "خوادم ومعدات شبكات", code: "ELC-SV", parentId: "CAT-01",
        depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 10, assetCount: 0, isActive: true,
        glAccountCode: "1524", depAccountCode: "6824", accumDepAccountCode: "1524-99",
        children: [
          { id: "CAT-01-04-01", name: "خادم", code: "ELC-SV-SR", parentId: "CAT-01-04", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 10, assetCount: 12, isActive: true },
          { id: "CAT-01-04-02", name: "محوّل شبكة", code: "ELC-SV-SW", parentId: "CAT-01-04", depMethod: "straight-line", depType: "years", usefulLife: 7, residualValue: 5, assetCount: 18, isActive: true },
          { id: "CAT-01-04-03", name: "نظام تخزين", code: "ELC-SV-ST", parentId: "CAT-01-04", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 10, assetCount: 4, isActive: true },
        ]
      },
    ]
  },
  {
    id: "CAT-02", name: "أثاث ومفروشات", code: "FRN", parentId: null,
    depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 10, assetCount: 0, isActive: true,
    description: "الأثاث المكتبي والمفروشات بكافة أنواعها",
    glAccountCode: "1530", depAccountCode: "6830", accumDepAccountCode: "1530-99",
    children: [
      {
        id: "CAT-02-01", name: "أثاث مكتبي", code: "FRN-OF", parentId: "CAT-02",
        depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 10, assetCount: 0, isActive: true,
        children: [
          { id: "CAT-02-01-01", name: "مكتب عمل", code: "FRN-OF-DK", parentId: "CAT-02-01", depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 10, assetCount: 35, isActive: true },
          { id: "CAT-02-01-02", name: "كرسي مكتبي", code: "FRN-OF-CH", parentId: "CAT-02-01", depMethod: "straight-line", depType: "years", usefulLife: 7, residualValue: 5, assetCount: 40, isActive: true },
          { id: "CAT-02-01-03", name: "خزانة ملفات", code: "FRN-OF-CB", parentId: "CAT-02-01", depMethod: "straight-line", depType: "years", usefulLife: 15, residualValue: 10, assetCount: 22, isActive: true },
        ]
      },
      {
        id: "CAT-02-02", name: "أثاث قاعات", code: "FRN-HL", parentId: "CAT-02",
        depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 10, assetCount: 0, isActive: true,
        children: [
          { id: "CAT-02-02-01", name: "طاولة اجتماعات", code: "FRN-HL-MT", parentId: "CAT-02-02", depMethod: "straight-line", depType: "years", usefulLife: 12, residualValue: 10, assetCount: 8, isActive: true },
          { id: "CAT-02-02-02", name: "كرسي زوّار", code: "FRN-HL-VC", parentId: "CAT-02-02", depMethod: "straight-line", depType: "years", usefulLife: 8, residualValue: 5, assetCount: 30, isActive: true },
        ]
      },
    ]
  },
  {
    id: "CAT-03", name: "مركبات ووسائل نقل", code: "VHC", parentId: null,
    depMethod: "declining-balance", depType: "years", usefulLife: 5, residualValue: 15, assetCount: 0, isActive: true,
    description: "السيارات والمركبات ووسائل النقل المملوكة للمنظمة",
    glAccountCode: "1540", depAccountCode: "6840", accumDepAccountCode: "1540-99",
    children: [
      { id: "CAT-03-01", name: "سيارة ركاب", code: "VHC-SD", parentId: "CAT-03", depMethod: "declining-balance", depType: "years", usefulLife: 5, residualValue: 15, assetCount: 6, isActive: true },
      { id: "CAT-03-02", name: "سيارة نقل (فان)", code: "VHC-VN", parentId: "CAT-03", depMethod: "declining-balance", depType: "years", usefulLife: 7, residualValue: 10, assetCount: 3, isActive: true },
      { id: "CAT-03-03", name: "حافلة", code: "VHC-BS", parentId: "CAT-03", depMethod: "declining-balance", depType: "years", usefulLife: 8, residualValue: 10, assetCount: 2, isActive: true },
    ]
  },
  {
    id: "CAT-04", name: "معدات وتجهيزات ميكانيكية", code: "EQP", parentId: null,
    depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 5, assetCount: 0, isActive: true,
    description: "المعدات والتجهيزات الميكانيكية والكهربائية",
    glAccountCode: "1550", depAccountCode: "6850", accumDepAccountCode: "1550-99",
    children: [
      {
        id: "CAT-04-01", name: "أنظمة تكييف وتبريد", code: "EQP-AC", parentId: "CAT-04",
        depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 5, assetCount: 18, isActive: true,
      },
      {
        id: "CAT-04-02", name: "أنظمة أمن وسلامة", code: "EQP-SC", parentId: "CAT-04",
        depMethod: "straight-line", depType: "years", usefulLife: 7, residualValue: 5, assetCount: 0, isActive: true,
        children: [
          { id: "CAT-04-02-01", name: "كاميرا مراقبة", code: "EQP-SC-CC", parentId: "CAT-04-02", depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 5, assetCount: 24, isActive: true },
          { id: "CAT-04-02-02", name: "نظام إنذار حريق", code: "EQP-SC-FA", parentId: "CAT-04-02", depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 5, assetCount: 8, isActive: true },
          { id: "CAT-04-02-03", name: "نظام تحكم بالدخول", code: "EQP-SC-AC", parentId: "CAT-04-02", depMethod: "straight-line", depType: "years", usefulLife: 7, residualValue: 5, assetCount: 6, isActive: true },
        ]
      },
      {
        id: "CAT-04-03", name: "مولدات كهربائية", code: "EQP-GN", parentId: "CAT-04",
        depMethod: "straight-line", depType: "years", usefulLife: 15, residualValue: 10, assetCount: 3, isActive: true,
      },
      {
        id: "CAT-04-04", name: "مصاعد", code: "EQP-EL", parentId: "CAT-04",
        depMethod: "straight-line", depType: "years", usefulLife: 20, residualValue: 5, assetCount: 4, isActive: true,
      },
    ]
  },
  {
    id: "CAT-05", name: "عقارات ومباني", code: "BLD", parentId: null,
    depMethod: "straight-line", depType: "years", usefulLife: 30, residualValue: 20, assetCount: 0, isActive: true,
    description: "المباني والإنشاءات والأراضي (الأراضي لا تُهلك)",
    glAccountCode: "1510", depAccountCode: "6810", accumDepAccountCode: "1510-99",
    children: [
      { id: "CAT-05-01", name: "مبنى إداري", code: "BLD-OF", parentId: "CAT-05", depMethod: "straight-line", depType: "years", usefulLife: 30, residualValue: 20, assetCount: 3, isActive: true },
      { id: "CAT-05-02", name: "مستودع", code: "BLD-WH", parentId: "CAT-05", depMethod: "straight-line", depType: "years", usefulLife: 25, residualValue: 15, assetCount: 2, isActive: true },
      { id: "CAT-05-03", name: "أرض", code: "BLD-LN", parentId: "CAT-05", depMethod: "straight-line", depType: "years", usefulLife: 0, residualValue: 100, assetCount: 2, isActive: true, description: "الأراضي لا تُهلك" },
    ]
  },
  {
    id: "CAT-06", name: "أصول غير ملموسة", code: "INT", parentId: null,
    depMethod: "straight-line", depType: "years", usefulLife: 5, residualValue: 0, assetCount: 0, isActive: true,
    description: "البرمجيات وحقوق الملكية الفكرية والتراخيص",
    glAccountCode: "1560", depAccountCode: "6860", accumDepAccountCode: "1560-99",
    children: [
      { id: "CAT-06-01", name: "تراخيص برمجيات", code: "INT-SW", parentId: "CAT-06", depMethod: "straight-line", depType: "years", usefulLife: 3, residualValue: 0, assetCount: 15, isActive: true },
      { id: "CAT-06-02", name: "حقوق ملكية فكرية", code: "INT-IP", parentId: "CAT-06", depMethod: "straight-line", depType: "years", usefulLife: 10, residualValue: 0, assetCount: 2, isActive: true },
    ]
  },
]
