export interface ChartAccount {
  code: string
  name: string
  type: "asset" | "liability" | "equity" | "revenue" | "expense"
  parentCode?: string
}

export const chartOfAccounts: ChartAccount[] = [
  // أصول ثابتة
  { code: "1500", name: "الأصول الثابتة", type: "asset" },
  { code: "1510", name: "عقارات ومباني", type: "asset", parentCode: "1500" },
  { code: "1511", name: "مباني إدارية", type: "asset", parentCode: "1510" },
  { code: "1512", name: "مستودعات", type: "asset", parentCode: "1510" },
  { code: "1513", name: "أراضي", type: "asset", parentCode: "1510" },
  { code: "1520", name: "أجهزة إلكترونية وتقنية", type: "asset", parentCode: "1500" },
  { code: "1521", name: "أجهزة حاسب آلي", type: "asset", parentCode: "1520" },
  { code: "1522", name: "طابعات وماسحات", type: "asset", parentCode: "1520" },
  { code: "1523", name: "شاشات عرض", type: "asset", parentCode: "1520" },
  { code: "1524", name: "خوادم ومعدات شبكات", type: "asset", parentCode: "1520" },
  { code: "1530", name: "أثاث ومفروشات", type: "asset", parentCode: "1500" },
  { code: "1531", name: "أثاث مكتبي", type: "asset", parentCode: "1530" },
  { code: "1532", name: "أثاث قاعات", type: "asset", parentCode: "1530" },
  { code: "1540", name: "مركبات ووسائل نقل", type: "asset", parentCode: "1500" },
  { code: "1541", name: "سيارات ركاب", type: "asset", parentCode: "1540" },
  { code: "1542", name: "سيارات نقل", type: "asset", parentCode: "1540" },
  { code: "1550", name: "معدات وتجهيزات", type: "asset", parentCode: "1500" },
  { code: "1551", name: "أنظمة تكييف", type: "asset", parentCode: "1550" },
  { code: "1552", name: "أنظمة أمن وسلامة", type: "asset", parentCode: "1550" },
  { code: "1553", name: "مولدات كهربائية", type: "asset", parentCode: "1550" },
  { code: "1554", name: "مصاعد", type: "asset", parentCode: "1550" },
  { code: "1560", name: "أصول غير ملموسة", type: "asset", parentCode: "1500" },
  { code: "1561", name: "تراخيص برمجيات", type: "asset", parentCode: "1560" },
  { code: "1562", name: "حقوق ملكية فكرية", type: "asset", parentCode: "1560" },

  // مجمع الإهلاك
  { code: "1500-99", name: "مجمع إهلاك الأصول الثابتة", type: "asset" },
  { code: "1510-99", name: "مجمع إهلاك العقارات والمباني", type: "asset", parentCode: "1500-99" },
  { code: "1520-99", name: "مجمع إهلاك الأجهزة الإلكترونية", type: "asset", parentCode: "1500-99" },
  { code: "1521-99", name: "مجمع إهلاك أجهزة الحاسب", type: "asset", parentCode: "1520-99" },
  { code: "1522-99", name: "مجمع إهلاك الطابعات", type: "asset", parentCode: "1520-99" },
  { code: "1523-99", name: "مجمع إهلاك الشاشات", type: "asset", parentCode: "1520-99" },
  { code: "1524-99", name: "مجمع إهلاك الخوادم", type: "asset", parentCode: "1520-99" },
  { code: "1530-99", name: "مجمع إهلاك الأثاث", type: "asset", parentCode: "1500-99" },
  { code: "1540-99", name: "مجمع إهلاك المركبات", type: "asset", parentCode: "1500-99" },
  { code: "1550-99", name: "مجمع إهلاك المعدات", type: "asset", parentCode: "1500-99" },
  { code: "1560-99", name: "مجمع إهلاك الأصول غير الملموسة", type: "asset", parentCode: "1500-99" },

  // مصروفات الإهلاك
  { code: "6800", name: "مصروفات الإهلاك", type: "expense" },
  { code: "6810", name: "إهلاك العقارات والمباني", type: "expense", parentCode: "6800" },
  { code: "6820", name: "إهلاك الأجهزة الإلكترونية", type: "expense", parentCode: "6800" },
  { code: "6821", name: "إهلاك أجهزة الحاسب", type: "expense", parentCode: "6820" },
  { code: "6822", name: "إهلاك الطابعات", type: "expense", parentCode: "6820" },
  { code: "6823", name: "إهلاك الشاشات", type: "expense", parentCode: "6820" },
  { code: "6824", name: "إهلاك الخوادم", type: "expense", parentCode: "6820" },
  { code: "6830", name: "إهلاك الأثاث والمفروشات", type: "expense", parentCode: "6800" },
  { code: "6840", name: "إهلاك المركبات", type: "expense", parentCode: "6800" },
  { code: "6850", name: "إهلاك المعدات والتجهيزات", type: "expense", parentCode: "6800" },
  { code: "6860", name: "إهلاك الأصول غير الملموسة", type: "expense", parentCode: "6800" },
]

export const accountTypeLabels: Record<ChartAccount["type"], string> = {
  asset: "أصول",
  liability: "التزامات",
  equity: "حقوق ملكية",
  revenue: "إيرادات",
  expense: "مصروفات",
}
