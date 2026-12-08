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
   - `SITE_URL` → `https://www.bencarrillo.com`
   - (opcional) `SHOP_URL` → el dominio de la tienda, ej. `https://www.shopbencarrillo.com`. Si está puesto, ese dominio muestra la tienda directo y el botón MERCH (y `www.bencarrillo.com/shop/`) manda allá. Es el mismo servicio y la misma base de datos: el panel de `bencarrillo.com/admin` controla las dos.
4. Deploy. Entrá a `/admin` (o a **Acceder** en la Mikipedia) y **cambiá la contraseña temporal en Configuración apenas entres**: este repo es público y cualquiera puede leer la contraseña temporal.
5. **Dominios (solo GoDaddy + Railway)**: GoDaddy no deja apuntar el dominio sin www a Railway, así que la versión oficial es **con www**.
   - Railway → servicio web → Settings → Networking → Custom Domain → `www.bencarrillo.com` y `www.shopbencarrillo.com`.
   - GoDaddy → DNS de cada dominio → registro **CNAME** `www` → el valor que da Railway (y el **TXT** de verificación si lo pide).
   - GoDaddy → **Reenvío (Forwarding)** del dominio → `https://www.bencarrillo.com` (y `https://www.shopbencarrillo.com` para el de la tienda), tipo permanente (301).
   - Cuando los dos carguen, recién ahí poner `SHOP_URL`.
6. Cuando el dominio ya apunte a Railway, desactivá GitHub Pages (o dejalo: sin servidor el sitio funciona, pero sin analíticas, sin mailing list y con la tienda de `shop/products.json`).

### Google (para salir primero al buscar "Ben Carrillo")
Ya está hecho en el código: título y descripción, `canonical` a https://www.bencarrillo.com/, imagen para redes
(`assets/images/og/og-ben-carrillo.jpg`), datos estructurados (Person/MusicGroup con todos sus perfiles: Spotify,
Apple Music, YouTube, TIDAL, Deezer, Amazon, Instagram, TikTok, Bandsintown), `robots.txt` y `sitemap.xml`.
La Mikipedia tiene `noindex` para que Google no la tome como información real.

Lo que solo pueden hacer ustedes (y es lo que más pesa):
1. **Google Search Console** (search.google.com/search-console) → agregar `bencarrillo.com` → verificar el dominio con el registro DNS → enviar `https://www.bencarrillo.com/sitemap.xml`. Si la tienda tiene su dominio, agregarlo también como otra propiedad y enviar `https://www.shopbencarrillo.com/sitemap.xml`.
2. Poner **bencarrillo.com** en la bio de Instagram, TikTok, YouTube, Spotify for Artists y en el link de featured.fm. Los enlaces desde sus perfiles oficiales son la señal más fuerte para Google.
3. Paciencia: Google tarda de días a algunas semanas en mostrar el sitio arriba.

---


## Archivos del sitio

- `index.html` + `css/home.css` + `js/home.js`: la home (BEN, demo, MERCH / MUSIC / MAILING LIST / GIRA, Discord, explosión).
- `js/i18n.js`: idiomas (English, Español, Kaqchikel, árabe y los raros). Para agregar uno, copiar un bloque.
- `js/analytics.js`: manda las visitas y clics al servidor. `js/phone-picker.js`: teléfono con bandera y código.
- `shop/`: tienda tipo PowerPoint. Con servidor lee las prendas del panel; sin servidor, de `shop/products.json`.
- `wikipedia/`: la **Mikipedia** de Ben en 2033 (ficción, con `noindex`). "Acceder" lleva al panel.
- `privacidad/`: aviso de privacidad (enlazado abajo, en pequeño).

### Cambiar cosas rápido

| Qué | Dónde |
| --- | --- |
| Prendas, precios, tallas, PayPal y envío | Panel → Merch (carrito) |
| Canción demo | Panel → Canción demo |
| Mailing list | Panel → Mailing list (descargar Excel) |
| Link de Discord | `href` del elemento `id="discord"` en `index.html` |
| Imágenes de las casillas | las `<img>` de cada `.tile` en `index.html` |
| Link de GIRA | `href` de `.tile--tour .tile__label` en `index.html` |
| Links de música | la ventana `win-music` en `index.html` |
| Artículo de Mikipedia | `wikipedia/index.html` |
