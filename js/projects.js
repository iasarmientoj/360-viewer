/**
 * Proyectos del visor. Cada proyecto tiene su carpeta en `images/<proyecto>/`.
 *
 *   id     : identificador único, sin espacios (aparece en la URL: #/sauna)
 *   name   : nombre que se muestra en el visor
 *   scenes : panorámicas equirectangulares (2:1) del proyecto
 *     title    : nombre de la escena
 *     url      : ruta relativa al archivo
 *     lon      : giro horizontal inicial en grados (opcional, por defecto 0)
 *     lat      : giro vertical inicial en grados  (opcional, por defecto 0)
 *     fov      : campo de visión inicial en grados (opcional, por defecto 75)
 *     hotspots : puntos de información (opcional). Cada uno: lon, lat, title y text.
 *                Tip: Mayús + clic sobre la imagen en el visor copia lon/lat.
 */
window.PROJECTS = [
  {
    id: 'andalasia',
    name: 'Andalasia',
    scenes: [
      {
        title: 'Salón principal',
        url: 'images/andalasia/panorama-01.jpg',
        lon: 0
      }
    ]
  },
  {
    id: 'sauna',
    name: 'Sauna',
    scenes: [
      {
        title: 'Sauna 01',
        url: 'images/sauna/sauna-01.jpg',
        lon: 232
      }
    ]
  },
  {
    id: 'apartamento-esteban',
    name: 'Apartamento Esteban',
    scenes: [
      {
        title: 'Cocina y sala',
        url: 'images/apartamento-esteban/apartamento-01.jpg',
        lon: 180,
        hotspots: [
          { lon: 177, lat: 8, title: 'Madera y negro', text: 'Calidez de la madera sobre un fondo oscuro que no recarga.' },
          { lon: 249, lat: -26, title: 'Barra', text: 'Para desayunar o trabajar sin ocupar un comedor.' },
          { lon: 264, lat: -9, title: 'Sala abierta', text: 'Se comunica con la cocina: todo se siente más amplio.' },
          { lon: 40, lat: -14, title: 'Zona de lavado', text: 'Resuelta en un rincón, sin invadir la cocina.' }
        ]
      }
    ]
  }
];
