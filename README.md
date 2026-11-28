# 🧡 Ruta Naranja

**Mapa colaborativo en vivo donde las mujeres de Chihuahua reportan calles peligrosas y encuentran, a un toque, la zona segura más cercana.**

Proyecto del **Super Intelligence Hackathon Chihuahua 2026**, track **SI for Her**. Construido 100% con **Super Intelligence (SI)**.

🔗 **App en vivo:** https://marvinhouse.github.io/Si-For-Her/

---

## El problema

Muchas mujeres caminan con miedo: no saben qué calles tienen poca luz o reportes de acoso, y si sienten que las siguen, no saben a dónde pueden entrar a pedir ayuda.

## La solución

Ruta Naranja está pensada para mujeres, pero abierta a todas las personas. Junta cuatro cosas en un solo mapa:

- ★ **Puntos Naranja oficiales**: los 53 lugares del programa del Municipio de Chihuahua (gasolineras US Fuel, Farmacias del Ahorro, empresas y edificios públicos) con personal capacitado para recibir y orientar a mujeres en situación de violencia. [Fuente oficial](https://www.municipiochihuahua.gob.mx/CCS/Prensa/Ubica_d%C3%B3nde_se_encuentran_los_Puntos_Naranjas_en_Chihuahua_Capital) (abril 2023). Las ubicaciones en el mapa son aproximadas; "Cómo llegar" usa la dirección oficial.
- 🟣 **Reportes de las usuarias**: poca luz, acoso, calles solitarias, seguimiento en auto o lotes baldíos. Otras mujeres pueden confirmar con "👀 Yo también lo vi".
- 🟠 **Zonas seguras de la comunidad**: negocios como estéticas, cafés, farmacias o librerías que se registran para recibir a quien lo necesite y dicen qué ofrecen (refugio temporal, cargar el celular, baño, esperar transporte).
- 🚨 **Zonas con alertas de seguridad**: colonias de Chihuahua capital donde la Dirección de Seguridad Pública Municipal hizo operativos contra robos y delitos de alto impacto, o que se reportan sin alumbrado, según notas de Tiempo.com.mx (agosto a noviembre de 2026). Cada zona enlaza a su fuente.
- 🧡 **Botón "Zona segura más cercana"**: con tu ubicación, te muestra al instante a dónde ir y cuánto tardas caminando.

Los datos se comparten **en vivo**: lo que una usuaria reporta, todas lo ven al momento.

## Confianza y seguridad

- Nadie se puede marcar como "verificada" desde la app; solo el equipo lo hace después de revisar el negocio.
- Cada persona vota una sola vez por punto.
- La app pide no compartir datos personales y protege el texto que escriben las usuarias.

## Tecnología

- Mapa: [Leaflet](https://leafletjs.com/) + OpenStreetMap
- Base de datos en vivo: [Supabase](https://supabase.com/) (Postgres + Realtime, con reglas de seguridad por fila)
- Inicio de sesión: [Clerk](https://clerk.com/) para que las dueñas de negocios registren su local como zona segura (reportar peligro sigue siendo anónimo)
- Hosting: GitHub Pages
- Todo el código fue generado con Super Intelligence (SI)

## Equipo

- Alan Jaziel Rodela Ortiz
- Natasha Rodela Ortiz
- Damián Raziel Viramontes Leyva
