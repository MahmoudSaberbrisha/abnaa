import { useState, useCallback } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Plus, Trash2, FileText, Image, File, Download, Paperclip, Upload, X, ZoomIn, ArrowLeft, ArrowRight } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { useDropzone } from "react-dropzone"

export interface SubUnitAttachment {
  id: string
  name: string
  type: string
  size: number
  url: string
  addedAt: string
}

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  unitId: string
  assetName: string
  attachments: SubUnitAttachment[]
  onUpdate: (unitId: string, attachments: SubUnitAttachment[]) => void
}

const getFileIcon = (type: string) => {
  if (type.startsWith("image/")) return <Image className="h-4 w-4 text-primary" />
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function SubUnitAttachmentsDialog({ open, onOpenChange, unitId, assetName, attachments, onUpdate }: Props) {
  const [localAttachments, setLocalAttachments] = useState<SubUnitAttachment[]>(attachments)
  const [previewIndex, setPreviewIndex] = useState<number>(-1)

  const imageAttachments = localAttachments.filter(a => a.type.startsWith("image/"))
  const previewImage = previewIndex >= 0 ? imageAttachments[previewIndex] : null

  const openPreview = (att: SubUnitAttachment) => {
    const idx = imageAttachments.findIndex(a => a.id === att.id)
    setPreviewIndex(idx)
  }
  const prevImage = () => setPreviewIndex(i => (i > 0 ? i - 1 : imageAttachments.length - 1))
  const nextImage = () => setPreviewIndex(i => (i < imageAttachments.length - 1 ? i + 1 : 0))

  const processFiles = useCallback((files: File[]) => {
    const newAttachments: SubUnitAttachment[] = files.map(file => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      type: file.type,
      size: file.size,
      url: URL.createObjectURL(file),
      addedAt: new Date().toISOString().split("T")[0]
    }))
    setLocalAttachments(prev => [...prev, ...newAttachments])
    if (newAttachments.length > 0) toast.success(`تمت إضافة ${newAttachments.length} ملف`)
  }, [])

  const { getRootProps, getInputProps, isDragActive: dropzoneActive } = useDropzone({
    onDrop: processFiles,
    accept: {
      "image/*": [],
      "application/pdf": [],
      "application/msword": [],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [],
      "application/vnd.ms-excel": [],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [],
      "text/plain": []
    },
    noClick: false
  })

  const handleRemove = (id: string) => {
    setLocalAttachments(prev => prev.filter(a => a.id !== id))
  }

  const handleSave = () => {
    onUpdate(unitId, localAttachments)
    onOpenChange(false)
    toast.success(`تم حفظ مرفقات الوحدة ${unitId}`)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="h-5 w-5" />
              مرفقات - {unitId}
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">{assetName}</p>

          <div className="space-y-3 max-h-[350px] overflow-y-auto">
            {localAttachments.length === 0 ? (
              <div
                {...getRootProps()}
                className={`text-center py-10 text-sm border-2 rounded-lg border-dashed cursor-pointer transition-colors ${
                  dropzoneActive ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/20"
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p className="text-muted-foreground font-medium">اسحب الملفات وأفلتها هنا</p>
                <p className="text-xs text-muted-foreground mt-1">أو انقر لاختيار الملفات</p>
              </div>
            ) : (
              localAttachments.map(att => (
                <div key={att.id} className="flex items-center gap-3 p-2.5 border rounded-lg hover:bg-muted/30 transition-colors">
                  {getFileIcon(att.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{att.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatSize(att.size)}</span>
                      <span>•</span>
                      <span>{att.addedAt}</span>
                    </div>
                  </div>
                  {att.type.startsWith("image/") && (
                    <button
                      className="relative group shrink-0 cursor-pointer"
                      onClick={() => openPreview(att)}
                    >
                      <img src={att.url} alt={att.name} className="h-10 w-10 rounded object-cover border" />
                      <div className="absolute inset-0 bg-black/40 rounded opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <ZoomIn className="h-4 w-4 text-white" />
                      </div>
                    </button>
                  )}
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => window.open(att.url, "_blank")}>
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive hover:text-destructive" onClick={() => handleRemove(att.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>

          {localAttachments.length > 0 && (
            <div
              {...getRootProps()}
              className={`cursor-pointer transition-colors rounded-lg border-2 border-dashed p-3 ${
                dropzoneActive ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/20"
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex items-center justify-center gap-2">
                <Upload className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {dropzoneActive ? "أفلت الملفات هنا..." : "اسحب ملفات هنا أو انقر للاختيار"}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button onClick={handleSave}>حفظ المرفقات</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewIndex(-1)}
        >
          <div className="relative max-w-3xl max-h-[85vh] w-full" onClick={e => e.stopPropagation()}>
            <Button
              variant="secondary"
              size="icon"
              className="absolute -top-3 -left-3 z-10 h-8 w-8 rounded-full shadow-lg"
              onClick={() => setPreviewIndex(-1)}
            >
              <X className="h-4 w-4" />
            </Button>
            {imageAttachments.length > 1 && (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1/2 -translate-y-1/2 right-[-3rem] h-9 w-9 rounded-full shadow-lg"
                  onClick={nextImage}
                >
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1/2 -translate-y-1/2 left-[-3rem] h-9 w-9 rounded-full shadow-lg"
                  onClick={prevImage}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </>
            )}
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="w-full h-full object-contain rounded-lg"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white p-3 rounded-b-lg flex items-center justify-between">
              <div>
                <p className="text-sm font-medium truncate">{previewImage.name}</p>
                <p className="text-xs opacity-70">{formatSize(previewImage.size)} • {previewImage.addedAt}</p>
              </div>
              {imageAttachments.length > 1 && (
                <span className="text-xs opacity-70">{previewIndex + 1} / {imageAttachments.length}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
