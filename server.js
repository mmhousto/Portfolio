'use strict';

const { createApp } = require('./app');
const { createDatabase } = require('./db');

const port = process.env.PORT || 3000;

createApp(createDatabase()).listen(port, (error) => {
  if (error) throw error;
  console.log(`Portfolio running on port ${port}`);
});
