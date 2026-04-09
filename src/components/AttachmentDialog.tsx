import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Paperclip } from "lucide-react"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"

interface AttachmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  recordId: string
  recordLabel?: string
  attachments: AttachmentInfo[]
  onAttachmentsChange: (attachments: AttachmentInfo[]) => void
  readOnly?: boolean
}

export function AttachmentDialog({
  open,
  onOpenChange,
  recordId,
  recordLabel,
  attachments,
  onAttachmentsChange,
  readOnly = false,
}: AttachmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm">
            <Paperclip className="h-4 w-4 text-primary" />
            مرفقات {recordLabel || recordId}
          </DialogTitle>
        </DialogHeader>
        <AttachmentManager
          recordId={recordId}
          attachments={attachments}
          onAttachmentsChange={(atts) => {
            onAttachmentsChange(atts)
          }}
          readOnly={readOnly}
        />
      </DialogContent>
    </Dialog>
  )
}
