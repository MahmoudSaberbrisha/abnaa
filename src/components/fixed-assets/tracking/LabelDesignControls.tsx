import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Image, Type, Barcode, Hash, Building2, MapPin, FileDigit, Tag } from "lucide-react"
import { type LabelDesignOptions } from "./labelDesignTypes"

interface LabelDesignControlsProps {
  options: LabelDesignOptions
  onChange: (options: LabelDesignOptions) => void
}

const fields: { key: keyof LabelDesignOptions; label: string; icon: React.ReactNode }[] = [
  { key: "showLogo", label: "الشعار", icon: <Image className="h-3.5 w-3.5" /> },
  { key: "showName", label: "اسم الصنف", icon: <Type className="h-3.5 w-3.5" /> },
  { key: "showCode", label: "بيانات الكود", icon: <Barcode className="h-3.5 w-3.5" /> },
  { key: "showMiniCode", label: "كود مصغّر", icon: <Hash className="h-3.5 w-3.5" /> },
  { key: "showCategory", label: "التصنيف", icon: <Tag className="h-3.5 w-3.5" /> },
  { key: "showSerial", label: "الرقم التسلسلي", icon: <FileDigit className="h-3.5 w-3.5" /> },
  { key: "showDepartment", label: "الإدارة", icon: <Building2 className="h-3.5 w-3.5" /> },
  { key: "showLocation", label: "الموقع", icon: <MapPin className="h-3.5 w-3.5" /> },
]

export function LabelDesignControls({ options, onChange }: LabelDesignControlsProps) {
  const toggle = (key: keyof LabelDesignOptions) => {
    onChange({ ...options, [key]: !options[key] })
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
      {fields.map(f => (
        <div key={f.key} className="flex items-center justify-between gap-2">
          <Label htmlFor={f.key} className="flex items-center gap-1.5 text-xs cursor-pointer">
            <span className="text-muted-foreground">{f.icon}</span>
            {f.label}
          </Label>
          <Switch
            id={f.key}
            checked={options[f.key]}
            onCheckedChange={() => toggle(f.key)}
            className="scale-75"
          />
        </div>
      ))}
    </div>
  )
}
