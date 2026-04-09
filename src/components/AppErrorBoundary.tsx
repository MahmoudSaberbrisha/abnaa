import React from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw } from "lucide-react"

interface Props {
  children: React.ReactNode
}

interface State {
  hasError: boolean
  message?: string
}

export default class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : "حدث خطأ غير متوقع"
    return { hasError: true, message }
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error("[AppErrorBoundary]", error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main className="min-h-screen bg-background text-foreground grid place-items-center p-6" dir="rtl">
        <section className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 text-destructive grid place-items-center">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">تم احتواء الخطأ بدل تعطل الصفحة</h1>
          <p className="text-sm text-muted-foreground">
            حدث خطأ غير متوقع وتم منعه من إسقاط التطبيق بالكامل.
          </p>
          {this.state.message && (
            <p className="text-xs text-muted-foreground font-mono break-words">{this.state.message}</p>
          )}
          <Button onClick={this.handleReload} className="gap-2 w-full">
            <RefreshCw className="h-4 w-4" />
            إعادة تحميل الصفحة
          </Button>
        </section>
      </main>
    )
  }
}
