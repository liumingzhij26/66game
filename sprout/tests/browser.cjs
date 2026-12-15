// Prefer a local Playwright install. This workspace also has one under prototype/.
const path = require('node:path');
module.exports = require(
  process.env.SPROUT_DRIVER ||
    require.resolve('playwright', {
      paths: [__dirname, path.resolve(__dirname, '../../prototype')],
    }),
);
