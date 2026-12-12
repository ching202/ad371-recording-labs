import http from 'node:http';
import dns from 'node:dns';

// Docker's stopped-service DNS lookup can be slow. Use asynchronous DNS
// rather than getaddrinfo's shared worker pool, so failed legacy lookups
// cannot queue the healthy inventory service behind them.
function lookup(hostname, options, callback) {
  dns.resolve4(hostname, (error, addresses) => {
    if (error) return callback(error);
    if (options.all) return callback(null, addresses.map(address => ({address, family: 4})));
    callback(null, addresses[0], 4);
  });
}

export function fetchUpstream(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, {
      lookup,
      signal: AbortSignal.timeout(1200),
      // Each request is independent; this read-only local demo uses IPv4.
      family: 4,
    }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.on('error', reject);
      response.on('end', () => {
        try {
          const payload = JSON.parse(body);
          resolve({status: response.statusCode, json: async () => payload});
        } catch (error) { reject(error); }
      });
    });
    request.on('error', reject);
  });
}
