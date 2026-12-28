// DOULEIES CY — candidate profile inbox (Supabase Edge Function)
// Verifies reference + email together (reference alone is never enough),
// then returns the candidate's stage, message timeline and submitted summary.
// Deploy:  supabase functions deploy candidate-profile --no-verify-jwt
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Then set CONFIG.candidateProfileEndpoint in index.html to:
//   https://<project-ref>.supabase.co/functions/v1/candidate-profile
// Add rate limiting (e.g. Cloudflare / Supabase gateway) before public launch.

import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

const stageRef = (id: string) =>
  "DCY-" + String(id || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();

const STATUS: Record<string, string> = {
  new: "new", reviewing: "reviewing", shortlisted: "shortlisted",
  interview: "interview", placed: "placed", not_a_fit: "notfit",
};

function parseTimeline(raw: string | null) {
  const x = String(raw || "").trim();
  if (!x) return [];
  if (x.startsWith("[")) {
    try {
      const a = JSON.parse(x);
      if (Array.isArray(a)) return a.filter((e) => e && typeof e.text === "string");
    } catch { /* fall through */ }
  }
  return [{ stage: "", at: "", text: x, lang: "" }];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: { reference?: string; email?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const reference = String(body.reference || "").trim().toUpperCase();
  const email = String(body.email || "").trim().toLowerCase();
  if (!reference || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "bad_request" }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Match by email first, then verify the reference against that candidate only.
  const { data: rows, error } = await db.from("candidates").select("*").ilike("email", email).limit(10);
  if (error) return json({ error: "server" }, 500);
  const cand = (rows || []).find((c: Record<string, unknown>) =>
    [c.ref, c.reference, stageRef(String(c.id))]
      .filter(Boolean).map((v) => String(v).toUpperCase()).includes(reference));
  if (!cand) return json({ error: "not_found" }, 404); // same answer for wrong ref or wrong email

  const { data: adm } = await db.from("candidate_admin")
    .select("status,message_to_candidate").eq("candidate_id", cand.id).maybeSingle();

  return json({
    name: cand.name,
    reference,
    stage: STATUS[String(adm?.status || "new")] || "new",
    messages: parseTimeline(adm?.message_to_candidate ?? null),
    summary: {
      profession: cand.profession || "",
      sectors: cand.sectors || [],
      country: cand.country_now || "",
      district: cand.preferred_district || "",
      languages: cand.languages || "",
      experience: cand.experience || "",
      availableFrom: cand.available_from || "",
      createdAt: String(cand.created_at || "").slice(0, 10),
    },
  });
});
