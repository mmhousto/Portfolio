'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');

const readSql = (name) => fs.readFile(path.join(__dirname, name), 'utf8');

function connectionSettings(env) {
  for (const key of ['DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    if (!env[key]) throw new Error(`Missing environment variable ${key}`);
  }
  // "localhost" can resolve to IPv6, which Hostinger's MySQL users may not accept.
  const host = !env.DB_HOST || env.DB_HOST === 'localhost' ? '127.0.0.1' : env.DB_HOST;
  return {
    host,
    port: Number(env.DB_PORT) || 3306,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    charset: 'utf8mb4',
    connectTimeout: 5000,
  };
}

// Creates the tables and starting content if they are missing. The lock stops
// two server processes that start together from both inserting the content.
async function setUp(settings) {
  // multipleStatements is only on for this connection, which runs our own .sql files.
  const connection = await mysql.createConnection({ ...settings, multipleStatements: true });
  try {
    const [[{ locked }]] = await connection.query("SELECT GET_LOCK('portfolio_setup', 10) AS locked");
    if (locked !== 1) throw new Error('Timed out waiting for the database setup lock');
    await connection.query(await readSql('schema.sql'));
    const [rows] = await connection.query('SELECT 1 FROM projects LIMIT 1');
    if (rows.length === 0) await connection.query(await readSql('seed.sql'));
  } finally {
    await connection.end(); // also releases the lock
  }
}

function createDatabase(env = process.env) {
  let ready;

  async function connect() {
    const settings = connectionSettings(env);
    await setUp(settings);
    return mysql.createPool({ ...settings, connectionLimit: 5 });
  }

  // Connects on first use, and tries again on the next request after a failure.
  function getPool() {
    ready ??= connect().catch((error) => {
      ready = undefined;
      throw error;
    });
    return ready;
  }

  return {
    async loadPortfolio() {
      const pool = await getPool();
      const [[projects], [lines]] = await Promise.all([
        pool.query('SELECT title, description, built_with AS builtWith, image, url, repo_url AS repoUrl FROM projects ORDER BY sort_order, id'),
        pool.query('SELECT body FROM about_lines ORDER BY sort_order, id'),
      ]);
      return { projects, aboutLines: lines.map((line) => line.body) };
    },
    async close() {
      if (ready) await (await ready).end();
    },
  };
}

module.exports = { createDatabase };
