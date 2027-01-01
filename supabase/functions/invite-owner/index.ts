// Emails the owner of an approved site a one-time link to choose a password.
// Runs on Supabase because creating a login for someone needs the secret key.
// Deploy with verify_jwt off: is_platform_admin() below checks the caller.
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });

  const authorization = request.headers.get("Authorization") ?? "";
  const apikey = request.headers.get("apikey") ?? "";
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, apikey || "missing", {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data: allowed } = await caller.rpc("is_platform_admin");
  if (allowed !== true) return reply({ error: "Only the FrevoPharma team can do this." }, 403);

  const { id } = await request.json().catch(() => ({}));
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: site } = await admin
    .from("site_requests")
    .select("email, slug")
    .eq("id", String(id))
    .eq("status", "approved")
    .maybeSingle();
  if (!site) return reply({ error: "This site is not approved." }, 404);

  let { error } = await admin.auth.admin.inviteUserByEmail(site.email, {
    data: { slug: site.slug },
  });
  // They already have a login, so send a link to choose a new password.
  if (error?.code === "email_exists") {
    ({ error } = await admin.auth.resetPasswordForEmail(site.email));
  }
  if (error) {
    console.error(error.code, error.message);
    return reply({ error: "The email could not be sent." }, 502);
  }
  return reply({ sent: true });
});
