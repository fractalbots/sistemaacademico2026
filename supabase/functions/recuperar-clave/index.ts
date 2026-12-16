import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const DOMINIO = "@charlesbabbage.edu.ec";
const URL_SB = Deno.env.get("SUPABASE_URL")!;
const admin = () => createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { autoRefreshToken: false, persistSession: false } });
const publico = () => createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!,
  { auth: { autoRefreshToken: false, persistSession: false } });
const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const tapar = (e: string) => {
  const [l, d] = e.split("@");
  const base = l.split("+")[0];
  return (base.length <= 2 ? base[0] + "*" : base.slice(0, 2) + "*".repeat(Math.min(6, base.length - 2))) + "@" + d;
};

// "Olvidé mi contraseña" con la cédula (o el correo). Envía el enlace al correo
// que la persona registró (el del docente, o el del estudiante/representante).
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    const usuario = String(b.usuario || "").trim().toLowerCase();
    const redirectTo = String(b.redirect || "");
    if (!usuario) return json({ error: "Escribe tu cédula" }, 400);
    const sb = admin();
    let uid: string | null = null;
    if (usuario.includes("@")) {
      const { data: p } = await sb.from("profiles").select("id").ilike("correo", usuario).limit(1).maybeSingle();
      uid = p ? p.id : null;
      if (!uid) {
        // correo de acceso que no está en profiles.correo (p. ej. el admin)
        const r = await publico().auth.resetPasswordForEmail(usuario, redirectTo ? { redirectTo } : undefined);
        if (r.error) return json({ error: "No se pudo enviar el correo: " + r.error.message }, 400);
        return json({ ok: true, enviado_a: tapar(usuario) });
      }
    } else {
      if (!/^\d{6,13}$/.test(usuario)) return json({ error: "Escribe tu número de cédula" }, 400);
      const { data: p } = await sb.from("profiles").select("id").eq("cedula", usuario).limit(1).maybeSingle();
      uid = p ? p.id : null;
    }
    if (!uid) return json({ sin_correo: true });
    const { data: u } = await sb.auth.admin.getUserById(uid);
    const { data: perfil } = await sb.from("profiles").select("cedula,correo").eq("id", uid).maybeSingle();
    let email = (u && u.user && u.user.email) || "";
    // Cuentas antiguas: el correo de contacto está guardado pero el acceso sigue con cedula@dominio
    if (email.endsWith(DOMINIO) && perfil && perfil.correo && emailValido(perfil.correo)) {
      const nuevo = await correoLibre(sb, perfil.correo.toLowerCase(), perfil.cedula || "", uid);
      if (nuevo) {
        const { error } = await sb.auth.admin.updateUserById(uid, { email: nuevo, email_confirm: true });
        if (!error) email = nuevo;
      }
    }
    if (!email || email.endsWith(DOMINIO)) return json({ sin_correo: true });
    const r = await publico().auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
    if (r.error) return json({ error: "No se pudo enviar el correo: " + r.error.message }, 400);
    return json({ ok: true, enviado_a: tapar(email) });
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});

// Si el correo ya lo usa otra cuenta (hermanos con el mismo representante),
// usa correo+cedula@..., que llega al mismo buzón en Gmail, Outlook y otros.
async function correoLibre(sb: ReturnType<typeof admin>, correo: string, cedula: string, uid: string) {
  const [l, d] = correo.split("@");
  for (const c of [correo, l + "+" + cedula + "@" + d]) {
    const { data } = await sb.rpc("cb_uid_por_email", { p_email: c });
    if (!data || data === uid) return c;
  }
  return null;
}
