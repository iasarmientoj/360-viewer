# Visor 360°

Visor de imágenes panorámicas equirectangulares, estático y sin build: solo HTML,
CSS y un módulo JS que carga [three.js](https://threejs.org/) desde un CDN.
Pensado para publicarse tal cual en **GitHub Pages**.

## Uso

Cada proyecto se abre solo con su enlace directo, p. ej.
`https://USUARIO.github.io/REPO/#/sauna`. La dirección general no muestra la lista de
proyectos. Esto no es un control de acceso: quien conozca o adivine un enlace, o
revise el código del sitio, puede ver los proyectos.

En el inicio está también **Abrir imagen local** (o arrastra la imagen sobre la ventana).
Esas imágenes se procesan solo en el navegador: no se suben a ningún sitio.

| Acción | Ratón / táctil | Teclado |
|---|---|---|
| Mirar alrededor | arrastrar | flechas |
| Acercar / alejar | rueda o pellizco | `+` / `-` |
| Restablecer vista | botón ⟲ | `0` |
| Rotación automática | botón ↻ | `R` |
| Pantalla completa | botón ⛶ | `F` |
| Mostrar/ocultar puntos | botón ⓘ | `I` |

## Añadir proyectos y panorámicas

1. Crea una carpeta `images/<proyecto>/` con las imágenes equirectangulares (2:1).
2. Regístralo en [`js/projects.js`](js/projects.js). Un sitio estático no puede listar
   carpetas, así que este paso es obligatorio:

```js
{
  id: 'sauna',
  name: 'Sauna',
  scenes: [
    { title: 'Sauna 01', url: 'images/sauna/sauna-01.jpg', lon: 232 }
  ]
}
```

### Botones para pasar a otra escena

Dale un `id` a cada escena y añade `links` donde esté la puerta o el paso:

```js
{ id: 'sala', title: 'Sala', url: 'images/proyecto/sala.jpg',
  links: [
    { lon: 93, lat: -8, go: 'cocina', label: 'Cocina', toLon: 180 }
  ] }
```

`go` es el `id` de la escena de destino; `toLon` (opcional) es hacia dónde mira al llegar.
Las coordenadas se obtienen con **Mayús + clic** sobre la imagen.

### Puntos de información

Cada escena puede llevar puntos que se tocan para ver un texto corto (conviene una
frase, pocos puntos por escena):

```js
{ title: 'Sauna 01', url: 'images/sauna/sauna-01.jpg',
  hotspots: [
    { lon: 273, lat: 0, title: 'Ventanal con vista', text: 'El paisaje hace parte del sauna.' }
  ] }
```

Para saber `lon` y `lat` de un lugar: **Mayús + clic** sobre la imagen en el visor.
Copia `{ lon: …, lat: …, title: '', text: '' }` listo para pegar. El botón ⓘ (o la
tecla `I`) muestra u oculta todos los puntos.

Con dos o más escenas en un proyecto aparecen el selector y los botones ‹ ›.
`lon`, `lat` y `fov` (opcionales) definen la vista inicial en grados.

## Publicar en GitHub Pages

```bash
git init
git add .
git commit -m "Visor 360"
git branch -M main
git remote add origin https://github.com/USUARIO/REPO.git
git push -u origin main
```

Luego, en el repositorio: **Settings → Pages → Source: Deploy from a branch →
Branch: `main` / `/ (root)`**. La web queda en `https://USUARIO.github.io/REPO/`.

## Notas

- **Tamaño de imagen.** GitHub Pages admite hasta 100 MB por archivo, pero cada
  visitante descarga completa la imagen que abre. Conviene comprimir las JPEG (un
  8192×4096 puede quedar en unos 2 MB). Algunos móviles no admiten texturas de más
  de 4096 px: el visor las reescala solo, pero eso gasta memoria y tiempo.
- **Pruebas en local.** Ábrelo con un servidor, no con doble clic
  (`file://` bloquea los módulos ES): `python -m http.server 8000`.
- La versión de three.js está fijada en el import map de `index.html`.

## Estructura

```
index.html          inicio, visor e import map de three.js
css/style.css       estilos
js/projects.js      lista de proyectos (edita esto)
js/viewer.js        lógica del visor y navegación
images/<proyecto>/  panorámicas de cada proyecto
```
