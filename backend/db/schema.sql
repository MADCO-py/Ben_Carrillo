-- ============================================================
-- BEN CARRILLO — esquema de base de datos (PostgreSQL)
-- ============================================================
-- Se corre al arrancar el servidor (ver backend/db/migrate.js).
-- Es seguro volver a correrlo: todo usa IF NOT EXISTS.
-- ============================================================

-- ---------- PANEL DE ADMIN ----------
CREATE TABLE IF NOT EXISTS admin_users (
  id                SERIAL PRIMARY KEY,
  username          TEXT UNIQUE NOT NULL,
  password_hash     TEXT NOT NULL,
  rol               TEXT NOT NULL DEFAULT 'staff',   -- 'admin' (gestiona usuarios) | 'staff' (todo lo demás)
  intentos_fallidos INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- sesiones de login del panel (connect-pg-simple)
CREATE TABLE IF NOT EXISTS session (
  sid    VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
  sess   JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session (expire);

-- ---------- VISITANTES Y EVENTOS (analíticas) ----------
-- Un "visitante" = un ID anónimo que vive en el localStorage del navegador.
-- No se guarda la IP: se usa una sola vez para estimar país/región/ciudad.
CREATE TABLE IF NOT EXISTS visitantes (
  id             TEXT PRIMARY KEY,
  primera_visita TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultima_visita  TIMESTAMPTZ NOT NULL DEFAULT now(),
  geo_country    TEXT,
  geo_region     TEXT,
  geo_city       TEXT,
  dispositivo    TEXT,          -- mobile | desktop | tablet
  navegador      TEXT,
  referrer       TEXT,          -- dominio de referencia (instagram.com, google, directo...)
  utm_source     TEXT,
  utm_campaign   TEXT
);
CREATE INDEX IF NOT EXISTS idx_visitantes_ultima ON visitantes (ultima_visita);

-- Eventos crudos (se resumen y purgan pasados 90 días, ver jobs/rollup.js).
-- tipo: pageview | seccion_vista | seccion_tiempo | click | idioma | tour_paso |
--       explosion | explosion_restaurada | demo_play | demo_progreso |
--       tienda_agregar | checkout_inicio | compra | suscripcion
CREATE TABLE IF NOT EXISTS eventos (
  id           BIGSERIAL PRIMARY KEY,
  visitante_id TEXT NOT NULL REFERENCES visitantes(id) ON DELETE CASCADE,
  tipo         TEXT NOT NULL,
  detalle      TEXT,
  valor        NUMERIC,
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo_fecha ON eventos (tipo, creado_en);
CREATE INDEX IF NOT EXISTS idx_eventos_visitante ON eventos (visitante_id);
CREATE INDEX IF NOT EXISTS idx_eventos_creado ON eventos (creado_en);

CREATE TABLE IF NOT EXISTS eventos_agregados_dia (
  dia        DATE NOT NULL,
  tipo       TEXT NOT NULL,
  detalle    TEXT NOT NULL DEFAULT '',
  cantidad   BIGINT NOT NULL DEFAULT 0,
  valor_suma NUMERIC NOT NULL DEFAULT 0,
  valor_prom NUMERIC NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, tipo, detalle)
);

-- métricas sueltas (ej. pico histórico de gente conectada)
CREATE TABLE IF NOT EXISTS metricas (
  clave          TEXT PRIMARY KEY,
  valor          NUMERIC NOT NULL DEFAULT 0,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- MAILING LIST ----------
CREATE TABLE IF NOT EXISTS suscriptores (
  id          SERIAL PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  ubicacion   TEXT,                 -- lo que la persona escribió ("Ciudad, País")
  telefono    TEXT,                 -- en formato internacional (+50212345678)
  pais_tel    TEXT,                 -- código ISO del país elegido para el teléfono (GT, US...)
  idioma      TEXT,                 -- idioma en el que tenía la página
  origen      TEXT,                 -- de dónde vino la visita (instagram, google...)
  geo_country TEXT,                 -- país estimado por IP
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- ARCHIVOS SUBIDOS DESDE EL PANEL ----------
-- Fotos de merch y la canción demo se guardan dentro de PostgreSQL, así no
-- se pierden cuando Railway vuelve a desplegar (no hace falta un volumen).
CREATE TABLE IF NOT EXISTS archivos (
  id        UUID PRIMARY KEY,
  nombre    TEXT,
  mime      TEXT NOT NULL,
  bytes     BYTEA NOT NULL,
  tamano    INTEGER NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- TIENDA (merch) ----------
CREATE TABLE IF NOT EXISTS merch_productos (
  id      SERIAL PRIMARY KEY,
  codigo  TEXT UNIQUE NOT NULL,            -- TS-01, HD-01...
  nombre  TEXT NOT NULL,
  precio  NUMERIC NOT NULL DEFAULT 0,       -- en la moneda de la tienda (ajustes.moneda)
  imagen  TEXT,                             -- URL: /api/files/<uuid> o ruta del sitio (../assets/...)
  tallas  JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{"talla":"S","stock":5},...] en orden (0 = agotada)
  info    JSONB NOT NULL DEFAULT '[]'::jsonb, -- líneas de información
  activo  BOOLEAN NOT NULL DEFAULT true,
  orden   INTEGER NOT NULL DEFAULT 0
);

-- ajustes sueltos editables desde el panel (PayPal, envío, canción demo...)
CREATE TABLE IF NOT EXISTS ajustes (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL
);
