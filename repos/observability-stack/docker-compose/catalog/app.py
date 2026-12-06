from flask import Flask
from prometheus_client import make_wsgi_app, Counter
from werkzeug.middleware.dispatcher import DispatcherMiddleware
import logging

app = Flask(__name__)
# Metric: Count total hits to catalog
CATALOG_HITS = Counter('catalog_hits_total', 'Total hits to the catalog service')

@app.route('/items')
def list_items():
    CATALOG_HITS.inc()
    return {"items": ["laptop", "mouse", "keyboard"]}

# Add prometheus wsgi middleware to route /metrics
app.wsgi_app = DispatcherMiddleware(app.wsgi_app, {
    '/metrics': make_wsgi_app()
})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)