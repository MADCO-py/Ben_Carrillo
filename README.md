# BEN CARRILLO

## Versión 3 — sitio + panel privado + base de datos (PostgreSQL)

Igual que Los Skeepers: un solo servidor Node/Express que sirve el sitio, el panel
de admin (`/admin`) y la API, con PostgreSQL. Se publica en **Railway**.

```
Ben_Carrillo/
├── index.html, css/, js/, assets/, shop/, wikipedia/   ← el sitio (también funciona solo en GitHub Pages)
├── backend/          ← Node/Express: sitio + /admin + /api
│   ├── server.js       arranca: crea tablas, crea el usuario del panel, sirve todo
│   ├── db/schema.sql   todas las tablas, comentadas
│   └── routes/         track (analíticas), subscribers (mailing list), content (tienda, canción, archivos), admin (dashboard)
├── admin-panel/      ← el panel (React + Recharts), con el estilo de la página
├── Dockerfile        ← lo que usa Railway
└── docker-compose.yml← para probar todo en tu compu
```

### Qué hay en el panel (`/admin`)
- **Dashboard**: activos ahora, visitas hoy/semana/mes, pico histórico, visitas por día, nuevos vs. recurrentes, mapa de calor día×hora, tiempo por sección (home, cada ventana, Mikipedia, cada slide de la tienda), clics, embudo de la tienda (vio → bolsa → PayPal → compra) con ventas, prendas más agregadas, el bus de TOUR clic por clic, idiomas elegidos, explosiones del Discord, dispositivo, navegador, ubicaciones (país/región/ciudad), de dónde vienen, plataforma de música más clickeada, la canción demo (plays, % escuchado) y suscripciones/ventas por día. Filtros por 7/30/90 días, origen y dispositivo.
- **Mailing list**: cada persona con correo, teléfono (con país), ubicación, idioma y origen. Buscar, quitar, **descargar Excel**.
- **Merch (carrito)**: editar/crear/borrar prendas (código, nombre, precio, foto, tallas con existencias, información, visible/oculta) y el pago/envío (PayPal Client ID, moneda, costo de envío, envío gratis desde, a dónde se envía).
- **Canción demo**: subir el audio (MP3/M4A/WAV/OGG, máx. 30 MB) y cambiar el nombre. Se reemplaza al instante.
- **Usuarios** y **Configuración** (cambiar contraseña, exportar Excel).

Las fotos y la canción que se suben se guardan **dentro de PostgreSQL**, así no se pierden cuando Railway vuelve a desplegar.
Las analíticas son anónimas: cada visitante es un ID al azar en su navegador; la IP solo se usa para estimar el país y no se guarda.

### Probarlo en tu compu
```bash
cp .env.example .env      # y cambiá los valores
docker compose up --build
```
Sitio: http://localhost:3000 · Panel: http://localhost:3000/admin

### Subirlo a Railway
1. En Railway: **New Project → Deploy from GitHub repo** → este repo (detecta el `Dockerfile` solo).
2. En el mismo proyecto: **New → Database → PostgreSQL**.
3. En el servicio web → **Variables**:
   - `DATABASE_URL` → `${{Postgres.DATABASE_URL}}` (referencia a la base de Railway)
   - `SESSION_SECRET` → un texto largo al azar
   - (opcional) `ADMIN_USER` / `ADMIN_DEFAULT_PASSWORD` → si no se ponen, el primer usuario es `madcarranzaosorio@gmail.com` con la contraseña temporal `12345`
   - `SITE_URL` → `https://bencarrillo.com`
4. Deploy. Entrá a `/admin` (o a **Acceder** en la Mikipedia) y **cambiá la contraseña temporal en Configuración apenas entres**: este repo es público y cualquiera puede leer la contraseña temporal.
5. **Dominio**: en el servicio web → Settings → Networking → **Custom Domain** → `bencarrillo.com` (y `www.bencarrillo.com`, que redirige solo a la versión sin www). Railway te da los registros DNS para poner donde compraste el dominio.
6. Cuando el dominio ya apunte a Railway, desactivá GitHub Pages (o dejalo: sin servidor el sitio funciona, pero sin analíticas, sin mailing list y con la tienda de `shop/products.json`).

### Google (para salir primero al buscar "Ben Carrillo")
Ya está hecho en el código: título y descripción, `canonical` a https://bencarrillo.com/, imagen para redes
(`assets/images/og/og-ben-carrillo.jpg`), datos estructurados (Person/MusicGroup con todos sus perfiles: Spotify,
Apple Music, YouTube, TIDAL, Deezer, Amazon, Instagram, TikTok, Bandsintown), `robots.txt` y `sitemap.xml`.
La Mikipedia tiene `noindex` para que Google no la tome como información real.

Lo que solo pueden hacer ustedes (y es lo que más pesa):
1. **Google Search Console** (search.google.com/search-console) → agregar `bencarrillo.com` → verificar el dominio con el registro DNS → enviar `https://bencarrillo.com/sitemap.xml`.
2. Poner **bencarrillo.com** en la bio de Instagram, TikTok, YouTube, Spotify for Artists y en el link de featured.fm. Los enlaces desde sus perfiles oficiales son la señal más fuerte para Google.
3. Paciencia: Google tarda de días a algunas semanas en mostrar el sitio arriba.

---


## Versión 2 (simple) — lo que está activo ahora

- `index.html` + `css/home.css` + `js/home.js`: home simple (nombre, demo, MERCH / MUSIC / MAILING LIST / TOUR, cintas, logo de Discord que rebota).
- `shop/`: tienda tipo PowerPoint (miniaturas a la izquierda, zoom y presentar abajo), bolsa y pago con PayPal.
- `wikipedia/`: la **Mikipedia** falsa de Ben en 2033. Se abre en otra pestaña desde el nombre, en `bencarrillo.com/wikipedia/`.

### Cambiar cosas rápido

| Qué | Dónde |
| --- | --- |
| Canción demo | Panel → Canción demo (subir el audio). Sin servidor: `assets/audio/` + `content/demo.json`. |
| Link de Discord | `href="#"` del elemento `id="discord"` en `index.html`. |
| Lista de correo | Se guarda en PostgreSQL (panel → Mailing list). En GitHub Pages, sin servidor, no se puede guardar. |
| Imágenes de las casillas | Las `<img>` dentro de cada `.tile` en `index.html`. En TOUR, la palabra lleva a Bandsintown y el bus es un juguete (3 clics: CHACARA CHACARA, 5: se va y cae del cielo). |
| Animaciones random (PowerPoint mal hecho) | Lista `moves` al final de `js/home.js`. |
| Texto de las cintas | Los `<span>` de `.ticker` en `index.html` (repetir el mismo texto dos veces). |
| Artículo de Mikipedia | `wikipedia/index.html`. |
| Tienda (MERCH) | `shop/products.json`: prendas, precios, tallas e inventario por talla (0 = agotado). Las imágenes van en `images`. |
| PayPal | `paypalClientId` en `shop/products.json` (Client ID de la app de PayPal en developer.paypal.com). Vacío = el botón dice "coming soon". |
| Envío | `shipping`, `freeShippingFrom` y `shipsTo` en `shop/products.json`. |
| Idiomas de la home | `js/i18n.js`. Principales: English, Español, Kaqchikel, árabe. Los raros van debajo; para agregar uno, copiar un bloque. |

Lo de abajo describe la versión anterior (el cuaderno); sus archivos siguen en el repo pero ya no se cargan.

---

Sitio estático para GitHub Pages. HTML, CSS y JavaScript sin compilación ni dependencias de producción.

## Vista local

Desde esta carpeta:

```bash
python3 -m http.server 4173
```

Abrir http://localhost:4173. Usar un servidor local: abrir `index.html` directamente como `file://` impide leer los archivos JSON en varios navegadores.

## Orden de los archivos

- `index.html`: estructura de las secciones, enlaces y texto inglés inicial.
- `css/style.css`: composición, colores, tamaños, móvil y movimiento reducido.
- `css/fonts.css` y `assets/fonts/`: tipografías locales.
- `js/app.js`: transición de paisajes, selector de idioma, menú y reproductores.
- `content/i18n/es.json`: texto español de referencia.
- `content/i18n/en.json`: versión inglesa.
- `content/i18n/ar.json`, `pt.json`, `ru.json`: árabe, portugués y ruso.
- `content/i18n/cak.json`: Kaqchikel parcial, con textos largos en español y aviso visible.
- `content/i18n/archive/quc.json`: antiguo borrador k’iche’, conservado fuera del selector.
- `js/locales.js`: orden, dirección y formato regional de los seis idiomas.
- `content/album.json`: metadatos verificados del álbum y canciones.
- `content/videos.json`: identificadores y títulos oficiales de los videos.
- `assets/images/artista/`: retrato autorizado para esta propuesta y original.
- `assets/images/paisajes/`: Atitlán, desierto y playa; originales y versiones web.
- `assets/images/albumes/`: portadas.
- `assets/images/videos/`: miniaturas locales.
- `docs/FUENTES.md`: fuentes, créditos y pendientes editoriales.

## Cambiar contenido

1. Editar los textos en los seis JSON activos de `content/i18n/`, conservando sus claves. `\n` indica salto de línea. Al cambiar inglés, actualizar también el texto inicial correspondiente en `index.html` para mantener la versión sin JavaScript y los buscadores.
2. Cambiar una foto conservando el nombre y proporción previstos, o actualizar su ruta y dimensiones en HTML. Conservar los originales. No usar las tres fotos del vestuario: fueron referencias, sin autorización para publicarlas.
3. Para videos, editar `content/videos.json` y guardar una miniatura con el ID como nombre en `assets/images/videos/`. El reproductor no carga hasta pulsar reproducir.
4. La selección musical está en `selected` dentro de `js/app.js`. Los IDs de canciones están en `content/album.json`.
5. Actualizar créditos al cambiar imágenes.

## Publicar en GitHub Pages

Repositorio: https://github.com/MADCO-py/Ben_Carrillo

En GitHub: **Settings → Pages → Deploy from a branch → rama deseada → /(root)**. Guardar. No requiere un workflow de compilación ni dominio propio. Todas las rutas internas son relativas y funcionan bajo `/Ben_Carrillo/`.

Esta entrega prepara los archivos; no cambia la configuración de GitHub ni hace push automáticamente.

## Verificación de desarrollo

Opcional, requiere Node y Playwright (`npm install` y `npx playwright install chromium`). Con el servidor local activo, ejecutar `npm test`. Las capturas se guardan en `artifacts/`, excluido de Git. `npm run check` revisa la sintaxis de JavaScript.

La comprobación verifica anchos de 360, 390, 768, 1024 y 1440 píxeles, idiomas, ausencia de desbordamiento, retorno del blanco al subir, menú, créditos y creación diferida de reproductores. Los reproductores externos se interceptan en esta prueba: su reproducción real depende del proveedor.

## Comportamiento

- Recorrido continuo y reversible: blanco → Atitlán → desierto → playa.
- Sin secuestro del scroll ni audio automático al entrar.
- Las tres capas se mantienen montadas; un solo `requestAnimationFrame` actualiza su opacidad.
- Imágenes con dimensiones reservadas, fuentes locales y miniaturas locales.
- Los reproductores de Spotify (álbum, artista y tres canciones) aparecen directamente y usan carga nativa diferida, sin reproducción automática. YouTube carga al activar sus videos. Los enlaces directos de las plataformas permiten escuchar incluso si un embed falla.
- `prefers-reduced-motion` desactiva desplazamiento suave, animaciones y transformaciones decorativas.
- English / Español / العربية / Kaqchikel / Português / Русский conserva la selección en el navegador.
- El título “¿QUIÉN PUTAS ES BEN CARRILLO?” se conserva en español.

## Pendientes antes de una publicación definitiva

- Revisión lingüística integral de k’iche’, incluida la variante. Es una traducción de trabajo; los diccionarios sustentan vocabulario, no validan la traducción completa.
- Confirmar autoría/créditos del retrato y la foto de playa facilitados por el usuario.
- Sustituir o ampliar fotografías cuando exista una selección autorizada. La sección fotográfica usa el único retrato aprobado; no inventa una galería.
- Añadir contacto profesional cuando se facilite; no se muestra un correo ficticio.

## Nueva entrada: el cuaderno

`css/book.css` y `js/book.js` controlan el cuaderno café. El libro ocupa toda la pantalla inicial. El scroll gira una cubierta con anverso y reverso, mantiene el índice, gira una hoja de dos caras para mostrar la biografía y retira el libro abierto hacia arriba para revelar el viaje y continuar con scroll normal. Los botones del índice llevan a los capítulos. Con movimiento reducido o ventanas de poca altura, se muestran páginas legibles en flujo normal, sin giros 3D ni bloqueo del contenido.

- `assets/images/stickers/`: los cinco stickers proporcionados por el usuario, conservados tal cual. Tamaño, superposición, recorte visual y rotación se ajustan con `.sticker-*` en `css/book.css`.
- `css/schoolbell.css`: **Schoolbell**, solicitada por el usuario, guardada localmente con licencia Apache 2.0. `css/art-direction.css` aplica papel rayado, marcas, manchas y el cambio a la estética azul y blanca de Los Ángeles. Caveat se conserva como recurso anterior, sin ser la fuente activa del libro.
- `content/tour.json`: fechas **ficticias de demostración**, señaladas en la interfaz. No hay venta de entradas.
- `content/merch.json`: productos y precios **conceptuales**, editables. Ilustraciones SVG originales en `assets/images/merch/`. Hay bolsa y checkout de vista previa; no hay cobros conectados.
- Mailing list: formulario demostrativo con validación y consentimiento. **No envía ni guarda correos**, ni afirma una suscripción exitosa. Requiere conectar un proveedor antes de usarlo públicamente.
- Coming soon: espacio editorial sin anuncio inventado.
- Final: llegar al fondo no reinicia. Se necesita insistir bajando con rueda, varios gestos táctiles o teclado; también existe un botón directo. Al reiniciar, se vuelve a la cubierta.

La biografía aprobada se trasladó completa al cuaderno. Prensa, fotos y redes siguen disponibles en el viaje. Las cifras y fechas demo deben sustituirse antes de anunciar productos o conciertos reales.

La hoja usa dieciséis segmentos con anverso y reverso: la curvatura crece durante el giro y desaparece al asentarse, donde se dibuja una cara completa para evitar costuras. Las texturas vectoriales están en `assets/textures/`. La colección de merch contiene seis prendas conceptuales y mantiene fondo blanco, prendas negras y etiquetas pequeñas.

## Transiciones y flechas del cuaderno

El giro sigue directamente el scroll: detenerse permite mirar la hoja a medio pasar, según la preferencia final del usuario. Las flechas dibujadas en ambos lados permiten volver a la cubierta, abrir el índice, pasar a la biografía y salir al viaje. Su recorrido mantiene fotogramas intermedios aunque Chrome se ralentice; rueda, gesto táctil o teclado cancelan ese recorrido para devolver el control manual.

La salida del libro enlaza con scroll normal. En movimiento reducido o ventanas muy bajas se conserva la lectura en flujo normal. Schoolbell se precarga; los archivos CSS/JS llevan una versión explícita en sus URLs para evitar mezclar recursos viejos en caché después de publicar en GitHub Pages.

`node scripts/check-book-transitions.cjs` comprueba giros intermedios, ambas flechas, vuelta, salida y carga de recursos bajo `/Ben_Carrillo/`. Se puede configurar `SITE_URL` para apuntar al servidor local o al sitio publicado. Los asteriscos naranjas del índice y DREAMER se reemplazaron por garabatos en grafito.

## Rendimiento del giro en Firefox

Los valores animados se registran como propiedades CSS que no se heredan, evitando recalcular todos los textos de las copias de la hoja en cada fotograma. Las sombras se componen mediante opacidad, y la hoja se prepara en grupos pequeños durante los tiempos libres del navegador.

Las texturas de `assets/textures/*.svg` se conservan como originales. Las versiones `.webp` se prerenderizaron al tamaño original y se codificaron sin pérdida: mantienen el acabado sin ejecutar filtros SVG durante el giro.

Las flechas dedican su recorrido a los tramos visibles de apertura, vuelta y salida. Su reloj usa tiempo real: los fotogramas lentos ya no multiplican la duración del movimiento. El scroll manual sigue controlando la hoja directamente.

Las comprobaciones aceptan `BROWSER=firefox` y `SITE_URL` para probar específicamente Firefox y la ruta de GitHub Pages.

### Caras preparadas para el giro

`js/vendor/html-to-image.js` (1.11.13, MIT) prepara dos imágenes temporales en memoria a partir del contenido real de la hoja, con Schoolbell y las imágenes locales incorporadas. Los segmentos comparten estas dos caras durante el giro; las páginas en reposo conservan el HTML accesible y sus enlaces. Se preparan otra vez al cambiar idioma o tamaño, a la densidad de pantalla hasta 2×. Si la captura no es compatible, se conserva el renderizado HTML.

No se usa un servidor ni se envían datos: la preparación sucede dentro del navegador. La biblioteca y su licencia están guardadas localmente.

El giro preparado se dibuja en una sola superficie WebGL mediante `js/page-renderer.js`, con una malla curva de 32 tramos. Las imágenes se comparten durante el movimiento, evitando transformar y pintar docenas de capas HTML. Se precalienta el primer dibujo durante la preparación; si WebGL no está disponible o se pierde el contexto, siguen disponibles las caras HTML/imagen. Los valores animados no se heredan a todo el documento.

En Firefox se priorizan las caras cacheadas con composición CSS nativa, evitando la copia adicional del canvas WebGL en ese motor. Los demás navegadores pueden usar la malla WebGL. La preparación pesada se difiere hasta que se abre el cuaderno: la portada inicial no construye las dieciséis copias de texto. Durante las flechas, la posición visual se anima sin desplazar todo el documento en cada fotograma; un gesto manual sincroniza inmediatamente el scroll real.

### El sueño no se suelta · recorrido horizontal

`js/story-rail.js` y `css/story-rail.css` fijan este capítulo mientras el scroll vertical recorre el texto y cinco publicaciones de TikTok. Al llegar al extremo, el documento continúa hacia abajo; al subir, el recorrido se invierte. No se bloquean los eventos de rueda o de pantalla táctil. El fondo de desierto se desplaza lentamente mediante composición CSS.

Los enlaces e identificadores están en `#historia` dentro de `index.html`. El primer post es de fotos. Los reproductores oficiales se crean automáticamente al entrar las tarjetas en pantalla y se pausan al salir; conservan sus portadas y controles nativos, sin un botón intermedio. Siempre hay un enlace externo y se muestra un aviso si TikTok informa un error. La disponibilidad de las publicaciones depende de TikTok; durante la prueba real el servicio respondió con errores de servidor. `js/tiktok-player.js` comprueba mensajes del reproductor (no solo el evento de carga), conserva un viewport nativo mínimo de 325 px escalado al espacio disponible y ofrece reintentar o abrir el post ante error o falta de respuesta. El estado de carga se retira cuando termina de cargar el documento nativo; no se espera obligatoriamente `onPlayerReady`, ya que algunos reproductores muestran la portada sin emitirlo. Se mantienen los avisos ante errores notificados por TikTok, fallos de red o carga que no termina. No se hacen reintentos automáticos. Si el servicio responde con HTTP 429, no puede garantizarse una portada nativa.

Con movimiento reducido o pantallas de menos de 541 px de altura se usa una tira horizontal nativa sin fijar el capítulo. Incluye flechas, navegación con teclado y enlaces accesibles. Kaqchikel muestra la navegación traducida y conserva los textos largos en español con aviso de revisión.

Prueba del recorrido: `node scripts/check-story-rail.cjs` (acepta `BROWSER=firefox`, `PLAYWRIGHT_MODULE` y `SITE_URL`). Se simula solamente la respuesta externa de TikTok para comprobar posición fija, paralaje, salida, retorno, flechas y tamaños sin depender del servicio.

El personaje de `js/story-walker.js` usa las tres hojas PNG originales del usuario, guardadas en `assets/images/personaje/`: cuatro cuadros por hoja, sin modificar las ilustraciones. `js/walker-atlas.js` aplica máscaras SVG individuales porque los dibujos no están alineados en columnas uniformes; las poses de descanso usan un borde escalonado que separa la bandera de los pies del cuadro vecino. Camina de un extremo al otro; los tres primeros clics aumentan la velocidad de desplazamiento: cruza el ancho disponible aproximadamente en 1,6 s, 0,85 s y 0,45 s (con mínimos de velocidad para móvil). El cuarto lo sienta a tomar agua y el quinto vuelve a caminar. Su desplazamiento es independiente del scroll, no tapa los reproductores y se pausa fuera de pantalla o con la pestaña oculta. Con movimiento reducido conserva poses estáticas. Las imágenes se cargan al acercarse a la sección.

### Música dentro del sitio

`css/music.css` mantiene 352 píxeles interiores reales para los reproductores de álbum y artista. Un contenedor con borde o con `flex-shrink` podía reducir ese alto y activar el diseño compacto de Spotify, dejando espacio vacío. Los tres temas de la selección tienen reproductores nativos compactos de 80 px, con su botón de reproducción y las muestras que Spotify habilite para el navegador. No se descargan ni se alojan audios.

“Todas las plataformas” abre un selector local, alimentado por `content/platforms.json`: Spotify, Apple Music, YouTube/YouTube Music, Deezer y TIDAL se seleccionan en el mismo reproductor del álbum. Amazon Music y Pandora conservan enlaces directos claramente señalados con ↗. Se reemplaza el reproductor anterior al cambiar de plataforma. El perfil del artista permanece visible debajo de DREAMER, ahora rojo.

### Cuaderno en celular

`css/book-mobile.css` mantiene una página completa dentro del alto visible y reserva el borde inferior para paginación y flechas. La foto de la biografía se revela durante el giro, sin esperar al último fotograma; se evita WebGL en móvil para que no se superponga una foto ampliada al diseño de una sola página. El CTA del pie solo aparece en la portada: índice y biografía conservan sus propios botones.

`js/book.js` separa el alto visible del recorrido de scroll: al plegarse las barras del navegador, el alto del cuaderno cambia y la distancia para pasar páginas se mantiene. La altura visual sigue `100dvh` desde CSS y se atiende `visualViewport.resize`; un fondo de papel extendido evita destellos del velo claro durante los estados intermedios del navegador y los giros en perspectiva. Al girar el teléfono o cambiar de ancho se recalcula esa referencia. La biografía usa texto adaptable y permite desplazamiento interior si hace falta para leerla completa en pantallas bajas. El scroll manual conserva el control del giro y puede detenerse a mitad de una hoja.

Prueba móvil: `node scripts/check-mobile-book.cjs`, con `BROWSER=firefox` opcional. Comprueba portada completa, foto durante el giro, un único CTA, contenido dentro del margen, cambios de barra del navegador y salida continua al viaje.

### Identidad, archivo y formulario internacional

La web abre en inglés en una visita nueva; español ocupa el segundo lugar; siguen árabe, Kaqchikel, portugués y ruso. Kaqchikel es parcial y muestra un aviso. La nueva preferencia se guarda en `ben-language-v2`, para que el español que antes se guardaba por defecto no impida el nuevo inicio en inglés. Una elección posterior del visitante se conserva. El HTML inicial ya contiene la versión inglesa.

El cuaderno usa la firma suministrada, conserva el quetzal y reemplaza los otros stickers por el bus de Ben y la bolsa de Carrillo Merch. La biografía EN/ES procede del texto nuevo del usuario; Kaqchikel usa por ahora ese texto en español hasta revisión. “¿QUIÉN PUTAS ES BEN CARRILLO?”, Ahuevix, Maltiox, mis baddiez!! y simón! permanecen iguales en todos los idiomas.

Las fotos originales están en `assets/images/artista/originales/` y las copias WebP de carga ligera, en la carpeta superior. La firma y el logo se guardan en `assets/images/marca/`; el favicon usa una exportación legible del monograma BC suministrado. Las fotos adultas de Jose Misa conservan su crédito. Los nombres descriptivos de las fotos de infancia no agregan identidades ni relaciones de las otras personas retratadas.

Hay cinco TikToks sin duplicados, en este orden: `7602424549593910542`, `7498185231090896170`, `7554576595160173879`, `7550853818729106701`, `7707047650616446222`.

El correo sigue siendo obligatorio y el teléfono es opcional. `js/phone-field.js` ofrece países y códigos internacionales, acepta números nacionales o con prefijo +, valida y normaliza a E.164 mediante libphonenumber-js 1.13.16 (MIT), guardado en `js/vendor/`. No se consultan servicios externos con los números. El formulario sigue siendo una demostración: no guarda ni envía correos ni teléfonos.

Pruebas de esta entrega: `node scripts/check-artist-refresh.cjs`, `node scripts/check-mobile-book.cjs` y `node scripts/check-tiktok-preview.cjs` (admiten `BROWSER=firefox`).

## Idiomas y tapa azul

La cubierta usa el azul `#164397`, muestreado de la referencia del usuario, conservando el desgaste y la textura. La firma al final de la biografía crece hasta 430 px y ocupa el ancho disponible en móvil.

El selector desplegable mantiene el orden de `js/locales.js`. Árabe activa RTL para los textos; el libro y el recorrido horizontal conservan sus coordenadas físicas. Kaqchikel (`cak`) es distinto de k’iche’ (`quc`): solo las etiquetas documentadas están traducidas; los textos largos llevan `lang="es"` y un aviso visible. El glosario de referencia se registra en `docs/FUENTES.md`.

`node scripts/check-locales.cjs` verifica los seis idiomas en escritorio y móvil, persistencia, dirección, firma, color y validación de teléfono. Requiere Playwright y servidor local.

## Tienda y firmas (actualización)

La merch actual contiene seis prendas y usa `js/shop.js` para producto, talla, bolsa y checkout de vista previa con envío solo a Estados Unidos. Los cobros siguen desactivados. `js/guestbook.js` agrega la hoja de firmas con color fijo por navegador y persistencia local en IndexedDB. No hay mural compartido todavía. Ver [conexión de pagos y mural](docs/COMPRAS_Y_FIRMAS.md) para el estado exacto y la siguiente fase de backend.

Prueba: `node scripts/check-shop-guestbook.cjs`, con `BROWSER=firefox` para el segundo motor.

Los ocho dibujos suministrados para el índice están ordenados en `assets/images/cuaderno/`, con originales conservados. `css/notebook-art.css` ajusta los iconos, el nombre y los volcanes en escritorio y móvil.

En móvil el giro usa una hoja completa del índice, sin las caras segmentadas del escritorio ni la copia de foto/título al dorso. La biografía se revela después de pasar el canto de la hoja. Su encabezado queda contenido y la lectura interior no propaga el scroll al giro del libro. El recorrido móvil se calcula con el mismo alto real del escenario para mantenerlo estable cuando cambian las barras del navegador.
