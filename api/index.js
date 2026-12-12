const h = require('./[...path].js');

// Rota de reserva: se a Vercel mandar tudo para /api/index?path=..., reconstroi a URL original.
module.exports = (req, res) => {
  const u = new URL(req.url, 'http://x');
  const pp = u.searchParams.getAll('path').join('/');
  if (pp) {
    u.searchParams.delete('path');
    req.url = '/api/' + pp + (u.search || '');
  }
  return h(req, res);
};
