# Conectar La Guagua con Supabase

Plan gratuito, sin tarjeta. Se hace una sola vez.

1. **Cuenta y proyecto.** En https://supabase.com, crea la cuenta y un proyecto: nombre `la-guagua`, región de Europa, plan **Free**. Guarda la contraseña de la base de datos en tu gestor.
2. **Tablas y permisos.** En **SQL Editor**, pega entero `supabase/schema.sql` y pulsa **Run**. Abajo sale tu código de invitación de administrador: cópialo. Es personal y caduca en 14 días.
3. **Correo.** En **Authentication › Sign In / Providers**, desactiva **Confirm email**. Deja activado **Allow new users to sign up**: aun así, sin invitación no se crea ninguna cuenta.
4. **Los dos datos de la app.** Copia la dirección del proyecto (`https://….supabase.co`) y la clave **publishable** (`sb_publishable_…`, en **Settings › API Keys**). Van en `src/config.ts`, entre las comillas `''` del final de cada línea.

La clave **secret** no se usa nunca: ni en la app, ni en un chat, ni en el código.

## Cosas que conviene saber
- Un proyecto gratuito se pausa si pasa una semana sin uso. Se reactiva desde su panel.
- El plan gratuito no hace copias. Una vez al mes: Perfil › Descargar todo.
- Contraseña olvidada: Perfil › El grupo › Nueva invitación. Conserva sus planes y fotos.
- Quien administra no puede entrar: ejecutar `supabase/recuperar-admin.sql` en SQL Editor y abrir el enlace que sale.
