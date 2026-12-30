'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createDatabase } = require('../db');

test('reports missing settings', async () => {
  await assert.rejects(createDatabase({}).loadPortfolio(), /DB_NAME/);
});

// Needs a real MySQL server; runs when the DB_* variables are set.
test('creates, fills and reads the tables', { skip: !process.env.DB_NAME && 'DB_NAME is not set' }, async () => {
  // Two at once, as when two server processes start together.
  const databases = [createDatabase(), createDatabase()];
  try {
    const [first, second] = await Promise.all(databases.map((database) => database.loadPortfolio()));
    assert.deepEqual(first, second);
    assert.equal(first.projects.length, 6);
    assert.equal(first.aboutLines.length, 8);
    for (const project of first.projects) {
      assert.ok(fs.existsSync(path.join(__dirname, '../public/images', project.image)), project.image);
    }
  } finally {
    await Promise.all(databases.map((database) => database.close()));
  }
});
