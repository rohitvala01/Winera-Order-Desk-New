const http = require('http');

function createProxy(port) {
  const server = http.createServer((req, res) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: req.url,
      method: req.method,
      headers: req.headers,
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

  server.listen(port, () => {
    console.log(`Proxy listening on ${port} -> 3000`);
  });
}

createProxy(3001);
createProxy(3002);
