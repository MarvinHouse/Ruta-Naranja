// Zonas de Chihuahua capital mencionadas en medios locales por operativos de
// seguridad (robos, delitos de alto impacto) o falta de alumbrado.
// Ubicación: centro de la colonia según Google Maps (verificada por nombre y
// código postal de Chihuahua capital). lat/lng null = no se pudo confirmar.

const MEDIA_ALERTS = [
  {
    id: "op-nov",
    title: "Operativo nocturno contra robos y delitos de alto impacto",
    date: "29–30 oct 2026",
    source: "Tiempo.com.mx, 3 nov 2026",
    url: "https://www.tiempo.com.mx/local/desplegaron-operativo-para-inhibir-delitos-en-estas-10-colonias/",
    zones: [
      { colonia: "Pacífico", lat: 28.6194666, lng: -106.0743052 },
      { colonia: "Santa Rosa", lat: 28.6262114, lng: -106.0654875 },
      { colonia: "Dale", lat: 28.6148576, lng: -106.0654875 },
      { colonia: "San Jorge", lat: 28.6078543, lng: -106.0471185 },
      { colonia: "3 de Mayo", lat: 28.5946355, lng: -106.0214048 },
      { colonia: "Vistas Cerro Grande", lat: 28.5810607, lng: -106.0338939 },
      { colonia: "11 de Febrero", lat: 28.5953383, lng: -105.9920219 },
      { colonia: "Las Torres", lat: 28.5843332, lng: -105.9890839 },
      { colonia: "Veteranos", lat: 28.6059883, lng: -105.9978981 },
    ],
  },
  {
    id: "op-oct",
    title: "Operativo especial de prevención de robos",
    date: "15–16 oct 2026",
    source: "Tiempo.com.mx, 16 oct 2026",
    url: "https://www.tiempo.com.mx/local/despliegan-operativo-especial-en-tres-colonias-de-chihuahua/",
    zones: [
      { colonia: "El Porvenir", lat: null, lng: null },
      { colonia: "Villa del Real", lat: null, lng: null },
      { colonia: "Granjas del Valle", lat: null, lng: null },
    ],
  },
  {
    id: "luz",
    title: "Zona sin alumbrado público (en proceso de instalar LED)",
    date: "ago 2026",
    source: "Tiempo.com.mx, 31 ago 2026",
    url: "https://www.tiempo.com.mx/local/colonia-agricola-francisco-villa-alumbrado-led-2027/",
    zones: [
      { colonia: "Agrícola Francisco Villa", lat: 28.7831656, lng: -106.1537817 },
    ],
  },
];
