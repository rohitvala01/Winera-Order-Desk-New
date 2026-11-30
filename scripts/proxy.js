const http = require('http');

const TARGET_PORT = process.env.TARGET_PORT ? parseInt(process.env.TARGET_PORT, 10) : 3001;

function createProxy(port) {
  if (port === TARGET_PORT) return;

  const server = http.createServer((req, res) => {
    const options = {
      hostname: '127.0.0.1',
      port: TARGET_PORT,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `localhost:${TARGET_PORT}` },
    };
    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });
    proxyReq.on('error', (err) => {
      res.writeHead(502);
      res.end('Proxy error: ' + err.message);
    });
    req.pipe(proxyReq, { end: true });
  });

  server.on('error', (err) => {
    console.log(`Port ${port} skipped (${err.message})`);
  });

  server.listen(port, () => {
    console.log(`Proxy listening on ${port} -> ${TARGET_PORT}`);
  });
}

// Support user's frequent browser tabs
[3002, 3004, 3005].forEach(createProxy);
