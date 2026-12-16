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
    return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});
