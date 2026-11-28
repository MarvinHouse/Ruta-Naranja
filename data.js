// ---------------------------------------------------------------
// Capa de datos de Ruta Naranja.
// Si SUPABASE_URL y SUPABASE_ANON_KEY están llenos, todas las
// usuarias comparten los mismos datos en vivo (Supabase).
// Si están vacíos, la app funciona sola en este navegador (localStorage).
// ---------------------------------------------------------------

const SUPABASE_URL = "https://nqvrcxafbjsvcllezorq.supabase.co";
// Clave pública (publishable). Es segura en el navegador: las reglas RLS protegen la tabla.
// Nunca pongas aquí la secret / service_role key.
const SUPABASE_ANON_KEY = "sb_publishable_gDFP6-moKqAIsCZJgWNicA_uzr0CGYX";

// Centro por defecto: Plaza de Armas, Chihuahua.
const DEFAULT_CENTER = [28.6353, -106.0761];

const STORAGE_KEY = "ruta-naranja-v2";
const VOTED_KEY = "ruta-naranja-voted";

const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();

// Datos de ejemplo (negocios ficticios) para el modo local.
const SEED = [
  { id: "s1", kind: "safe", lat: 28.6372, lng: -106.0779, name: "Estética Lupita", category: "Estética / salón de belleza",
    hours: "Lun–Sáb 9:00–20:00", offers: ["Refugio temporal", "Cargar celular", "Baño"],
    description: "Aquí te esperamos el tiempo que necesites. Pregunta por Lupita.", verified: true, votes: 12, created_at: hoursAgo(120) },
  { id: "s2", kind: "safe", lat: 28.6339, lng: -106.0738, name: "Café La Morada", category: "Cafetería / restaurante",
    hours: "Todos los días 8:00–23:00", offers: ["Refugio temporal", "Esperar transporte", "Llamar a alguien"],
    description: "Puedes esperar tu Uber adentro.", verified: true, votes: 8, created_at: hoursAgo(72) },
  { id: "s3", kind: "safe", lat: 28.6390, lng: -106.0730, name: "Farmacia Del Centro", category: "Farmacia",
    hours: "24 horas", offers: ["Refugio temporal", "Llamar a alguien"],
    description: "Abierto toda la noche.", verified: false, votes: 4, created_at: hoursAgo(24) },
  { id: "s4", kind: "safe", lat: 28.6318, lng: -106.0795, name: "Librería Las Hojas", category: "Librería",
    hours: "Lun–Vie 10:00–21:00", offers: ["Refugio temporal", "Baño", "Cargar celular"],
    description: "", verified: false, votes: 3, created_at: hoursAgo(8) },
  { id: "r1", kind: "report", lat: 28.6345, lng: -106.0812, danger: "💡 Poca luz", when_text: "De noche",
    description: "Tres lámparas fundidas en toda la cuadra.", votes: 15, created_at: hoursAgo(48) },
  { id: "r2", kind: "report", lat: 28.6381, lng: -106.0752, danger: "🚫 Acoso", when_text: "En la tarde",
    description: "Grupo de hombres que gritan cosas en la esquina.", votes: 9, created_at: hoursAgo(24) },
  { id: "r3", kind: "report", lat: 28.6325, lng: -106.0712, danger: "🏚️ Lote baldío / construcción abandonada", when_text: "Todo el día",
    description: "Construcción sin vigilancia, sin banqueta.", votes: 6, created_at: hoursAgo(5) },
  { id: "r4", kind: "report", lat: 28.6400, lng: -106.0800, danger: "🌑 Calle solitaria", when_text: "De noche",
    description: "Después de las 9 no pasa nadie.", votes: 4, created_at: hoursAgo(2) },
];

const ALLOWED_FIELDS = ["kind", "lat", "lng", "name", "category", "hours", "offers", "danger", "when_text", "description"];

const sb = SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const DB = {
  isLive: !!sb,

  async list() {
    if (sb) {
      const { data, error } = await sb.from("places").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED)); return structuredClone(SEED); }
    try { return JSON.parse(raw); } catch { return structuredClone(SEED); }
  },

  // verification: datos privados de la dueña (solo para zonas seguras).
  async add(place, verification) {
    const clean = { id: crypto.randomUUID() };
    for (const k of ALLOWED_FIELDS) if (place[k] !== undefined) clean[k] = place[k];
    if (sb) {
      const { error } = await sb.from("places").insert(clean);
      if (error) throw error;
      if (verification) {
        // Tabla privada: se puede insertar, pero nadie puede leerla desde la app.
        const { error: e2 } = await sb.from("verification_requests").insert({ ...verification, place_id: clean.id });
        if (e2) throw e2;
      }
      return;
    }
    const all = await DB.list();
    all.unshift({ ...clean, id: crypto.randomUUID(), votes: 0, verified: false, created_at: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  },

  // Reacción guardada en este navegador: "up" (validó) o "down" (marcó falso).
  reaction(id) {
    const r = JSON.parse(localStorage.getItem(VOTED_KEY + "-r") || "{}");
    if (r[id]) return r[id];
    // compatibilidad con votos anteriores
    return JSON.parse(localStorage.getItem(VOTED_KEY) || "[]").includes(id) ? "up" : null;
  },

  hasVoted(id) { return !!DB.reaction(id); },

  async react(id, kind) { // kind: "up" | "down"
    if (DB.reaction(id)) return false;
    const fn = kind === "up" ? "vote" : "flag";
    const col = kind === "up" ? "votes" : "flags";
    if (sb) {
      const { error } = await sb.rpc(fn, { place_id: id });
      if (error) throw error;
    } else {
      const all = await DB.list();
      const p = all.find((x) => x.id === id);
      if (p) p[col] = (p[col] || 0) + 1;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    }
    const r = JSON.parse(localStorage.getItem(VOTED_KEY + "-r") || "{}");
    r[id] = kind;
    localStorage.setItem(VOTED_KEY + "-r", JSON.stringify(r));
    return true;
  },

  vote(id) { return DB.react(id, "up"); },

  // Llama onChange cuando alguien más agrega o vota (solo en modo en vivo).
  subscribe(onChange) {
    if (!sb) return;
    sb.channel("places-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "places" }, onChange)
      .subscribe();
  },

  reset() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED));
    localStorage.removeItem(VOTED_KEY);
  },
};
