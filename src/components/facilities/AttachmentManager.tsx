import { useState, useCallback } from "react"
import { supabase } from "@/integrations/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/sonner"
import { Paperclip, Upload, Trash2, Eye, FileText, Image, File, Download, X } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface AttachmentInfo {
  name: string
  url: string
  type: string
  size: number
  uploadedAt: string
}

const BUCKET = "key-card-attachments"

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return <Image className="h-4 w-4 text-info" />
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

interface AttachmentManagerProps {
  recordId: string
  attachments: AttachmentInfo[]
  onAttachmentsChange: (attachments: AttachmentInfo[]) => void
  readOnly?: boolean
}

export default function AttachmentManager({ recordId, attachments, onAttachmentsChange, readOnly = false }: AttachmentManagerProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewName, setPreviewName] = useState("")

  const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    const newAttachments: AttachmentInfo[] = []

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`الملف ${file.name} كبير جداً (الحد الأقصى 10MB)`)
        continue
      }

      const filePath = `${recordId}/${Date.now()}_${file.name}`
      const { error } = await supabase.storage.from(BUCKET).upload(filePath, file)

      if (error) {
        toast.error(`فشل رفع ${file.name}`)
        console.error(error)
        continue
      }

      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(filePath)

      newAttachments.push({
        name: file.name,
        url: urlData.publicUrl,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      })
    }

    if (newAttachments.length > 0) {
      const updated = [...attachments, ...newAttachments]
      onAttachmentsChange(updated)
      toast.success(`تم رفع ${newAttachments.length} ملف بنجاح`)
    }

    setUploading(false)
    e.target.value = ""
  }, [recordId, attachments, onAttachmentsChange])

  const handleDelete = useCallback(async (idx: number) => {
    const att = attachments[idx]
    // Extract path from URL
    const urlParts = att.url.split(`${BUCKET}/`)
    if (urlParts[1]) {
      await supabase.storage.from(BUCKET).remove([urlParts[1]])
    }
    const updated = attachments.filter((_, i) => i !== idx)
    onAttachmentsChange(updated)
    toast.success("تم حذف المرفق")
  }, [attachments, onAttachmentsChange])

  const handlePreview = (att: AttachmentInfo) => {
    if (att.type.startsWith("image/") || att.type.includes("pdf")) {
      setPreviewUrl(att.url)
      setPreviewName(att.name)
    } else {
      window.open(att.url, "_blank")
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-primary" /> المرفقات
        </h4>
        <Badge variant="secondary" className="text-[10px]">{attachments.length} ملف</Badge>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map((att, i) => (
            <div key={i} className="flex items-center gap-2 bg-muted/30 rounded-lg p-2 group">
              {getFileIcon(att.type)}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{att.name}</p>
                <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => handlePreview(att)} title="معاينة">
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => window.open(att.url, "_blank")} title="تحميل">
                  <Download className="h-3.5 w-3.5" />
                </Button>
                {!readOnly && (
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => handleDelete(i)} title="حذف">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!readOnly && (
        <label className="flex items-center justify-center gap-2 border-2 border-dashed border-muted-foreground/30 rounded-lg p-3 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
          <input type="file" multiple className="hidden" onChange={handleUpload} disabled={uploading}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" />
          {uploading ? (
            <span className="text-xs text-muted-foreground animate-pulse">جاري الرفع...</span>
          ) : (
            <>
              <Upload className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">اسحب أو انقر لإرفاق ملفات (صور، PDF، مستندات)</span>
            </>
          )}
        </label>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh]" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <Eye className="h-4 w-4" /> {previewName}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center max-h-[70vh] overflow-auto">
            {previewUrl && (
              previewUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)/i) || previewName.match(/\.(jpg|jpeg|png|gif|webp|svg)/i) ? (
                <img src={previewUrl} alt={previewName} className="max-w-full max-h-[65vh] object-contain rounded-lg" />
              ) : (
                <iframe src={previewUrl} className="w-full h-[65vh] rounded-lg border" title={previewName} />
              )
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
