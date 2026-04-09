import { useState } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Trash2 } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Asset, AssetSubUnit } from "@/utils/assetHelpers"
import { toast } from "@/components/ui/sonner"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  asset: Asset | null
  onSave: (assetId: string, newUnits: AssetSubUnit[]) => void
}

export function AddQuantityDialog({ open, onOpenChange, asset, onSave }: Props) {
  const [units, setUnits] = useState<{ serialNumber: string; barcode: string }[]>([
    { serialNumber: "", barcode: "" }
  ])

  const addRow = () => setUnits(prev => [...prev, { serialNumber: "", barcode: "" }])
  const removeRow = (idx: number) => setUnits(prev => prev.filter((_, i) => i !== idx))
  const updateRow = (idx: number, field: string, value: string) => {
    setUnits(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r))
  }

  const handleSave = () => {
    if (!asset) return
    const existingCount = asset.subUnits?.length || 0
    const newSubUnits: AssetSubUnit[] = units
      .filter(u => u.serialNumber.trim())
      .map((u, i) => ({
        unitId: `${asset.id}/${existingCount + i + 1}`,
        serialNumber: u.serialNumber,
        barcode: u.barcode || `490${Date.now().toString().slice(-10)}${i}`,
        status: "نشط" as const,
        condition: "ممتاز" as const,
        location: asset.location,
        user: asset.user,
        notes: ""
      }))

    if (newSubUnits.length === 0) {
      toast.error("أدخل رقم تسلسلي واحد على الأقل")
      return
    }

    onSave(asset.id, newSubUnits)
    setUnits([{ serialNumber: "", barcode: "" }])
    onOpenChange(false)
    toast.success(`تمت إضافة ${newSubUnits.length} وحدة جديدة للأصل ${asset.id}`)
  }

  if (!asset) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>إضافة كمية - {asset.name}</DialogTitle>
        </DialogHeader>

        <div className="text-sm text-muted-foreground mb-2">
          الكود: <span className="font-mono font-medium text-foreground">{asset.id}</span>
          {asset.subUnits && asset.subUnits.length > 0 && (
            <span className="mr-3">• الوحدات الحالية: {asset.subUnits.length}</span>
          )}
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right w-10">#</TableHead>
                <TableHead className="text-right">الرقم التسلسلي *</TableHead>
                <TableHead className="text-right">الباركود</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((u, idx) => (
                <TableRow key={idx}>
                  <TableCell className="text-xs text-muted-foreground">{(asset.subUnits?.length || 0) + idx + 1}</TableCell>
                  <TableCell>
                    <Input
                      className="h-8 text-sm"
                      placeholder="أدخل الرقم التسلسلي"
                      value={u.serialNumber}
                      onChange={e => updateRow(idx, "serialNumber", e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="h-8 text-sm"
                      placeholder="اختياري"
                      value={u.barcode}
                      onChange={e => updateRow(idx, "barcode", e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    {units.length > 1 && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeRow(idx)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <Button variant="outline" size="sm" className="w-full" onClick={addRow}>
          <Plus className="h-3.5 w-3.5 ml-1" /> إضافة وحدة أخرى
        </Button>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSave}>
            <Plus className="h-4 w-4 ml-1" /> إضافة {units.filter(u => u.serialNumber.trim()).length} وحدة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
