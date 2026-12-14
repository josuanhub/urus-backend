'use strict';

const { createHash, timingSafeEqual } = require('node:crypto');
const digest = value => createHash('sha256').update(value).digest();

module.exports = function studioAuth(req, res, next) {
  const secret = process.env.STUDIO_PASSWORD;
  if (!secret) return res.status(503).json({ ok: false, error: 'STUDIO_PASSWORD no está definida en el servidor' });
  const provided = String(req.headers['x-studio-password'] || req.headers['x-os-brain-key'] || '');
  if (timingSafeEqual(digest(provided), digest(secret))) return next();
  return res.status(401).json({ ok: false, error: 'unauthorized' });
};
