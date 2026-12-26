const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const lock = require('../package-lock.json');
const dist = path.join(__dirname, '..', 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
assert.equal(manifest.version, pkg.version);
if (process.env.GITHUB_REF_TYPE === "tag") assert.equal(process.env.GITHUB_REF_NAME, "v" + manifest.version);
assert.equal(lock.version, pkg.version);
assert.equal(lock.packages[''].version, pkg.version);
const files = [
  manifest.background.service_worker,
  manifest.action.default_popup,
  ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(s => s.js),
  'popup.js', 'popout.html', 'popout.js', 'LICENSE',
  ...['hls.js', 'react', 'react-dom', 'scheduler', 'style-loader'].map(n => 'licenses/' + n + '-LICENSE.txt'),
];
for (const name of files) assert.ok(fs.statSync(path.join(dist, name)).isFile() && fs.statSync(path.join(dist, name)).size > 0, name);
console.log('Package verified: v' + manifest.version + ', ' + files.length + ' required files.');
