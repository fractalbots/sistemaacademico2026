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

// Ingreso con cédula: busca el correo de acceso de esa cédula (sin mostrarlo)
// y abre la sesión. Así docentes, estudiantes y tesorero siempre entran con su
// cédula aunque hayan registrado un correo para recuperar la contraseña.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    const usuario = String(b.usuario || "").trim().toLowerCase();
    const password = String(b.password || "");
    if (!usuario || !password) return json({ error: "Faltan datos" }, 400);
    let email = usuario;
    if (!usuario.includes("@")) {
      if (!/^\d{6,13}$/.test(usuario)) return json({ error: "Usuario o contraseña incorrectos" }, 401);
      email = usuario + DOMINIO;
      const sb = admin();
      const { data: p } = await sb.from("profiles").select("id").eq("cedula", usuario).limit(1).maybeSingle();
      if (p) {
        const { data: u } = await sb.auth.admin.getUserById(p.id);
        if (u && u.user && u.user.email) email = u.user.email;
      }
    }
    const { data, error } = await publico().auth.signInWithPassword({ email, password });
    if (error || !data.session) return json({ error: "Usuario o contraseña incorrectos" }, 401);
    // Devuelve también roles, perfil y estado del estudiante: el navegador no
    // necesita hacer más consultas antes de entrar (más rápido y sin trabarse).
    const sb = admin();
    const uid = data.session.user.id;
    const [r1, r2, r3] = await Promise.all([
      sb.from("user_roles").select("rol").eq("user_id", uid),
      sb.from("profiles").select("cedula,correo,clave_cambiada").eq("id", uid).maybeSingle(),
      sb.from("estudiantes").select("activo,estado").eq("user_id", uid).maybeSingle(),
    ]);
    const ses = data.session;
    return json({
      access_token: ses.access_token, refresh_token: ses.refresh_token,
      session: { access_token: ses.access_token, refresh_token: ses.refresh_token, expires_in: ses.expires_in,
        expires_at: ses.expires_at, token_type: ses.token_type, user: ses.user },
      roles: (r1.data || []).map((x: { rol: string }) => x.rol),
      perfil: r2.data || null,
      estudiante: r3.data || null,
    });
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});
