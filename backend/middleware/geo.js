// Convierte la IP de la request a país/región UNA sola vez, con una base de
// datos offline (geoip-lite, sin llamar a ningún servicio externo ni guardar
// la IP en ningún lado). Deja el resultado en req.geo = { country, region, city }.
const geoip = require('geoip-lite');

function obtenerIp(req) {
  // Railway (y la mayoría de hosts) mandan la IP real del visitante en
  // X-Forwarded-For cuando el tráfico pasa por su proxy.
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.socket.remoteAddress || '';
}

function geoMiddleware(req, res, next) {
  const ip = obtenerIp(req);
  const info = ip ? geoip.lookup(ip) : null;
  req.geo = {
    country: info ? info.country : null,
    region: info && info.region ? info.region : null,
    city: info && info.city ? info.city : null,
  };
  next();
}

module.exports = geoMiddleware;
