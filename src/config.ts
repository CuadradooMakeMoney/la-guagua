/// <reference types="vite/client" />
/**
 * Datos del proyecto de Supabase (Project Settings > API Keys y Data API).
 * Las dos son públicas por diseño: quien protege los datos son los permisos de supabase/schema.sql.
 * NUNCA pongas aquí la clave «secret» ni «service_role».
 * Se escriben entre las comillas del final de cada línea. Las variables VITE_ son solo para las pruebas.
 * Vacías, la app funciona como demostración. Con ellas puestas, la demo sigue en ?demo
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? 'https://hsfgvtjkvzsnytnvopvo.supabase.co'
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_Vgk2_5myu8JxekzSrEPDHA_XFrp1r39'
