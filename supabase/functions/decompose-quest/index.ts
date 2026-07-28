// Supabase Edge Function: decompose-quest
// Takes a task title/notes and returns 3-6 tiny, concrete first-steps using Gemini.
// Deploy: supabase functions deploy decompose-quest
// Secret:  supabase secrets set GEMINI_API_KEY=your-key-here  (free tier: https://aistudio.google.com/apikey)

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { title, notes } = await req.json();
    if (!title || typeof title !== "string") {
      return new Response(JSON.stringify({ error: "title is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY not configured on the server" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You help someone with executive-function struggles (e.g. ADHD) start a task they're stuck on.
Task: "${title}"
${notes ? `Extra context: "${notes}"` : ""}

Break this into 3 to 6 tiny, concrete first-steps. Rules:
- Each step must be something they could literally start doing in under 2 minutes.
- Use plain, physical, unambiguous verbs ("Open the file", "Write one sentence"), never vague ones ("plan", "think about", "work on").
- Order steps so the very first one has almost zero activation energy.
- No pep talk, no explanations, just the steps.

Respond with ONLY a JSON array of strings, nothing else. Example: ["Open the doc", "Write the title", "List 3 bullet points"]`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.6, responseMimeType: "application/json" },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(JSON.stringify({ error: "AI provider error", detail: errText }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await geminiRes.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
    let steps: string[] = [];
    try {
      steps = JSON.parse(text);
    } catch {
      steps = text.split("\n").map((s: string) => s.replace(/^[-*\d.\s]+/, "").trim()).filter(Boolean);
    }

    return new Response(JSON.stringify({ steps: steps.slice(0, 6) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
