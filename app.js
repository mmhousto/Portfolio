'use strict';

const path = require('node:path');
const express = require('express');

const CACHE_MS = 60_000;

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function createApp(database) {
  const app = express();
  let cached;
  let cachedUntil = 0;

  // Keeps heavy traffic off MySQL: at most one load a minute, shared by everyone waiting.
  function getPortfolio() {
    if (!cached || Date.now() >= cachedUntil) {
      cachedUntil = Date.now() + CACHE_MS;
      cached = database.loadPortfolio().catch((error) => {
        cached = undefined;
        throw error;
      });
    }
    return cached;
  }

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set(SECURITY_HEADERS);
    next();
  });

  app.get('/api/portfolio', async (req, res) => {
    try {
      const portfolio = await getPortfolio();
      res.set('Cache-Control', 'public, max-age=60').json(portfolio);
    } catch (error) {
      // Details stay in the server log; visitors only learn that it failed.
      console.error('Database error:', error.code || error.message);
      res.status(503).set('Cache-Control', 'no-store').json({ error: 'Portfolio data is unavailable' });
    }
  });

  // Only public/ is served, so the server code and SQL files can't be downloaded.
  app.use(express.static(path.join(__dirname, 'public')));

  app.use((req, res) => {
    res.status(404).type('text').send('Page not found');
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    if (status === 500) console.error(error);
    res.status(status).type('text').send(status === 500 ? 'Server error' : 'Bad request');
  });

  return app;
}

module.exports = { createApp };
