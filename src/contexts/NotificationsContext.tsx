import { createContext, useContext, useState, useCallback, ReactNode } from "react"

export interface AppNotification {
  id: string
  title: string
  message: string
  type: "success" | "error" | "warning" | "info"
  timestamp: Date
  read: boolean
  link?: string
  icon?: string
}

interface NotificationsContextType {
  notifications: AppNotification[]
  unreadCount: number
  addNotification: (n: Omit<AppNotification, "id" | "timestamp" | "read">) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearAll: () => void
}

const NotificationsContext = createContext<NotificationsContextType | null>(null)

const defaultNotifications: AppNotification[] = [
  {
    id: "n-1",
    title: "أصل قارب على الإهلاك",
    message: "جهاز كمبيوتر (PC-001) سينتهي عمره الافتراضي خلال 30 يوم",
    type: "warning",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    read: false,
    link: "/fixed-assets/register",
  },
  {
    id: "n-2",
    title: "عهدة تحتاج إرجاع",
    message: "طابعة HP LaserJet يجب إرجاعها خلال 5 أيام",
    type: "info",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
    read: false,
    link: "/custody/alerts",
  },
]

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>(defaultNotifications)

  const unreadCount = notifications.filter(n => !n.read).length

  const addNotification = useCallback((n: Omit<AppNotification, "id" | "timestamp" | "read">) => {
    const newNotif: AppNotification = {
      ...n,
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date(),
      read: false,
    }
    setNotifications(prev => [newNotif, ...prev])
  }, [])

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, addNotification, markAsRead, markAllAsRead, clearAll }}>
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider")
  return ctx
}
