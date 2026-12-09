# The game server (Hudson): its API under /api and the race and notification
# sockets under /socket.io. Install like the site's file, then
# `sudo certbot --nginx -d api-keys.amanuelh.com`.

# Upgrade to WebSocket only when the client asks (named for this site, so it
# can't clash with another site's map).
map $http_upgrade $hudson_connection {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    listen [::]:80;
    server_name api-keys.amanuelh.com;

    client_max_body_size 1m;

    # Each location lists all its headers: one that sets any proxy_set_header
    # inherits none from the server block.
    location /socket.io/ {
        proxy_pass http://127.0.0.1:5100;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        $hudson_connection;
        # Socket.IO pings every 25 s; this only has to outlast that.
        proxy_read_timeout 120s;
    }

    location / {
        proxy_pass http://127.0.0.1:5100;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
