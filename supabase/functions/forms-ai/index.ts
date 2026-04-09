import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const availableIcons = [
  "ClipboardCheck", "Sparkles", "Wrench", "AlertTriangle", "FileCheck", "Shield",
  "Key", "RotateCcw", "Bell", "CheckCircle2", "FireExtinguisher", "Users", "MessageSquareWarning",
  "FileText", "Settings2", "Building2", "Thermometer", "Droplets", "Zap", "Truck", "Phone",
  "Briefcase", "Heart", "Star", "Eye", "MapPin", "Clock", "Calendar", "Archive", "BookOpen",
  "Clipboard", "FolderOpen", "Package", "ShieldCheck", "Hash"
];

const availableColors = [
  { label: "أزرق", value: "text-primary", bg: "bg-primary/10" },
  { label: "أخضر", value: "text-success", bg: "bg-success/10" },
  { label: "أصفر", value: "text-warning", bg: "bg-warning/10" },
  { label: "أحمر", value: "text-destructive", bg: "bg-destructive/10" },
  { label: "رمادي", value: "text-muted-foreground", bg: "bg-muted" },
  { label: "سماوي", value: "text-info", bg: "bg-info/10" },
];

const colorMap: Record<string, { value: string; bg: string }> = {};
availableColors.forEach(c => { colorMap[c.label] = { value: c.value, bg: c.bg }; });

function mapStructured(parsed: any) {
  const color = colorMap[parsed.colorLabel] || availableColors[0];
  return {
    title: parsed.title || "",
    code: parsed.code || "-",
    description: parsed.description || "",
    category: parsed.category || "تشغيل",
    iconName: availableIcons.includes(parsed.iconName) ? parsed.iconName : "FileText",
    color: color.value,
    bg: color.bg,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { prompt, type, existingForms } = body;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt: string;

    if (type === "analyze") {
      const formsList = (existingForms || []).map((f: any) => `- [${f.code}] ${f.title} (${f.category}): ${f.description}`).join("\n");

      systemPrompt = `أنت خبير في إدارة المرافق والتشغيل ومعايير ISO 41001 وأفضل الممارسات العالمية في إدارة المباني.

سيتم تزويدك بقائمة النماذج الإدارية الموجودة حالياً في منظومة إدارة المرافق. مهمتك:

1. **تحليل التغطية**: قيّم مدى شمولية النماذج الحالية مقارنة بأفضل الممارسات العالمية ومعايير ISO 41001
2. **تحديد الفجوات**: حدد المجالات أو العمليات غير المغطاة بنماذج
3. **اقتراح نماذج مفقودة**: اقترح 3-6 نماذج مفقودة مع تفاصيلها الكاملة
4. **تقييم الجودة**: قيّم جودة الترميز والتصنيف الحالي واقترح تحسينات

قدّم النتائج بشكل منظم مع عناوين واضحة.

في نهاية الرد، أضف JSON بالنماذج المقترحة فقط:
---JSON---
{"suggestions":[{"title":"...","code":"...","description":"...","category":"...","iconName":"...","colorLabel":"..."}]}
---END---

الأيقونات المتاحة: ${availableIcons.join(", ")}
الألوان المتاحة: ${availableColors.map(c => c.label).join(", ")}

النماذج الحالية:
${formsList}`;
    } else {
      systemPrompt = `أنت مساعد متخصص في تصميم نماذج إدارة تشغيل المباني والمرافق. عند طلب إنشاء نموذج جديد، اقترح التالي:
1. اسم النموذج (عربي واضح ومختصر)
2. رمز النموذج (مثل F-16, C-01, D5)
3. وصف مختصر
4. التصنيف المناسب (مثل: صيانة، تفتيش وسلامة، نظافة وضيافة، مقاولين، مفاتيح وبطاقات، تشغيل، أو تصنيف جديد)
5. الأيقونة المناسبة من: ${availableIcons.join(", ")}
6. اللون المناسب من: ${availableColors.map(c => c.label).join(", ")}

أجب باللغة العربية بشكل موجز ثم أضف JSON:
---JSON---
{"title":"...","code":"...","description":"...","category":"...","iconName":"...","colorLabel":"..."}
---END---`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt || "حلل النماذج الحالية واقترح النماذج المفقودة" },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تجاوز حد الطلبات، حاول لاحقاً" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    let structured: any = null;
    const jsonMatch = text.match(/---JSON---([\s\S]*?)---END---/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1].trim());
        if (type === "analyze" && parsed.suggestions) {
          structured = {
            suggestions: parsed.suggestions.map((s: any) => mapStructured(s)),
          };
        } else {
          structured = mapStructured(parsed);
        }
      } catch {}
    }

    const cleanText = text.replace(/---JSON---[\s\S]*?---END---/, "").trim();

    return new Response(JSON.stringify({ result: cleanText, structured }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("forms-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
