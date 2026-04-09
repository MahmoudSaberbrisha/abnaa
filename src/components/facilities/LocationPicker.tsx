import { useState, useEffect, useCallback, lazy, Suspense } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Navigation, Search, Loader2 } from "lucide-react"
import { FacilityLocation } from "@/utils/facilitiesHelpers"

const LeafletMap = lazy(() => import("./LeafletMap"))

const saudiRegions = [
  "منطقة الرياض", "منطقة مكة المكرمة", "منطقة المدينة المنورة",
  "المنطقة الشرقية", "منطقة القصيم", "منطقة عسير",
  "منطقة تبوك", "منطقة حائل", "منطقة الحدود الشمالية",
  "منطقة جازان", "منطقة نجران", "منطقة الباحة", "منطقة الجوف",
]

const regionCities: Record<string, string[]> = {
  "منطقة الرياض": ["الرياض", "الخرج", "الدرعية", "المجمعة", "الدوادمي", "الزلفي", "وادي الدواسر"],
  "منطقة مكة المكرمة": ["مكة المكرمة", "جدة", "الطائف", "رابغ", "القنفذة"],
  "منطقة المدينة المنورة": ["المدينة المنورة", "ينبع", "العلا", "بدر"],
  "المنطقة الشرقية": ["الدمام", "الخبر", "الظهران", "الأحساء", "الجبيل", "القطيف", "حفر الباطن"],
  "منطقة القصيم": ["بريدة", "عنيزة", "الرس", "البكيرية"],
  "منطقة عسير": ["أبها", "خميس مشيط", "النماص", "بيشة"],
  "منطقة تبوك": ["تبوك", "أملج", "ضباء"],
  "منطقة حائل": ["حائل"],
  "منطقة الحدود الشمالية": ["عرعر", "رفحاء"],
  "منطقة جازان": ["جازان", "صبيا", "أبو عريش"],
  "منطقة نجران": ["نجران", "شرورة"],
  "منطقة الباحة": ["الباحة", "بلجرشي"],
  "منطقة الجوف": ["سكاكا", "دومة الجندل"],
}

const DEFAULT_LAT = 24.7136
const DEFAULT_LNG = 46.6753

interface GeoSearchResult {
  display_name: string
  lat: string
  lon: string
}

interface LocationPickerProps {
  value: FacilityLocation
  onChange: (location: FacilityLocation) => void
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [cities, setCities] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<GeoSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    if (value.region && regionCities[value.region]) {
      setCities(regionCities[value.region])
    } else {
      setCities([])
    }
  }, [value.region])

  const handleMapClick = (lat: number, lng: number) => {
    onChange({ ...value, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
  }

  const handleGeoSearch = useCallback(async () => {
    if (!searchQuery.trim()) return
    setIsSearching(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=sa&limit=5&accept-language=ar`,
        { headers: { "User-Agent": "FacilityManager/1.0" } }
      )
      const data: GeoSearchResult[] = await res.json()
      setSearchResults(data)
    } catch {
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery])

  const selectSearchResult = (result: GeoSearchResult) => {
    const lat = Number(Number(result.lat).toFixed(6))
    const lng = Number(Number(result.lon).toFixed(6))
    onChange({ ...value, lat, lng })
    setSearchResults([])
    setSearchQuery("")
  }

  const markerLat = value.lat || DEFAULT_LAT
  const markerLng = value.lng || DEFAULT_LNG

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>المنطقة <span className="text-destructive">*</span></Label>
          <Select value={value.region} onValueChange={(v) => onChange({ ...value, region: v, city: "" })}>
            <SelectTrigger><SelectValue placeholder="اختر المنطقة" /></SelectTrigger>
            <SelectContent>
              {saudiRegions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>المدينة <span className="text-destructive">*</span></Label>
          <Select value={value.city} onValueChange={(v) => onChange({ ...value, city: v })} disabled={!value.region}>
            <SelectTrigger><SelectValue placeholder="اختر المدينة" /></SelectTrigger>
            <SelectContent>
              {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الحي <span className="text-destructive">*</span></Label>
          <Input value={value.neighborhood} onChange={e => onChange({ ...value, neighborhood: e.target.value })} placeholder="مثال: حي الملقا" maxLength={50} />
        </div>
        <div className="space-y-2">
          <Label>الشارع</Label>
          <Input value={value.street} onChange={e => onChange({ ...value, street: e.target.value })} placeholder="مثال: شارع الأمير محمد" maxLength={100} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الرمز البريدي</Label>
          <Input value={value.postalCode || ""} onChange={e => onChange({ ...value, postalCode: e.target.value })} placeholder="مثال: 13524" maxLength={10} dir="ltr" />
        </div>
        <div className="space-y-2">
          <Label>الإحداثيات</Label>
          <div className="flex gap-2">
            <Input value={value.lat?.toString() || ""} onChange={e => onChange({ ...value, lat: Number(e.target.value) || undefined })} placeholder="خط العرض" className="text-xs" dir="ltr" />
            <Input value={value.lng?.toString() || ""} onChange={e => onChange({ ...value, lng: Number(e.target.value) || undefined })} placeholder="خط الطول" className="text-xs" dir="ltr" />
          </div>
        </div>
      </div>

      {/* Geocoding Search */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Search className="h-4 w-4 text-primary" />
          البحث عن موقع
        </Label>
        <div className="flex gap-2">
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="ابحث عن عنوان أو مكان... مثال: جامعة الملك سعود"
            className="flex-1"
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleGeoSearch() } }}
          />
          <Button type="button" variant="outline" size="sm" onClick={handleGeoSearch} disabled={isSearching || !searchQuery.trim()}>
            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>
        {searchResults.length > 0 && (
          <div className="border rounded-lg divide-y max-h-[160px] overflow-y-auto bg-card">
            {searchResults.map((r, i) => (
              <button
                key={i}
                type="button"
                className="w-full text-right px-3 py-2 text-sm hover:bg-muted/50 transition-colors flex items-start gap-2"
                onClick={() => selectSearchResult(r)}
              >
                <MapPin className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                <span className="line-clamp-2">{r.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Map */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          تحديد الموقع على الخريطة
          <span className="text-xs text-muted-foreground">(انقر على الخريطة لتحديد الموقع)</span>
        </Label>
        <div className="rounded-xl overflow-hidden border h-[300px]">
          <Suspense fallback={<div className="h-full flex items-center justify-center bg-muted/30"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
            <LeafletMap lat={markerLat} lng={markerLng} onLocationSelect={handleMapClick} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
