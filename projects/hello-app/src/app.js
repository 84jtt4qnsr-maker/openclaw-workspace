const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.url === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html>\n<html lang="ja">\n<head><meta charset="UTF-8"><title>Hello App</title></head>\n<body>\n  <h1>Hello, World!</h1>\n  <p>ようこそ、hello-app へ！</p>\n</body>\n</html>');
  } else if (req.url === '/api/hello' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Hello, World!', greeting: 'こんにちは' }));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`Hello app running on http://localhost:${PORT}`);
});

module.exports = { server };
