// DOULEIES CY — company profile inbox (Supabase Edge Function)
// Verifies company reference + email together (reference alone is never
// enough), then returns the request stage, message timeline and summary.
// Deploy:  supabase functions deploy company-profile --no-verify-jwt
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Then set CONFIG.companyProfileEndpoint in index.html to:
//   https://<project-ref>.supabase.co/functions/v1/company-profile
// Add rate limiting (e.g. Cloudflare / Supabase gateway) before public launch.
// Returns ONLY whitelisted company/request fields plus the company's own
// payment schedule (amounts/due triggers/paid dates) — never candidate
// personal data or internal notes. Milestone state is read from the
// structured [[DCY-MILESTONES:{...}]] marker in request_billing.private_note;
// the note text itself is never returned.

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
  new: "new", in_progress: "progress", candidates_sent: "sent",
  filled: "filled", closed: "closed",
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

  const matchesRef = (r: Record<string, unknown>) =>
    [r.ref, r.reference, stageRef(String(r.id))]
      .filter(Boolean).map((v) => String(v).toUpperCase()).includes(reference);

  // Match by the request contact email first, then verify the reference
  // against those requests only.
  let request: Record<string, unknown> | undefined;
  let companyName = "";
  const { data: rows, error } = await db.from("requests").select("*")
    .ilike("contact_email", email).limit(20);
  if (error) return json({ error: "server" }, 500);
  request = (rows || []).find(matchesRef);

  // Fallback: the email the company registered with (companies.email).
  if (!request) {
    const { data: cos, error: coErr } = await db.from("companies")
      .select("id,name,email").ilike("email", email).limit(10);
    if (coErr) return json({ error: "server" }, 500);
    for (const co of cos || []) {
      const { data: reqs } = await db.from("requests").select("*")
        .eq("company_id", co.id).limit(50);
      request = (reqs || []).find(matchesRef);
      if (request) { companyName = String(co.name || ""); break; }
    }
  }
  if (!request) return json({ error: "not_found" }, 404); // same answer for wrong ref or wrong email

  const { data: adm } = await db.from("request_admin")
    .select("status,reply_to_company,candidates_presented")
    .eq("request_id", request.id).maybeSingle();

  // Payment schedule (approved pricing: 50% on candidate approval, 50% on
  // arrival in Cyprus / first month salary). Whitelisted fields only.
  let payment = null;
  const { data: bill } = await db.from("request_billing")
    .select("fee_model,fee_value,hires,private_note")
    .eq("request_id", request.id).maybeSingle();
  if (bill) {
    const m = String(bill.private_note || "").match(/\[\[DCY-MILESTONES:(\{.*?\})\]\]/s);
    if (m) {
      try {
        const ms = JSON.parse(m[1]);
        const hires = Number(bill.hires) || 1;
        const total = bill.fee_model === "fixed"
          ? Math.round((Number(bill.fee_value) || 0) * hires) : 0;
        if (total > 0) {
          const m1 = Math.round(total / 2);
          payment = { total, m1, m2: total - m1,
            m1Due: ms.m1Due || "", m1Paid: ms.m1Paid || "",
            m2Due: ms.m2Due || "", m2Paid: ms.m2Paid || "" };
        }
      } catch { payment = null; }
    }
  }

  return json({
    company: String(request.company_name || companyName || ""),
    reference,
    stage: STATUS[String(adm?.status || "new")] || "new",
    messages: parseTimeline(adm?.reply_to_company ?? null),
    payment,
    summary: {
      title: request.title || "",
      openings: request.openings ?? "",
      sector: request.sector || "",
      district: request.district || "",
      startDate: request.start_date || "",
      candidatesPresented: adm?.candidates_presented ?? "",
      createdAt: String(request.created_at || "").slice(0, 10),
    },
  });
});
