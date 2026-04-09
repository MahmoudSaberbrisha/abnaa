export type LabelSize = "small" | "medium" | "large"

export interface LabelTemplate {
  key: LabelSize
  name: string
  nameAr: string
  description: string
  width: number      // mm
  height: number     // mm
  barcodeWidth: number
  barcodeHeight: number
  qrSize: number
  fontSize: number
  showLogo: boolean
  showCategory: boolean
  showSerial: boolean
  showLocation: boolean
  icon: string
}

export const labelTemplates: LabelTemplate[] = [
  {
    key: "small",
    name: "Small",
    nameAr: "صغير",
    description: "مناسب للأثاث والمكاتب (25×15 مم)",
    width: 25,
    height: 15,
    barcodeWidth: 1,
    barcodeHeight: 20,
    qrSize: 40,
    fontSize: 7,
    showLogo: false,
    showCategory: false,
    showSerial: false,
    showLocation: false,
    icon: "🪑",
  },
  {
    key: "medium",
    name: "Medium",
    nameAr: "متوسط",
    description: "مناسب للأجهزة الإلكترونية (50×25 مم)",
    width: 50,
    height: 25,
    barcodeWidth: 1.5,
    barcodeHeight: 40,
    qrSize: 80,
    fontSize: 9,
    showLogo: true,
    showCategory: true,
    showSerial: true,
    showLocation: false,
    icon: "💻",
  },
  {
    key: "large",
    name: "Large",
    nameAr: "كبير",
    description: "مناسب للمعدات الثقيلة والآلات (80×40 مم)",
    width: 80,
    height: 40,
    barcodeWidth: 2,
    barcodeHeight: 60,
    qrSize: 120,
    fontSize: 11,
    showLogo: true,
    showCategory: true,
    showSerial: true,
    showLocation: true,
    icon: "🏗️",
  },
]

// Map categories to default label sizes
export const categoryLabelDefaults: Record<string, LabelSize> = {
  "أثاث مكتبي": "small",
  "أثاث": "small",
  "مكاتب": "small",
  "كراسي": "small",
  "أجهزة إلكترونية": "medium",
  "أجهزة": "medium",
  "حاسب آلي": "medium",
  "طابعات": "medium",
  "شاشات": "medium",
  "معدات": "large",
  "آلات": "large",
  "مركبات": "large",
  "أجهزة طبية": "large",
}

export function getDefaultLabelSize(category: string): LabelSize {
  return categoryLabelDefaults[category] || "medium"
}

export function getLabelTemplate(size: LabelSize): LabelTemplate {
  return labelTemplates.find(t => t.key === size) || labelTemplates[1]
}
