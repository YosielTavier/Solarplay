// ============================================
// CONFIGURACIÓN GLOBAL — SONORAPLAY (ELECTRÓNICA)
// ============================================

const SUPABASE_URL = "https://oixlcdcqtilemfovqvcj.supabase.co";
const SUPABASE_KEY = "sb_publishable_q7ehGEAIsOXTLJhvp-ib_A_r23h9663";

const CLOUDINARY_CLOUD = "opcq4cxu";
const CLOUDINARY_PRESET = "Música";
const CLOUDINARY_MUSICA_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/video/upload`;
const CLOUDINARY_PORTADA_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;

const WHATSAPP_NUMERO = "5359122474";
const LIMITE_GRATIS_MB = 20;

// 28 subgéneros de música electrónica
const GENEROS = [
  "Techno", "House", "Deep House", "Tech House",
  "Melodic House", "Afro House", "Bass House", "Tropical House",
  "Big Room", "Future House", "Trance", "Psytrance",
  "Dubstep", "Drum & Bass", "EDM", "Electro",
  "Hardstyle", "Progressive", "Breakbeat", "Garage",
  "Ambient", "Minimal", "Future Bass", "Synthwave",
  "Lo-Fi", "Chillout", "Downtempo", "Industrial"
];

window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
