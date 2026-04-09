import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { type, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "suggest_agenda") {
      systemPrompt = `أنت مساعد ذكي متخصص في إدارة الاجتماعات المؤسسية وفق أفضل الممارسات العالمية (ISO 30401, Robert's Rules of Order). 
مهمتك اقتراح جدول أعمال احترافي ومنظم للاجتماع بناءً على المعلومات المقدمة.
أجب بالعربية فقط. قدم جدول أعمال مرقم ومنظم مع تقدير زمني لكل بند.`;
      userPrompt = `اقترح جدول أعمال احترافي لاجتماع:
- الوحدة: ${context.unit || "غير محدد"}
- نوع الاجتماع: ${context.meetingType || "غير محدد"}
- الموضوع: ${context.subject || "غير محدد"}`;
    } else if (type === "suggest_decisions") {
      systemPrompt = `أنت مساعد ذكي متخصص في صياغة القرارات والتوصيات المؤسسية وفق أفضل الممارسات العالمية.
مهمتك اقتراح قرارات وتوصيات ذكية وقابلة للتنفيذ والقياس (SMART) بناءً على جدول الأعمال والموضوعات المطروحة.
أجب بالعربية فقط.`;
      userPrompt = `اقترح قرارات وتوصيات احترافية لاجتماع:
- الموضوع: ${context.subject || "غير محدد"}
- جدول الأعمال: ${context.agenda || "غير محدد"}
- الوحدة: ${context.unit || "غير محدد"}`;
    } else if (type === "improve_notes") {
      systemPrompt = `أنت مساعد ذكي متخصص في تحسين وصياغة محاضر الاجتماعات بأسلوب رسمي ومهني وفق أفضل الممارسات العالمية.
حسّن النص المقدم مع الحفاظ على المعنى الأصلي وإضافة لمسة احترافية.
أجب بالعربية فقط.`;
      userPrompt = `حسّن النص التالي لمحضر الاجتماع:
${context.text || ""}`;
    } else if (type === "summary") {
      systemPrompt = `أنت مساعد ذكي متخصص في تلخيص محاضر الاجتماعات. قدم ملخصاً تنفيذياً موجزاً يشمل أهم القرارات والمهام والمواعيد.
أجب بالعربية فقط.`;
      userPrompt = `لخّص محضر الاجتماع التالي:
- الموضوع: ${context.subject || ""}
- القرارات: ${JSON.stringify(context.decisions || [])}
- جدول الأعمال: ${context.agenda || ""}`;
    } else if (type === "suggest_agenda_item") {
      systemPrompt = `أنت مساعد ذكي متخصص في إدارة الاجتماعات. اقترح بند جدول أعمال واحد مفصل يشمل: عنوان البند، نقاط المناقشة، والتوصية المتوقعة. أجب بالعربية فقط.`;
      userPrompt = `اقترح بند جدول أعمال جديد لاجتماع:
- الوحدة: ${context.unit || "غير محدد"}
- الموضوع: ${context.subject || "غير محدد"}
- نوع الاجتماع: ${context.meetingType || "غير محدد"}
- البنود الحالية: ${JSON.stringify((context.agendaItems || []).map((i: any) => i.title))}`;
    } else if (type === "field_suggestion") {
      const field = context.targetField || "";
      if (field === "opening_notes") {
        systemPrompt = `أنت مساعد ذكي متخصص في كتابة افتتاحيات محاضر الاجتماعات المؤسسية بأسلوب رسمي. أجب بالعربية فقط. قدم نص افتتاحي مناسب.`;
        userPrompt = `اكتب نص افتتاحي لمحضر اجتماع:
- الموضوع: ${context.subject || "غير محدد"}
- الوحدة: ${context.unit || "غير محدد"}`;
      } else if (field === "closing_notes") {
        systemPrompt = `أنت مساعد ذكي متخصص في كتابة خواتيم محاضر الاجتماعات المؤسسية بأسلوب رسمي. أجب بالعربية فقط.`;
        userPrompt = `اكتب نص ختامي لمحضر اجتماع:
- الموضوع: ${context.subject || "غير محدد"}
- القرارات: ${JSON.stringify(context.decisions || [])}`;
      } else if (field.startsWith("agenda_item_")) {
        systemPrompt = `أنت مساعد ذكي متخصص في إدارة الاجتماعات. اقترح محتوى لبند جدول أعمال يشمل نقاط مناقشة وتوصية. أجب بالعربية فقط بشكل موجز.`;
        userPrompt = `اقترح نقاط مناقشة وتوصية لبند في اجتماع حول: ${context.subject || "غير محدد"}`;
      } else {
        systemPrompt = `أنت مساعد ذكي. أجب بالعربية.`;
        userPrompt = `اقتراح لحقل ${field}`;
      }
    } else {
      systemPrompt = `أنت مساعد ذكي متخصص في إدارة الاجتماعات المؤسسية. أجب بالعربية بأسلوب مهني واحترافي.`;
      userPrompt = context.message || "كيف يمكنني تحسين اجتماعاتي؟";
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، حاول لاحقاً" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى شحن رصيد الذكاء الاصطناعي" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "خطأ في خدمة الذكاء الاصطناعي" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("meetings-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
