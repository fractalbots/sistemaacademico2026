import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const DOMINIO = "@charlesbabbage.edu.ec";
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { autoRefreshToken: false, persistSession: false } });

// Devuelve el usuario que llama (por su token) y sus roles
async function quienLlama(req: Request, sb: ReturnType<typeof admin>) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: roles } = await sb.from("user_roles").select("rol").eq("user_id", data.user.id);
  return { user: data.user, roles: (roles || []).map((r: { rol: string }) => r.rol) };
}
const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

// El propio usuario actualiza su correo (el suyo, o el del representante en
// estudiantes). Sirve para recibir el enlace de "Olvidé mi contraseña".
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const sb = admin();
    const caller = await quienLlama(req, sb);
    if (!caller) return json({ error: "Sesión no válida" }, 401);
    const b = await req.json().catch(() => ({}));
    const email = String(b.email || "").trim().toLowerCase();
    if (!emailValido(email) || email.endsWith(DOMINIO)) return json({ error: "Escribe un correo válido" }, 400);
    const esEst = caller.roles.includes("estudiante") && !caller.roles.includes("docente") && !caller.roles.includes("admin");
    // El correo pasa a ser también el de acceso, para que "Olvidé mi contraseña" llegue ahí.
    // Todos siguen entrando con su cédula (la función "ingresar" lo resuelve).
    const actual = (caller.user.email || "").toLowerCase();
    const { data: pc } = await sb.from("profiles").select("cedula").eq("id", caller.user.id).maybeSingle();
    const destino = await correoLibre(sb, email, String((pc && pc.cedula) || ""), caller.user.id);
    if (!destino) return json({ error: "Ese correo ya lo usa otra cuenta" }, 400);
    if (destino !== actual) {
      const { error } = await sb.auth.admin.updateUserById(caller.user.id, { email: destino, email_confirm: true });
      if (error) return json({ error: error.message.includes("already") ? "Ese correo ya lo usa otra cuenta" : error.message }, 400);
    }
    const { error: e2 } = await sb.from("profiles").update({ correo: email }).eq("id", caller.user.id);
    if (e2) return json({ error: e2.message }, 400);
    return json({ ok: true, es_estudiante: esEst });
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});

// Si el correo ya lo usa otra cuenta (hermanos con el mismo representante),
// usa correo+cedula@..., que llega al mismo buzón en Gmail, Outlook y otros.
async function correoLibre(sb: ReturnType<typeof admin>, correo: string, cedula: string, uid: string) {
  const [l, d] = correo.split("@");
  const opciones = cedula ? [correo, l + "+" + cedula + "@" + d] : [correo];
  for (const c of opciones) {
    const { data } = await sb.rpc("cb_uid_por_email", { p_email: c });
    if (!data || data === uid) return c;
  }
  return null;
}
