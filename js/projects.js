/**
 * Proyectos del visor. Cada proyecto tiene su carpeta en `images/<proyecto>/`.
 *
 *   id     : identificador único, sin espacios (aparece en la URL: #/sauna)
 *   name   : nombre que se muestra en el visor
 *   scenes : panorámicas equirectangulares (2:1) del proyecto
 *     id       : identificador de la escena (para enlazarla desde otra)
 *     title    : nombre de la escena
 *     url      : ruta relativa al archivo
 *     lon      : giro horizontal inicial en grados (opcional, por defecto 0)
 *     lat      : giro vertical inicial en grados  (opcional, por defecto 0)
 *     fov      : campo de visión inicial en grados (opcional, por defecto 75)
 *     hotspots : puntos de información (opcional). Cada uno: lon, lat, title y text.
 *                Tip: Mayús + clic sobre la imagen en el visor copia lon/lat.
 *     links    : botones que llevan a otra escena (opcional). Cada uno: lon, lat,
 *                go (id de la escena), label y toLon (hacia dónde mira al llegar).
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
        id: 'cocina',
        title: 'Cocina',
        url: 'images/apartamento-esteban/cocina.jpg',
        lon: 180,
        links: [
          { lon: 260, lat: -15, go: 'sala', label: 'Sala' },
          { lon: 294, lat: -10, go: 'principal', label: 'Habitación principal', toLon: 270 }
        ]
      },
      {
        id: 'sala',
        title: 'Sala',
        url: 'images/apartamento-esteban/sala.jpg',
        lon: 180,
        links: [
          { lon: 93, lat: -8, go: 'cocina', label: 'Cocina' },
          { lon: 2, lat: -10, go: 'principal', label: 'Habitación principal', toLon: 270 },
          { lon: 336, lat: -14, go: 'auxiliar', label: 'Habitación auxiliar', toLon: 180 }
        ]
      },
      {
        id: 'principal',
        title: 'Habitación principal',
        url: 'images/apartamento-esteban/habitacion-principal.jpg',
        lon: 270,
        links: [
          { lon: 114, lat: -8, go: 'sala', label: 'Sala', toLon: 180 }
        ]
      },
      {
        id: 'auxiliar',
        title: 'Habitación auxiliar',
        url: 'images/apartamento-esteban/habitacion-auxiliar.jpg',
        lon: 180,
        links: [
          { lon: 202, lat: -8, go: 'sala', label: 'Sala', toLon: 180 }
        ]
      }
    ]
  }
];
