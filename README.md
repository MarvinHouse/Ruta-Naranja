<p align="center"><img src="logo.png" alt="Logo de Ruta Naranja" width="120"></p>

# 🧡 Ruta Naranja

**Mapa colaborativo en vivo donde las mujeres de Chihuahua reportan calles peligrosas y encuentran, a un toque, la zona segura más cercana.**

Proyecto del **Super Intelligence Hackathon Chihuahua 2026**, track **SI for Her**. Construido 100% con **Super Intelligence (SI)**.

🔗 **App en vivo:** https://marvinhouse.github.io/Ruta-Naranja/

---

## El problema

Muchas mujeres caminan con miedo: no saben qué calles tienen poca luz o reportes de acoso, y si sienten que las siguen, no saben a dónde pueden entrar a pedir ayuda.

## La solución

Ruta Naranja está pensada para mujeres, pero abierta a todas las personas. Junta cuatro cosas en un solo mapa:

- ★ **Puntos Naranja oficiales**: los 53 lugares del programa del Municipio de Chihuahua (gasolineras US Fuel, Farmacias del Ahorro, empresas y edificios públicos) con personal capacitado para recibir y orientar a mujeres en situación de violencia. [Fuente oficial](https://www.municipiochihuahua.gob.mx/CCS/Prensa/Ubica_d%C3%B3nde_se_encuentran_los_Puntos_Naranjas_en_Chihuahua_Capital) (abril 2023). Las ubicaciones en el mapa son aproximadas; "Cómo llegar" usa la dirección oficial.
- 🟣 **Reportes de la comunidad**: poca luz, acoso, calles solitarias, seguimiento en auto o lotes baldíos. Reportar es **anónimo**.
- 🟠 **Zonas seguras de la comunidad**: negocios como estéticas, cafés, farmacias o librerías que se registran para recibir a quien lo necesite y dicen qué ofrecen (refugio temporal, cargar el celular, baño, esperar transporte).
- 🚨 **Zonas con alertas de seguridad**: colonias de Chihuahua capital donde la Dirección de Seguridad Pública Municipal hizo operativos contra robos y delitos de alto impacto, o que se reportan sin alumbrado, según notas de Tiempo.com.mx (agosto a noviembre de 2026). Cada zona enlaza a su fuente.
- 🧡 **Botón "Zona segura más cercana"**: con tu ubicación, te muestra al instante a dónde ir y cuánto tardas caminando.

Los datos se comparten **en vivo**: lo que una usuaria reporta, todas lo ven al momento.

## Confianza: la comunidad valida y el mapa se limpia solo

- **Validar o desmentir**: en cada zona segura, "✅ Fui y es segura" o "🚩 Es falsa / ya no existe"; en cada reporte, "👀 Yo también lo vi" o "🚩 No es cierto / ya no pasa". Para opinar hay que iniciar sesión con **Clerk**.
- **Estado visible**: cada punto dice si está "⏳ sin validar", "✅ validado por N personas", "⚠️ en duda" o "✔ verificado por el equipo". Los puntos sin validar se ven más tenues.
- **Limpieza automática**: un punto con 3 marcas de falso o más (y más falsos que validaciones) se oculta del mapa.
- **Verificación de negocios en 4 pasos (revisión manual):**
  1. La dueña inicia sesión con Clerk y llena una **solicitud de verificación**: responsable, teléfono, dirección y link de Google Maps o redes del negocio.
  2. Acepta el **código de Zona Segura**: recibir a cualquier persona que pida ayuda, no juzgarla ni compartir sus datos, dejarla esperar y llamar al 911 si está en peligro.
  3. El negocio **no aparece en el mapa** mientras el equipo lo revisa por llamada, visita o sus redes. Sus datos de contacto quedan en una tabla privada que nadie puede leer desde la app.
  4. Si se aprueba, aparece en el mapa con la marca **"✔ Verificada"**.
- Reportar peligro no requiere cuenta, para proteger a quien reporta.
- La marca de "verificada" solo la pone el equipo; la base de datos impide crear puntos ya verificados o con votos inflados.

## Arquitectura

Ruta Naranja es una **aplicación web dinámica** con frontend, backend y usuarios:

- **Frontend** (JavaScript + [Leaflet](https://leafletjs.com/) + OpenStreetMap): mapa interactivo, formularios, validación comunitaria y cálculo de la zona segura más cercana. Publicado en GitHub Pages.
- **Backend** ([Supabase](https://supabase.com/)): base de datos Postgres con API REST, **tiempo real** (los puntos nuevos aparecen en todos los dispositivos sin recargar), **reglas de seguridad por fila** y **funciones en el servidor** (`vote`, `flag`) que actualizan los contadores sin permitir editar nada más.
- **Usuarios** ([Clerk](https://clerk.com/) v6): inicio de sesión con Google o correo para registrar negocios y validar puntos.
- Todo el código fue generado con **Super Intelligence (SI)**.

```
Celular / compu ──► App web (GitHub Pages)
                        │
                        ├──► Clerk ............ inicio de sesión
                        └──► Supabase ......... Postgres + API + Realtime + funciones
```

## Estructura del repo

| Archivo | Qué hace |
|---|---|
| `index.html` | La página: barra superior, panel lateral, mapa y formulario |
| `styles.css` | Diseño (naranja = seguro, morado = peligro), versión celular y computadora |
| `app.js` | Lógica del mapa: pines, popups, formularios, validación, filtros, zona más cercana |
| `data.js` | Conexión a Supabase (leer, agregar, validar, marcar como falso, tiempo real) |
| `auth.js` | Inicio de sesión con Clerk |
| `oficiales.js` | Los 53 Puntos Naranja oficiales del Municipio de Chihuahua |
| `alertas.js` | Colonias con alertas de seguridad en medios, con su fuente |
| `supabase/schema.sql` | Tablas, reglas de seguridad y funciones de la base de datos |
| `logo.png`, `favicon.png`, `apple-touch-icon.png` | Logo e íconos |

## Cómo correrlo en tu compu

El frontend no necesita compilarse; se conecta al backend en Supabase y a Clerk ya configurados. Solo levanta un servidor local:

```bash
python -m http.server 5173
# abre http://localhost:5173
```

Para usar tu propia base de datos: crea un proyecto en Supabase, corre `supabase/schema.sql` en el SQL Editor y pon tu URL y tu publishable key en `data.js`. Para tu propio inicio de sesión, pon tu publishable key de Clerk en `auth.js`.

## Siguientes pasos

- Conectar Clerk con Supabase para que la base de datos exija una sola opinión por cuenta.
- Que los reportes caduquen si nadie los confirma en 30 días.
- Revisión de reportes con SI para detectar spam o datos personales.
- Dominio propio y Clerk en modo producción.

## Equipo

- Alan Jaziel Rodela Ortiz
- Natasha Rodela Ortiz
- Damián Raziel Viramontes Leyva
