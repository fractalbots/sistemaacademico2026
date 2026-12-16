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

// Acciones del administrador sobre cuentas: restablecer contraseña, cambiar correo.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const sb = admin();
    const caller = await quienLlama(req, sb);
    if (!caller || !caller.roles.includes("admin")) return json({ error: "Solo el administrador" }, 403);
    const b = await req.json().catch(() => ({}));
    const uid = String(b.user_id || "");
    const { data: p } = await sb.from("profiles").select("id,cedula").eq("id", uid).maybeSingle();
    if (!p) return json({ error: "Usuario no encontrado" }, 404);

    if (b.accion === "reset_clave") {
      // vuelve a la cédula y obliga a cambiarla en el próximo ingreso
      if (!p.cedula || String(p.cedula).length < 6) return json({ error: "El usuario no tiene cédula registrada" }, 400);
      const { error } = await sb.auth.admin.updateUserById(uid, { password: p.cedula });
      if (error) return json({ error: error.message }, 400);
      await sb.from("profiles").update({ clave_cambiada: false }).eq("id", uid);
      return json({ ok: true, mensaje: "Contraseña restablecida a la cédula" });
    }
    if (b.accion === "cambiar_correo") {
      const email = String(b.email || "").trim().toLowerCase();
      if (!emailValido(email)) return json({ error: "Correo no válido" }, 400);
      const { data: pc } = await sb.from("profiles").select("cedula").eq("id", uid).maybeSingle();
      const [l, d] = email.split("@");
      let destino: string | null = null;
      for (const c of [email, l + "+" + ((pc && pc.cedula) || "x") + "@" + d]) {
        const { data } = await sb.rpc("cb_uid_por_email", { p_email: c });
        if (!data || data === uid) { destino = c; break; }
      }
      if (!destino) return json({ error: "Ese correo ya lo usa otra cuenta" }, 400);
      const { error } = await sb.auth.admin.updateUserById(uid, { email: destino, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      await sb.from("profiles").update({ correo: email }).eq("id", uid);
      return json({ ok: true });
    }
    return json({ error: "Acción no válida" }, 400);
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});
