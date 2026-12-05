/* ═══════════════════════════════════════════════════════════════
   CONFIGURACIÓN DE LA WEB DEL COLEGIO
   Normalmente NO hace falta tocar este archivo: los textos, fotos,
   noticias y enlaces se cambian desde el Sistema Académico
   (Administrador → menú "Página web").
   ═══════════════════════════════════════════════════════════════ */
window.CB_CONFIG = {
  // Conexión con la base del Sistema Académico (la misma de login.html).
  // La clave "anon" es pública: solo permite LEER el contenido de la web.
  supabaseUrl: "https://lesomndhkrihswsxmbom.supabase.co",
  supabaseKey:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxlc29tbmRoa3JpaHN3c3htYm9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzOTI5ODYsImV4cCI6MjA4ODk2ODk4Nn0.VDE12Q-sl_y5_l4_vYvC0Qxgom_p2U6Ywd6SpH2mfXk",

  // Enlace del botón "Sistema Académico" si el admin no ha puesto otro en el panel.
  // El sistema viene incluido en la carpeta /sistema de esta misma web.
  sistemaAcademico: "/sistema/login.html",

  // Enlace del Aula Virtual (igual: el panel tiene prioridad).
  aulaVirtual: "https://charlesbabbage.enlinea-ec.com",
};
