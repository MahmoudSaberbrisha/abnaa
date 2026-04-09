import { useEffect, useRef, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Locate, ArrowLeft, Navigation, Gauge, Timer, MapPin } from "lucide-react";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const createVehicleIcon = (status: string) => {
  const color = status === "متأخر" ? "#ef4444" : status === "مكتملة" ? "#10b981" : "#3b82f6";
  return L.divIcon({
    className: "custom-vehicle-marker",
    html: `
      <div style="position:relative;width:40px;height:40px;">
        <div style="width:36px;height:36px;background:${color};border:3px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,0.3);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.3 1 12.1 1 13v3c0 .6.4 1 1 1h2"/>
            <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
          </svg>
        </div>
        ${status === "في الطريق" || status === "متأخر" ? `<div style="position:absolute;top:-2px;right:-2px;width:10px;height:10px;background:#22c55e;border:2px solid white;border-radius:50%;animation:pulse 1.5s infinite;"></div>` : ""}
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -42],
  });
};

const createCheckpointIcon = () =>
  L.divIcon({
    className: "checkpoint-marker",
    html: `<div style="width:12px;height:12px;background:#6366f1;border:2px solid white;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });

interface Checkpoint { name: string; time: string; lat: number; lng: number; }

interface VehicleMovement {
  id: string;
  movement_number: string;
  vehicle: string;
  plate_number: string;
  driver: string;
  destination: string;
  status: string;
  speed: number;
  last_known_lat: number;
  last_known_lng: number;
  last_gps_update: string;
  checkpoints: Checkpoint[];
  departure_date: string;
  departure_time: string;
  pickup_location: string;
  duration_minutes: number;
  distance_km: number;
  mileage_start: number;
  mileage_end: number;
}

interface Props {
  vehicles: VehicleMovement[];
  selectedVehicleId?: string | null;
  onSelectVehicle?: (v: VehicleMovement) => void;
  onViewDetails?: (v: VehicleMovement) => void;
  onUpdateGPS?: (v: VehicleMovement) => void;
  onRegisterReturn?: (v: VehicleMovement) => void;
  getLiveDuration?: (v: VehicleMovement) => string;
  height?: string;
}

function FitBounds({ vehicles, selectedVehicleId }: { vehicles: VehicleMovement[]; selectedVehicleId?: string | null }) {
  const map = useMap();
  useEffect(() => {
    if (selectedVehicleId) {
      const v = vehicles.find(x => x.id === selectedVehicleId);
      if (v?.last_known_lat && v?.last_known_lng) {
        map.flyTo([v.last_known_lat, v.last_known_lng], 14, { duration: 1 });
      }
    } else if (vehicles.length > 0) {
      const valid = vehicles.filter(v => v.last_known_lat && v.last_known_lng);
      if (valid.length > 0) {
        const bounds = L.latLngBounds(valid.map(v => [v.last_known_lat, v.last_known_lng] as [number, number]));
        map.fitBounds(bounds.pad(0.3), { maxZoom: 13 });
      }
    }
  }, [vehicles, selectedVehicleId, map]);
  return null;
}

export function VehicleTrackingMap({
  vehicles, selectedVehicleId, onSelectVehicle, onViewDetails, onUpdateGPS, onRegisterReturn, getLiveDuration, height = "500px",
}: Props) {
  const center: [number, number] = useMemo(() => {
    const valid = vehicles.filter(v => v.last_known_lat && v.last_known_lng);
    if (valid.length === 0) return [24.7136, 46.6753]; // Riyadh default
    const lat = valid.reduce((s, v) => s + v.last_known_lat, 0) / valid.length;
    const lng = valid.reduce((s, v) => s + v.last_known_lng, 0) / valid.length;
    return [lat, lng];
  }, [vehicles]);

  const selectedVehicle = useMemo(() => selectedVehicleId ? vehicles.find(v => v.id === selectedVehicleId) : null, [vehicles, selectedVehicleId]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-border shadow-sm" style={{ height }}>
      {/* Legend */}
      <div className="absolute top-3 left-3 z-[1000] bg-background/95 backdrop-blur rounded-lg p-2.5 shadow-lg border border-border text-xs space-y-1.5" dir="rtl">
        <p className="font-bold text-[11px] mb-1">تتبع المركبات</p>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-500" /><span>في الطريق</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500" /><span>متأخر</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500" /><span>مكتملة</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-indigo-500 scale-75" /><span>نقطة مرور</span></div>
      </div>

      {/* Vehicle count badge */}
      <div className="absolute top-3 right-3 z-[1000]" dir="rtl">
        <Badge className="bg-primary text-primary-foreground shadow-lg text-xs px-3 py-1">
          <Navigation className="h-3 w-3 ml-1" /> {vehicles.length} مركبة
        </Badge>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.6;transform:scale(1.3)} }
        .leaflet-container { font-family: inherit; }
        .leaflet-popup-content-wrapper { border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,.15); }
        .leaflet-popup-content { margin: 0; min-width: 220px; }
      `}</style>

      <MapContainer center={center} zoom={11} style={{ height: "100%", width: "100%" }} zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds vehicles={vehicles} selectedVehicleId={selectedVehicleId} />

        {vehicles.map(v => {
          if (!v.last_known_lat || !v.last_known_lng) return null;
          const isActive = v.status === "في الطريق" || v.status === "متأخر";

          // Draw route path from checkpoints
          const pathPoints: [number, number][] = (v.checkpoints || [])
            .filter(cp => cp.lat && cp.lng)
            .map(cp => [cp.lat, cp.lng] as [number, number]);
          if (v.last_known_lat && v.last_known_lng) pathPoints.push([v.last_known_lat, v.last_known_lng]);

          return (
            <div key={v.id}>
              {/* Route polyline */}
              {pathPoints.length > 1 && (
                <Polyline
                  positions={pathPoints}
                  pathOptions={{
                    color: v.status === "متأخر" ? "#ef4444" : "#3b82f6",
                    weight: 3,
                    opacity: 0.7,
                    dashArray: isActive ? undefined : "8 6",
                  }}
                />
              )}

              {/* Checkpoint markers */}
              {(v.checkpoints || []).filter(cp => cp.lat && cp.lng).map((cp, idx) => (
                <Marker key={`${v.id}-cp-${idx}`} position={[cp.lat, cp.lng]} icon={createCheckpointIcon()}>
                  <Popup>
                    <div className="p-2 text-xs" dir="rtl">
                      <p className="font-bold">{cp.name}</p>
                      <p className="text-muted-foreground">{cp.time}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Vehicle marker */}
              <Marker
                position={[v.last_known_lat, v.last_known_lng]}
                icon={createVehicleIcon(v.status)}
                eventHandlers={{ click: () => onSelectVehicle?.(v) }}
              >
                <Popup>
                  <div className="p-3 space-y-2 min-w-[240px]" dir="rtl">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm">{v.vehicle}</h4>
                      <Badge className={`text-[10px] ${v.status === "متأخر" ? "bg-red-100 text-red-700" : v.status === "في الطريق" ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"}`}>
                        {v.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{v.plate_number} • {v.driver}</p>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="bg-muted/50 rounded p-1.5">
                        <Gauge className="h-3 w-3 mx-auto mb-0.5 text-primary" />
                        <p className="text-xs font-bold">{v.speed || 0}</p>
                        <p className="text-[8px] text-muted-foreground">كم/س</p>
                      </div>
                      <div className="bg-muted/50 rounded p-1.5">
                        <Timer className="h-3 w-3 mx-auto mb-0.5 text-primary" />
                        <p className="text-xs font-bold">{getLiveDuration?.(v) || "-"}</p>
                        <p className="text-[8px] text-muted-foreground">المدة</p>
                      </div>
                      <div className="bg-muted/50 rounded p-1.5">
                        <MapPin className="h-3 w-3 mx-auto mb-0.5 text-primary" />
                        <p className="text-[9px] font-mono">{v.last_known_lat?.toFixed(2)}</p>
                        <p className="text-[8px] text-muted-foreground">إحداثيات</p>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      <MapPin className="h-2.5 w-2.5 inline ml-0.5" />{v.pickup_location || "المقر"} → {v.destination}
                    </p>
                    <div className="flex gap-1.5 pt-1">
                      {onViewDetails && (
                        <Button size="sm" variant="outline" className="text-[10px] h-6 flex-1 px-1" onClick={() => onViewDetails(v)}>
                          <Eye className="h-2.5 w-2.5 ml-0.5" />التفاصيل
                        </Button>
                      )}
                      {isActive && onUpdateGPS && (
                        <Button size="sm" variant="outline" className="text-[10px] h-6 flex-1 px-1" onClick={() => onUpdateGPS(v)}>
                          <Locate className="h-2.5 w-2.5 ml-0.5" />تحديث
                        </Button>
                      )}
                      {isActive && onRegisterReturn && (
                        <Button size="sm" className="text-[10px] h-6 flex-1 px-1 bg-primary" onClick={() => onRegisterReturn(v)}>
                          <ArrowLeft className="h-2.5 w-2.5 ml-0.5" />عودة
                        </Button>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            </div>
          );
        })}
      </MapContainer>
    </div>
  );
}
