import { useState, useRef, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { useApprovalByToken, submitApprovalResponse } from "@/hooks/useMeetingApprovals";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2, MessageSquareText, Calendar, Clock, MapPin,
  FileText, Users, Loader2, AlertCircle, ShieldCheck, Building2,
  PenLine, Eraser, RotateCcw, Upload, Image as ImageIcon, ChevronDown, ChevronUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import logo from "@/assets/abna-logo.png";

export default function MeetingApproval() {
  const { token } = useParams<{ token: string }>();
  const { data, isLoading, error, refetch } = useApprovalByToken(token);
  const [mode, setMode] = useState<"idle" | "comments" | "sign" | "sign-comments">("idle");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [decisionsExpanded, setDecisionsExpanded] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f0f6e8] via-white to-[#faf8f0] flex items-center justify-center" dir="rtl">
        <div className="text-center space-y-4">
          <img src={logo} alt="شعار الجمعية" className="h-20 w-auto mx-auto animate-pulse" />
          <Loader2 className="h-6 w-6 animate-spin text-[#96BE3C] mx-auto" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f0f6e8] via-white to-[#faf8f0] flex items-center justify-center p-6" dir="rtl">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-10 text-center max-w-sm w-full space-y-5">
          <div className="w-20 h-20 rounded-full bg-red-50 mx-auto flex items-center justify-center">
            <AlertCircle className="h-10 w-10 text-red-400" />
          </div>
          <h1 className="text-xl font-extrabold text-gray-800">رابط غير صالح</h1>
          <p className="text-sm text-gray-500 leading-relaxed">عذراً، هذا الرابط غير صالح أو منتهي الصلاحية. يرجى التواصل مع الجهة المرسلة.</p>
        </div>
      </div>
    );
  }

  const approval = data;
  const meeting = data.meetings;
  const alreadyResponded = approval.status !== "بانتظار";
  const decisions = (meeting?.decisions || []) as any[];
  const agendaItems = (meeting?.agenda_items || []) as any[];

  const formatDate = (d: string) => {
    if (!d) return "";
    const date = new Date(d);
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    return `${days[date.getDay()]} ${date.toLocaleDateString("ar-SA")}`;
  };

  const handleSubmit = async (status: string) => {
    setSubmitting(true);
    try {
      await submitApprovalResponse(token!, status, status === "ملاحظات" ? comments : undefined, signatureData);
      setDone(true);
      refetch();
    } catch {
      // error handled silently
    } finally {
      setSubmitting(false);
    }
  };

  // Success / Already responded screen
  if (done || alreadyResponded) {
    const finalStatus = done ? (mode === "comments" ? "ملاحظات" : "موافق") : approval.status;
    const isApproved = finalStatus === "موافق";

    return (
      <div className="min-h-screen bg-gradient-to-b from-[#f0f6e8] via-white to-[#faf8f0] flex items-center justify-center p-6" dir="rtl">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden max-w-md w-full">
          {/* Success Header */}
          <div className={cn(
            "py-10 px-6 text-center",
            isApproved
              ? "bg-gradient-to-bl from-[#96BE3C]/20 via-[#96BE3C]/8 to-transparent"
              : "bg-gradient-to-bl from-amber-100/60 via-amber-50/30 to-transparent"
          )}>
            <img src={logo} alt="شعار الجمعية" className="h-16 w-auto mx-auto mb-5" />
            <div className={cn(
              "w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-4",
              isApproved ? "bg-[#96BE3C]/15" : "bg-amber-100"
            )}>
              {isApproved
                ? <CheckCircle2 className="h-10 w-10 text-[#96BE3C]" />
                : <MessageSquareText className="h-10 w-10 text-amber-500" />
              }
            </div>
            <h1 className="text-2xl font-extrabold text-gray-800 mb-2">
              {isApproved ? "تم الاعتماد بنجاح" : "تم تسجيل ملاحظاتكم"}
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
              {isApproved
                ? "شكراً لكم، تم تسجيل موافقتكم على محضر الاجتماع."
                : "شكراً لكم، تم تسجيل ملاحظاتكم وسيتم مراجعتها من قبل الجهة المختصة."
              }
            </p>
          </div>

          {/* Details */}
          <div className="p-6 space-y-4">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <p className="text-[11px] text-gray-400 font-medium mb-1">محضر الاجتماع</p>
              <p className="text-sm font-bold text-gray-800">{meeting?.subject}</p>
              <p className="text-[11px] text-gray-400 mt-1">{meeting?.code} · {formatDate(meeting?.date)}</p>
            </div>

            {(done ? comments : approval.comments) && (
              <div className="bg-amber-50/70 rounded-2xl p-4 border border-amber-100">
                <p className="text-[11px] font-bold text-amber-700 mb-1">💬 الملاحظات المرسلة</p>
                <p className="text-xs text-gray-600 leading-relaxed">{done ? comments : approval.comments}</p>
              </div>
            )}
          </div>

          <div className="px-6 pb-6">
            <p className="text-center text-[10px] text-gray-400">
              جمعية أبناء الخيرية لرعاية الأيتام ببريدة
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f0f6e8] via-white to-[#faf8f0] py-6 px-4" dir="rtl">
      <div className="max-w-lg mx-auto space-y-4">

        {/* Hero Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Top Green Bar */}
          <div className="h-1.5 bg-gradient-to-l from-[#96BE3C] via-[#a8cc52] to-[#E6B41E]" />

          {/* Logo & Title */}
          <div className="pt-8 pb-5 px-6 text-center">
            <img src={logo} alt="شعار الجمعية" className="h-20 w-auto mx-auto mb-4" />
            <h1 className="text-lg font-extrabold text-gray-800 mb-2">طلب اعتماد محضر اجتماع</h1>
            <div className="inline-flex items-center gap-1.5 bg-[#96BE3C]/10 text-[#6a8c24] text-xs font-bold px-4 py-1.5 rounded-full">
              <FileText className="h-3.5 w-3.5" />
              {meeting?.code}
            </div>
          </div>

          <div className="h-px bg-gradient-to-l from-transparent via-gray-200 to-transparent mx-6" />

          {/* Welcome */}
          <div className="px-6 pt-5 pb-4">
            <div className="bg-gradient-to-l from-[#96BE3C]/5 to-transparent border border-[#96BE3C]/15 rounded-2xl p-5">
              <p className="text-[11px] text-gray-400 font-medium mb-0.5">مرحباً</p>
              <p className="text-base font-extrabold text-gray-800 mb-1.5">{approval.attendee_name}</p>
              <p className="text-xs text-gray-500 leading-[1.8]">
                نأمل التكرم بمراجعة محضر الاجتماع أدناه واعتماده أو إبداء ملاحظاتكم الكريمة.
              </p>
            </div>
          </div>

          {/* Meeting Details */}
          <div className="px-6 pb-5 space-y-3">
            {/* Subject */}
            <DetailRow icon={FileText} label="الموضوع" iconBg="bg-blue-50" iconColor="text-blue-500">
              <p className="text-[13px] font-bold text-gray-800 leading-snug">{meeting?.subject}</p>
            </DetailRow>

            {/* Date & Time row */}
            <div className="grid grid-cols-2 gap-3">
              <DetailRow icon={Calendar} label="التاريخ" iconBg="bg-emerald-50" iconColor="text-emerald-500" compact>
                <p className="text-xs font-bold text-gray-800">{formatDate(meeting?.date)}</p>
              </DetailRow>
              <DetailRow icon={Clock} label="الوقت" iconBg="bg-violet-50" iconColor="text-violet-500" compact>
                <p className="text-xs font-bold text-gray-800" dir="ltr">{meeting?.time_from || "--"} - {meeting?.time_to || "--"}</p>
              </DetailRow>
            </div>

            {/* Location */}
            {meeting?.location && (
              <DetailRow icon={MapPin} label="المكان" iconBg="bg-rose-50" iconColor="text-rose-500">
                <p className="text-xs font-bold text-gray-800">{meeting.location}</p>
              </DetailRow>
            )}

            {/* Unit */}
            {meeting?.unit && (
              <DetailRow icon={Building2} label="الوحدة" iconBg="bg-orange-50" iconColor="text-orange-500">
                <p className="text-xs font-bold text-gray-800">{meeting.unit}</p>
              </DetailRow>
            )}
          </div>

          {/* Decisions Section */}
          {decisions.length > 0 && (
            <div className="px-6 pb-6">
              <div className="h-px bg-gradient-to-l from-transparent via-gray-200 to-transparent mb-5" />
              <button
                onClick={() => setDecisionsExpanded(!decisionsExpanded)}
                className="w-full flex items-center justify-between mb-4 group"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#96BE3C]/10 flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-[#96BE3C]" />
                  </div>
                  <h3 className="text-sm font-extrabold text-gray-800">القرارات والتوصيات ({decisions.length})</h3>
                </div>
                <div className="w-8 h-8 rounded-xl bg-gray-100 group-hover:bg-gray-200 flex items-center justify-center transition-colors">
                  {decisionsExpanded ? (
                    <ChevronUp className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  )}
                </div>
              </button>

              {decisionsExpanded && (
                <div className="space-y-2.5 animate-in slide-in-from-top-2 duration-200">
                  {decisions.map((d: any, i: number) => (
                    <div key={i} className="bg-gray-50/80 border border-gray-100 rounded-2xl p-4 hover:border-[#96BE3C]/30 transition-colors">
                      <div className="flex items-start gap-3">
                        <span className="flex-shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-xl bg-[#96BE3C]/10 text-[#6a8c24] text-[11px] font-extrabold mt-0.5">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-bold text-gray-800 leading-snug mb-1">{d.subject}</p>
                          {d.decisions && (
                            <p className="text-xs text-gray-500 leading-[1.8] mb-2">{d.decisions}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                            {d.responsible && (
                              <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg font-medium">
                                <Users className="h-3 w-3" /> {d.responsible}
                              </span>
                            )}
                            {d.implementationDate && (
                              <span className="inline-flex items-center gap-1 bg-violet-50 text-violet-600 px-2 py-0.5 rounded-lg font-medium">
                                <Calendar className="h-3 w-3" /> {d.implementationDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!decisionsExpanded && (
                <div className="text-center">
                  <p className="text-[11px] text-gray-400">اضغط لعرض {decisions.length} قرارات</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Card */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 space-y-4">
            {(mode === "idle") && (
              <>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#96BE3C]/10 flex items-center justify-center mx-auto mb-3">
                    <ShieldCheck className="h-6 w-6 text-[#96BE3C]" />
                  </div>
                  <h3 className="text-base font-extrabold text-gray-800 mb-1">ما رأيكم في المحضر؟</h3>
                  <p className="text-xs text-gray-400">يرجى اختيار أحد الخيارات أدناه</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setMode("sign")}
                    className="group relative h-20 rounded-2xl border-2 border-[#96BE3C]/30 bg-gradient-to-b from-[#96BE3C]/5 to-[#96BE3C]/10 hover:border-[#96BE3C] hover:shadow-lg hover:shadow-[#96BE3C]/10 transition-all duration-200 flex flex-col items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="h-7 w-7 text-[#96BE3C] group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-extrabold text-[#6a8c24]">موافق</span>
                  </button>
                  <button
                    onClick={() => setMode("comments")}
                    className="group relative h-20 rounded-2xl border-2 border-[#E6B41E]/30 bg-gradient-to-b from-[#E6B41E]/5 to-[#E6B41E]/10 hover:border-[#E6B41E] hover:shadow-lg hover:shadow-[#E6B41E]/10 transition-all duration-200 flex flex-col items-center justify-center gap-1.5"
                  >
                    <MessageSquareText className="h-7 w-7 text-[#E6B41E] group-hover:scale-110 transition-transform" />
                    <span className="text-sm font-extrabold text-[#c49917]">لدي ملاحظات</span>
                  </button>
                </div>
              </>
            )}

            {mode === "comments" && (
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-gray-800 text-center">إبداء ملاحظات</h3>
                <Textarea
                  value={comments}
                  onChange={e => setComments(e.target.value)}
                  placeholder="اكتب ملاحظاتك هنا..."
                  rows={4}
                  className="rounded-2xl text-sm border-gray-200 focus:border-[#96BE3C] focus:ring-[#96BE3C]/20"
                  autoFocus
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setMode("idle")}
                    className="rounded-2xl font-bold h-12 border-gray-200"
                  >
                    رجوع
                  </Button>
                  <Button
                    onClick={() => { setMode("sign-comments"); setSignatureData(null); }}
                    disabled={!comments.trim()}
                    className="rounded-2xl font-bold h-12 bg-[#E6B41E] hover:bg-[#d4a51a] text-white border-0 gap-2"
                  >
                    <PenLine className="h-4 w-4" /> التوقيع والإرسال
                  </Button>
                </div>
              </div>
            )}

            {(mode === "sign" || mode === "sign-comments") && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-xl bg-[#96BE3C]/10 flex items-center justify-center mx-auto mb-2">
                    <PenLine className="h-5 w-5 text-[#96BE3C]" />
                  </div>
                  <h3 className="text-sm font-extrabold text-gray-800 mb-0.5">التوقيع الإلكتروني</h3>
                  <p className="text-[11px] text-gray-400">يرجى التوقيع في المربع أدناه لتأكيد {mode === "sign" ? "الموافقة" : "إرسال الملاحظات"}</p>
                </div>

                <SignatureCanvas
                  onSignatureChange={setSignatureData}
                  signatureData={signatureData}
                />

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => { setMode(mode === "sign-comments" ? "comments" : "idle"); setSignatureData(null); }}
                    disabled={submitting}
                    className="rounded-2xl font-bold h-12 border-gray-200"
                  >
                    رجوع
                  </Button>
                  <Button
                    onClick={() => handleSubmit(mode === "sign" ? "موافق" : "ملاحظات")}
                    disabled={submitting || !signatureData}
                    className={cn(
                      "rounded-2xl font-bold h-12 text-white border-0 gap-2",
                      mode === "sign"
                        ? "bg-[#96BE3C] hover:bg-[#85ab33]"
                        : "bg-[#E6B41E] hover:bg-[#d4a51a]"
                    )}
                  >
                    {submitting
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <><ShieldCheck className="h-4 w-4" /> تأكيد الإرسال</>
                    }
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center py-3 space-y-1">
          <p className="text-[10px] text-gray-400 font-medium">
            جمعية أبناء الخيرية لرعاية الأيتام ببريدة
          </p>
          <p className="text-[9px] text-gray-300">
            نظام إدارة الأصول والمرافق
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Sub-components ─── */

function SignatureCanvas({
  onSignatureChange,
  signatureData,
}: {
  onSignatureChange: (data: string | null) => void;
  signatureData: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [penColor, setPenColor] = useState("#0d2137");
  const [penWidth, setPenWidth] = useState(2.5);

  const COLORS = [
    { value: "#000000", label: "أسود" },
    { value: "#0d2137", label: "كحلي" },
    { value: "#1a5fb4", label: "أزرق" },
    { value: "#1c71d8", label: "أزرق فاتح" },
    { value: "#26a269", label: "أخضر" },
    { value: "#c01c28", label: "أحمر" },
    { value: "#813d9c", label: "بنفسجي" },
    { value: "#0097a7", label: "تركواز" },
  ];

  const WIDTHS = [
    { value: 1.5, label: "رفيع" },
    { value: 2.5, label: "متوسط" },
    { value: 4, label: "سميك" },
    { value: 6, label: "عريض" },
  ];

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext("2d");
  }, []);

  const initCanvas = useCallback(() => {
    if (mode !== "draw") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
    }
  }, [mode, penColor, penWidth]);

  useEffect(() => {
    initCanvas();
  }, [initCanvas]);

  // Update stroke style when color/width changes without clearing canvas
  useEffect(() => {
    const ctx = getCtx();
    if (ctx) {
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
    }
  }, [penColor, penWidth, getCtx]);

  const getPos = (e: React.TouchEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: (e as React.MouseEvent).clientX - rect.left,
      y: (e as React.MouseEvent).clientY - rect.top,
    };
  };

  const startDrawing = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    const ctx = getCtx();
    if (!ctx) return;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setIsDrawing(true);
  };

  const draw = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const ctx = getCtx();
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    setIsDrawing(false);
    if (hasDrawn && canvasRef.current) {
      onSignatureChange(canvasRef.current.toDataURL("image/png"));
    }
  };

  const clearCanvas = () => {
    if (mode === "upload") {
      setUploadedImage(null);
      onSignatureChange(null);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    setHasDrawn(false);
    onSignatureChange(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setUploadedImage(dataUrl);
      onSignatureChange(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const switchMode = (newMode: "draw" | "upload") => {
    clearCanvas();
    setMode(newMode);
  };

  return (
    <div className="space-y-3">
      {/* Mode tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
        <button
          onClick={() => switchMode("draw")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all",
            mode === "draw"
              ? "bg-white text-gray-800 shadow-sm"
              : "text-gray-400 hover:text-gray-600"
          )}
        >
          <PenLine className="h-3.5 w-3.5" /> رسم التوقيع
        </button>
        <button
          onClick={() => switchMode("upload")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all",
            mode === "upload"
              ? "bg-white text-gray-800 shadow-sm"
              : "text-gray-400 hover:text-gray-600"
          )}
        >
          <Upload className="h-3.5 w-3.5" /> رفع صورة التوقيع
        </button>
      </div>

      {mode === "draw" && (
        <div className="bg-gray-50/80 border border-gray-100 rounded-2xl p-3 space-y-2.5">
          {/* Colors */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-400 font-medium min-w-[32px]">اللون:</span>
            <div className="flex gap-1.5 flex-wrap">
              {COLORS.map(c => (
                <button
                  key={c.value}
                  onClick={() => setPenColor(c.value)}
                  className={cn(
                    "w-7 h-7 rounded-full transition-all border-2",
                    penColor === c.value
                      ? "border-gray-400 scale-110 shadow-md"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
          {/* Widths */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-400 font-medium min-w-[32px]">السماكة:</span>
            <div className="flex gap-1.5">
              {WIDTHS.map(w => (
                <button
                  key={w.value}
                  onClick={() => setPenWidth(w.value)}
                  className={cn(
                    "w-10 h-8 rounded-lg border-2 flex items-center justify-center transition-all",
                    penWidth === w.value
                      ? "border-[#96BE3C] bg-[#96BE3C]/5"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  )}
                  title={w.label}
                >
                  <div
                    className="rounded-full"
                    style={{
                      width: `${Math.min(w.value * 6, 28)}px`,
                      height: `${Math.max(w.value, 2)}px`,
                      backgroundColor: penColor,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === "draw" ? (
        <div className="relative border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden bg-[#fefefe]">
          <canvas
            ref={canvasRef}
            className="w-full h-[180px] cursor-crosshair touch-none"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          {!hasDrawn && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-300">
                <PenLine className="h-8 w-8 mx-auto mb-1" />
                <p className="text-xs font-medium">وقّع هنا</p>
              </div>
            </div>
          )}
          <div className="absolute bottom-8 left-8 right-8 border-b border-gray-200/60" />
        </div>
      ) : (
        <div className="relative border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden bg-[#fefefe] h-[180px] flex items-center justify-center">
          {uploadedImage ? (
            <img src={uploadedImage} alt="التوقيع المرفوع" className="max-h-[160px] max-w-full object-contain p-3" />
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center gap-2 text-gray-400 hover:text-gray-500 transition-colors"
            >
              <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center">
                <ImageIcon className="h-7 w-7" />
              </div>
              <p className="text-xs font-medium">اضغط لرفع صورة التوقيع</p>
              <p className="text-[10px] text-gray-300">PNG, JPG</p>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      <div className="flex justify-between items-center">
        {mode === "upload" && !uploadedImage && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="text-[11px] text-[#96BE3C] hover:text-[#85ab33] gap-1 h-7"
          >
            <Upload className="h-3 w-3" /> اختيار ملف
          </Button>
        )}
        {(hasDrawn || uploadedImage) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearCanvas}
            className="text-[11px] text-gray-400 hover:text-gray-600 gap-1 h-7 mr-auto"
          >
            <Eraser className="h-3 w-3" /> مسح التوقيع
          </Button>
        )}
      </div>
    </div>
  );
}

function DetailRow({
  icon: Icon, label, children, iconBg, iconColor, compact
}: {
  icon: any; label: string; children: React.ReactNode;
  iconBg?: string; iconColor?: string; compact?: boolean;
}) {
  return (
    <div className={cn(
      "flex items-start gap-3 bg-gray-50/60 border border-gray-100 rounded-2xl",
      compact ? "p-3" : "p-4"
    )}>
      <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", iconBg || "bg-gray-100")}>
        <Icon className={cn("h-4 w-4", iconColor || "text-gray-500")} />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-[10px] text-gray-400 font-medium mb-0.5">{label}</p>
        {children}
      </div>
    </div>
  );
}
