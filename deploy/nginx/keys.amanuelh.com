# The site. Install as /etc/nginx/sites-available/keys.amanuelh.com, link it
# into sites-enabled, then `sudo certbot --nginx -d keys.amanuelh.com`, which
# adds the HTTPS listener and the http → https redirect.
server {
    listen 80;
    listen [::]:80;
    server_name keys.amanuelh.com;

    client_max_body_size 1m;

    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_http_version 1.1;

        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
