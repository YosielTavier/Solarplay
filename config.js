const SUPABASE_URL = "https://oixlcdcqtilemfovqvcj.supabase.co";
const SUPABASE_KEY = "sb_publishable_q7ehGEAIsOXTLJhvp-ib_A_r23h9663";

const CLOUDINARY_CLOUD = "opcq4cxu";
const CLOUDINARY_PRESET = "Música";
const CLOUDINARY_MUSICA_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/video/upload`;
const CLOUDINARY_PORTADA_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;

const WHATSAPP_NUMERO = "5359122474";
const LIMITE_GRATIS_MB = 20;

const GENEROS = [
  "Reggaetón", "Reparto", "Viking", "Electrónica",
  "Pop", "Rock", "Urbano", "Trap",
  "Bachata", "Salsa", "Dembow", "R&B",
  "Hip-Hop", "Merengue", "Cumbia", "Otro"
];

window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
