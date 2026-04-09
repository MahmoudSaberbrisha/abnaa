import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { type, context, prompt } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const aiCall = async (systemPrompt: string, userPrompt: string, tools?: any[], toolChoice?: any) => {
      const body: any = {
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      };
      if (tools) { body.tools = tools; body.tool_choice = toolChoice; }

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، حاول لاحقاً" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI error: ${response.status}`);
      }
      return response.json();
    };

    // === Fill Project Form ===
    if (type === "fill_project") {
      const category = context?.category || "تطوير أنظمة";
      const sys = `أنت مساعد ذكي لإدارة المشاريع التقنية في مؤسسة تعليمية سعودية (جمعية أبناء). قم بتوليد بيانات مشروع تقني واقعي واحترافي من فئة "${category}".`;
      const result = await aiCall(sys, `أنشئ بيانات مشروع تقني جديد من فئة: ${category}`, [{
        type: "function",
        function: {
          name: "fill_project",
          description: "ملء بيانات مشروع تقني جديد",
          parameters: {
            type: "object",
            properties: {
              name: { type: "string", description: "اسم المشروع" },
              description: { type: "string", description: "وصف تفصيلي للمشروع" },
              category: { type: "string", enum: ["تطوير أنظمة", "بنية تحتية", "أمن معلومات", "أتمتة عمليات", "تحول رقمي"] },
              priority: { type: "string", enum: ["حرجة", "عالية", "متوسطة", "منخفضة"] },
              team: { type: "string", description: "اسم الفريق المسؤول" },
              project_manager: { type: "string", description: "اسم مدير المشروع" },
              budget: { type: "string", description: "الميزانية التقديرية (رقم)" },
              objectives: { type: "string", description: "أهداف المشروع" },
              scope: { type: "string", description: "نطاق العمل" },
              strategic_goal: { type: "string", description: "الهدف الاستراتيجي المرتبط" },
              deliverables: { type: "string", description: "المخرجات المتوقعة" },
              risks: { type: "string", description: "المخاطر المحتملة" },
              kpis: { type: "string", description: "مؤشرات الأداء" },
              notes: { type: "string", description: "ملاحظات" },
            },
            required: ["name", "description", "category", "priority", "team", "project_manager", "budget", "objectives", "scope"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_project" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Fill Dev Request Form ===
    if (type === "fill_dev_request") {
      const sys = `أنت مساعد ذكي لإدارة طلبات التطوير في مؤسسة تعليمية سعودية. قم بتوليد بيانات طلب تطوير تقني واقعي واحترافي.`;
      const result = await aiCall(sys, "أنشئ بيانات طلب تطوير تقني جديد", [{
        type: "function",
        function: {
          name: "fill_dev_request",
          description: "ملء بيانات طلب تطوير جديد",
          parameters: {
            type: "object",
            properties: {
              title: { type: "string", description: "عنوان الطلب" },
              description: { type: "string", description: "وصف تفصيلي" },
              requester: { type: "string", description: "اسم مقدم الطلب" },
              department: { type: "string", enum: ["تقنية المعلومات", "المالية", "الموارد البشرية", "الإدارة العامة", "التشغيل", "الشؤون الإدارية"] },
              priority: { type: "string", enum: ["حرجة", "عالية", "متوسطة", "منخفضة"] },
              request_type: { type: "string", enum: ["تطوير جديد", "تعديل نظام", "إصلاح خلل", "تحسين أداء", "تكامل أنظمة"] },
              system_name: { type: "string", description: "اسم النظام المعني" },
              business_justification: { type: "string", description: "المبرر التجاري" },
              expected_benefits: { type: "string", description: "الفوائد المتوقعة" },
              technical_requirements: { type: "string", description: "المتطلبات الفنية" },
              estimated_hours: { type: "string", description: "الساعات المقدرة (رقم)" },
              notes: { type: "string", description: "ملاحظات" },
            },
            required: ["title", "description", "requester", "department", "priority", "request_type"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_dev_request" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Fill Handover Form ===
    if (type === "fill_handover") {
      const handoverType = context?.handover_type || "استلام";
      const sys = `أنت مساعد ذكي لإدارة محاضر التسليم والاستلام للمشاريع التقنية في مؤسسة تعليمية سعودية (جمعية أبناء). قم بتوليد بيانات محضر ${handoverType} واقعي واحترافي مع 2-3 بنود عمليات.`;
      const result = await aiCall(sys, `أنشئ بيانات محضر ${handoverType} لمشروع تقني`, [{
        type: "function",
        function: {
          name: "fill_handover",
          description: "ملء بيانات محضر تسليم/استلام",
          parameters: {
            type: "object",
            properties: {
              authority_name: { type: "string", description: "اسم صاحب الصلاحية" },
              authority_title: { type: "string", description: "المسمى الوظيفي لصاحب الصلاحية" },
              department: { type: "string", description: "اسم الإدارة" },
              execution_duration: { type: "string", description: "مدة التنفيذ" },
              tech_officer: { type: "string", description: "اسم مسؤول التقنية" },
              it_manager: { type: "string", description: "اسم مدير نظم المعلومات" },
              notes: { type: "string", description: "ملاحظات عامة" },
              items: {
                type: "array",
                description: "بنود العمليات",
                items: {
                  type: "object",
                  properties: {
                    page_main: { type: "string", description: "اسم الصفحة/الوحدة الرئيسية" },
                    page_sub: { type: "string", description: "اسم الصفحة/الميزة الفرعية" },
                    operation_type: { type: "string", enum: ["جديد", "تعديل", "تحسين"] },
                    actions: { type: "string", description: "الإجراءات المطلوبة" },
                    clarifications: { type: "string", description: "إيضاحات إضافية" },
                  },
                  required: ["page_main", "page_sub", "operation_type", "clarifications"],
                },
              },
            },
            required: ["authority_name", "authority_title", "department", "tech_officer", "it_manager", "items"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_handover" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Analyze Handovers ===
    if (type === "analyze_handovers") {
      const sys = `أنت محلل متخصص في إدارة محاضر تسليم واستلام المشاريع التقنية. قم بتحليل البيانات التالية وتقديم رؤى شاملة بتنسيق Markdown احترافي باللغة العربية.
اشمل في تحليلك:
## ملخص تنفيذي
- عدد المحاضر الكلي وتوزيعها حسب النوع والحالة
## تحليل سير العمل
- توزيع المحاضر على مراحل سير العمل
- معدل إنجاز المراحل والاختناقات
## تحليل التقييمات
- متوسط التقييمات ومقارنة أداء الفرق
## مؤشرات الأداء الرئيسية (KPIs)
| المؤشر | القيمة | الحالة |
## توصيات التحسين
- توصيات عملية لتحسين عمليات التسليم والاستلام
## المخاطر والتحذيرات
استخدم جداول وقوائم ورموز تعبيرية مناسبة.`;
      const result = await aiCall(sys, prompt || `حلل بيانات محاضر التسليم والاستلام التالية: ${JSON.stringify(context)}`);
      if (result instanceof Response) return result;
      const content = result.choices?.[0]?.message?.content || "لم يتم الحصول على نتائج";
      return new Response(JSON.stringify({ result: content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Suggest ===
    if (type === "suggest") {
      const sys = `أنت مستشار مشاريع تقنية خبير في مؤسسة تعليمية سعودية. بناءً على بيانات المشروع، قدم 3-5 اقتراحات عملية ومحددة لتحسين المشروع.`;
      const result = await aiCall(sys, `قدم اقتراحات لتحسين المشروع التالي: ${JSON.stringify(context)}`, [{
        type: "function",
        function: {
          name: "suggest_improvements",
          description: "تقديم اقتراحات تحسين للمشروع",
          parameters: {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string", description: "عنوان الاقتراح" },
                    description: { type: "string", description: "وصف تفصيلي للاقتراح" },
                    priority: { type: "string", enum: ["عالية", "متوسطة", "منخفضة"] },
                    category: { type: "string", enum: ["تقني", "إداري", "مالي", "جودة", "مخاطر"] },
                    impact: { type: "string", description: "الأثر المتوقع من تطبيق الاقتراح" },
                  },
                  required: ["title", "description", "priority", "category", "impact"],
                },
              },
            },
            required: ["suggestions"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "suggest_improvements" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const suggestions = toolCall ? JSON.parse(toolCall.function.arguments).suggestions : [];
      return new Response(JSON.stringify({ suggestions }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Fill Consultation Form ===
    if (type === "fill_consultation") {
      const sys = `أنت مساعد ذكي لإدارة استشارات الشركات التقنية في مؤسسة تعليمية سعودية (جمعية أبناء). قم بتوليد بيانات استشارة شركة تقنية واقعية واحترافية.`;
      const result = await aiCall(sys, "أنشئ بيانات استشارة شركة تقنية جديدة", [{
        type: "function",
        function: {
          name: "fill_consultation",
          description: "ملء بيانات استشارة شركة تقنية",
          parameters: {
            type: "object",
            properties: {
              company_name: { type: "string", description: "اسم الشركة التقنية" },
              contact_person: { type: "string", description: "شخص التواصل" },
              specialization: { type: "string", description: "مجال التخصص (مثل: حلول سحابية، أمن سيبراني، تطوير برمجيات)" },
              phone: { type: "string", description: "رقم الهاتف" },
              email: { type: "string", description: "البريد الإلكتروني" },
              consultation_summary: { type: "string", description: "ملخص تفصيلي للاستشارة" },
              recommendations: { type: "string", description: "التوصيات والحلول المقترحة" },
              estimated_cost: { type: "string", description: "التكلفة التقديرية (رقم)" },
              rating: { type: "string", enum: ["ممتاز", "جيد جداً", "جيد", "مقبول", "ضعيف"] },
              notes: { type: "string", description: "ملاحظات إضافية" },
            },
            required: ["company_name", "contact_person", "specialization", "consultation_summary", "recommendations"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_consultation" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Fill Specs Form ===
    if (type === "fill_specs") {
      const sys = `أنت مساعد ذكي لإعداد المواصفات الفنية للمشاريع التقنية في مؤسسة تعليمية سعودية (جمعية أبناء). قم بتوليد بيانات مواصفات فنية واقعية واحترافية شاملة.`;
      const result = await aiCall(sys, "أنشئ بيانات مواصفات فنية لمشروع تقني جديد", [{
        type: "function",
        function: {
          name: "fill_specs",
          description: "ملء بيانات المواصفات الفنية",
          parameters: {
            type: "object",
            properties: {
              title: { type: "string", description: "عنوان وثيقة المواصفات" },
              description: { type: "string", description: "وصف موجز للمواصفات" },
              functional_requirements: { type: "string", description: "المتطلبات الوظيفية التفصيلية" },
              technical_requirements: { type: "string", description: "المتطلبات التقنية والمعمارية" },
              security_requirements: { type: "string", description: "متطلبات الأمان وحماية البيانات" },
              integration_requirements: { type: "string", description: "متطلبات التكامل مع الأنظمة الأخرى" },
              performance_criteria: { type: "string", description: "معايير قياس الأداء المتوقع" },
              prepared_by: { type: "string", description: "اسم المعد" },
              reviewed_by: { type: "string", description: "اسم المراجع" },
              notes: { type: "string", description: "ملاحظات إضافية" },
            },
            required: ["title", "description", "functional_requirements", "technical_requirements", "security_requirements"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_specs" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Fill Followup Form ===
    if (type === "fill_followup") {
      const projectNames = (context?.projects || []).map((p: any) => p.name).join("، ");
      const sys = `أنت مساعد ذكي لمتابعة تنفيذ المشاريع التقنية في مؤسسة تعليمية سعودية (جمعية أبناء). قم بتوليد بيانات سجل متابعة واقعي واحترافي. المشاريع المتاحة: ${projectNames}`;
      const result = await aiCall(sys, "أنشئ بيانات سجل متابعة تنفيذ لمشروع تقني", [{
        type: "function",
        function: {
          name: "fill_followup",
          description: "ملء بيانات سجل متابعة تنفيذ",
          parameters: {
            type: "object",
            properties: {
              milestone: { type: "string", description: "المرحلة الحالية مثل: مرحلة التصميم، مرحلة التطوير، مرحلة الاختبار" },
              completion_percent: { type: "string", description: "نسبة الإنجاز (رقم من 0 إلى 100)" },
              status: { type: "string", enum: ["جارٍ", "متأخر", "مكتمل", "معلق"] },
              issues: { type: "string", description: "المشكلات والعقبات الواقعية" },
              actions_taken: { type: "string", description: "الإجراءات المتخذة لحل المشكلات" },
              next_steps: { type: "string", description: "الخطوات القادمة المطلوبة" },
              responsible: { type: "string", description: "اسم المسؤول عن المتابعة" },
              notes: { type: "string", description: "ملاحظات إضافية" },
            },
            required: ["milestone", "completion_percent", "status", "issues", "actions_taken", "next_steps", "responsible"],
            additionalProperties: false,
          },
        },
      }], { type: "function", function: { name: "fill_followup" } });

      if (result instanceof Response) return result;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      const fields = toolCall ? JSON.parse(toolCall.function.arguments) : null;
      return new Response(JSON.stringify({ fields }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Analyze Followups ===
    if (type === "analyze_followups") {
      const sys = `أنت محلل متخصص في متابعة تنفيذ المشاريع التقنية. قم بتحليل سجلات المتابعة وتقديم رؤى شاملة بتنسيق Markdown احترافي باللغة العربية.
اشمل في تحليلك:
## ملخص تنفيذي
- إجمالي سجلات المتابعة وتوزيعها حسب الحالة
## تحليل التقدم
- متوسط نسب الإنجاز ومعدلات التأخر
- المشاريع الأكثر تقدماً والأكثر تأخراً
## تحليل المشكلات والعقبات
- أبرز المشكلات المتكررة وأنماطها
## مؤشرات الأداء الرئيسية (KPIs)
| المؤشر | القيمة | الحالة |
## توصيات التحسين
- توصيات عملية لتسريع التنفيذ وحل المشكلات
## تحذيرات ومخاطر
استخدم جداول وقوائم ورموز تعبيرية مناسبة.`;
      const result = await aiCall(sys, prompt || `حلل سجلات متابعة التنفيذ التالية: ${JSON.stringify(context)}`);
      if (result instanceof Response) return result;
      const content = result.choices?.[0]?.message?.content || "لم يتم الحصول على نتائج";
      return new Response(JSON.stringify({ result: content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Analyze Dev Requests ===
    if (type === "analyze_dev_requests") {
      const sys = `أنت محلل متخصص في إدارة طلبات التطوير التقنية. قم بتحليل البيانات التالية وتقديم رؤى شاملة بتنسيق Markdown احترافي باللغة العربية.
اشمل في تحليلك:
## ملخص تنفيذي
- إجمالي الطلبات وتوزيعها حسب الحالة والأولوية والنوع
## تحليل الأنظمة
- الأنظمة الأكثر طلباً للتطوير وأنماط الطلبات
## تحليل الإدارات
- توزيع الطلبات على الإدارات ومعدل الاستجابة
## تحليل الجهد والموارد
- إجمالي الساعات المقدرة ومتوسطها لكل نوع
## مؤشرات الأداء الرئيسية (KPIs)
| المؤشر | القيمة | الحالة |
## توصيات التحسين
- توصيات عملية لتحسين عمليات التطوير وتقليل التأخر
## المخاطر والتحذيرات
استخدم جداول وقوائم ورموز تعبيرية مناسبة.`;
      const result = await aiCall(sys, prompt || `حلل طلبات التطوير التالية: ${JSON.stringify(context)}`);
      if (result instanceof Response) return result;
      const content = result.choices?.[0]?.message?.content || "لم يتم الحصول على نتائج";
      return new Response(JSON.stringify({ result: content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === Analysis ===
    if (type === "analyze") {
      const sys = `أنت محلل مشاريع تقنية خبير. قم بتحليل البيانات التالية وتقديم رؤى استراتيجية شاملة بتنسيق Markdown احترافي باللغة العربية.
اشمل في تحليلك:
## ملخص تنفيذي
## تحليل الحالة الراهنة
## مؤشرات الأداء والمخاطر
## توصيات استراتيجية
## خطة العمل المقترحة
استخدم جداول وقوائم ورموز تعبيرية مناسبة.`;
      const result = await aiCall(sys, prompt || `حلل بيانات المشاريع التقنية التالية: ${JSON.stringify(context)}`);
      if (result instanceof Response) return result;
      const content = result.choices?.[0]?.message?.content || "لم يتم الحصول على نتائج";
      return new Response(JSON.stringify({ result: content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "نوع الطلب غير مدعوم" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("it-projects-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "خطأ غير معروف" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
