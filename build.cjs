const fs = require('node:fs');
const path = require('node:path');

const output = path.join(__dirname, 'dist');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const entry of fs.readdirSync(__dirname, { withFileTypes: true })) {
  if (entry.isFile() && /\.(html|css|js|jpg)$/i.test(entry.name)) {
    fs.copyFileSync(path.join(__dirname, entry.name), path.join(output, entry.name));
  }
}
fs.cpSync(path.join(__dirname, 'ourimages'), path.join(output, 'ourimages'), { recursive: true });
fs.cpSync(path.join(__dirname, 'node_modules', 'three', 'build'), path.join(output, 'vendor', 'three', 'build'), { recursive: true });
fs.cpSync(path.join(__dirname, 'node_modules', 'three', 'examples', 'jsm'), path.join(output, 'vendor', 'three', 'examples', 'jsm'), { recursive: true });
