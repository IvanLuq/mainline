// Loads the browser engine files into Node for testing.
const path = require('path');
const files = ['core', 'repo', 'history', 'inspect', 'remote', 'world', 'gh', 'levels1', 'levels2', 'runner', 'puzzles', 'content', 'lessons', 'story', 'ask'];
const fs = require('fs');
for (const f of files) { const p = path.join(__dirname, '..', 'js', f + '.js'); if (fs.existsSync(p)) require(p); }
module.exports = globalThis.ML;
