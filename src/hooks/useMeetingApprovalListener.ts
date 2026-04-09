import { useEffect } from "react"
import { supabase } from "@/integrations/supabase/client"
import { useNotifications } from "@/contexts/NotificationsContext"

export function useMeetingApprovalListener() {
  const { addNotification } = useNotifications()

  useEffect(() => {
    const channel = supabase
      .channel("meeting-approval-updates")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "meeting_approvals",
        },
        (payload) => {
          const record = payload.new as {
            status: string
            attendee_name: string
            comments?: string
            meeting_id: string
          }

          if (record.status === "ملاحظات") {
            addNotification({
              title: "ملاحظات على محضر اجتماع",
              message: `${record.attendee_name} أضاف ملاحظات على المحضر${record.comments ? `: "${record.comments.slice(0, 60)}..."` : ""}`,
              type: "warning",
              link: "/meetings",
              icon: "💬",
            })
          } else if (record.status === "موافق") {
            addNotification({
              title: "اعتماد محضر اجتماع",
              message: `${record.attendee_name} وافق على المحضر`,
              type: "success",
              link: "/meetings",
              icon: "✅",
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [addNotification])
}
