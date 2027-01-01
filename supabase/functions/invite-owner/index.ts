// Emails an owner a one-time link to choose a password: right after they
// register ({ email }), or again when the team asks ({ id }).
// Runs on Supabase because creating a login for someone needs the secret key.
// Deploy with verify_jwt off: people who register have no login yet.
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const WAIT_MINUTES = 5;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });

  const { id, email } = await request.json().catch(() => ({}));
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  let query = admin
    .from("site_requests")
    .update({ login_sent_at: new Date().toISOString() });
  if (id) {
    const caller = createClient(url, request.headers.get("apikey") || "missing", {
      global: { headers: { Authorization: request.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    });
    const { data: allowed } = await caller.rpc("is_platform_admin");
    if (allowed !== true) return reply({ error: "Only the FrevoPharma team can do this." }, 403);
    query = query.eq("id", String(id));
  } else {
    // Anyone can call this, so only for a registration whose owner hasn't logged
    // in, and not again straight away.
    const before = new Date(Date.now() - WAIT_MINUTES * 60_000).toISOString();
    query = query
      .eq("email", String(email).trim().toLowerCase())
      .eq("status", "registered")
      .is("pharmacy_id", null)
      .or(`login_sent_at.is.null,login_sent_at.lt.${before}`);
  }
  const { data: site } = await query.select("id, email, slug").maybeSingle();
  if (!site) return reply({ error: "No login to send for this request." }, 404);

  // The email shows this address. Supabase ignores it unless it is on our site.
  const redirectTo = `${request.headers.get("origin") ?? ""}/${site.slug}`;
  let { error } = await admin.auth.admin.inviteUserByEmail(site.email, { redirectTo });
  // They already have a login, so send a link to choose a new password.
  if (error?.code === "email_exists") {
    ({ error } = await admin.auth.resetPasswordForEmail(site.email, { redirectTo }));
  }
  if (error) {
    console.error(error.code, error.message);
    // Nothing was sent, so they can try again at once.
    await admin.from("site_requests").update({ login_sent_at: null }).eq("id", site.id);
    return reply({ error: "The email could not be sent." }, 502);
  }
  return reply({ sent: true });
});
