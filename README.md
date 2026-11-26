# Visor 360°

Visor de imágenes panorámicas equirectangulares, estático y sin build: solo HTML,
CSS y un módulo JS que carga [three.js](https://threejs.org/) desde un CDN.
Pensado para publicarse tal cual en **GitHub Pages**.

## Uso

Al entrar aparecen los proyectos disponibles. Al elegir uno se abre el visor, y con
**‹ Proyectos** (o `Esc`, o el botón atrás del navegador) se vuelve al inicio. Cada
proyecto tiene enlace propio, p. ej. `https://USUARIO.github.io/REPO/#/sauna`.

En el inicio está también **Abrir imagen local** (o arrastra la imagen sobre la ventana).
Esas imágenes se procesan solo en el navegador: no se suben a ningún sitio.

| Acción | Ratón / táctil | Teclado |
|---|---|---|
| Mirar alrededor | arrastrar | flechas |
| Acercar / alejar | rueda o pellizco | `+` / `-` |
| Restablecer vista | botón ⟲ | `0` |
| Rotación automática | botón ↻ | `R` |
| Pantalla completa | botón ⛶ | `F` |
| Volver a los proyectos | ‹ Proyectos | `Esc` |

## Añadir proyectos y panorámicas

1. Crea una carpeta `images/<proyecto>/` con las imágenes equirectangulares (2:1) y,
   opcionalmente, una portada pequeña `portada.jpg` (p. ej. 960×600).
2. Regístralo en [`js/projects.js`](js/projects.js). Un sitio estático no puede listar
   carpetas, así que este paso es obligatorio:

```js
{
  id: 'sauna',
  name: 'Sauna',
  cover: 'images/sauna/portada.jpg',
  scenes: [
    { title: 'Sauna 01', url: 'images/sauna/sauna-01.jpg', lon: 232 }
  ]
}
```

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
images/<proyecto>/  panorámicas y portada de cada proyecto
```
