## Setup

Ensure you run this to avoid issues with Grafana image default user:
`sudo chown -R 472:472 grafana-storage/`

then just run `docker compose up --build` or `docker compose up -d -build`

Default user/password for grafana is admin/admin
