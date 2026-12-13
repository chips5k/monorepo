const express = require('express');
const axios = require('axios');
const client = require('prom-client');

const app = express();

const registry = new client.Registry();

client.collectDefaultMetrics({ register: registry });

const httpRequestCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [registry],
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [registry],
});

app.use((req, res, next) => {
  if (req.path !== '/metrics') {
    const start = Date.now();
    res.on('finish', () => {
      const duration = (Date.now() - start) / 1000;

      // remember to gaurd against issues with cardinality, dont allow unmatched/unexepcted routes
      // and dont allow params in the metric either!

      let routeLabel = 'unmatched_route';
      if (req.route) {
        const base = req.baseUrl || '';
        routeLabel = base + req.route.path;
      }

      const labels = {
        method: req.method,
        route: routeLabel,
        status_code: res.statusCode,
      };

      httpRequestCounter.inc(labels);
      httpRequestDuration.observe(labels, duration);
    });
  }

  next();
});

app.get('/api/buy', async (req, res) => {
  console.log(JSON.stringify({ level: 'info', message: 'Buying process started' }));

  try {
    await axios.get('http://catalog:5000/items');
    await axios.get('http://order:8080/order');
    res.send('Purchase Complete');
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', message: err.message }));
    res.status(500).send('Error');
  }
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
});

app.listen(3000, () => console.log('Frontend on 3000'));
