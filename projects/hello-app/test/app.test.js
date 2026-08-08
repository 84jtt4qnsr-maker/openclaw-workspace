const http = require('http');
const { server } = require('../src/app.js');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.error(`  ❌ ${label}`);
    failed++;
  }
}

function request(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}

(async () => {
  console.log('\n🧪 Running hello-app tests...\n');

  // Root page
  const root = await request('/');
  console.log('GET /');
  assert(root.status === 200, 'status 200');
  assert(root.body.includes('Hello, World!'), 'contains "Hello, World!"');
  assert(root.body.includes('ようこそ'), 'contains Japanese greeting');

  // API endpoint
  const api = await request('/api/hello');
  console.log('GET /api/hello');
  assert(api.status === 200, 'status 200');
  assert(api.headers['content-type']?.includes('application/json'), 'content-type is json');
  const data = JSON.parse(api.body);
  assert(data.message === 'Hello, World!', 'message field correct');
  assert(data.greeting === 'こんにちは', 'greeting field correct');

  // 404
  const notFound = await request('/notfound');
  console.log('GET /notfound');
  assert(notFound.status === 404, 'status 404');

  console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);
  server.close();
  process.exit(failed > 0 ? 1 : 0);
})();
