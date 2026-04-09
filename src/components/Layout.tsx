import { ReactNode } from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AssetSidebar } from "@/components/AssetSidebar"
import { TopHeader } from "@/components/TopHeader"
import { AIAssistantPanel } from "@/components/AIAssistantPanel"
import { useMeetingApprovalListener } from "@/hooks/useMeetingApprovalListener"

interface LayoutProps {
  children: ReactNode
  title: string
  subtitle?: string
}

export function Layout({ children, title, subtitle }: LayoutProps) {
  useMeetingApprovalListener()
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background" dir="rtl">
        <AssetSidebar />
        
        <div className="flex-1 flex flex-col min-h-screen min-w-0">
          <TopHeader title={title} subtitle={subtitle} />
          
          <main className="flex-1 p-5 overflow-auto">
            {children}
          </main>

          <footer className="border-t border-border/40 px-5 py-2.5 text-center">
            <p className="text-[10px] text-muted-foreground/60">
              © {new Date().getFullYear()} جميع الحقوق محفوظة - جمعية أبناء الخيرية
            </p>
          </footer>
        </div>
        <AIAssistantPanel />
      </div>
    </SidebarProvider>
  )
}
