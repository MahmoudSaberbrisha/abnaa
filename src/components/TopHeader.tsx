import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { Search, Menu, ArrowRight } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useSidebar } from "@/components/ui/sidebar"
import { NotificationsDropdown } from "@/components/NotificationsDropdown"

interface TopHeaderProps {
  title: string
  subtitle?: string
}

export function TopHeader({ title, subtitle }: TopHeaderProps) {
  const { toggleSidebar } = useSidebar()
  const [showLogout, setShowLogout] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === "/"

  return (
    <header className="bg-card/80 backdrop-blur-md border-b border-border/60 px-5 py-2.5 sticky top-0 z-40">
      <div className="flex items-center justify-between gap-3">
        {/* Right side: Toggle + Navigation + Title */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleSidebar}
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
          >
            <Menu className="h-[18px] w-[18px]" />
          </Button>
          {!isHome && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate(-1)}
              className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
            >
              <ArrowRight className="h-[18px] w-[18px]" />
            </Button>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold text-foreground leading-tight truncate">{title}</h1>
            {subtitle && (
              <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Center: Search */}
        <div className="hidden lg:flex flex-1 max-w-xs">
          <div className="relative w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 h-3.5 w-3.5" />
            <Input
              type="search"
              placeholder="بحث..."
              className="w-full pr-9 pl-3 h-8 bg-muted/40 border-transparent rounded-lg text-sm focus:bg-background focus:border-border"
            />
          </div>
        </div>

        {/* Left: Actions */}
        <div className="flex items-center gap-1.5">
          <NotificationsDropdown />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 hover:bg-muted/50 rounded-lg py-1.5 px-2 transition-colors">
                <Avatar className="h-7 w-7 border border-border">
                  <AvatarImage src="" alt="حساب تجريبي" />
                  <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                    ح.ت
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-xs font-medium text-foreground">حساب تجريبي</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-52" align="end">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1 text-right">
                  <p className="text-sm font-medium leading-none">حساب تجريبي</p>
                  <p className="text-xs leading-none text-muted-foreground">مدير النظام</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => toast.info("جاري تطوير صفحة الملف الشخصي")}>
                الملف الشخصي
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast.info("جاري تطوير صفحة المساعدة")}>
                المساعدة
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-destructive"
                onClick={() => setShowLogout(true)}
              >
                تسجيل الخروج
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ConfirmDialog
        open={showLogout}
        onOpenChange={setShowLogout}
        onConfirm={() => { toast.success("تم تسجيل الخروج بنجاح"); setShowLogout(false) }}
        title="تسجيل الخروج"
        description="هل أنت متأكد من تسجيل الخروج من النظام؟"
        confirmText="خروج"
        cancelText="إلغاء"
        variant="logout"
      />
    </header>
  )
}
