import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts"
import type { EventRequest, EventBooking, EventPlan, EventOperation, EventEvaluation } from "@/hooks/useEventsData"

const COLORS = ["hsl(82,53%,49%)", "hsl(160,60%,45%)", "hsl(43,80%,51%)", "hsl(210,80%,52%)", "hsl(0,72%,55%)", "hsl(280,60%,55%)"]

interface Props {
  requests: EventRequest[]
  plans: EventPlan[]
  bookings: EventBooking[]
  operations: EventOperation[]
  evaluations: EventEvaluation[]
}

export function EventsDashboardCharts({ requests, plans, bookings, operations, evaluations }: Props) {
  // Events by type
  const byType = useMemo(() => {
    const map: Record<string, number> = {}
    requests.forEach(r => { map[r.event_type] = (map[r.event_type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [requests])

  // Events by status
  const byStatus = useMemo(() => {
    const map: Record<string, number> = {}
    requests.forEach(r => { map[r.status] = (map[r.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [requests])

  // Monthly trend
  const monthlyTrend = useMemo(() => {
    const map: Record<string, number> = {}
    requests.forEach(r => {
      const month = r.event_date?.substring(0, 7)
      if (month) map[month] = (map[month] || 0) + 1
    })
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, count]) => ({ month, count }))
  }, [requests])

  // Booking types breakdown
  const bookingTypes = useMemo(() => {
    const map: Record<string, number> = {}
    bookings.forEach(b => { map[b.booking_type] = (map[b.booking_type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [bookings])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Events by Type */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">الفعاليات حسب النوع</CardTitle>
        </CardHeader>
        <CardContent>
          {byType.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات</div>
          )}
        </CardContent>
      </Card>

      {/* Events by Status */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">الفعاليات حسب الحالة</CardTitle>
        </CardHeader>
        <CardContent>
          {byStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byStatus}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(82,53%,49%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات</div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Trend */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">الاتجاه الشهري للفعاليات</CardTitle>
        </CardHeader>
        <CardContent>
          {monthlyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="عدد الفعاليات" fill="hsl(210,80%,52%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات</div>
          )}
        </CardContent>
      </Card>

      {/* Booking Types */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">الحجوزات حسب النوع</CardTitle>
        </CardHeader>
        <CardContent>
          {bookingTypes.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={bookingTypes} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {bookingTypes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
