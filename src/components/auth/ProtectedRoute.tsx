import { ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { useAuth, AppRole } from "@/contexts/AuthContext"
import { Loader2 } from "lucide-react"

interface ProtectedRouteProps {
  children: ReactNode
  requiredRoles?: AppRole[]
  fallbackPath?: string
}

export function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  // TODO: Re-enable auth after project is complete
  return <>{children}</>
}

export default ProtectedRoute
