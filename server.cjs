const http = require('http');
const fs = require('fs');
const path = require('path');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg'};
http.createServer((request, response) => {
  const name = request.url === '/' ? 'index.html' : request.url.split('?')[0].replace(/^\/+/, '');
  const localName = name.startsWith('vendor/three/') ? name.replace(/^vendor\/three\//, 'node_modules/three/') : name;
  const file = path.resolve(__dirname, localName);
  if (!file.startsWith(__dirname + path.sep)) { response.writeHead(403); response.end(); return; }
  fs.readFile(file, (error, data) => {
    if (error) { response.writeHead(404); response.end('Not found'); return; }
    response.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
    response.end(data);
  });
}).listen  (3000, '127.0.0.1', () => console.log('Open http://localhost:3000'));
