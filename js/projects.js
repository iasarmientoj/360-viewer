/**
 * Proyectos del visor. Cada proyecto tiene su carpeta en `images/<proyecto>/`.
 *
 *   id     : identificador único, sin espacios (aparece en la URL: #/sauna)
 *   name   : nombre que se muestra en la pantalla de inicio
 *   cover  : portada de la tarjeta (opcional; imagen pequeña, p. ej. 960x600)
 *   scenes : panorámicas equirectangulares (2:1) del proyecto
 *     title : nombre de la escena
 *     url   : ruta relativa al archivo
 *     lon   : giro horizontal inicial en grados (opcional, por defecto 0)
 *     lat   : giro vertical inicial en grados  (opcional, por defecto 0)
 *     fov   : campo de visión inicial en grados (opcional, por defecto 75)
 */
window.PROJECTS = [
  {
    id: 'andalasia',
    name: 'Andalasia',
    cover: 'images/andalasia/portada.jpg',
    scenes: [
      { title: 'Salón principal', url: 'images/andalasia/panorama-01.jpg', lon: 0 }
    ]
  },
  {
    id: 'sauna',
    name: 'Sauna',
    cover: 'images/sauna/portada.jpg',
    scenes: [
      { title: 'Sauna 01', url: 'images/sauna/sauna-01.jpg', lon: 232 }
    ]
  }
];
