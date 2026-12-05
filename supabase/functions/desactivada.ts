// Reemplazo para funciones peligrosas (recrear-usuarios, reset-passwords, create-user)
Deno.serve(() => new Response(JSON.stringify({ error: "Función desactivada por seguridad" }), {
  status: 410, headers: { "Content-Type": "application/json" },
}));
