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

// Crea un estudiante, docente o tesorero. SOLO el administrador puede llamarla.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const sb = admin();
    const caller = await quienLlama(req, sb);
    if (!caller || !caller.roles.includes("admin")) return json({ error: "Solo el administrador puede crear usuarios" }, 403);

    const b = await req.json().catch(() => null);
    if (!b) return json({ error: "Datos inválidos" }, 400);
    const cedula = String(b.cedula || "").trim();
    const nombres = String(b.nombres || "").trim();
    const apellidos = String(b.apellidos || "").trim();
    const rol = String(b.rol || "");
    if (!/^\d{10}$/.test(cedula)) return json({ error: "La cédula debe tener 10 dígitos" }, 400);
    if (!nombres || !apellidos) return json({ error: "Faltan nombres o apellidos" }, 400);
    if (rol !== "estudiante" && rol !== "docente" && rol !== "tesorero") return json({ error: "Rol no permitido" }, 400);

    // Estudiantes ingresan con cédula; docentes con su correo real (o cédula si no hay correo)
    let email = String(b.email || "").trim().toLowerCase();
    if (rol === "estudiante" || rol === "tesorero" || !email || email.endsWith(DOMINIO)) email = cedula + DOMINIO;
    if (!emailValido(email)) return json({ error: "Correo no válido" }, 400);
    const password = String(b.password || cedula);
    if (password.length < 6) return json({ error: "La contraseña debe tener al menos 6 caracteres" }, 400);

    const { data: ya } = await sb.from("profiles").select("id").eq("cedula", cedula).maybeSingle();
    if (ya) return json({ error: "Ya existe un usuario con la cédula " + cedula }, 409);

    const { data: u, error: e1 } = await sb.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { nombres, apellidos, cedula },
    });
    if (e1 || !u.user) return json({ error: e1?.message || "No se pudo crear" }, 400);
    const uid = u.user.id;
    const deshacer = async (msg: string) => { await sb.auth.admin.deleteUser(uid); return json({ error: msg }, 400); };

    const { error: e2 } = await sb.from("profiles").upsert({  // el trigger handle_new_user ya crea el perfil
      id: uid, nombres, apellidos, cedula,
      correo: email.endsWith(DOMINIO) ? null : email, clave_cambiada: false,
    });
    if (e2) return await deshacer(e2.message);
    const { error: e3 } = await sb.from("user_roles").insert({ user_id: uid, rol });
    if (e3) return await deshacer(e3.message);
    if (rol === "estudiante") {
      const curso_id = Number(b.curso_id);
      if (!curso_id) return await deshacer("Falta el curso");
      const { error: e4 } = await sb.from("estudiantes").insert({ user_id: uid, curso_id, activo: true, estado: "activo" });
      if (e4) return await deshacer(e4.message);
    }
    return json({ ok: true, user_id: uid, email });
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});
