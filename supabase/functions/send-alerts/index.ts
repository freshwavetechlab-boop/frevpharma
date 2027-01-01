// Emails every alert that is due: the team when a payment arrives, the owner
// when their website goes live. The database marks what is due, so callers send
// nothing and can choose nothing.
// Deploy with verify_jwt off: calling it only sends what was due anyway.
// Needs the secrets SMTP_USER (a Hostinger mailbox, or a Gmail address) and
// SMTP_PASS (its password, or a Google app password).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

// Set the SITE_URL secret when the site moves to its own domain.
const SITE = Deno.env.get("SITE_URL") ?? "https://frevopharma.vercel.app";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });

  const user = Deno.env.get("SMTP_USER");
  const pass = Deno.env.get("SMTP_PASS");
  // Checked first, so alerts stay due until the secrets are set.
  if (!user || !pass) return reply({ error: "Email is not set up." }, 503);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
  const { data: team } = await admin.from("platform_admin_emails").select("email");
  // Clearing the mark first means two calls at once can't both send it.
  const { data: due, error } = await admin
    .from("site_requests")
    .update({ alert_due: false })
    .eq("alert_due", true)
    .select("id, status, slug, pharmacy_name, owner_name, phone, email, payment_ref, payment_amount");
  if (error) {
    console.error(error.message);
    return reply({ error: "Could not read the alerts." }, 500);
  }

  // Supabase blocks ports 25 and 587.
  const mail = nodemailer.createTransport({
    host: user.endsWith("@gmail.com") ? "smtp.gmail.com" : "smtp.hostinger.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  let sent = 0;
  for (const site of due) {
    const message = site.status === "approved"
      ? {
        to: site.email,
        subject: "Your pharmacy website is live",
        text: `Hello ${site.owner_name},

We confirmed your payment. ${site.pharmacy_name} is now live:
${SITE}/${site.slug}

Print the QR poster for your counter and update your medicine stock every week:
${SITE}/${site.slug}/admin

FrevPharma, by Frevo Technologies LLP`,
      }
      : {
        to: (team ?? []).map((member) => member.email),
        subject: `Payment to check: ${site.pharmacy_name}`,
        text: `${site.pharmacy_name} (/${site.slug}) sent a payment.

Owner: ${site.owner_name}
Phone: ${site.phone}
Email: ${site.email}
Amount: ${site.payment_amount ? `Rs ${site.payment_amount}` : "Not given"}
UPI transaction ID: ${site.payment_ref || "Not given"}

See the screenshot and approve it:
${SITE}/team`,
      };
    try {
      await mail.sendMail({ from: { name: "FrevPharmacy", address: user }, ...message });
      sent += 1;
    } catch (sendError) {
      console.error(site.id, sendError instanceof Error ? sendError.message : sendError);
      // Still due, unless the status has moved on since.
      await admin.from("site_requests").update({ alert_due: true })
        .eq("id", site.id).eq("status", site.status);
    }
  }
  return reply({ sent, failed: due.length - sent }, sent === due.length ? 200 : 502);
});
