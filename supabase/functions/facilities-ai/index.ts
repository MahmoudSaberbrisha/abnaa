import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, context, type } = await req.json();

    const systemPrompts: Record<string, string> = {
      tickets: `أنت محلل متخصص في إدارة بلاغات المرافق والصيانة. قم بتحليل البلاغات المقدمة وقدم:
1. ملخص تنفيذي للحالة العامة
2. تحليل SLA (نسبة الالتزام، متوسط زمن الاستجابة والإغلاق)
3. أنماط الأعطال المتكررة (حسب التصنيف والمرفق)
4. مؤشرات التصعيد والبلاغات المعلقة
5. توصيات تحسينية مبنية على البيانات
قدم إجابتك بالعربية بشكل منظم.`,

      workorders: `أنت محلل متخصص في أوامر العمل والصيانة. قم بتحليل أوامر العمل وقدم:
1. ملخص تشغيلي (مفتوحة/قيد التنفيذ/مغلقة)
2. تحليل التكاليف (التقديرية مقابل الفعلية، انحرافات)
3. أداء الفنيين والمقاولين (زمن الاستجابة، جودة التنفيذ)
4. الأعطال المتكررة وتحليل الأسباب الجذرية
5. توصيات لتحسين الكفاءة التشغيلية
قدم إجابتك بالعربية.`,

      maintenance: `أنت خبير في الصيانة الوقائية والتنبؤية. حلل خطط الصيانة وقدم:
1. نسبة الامتثال لجداول الصيانة الوقائية
2. الأصول عالية الخطورة التي تحتاج اهتماماً فورياً
3. تحليل التكلفة-الفائدة للصيانة الوقائية مقابل التصحيحية
4. جدول الصيانة المقترح للفترة القادمة
5. توصيات لتحسين برنامج الصيانة
قدم إجابتك بالعربية.`,

      safety: `أنت مستشار سلامة مهنية وأمن مرافق. حلل بيانات السلامة وقدم:
1. مستوى المخاطر العام للمرافق
2. تحليل الحوادث والإصابات (أنواع، أسباب، اتجاهات)
3. نتائج فحوصات السلامة والامتثال
4. فعالية تدريبات الإخلاء
5. توصيات لتعزيز منظومة السلامة
قدم إجابتك بالعربية.`,

      vendors: `أنت محلل أداء مقاولين ومزودي خدمات. حلل بيانات المقاولين وقدم:
1. تقييم أداء المقاولين (جودة، التزام، تكلفة)
2. مقارنة بين المقاولين حسب التصنيف
3. تحليل العقود (انتهاء، تجديد، قيمة)
4. مؤشرات SLA (استجابة، حل)
5. توصيات للتعاقد والتجديد
قدم إجابتك بالعربية.`,

      general: `أنت مستشار إدارة مرافق متكامل. حلل البيانات المقدمة وقدم تحليلاً شاملاً مع توصيات عملية. قدم إجابتك بالعربية بشكل منظم ومهني.`,
    };

    const systemPrompt = systemPrompts[type] || systemPrompts.general;

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const response = await fetch('https://api.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `${prompt}\n\nالبيانات:\n${JSON.stringify(context, null, 2)}` },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
