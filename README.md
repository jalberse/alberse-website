This project uses Next.js with npm. To run the dev server:

`npm run dev` 

### SASS

This project uses SASS to build its css files. Run the following to re-compile `main.css` when `main.scss` is edited. Don't edit `main.css` directly. 

`sass --watch _sass/main.scss public/css/main.css`

### Deploying - Note to Self

This project is deployed on a DigitalOcean droplet (Ubuntu 24.04, 512 MB) with nginx and PM2, behind Cloudflare.

- The app lives in `/var/www/alberse-portfolio` and runs as the PM2 process `johnalberse` (`next start` on `127.0.0.1:3000`). PM2 brings it back after a reboot (`pm2-root` systemd service).
- nginx (`/etc/nginx/sites-available/johnalberse`) proxies ports 80 and 443 to the app. The server has its own Let's Encrypt certificate (certbot, which renews automatically), so Cloudflare's SSL mode can be Full or Full (strict). Cloudflare handles the HTTP to HTTPS redirect, so nginx doesn't need to.
- DNS is on Cloudflare (proxied): an `A` record for `johnalberse.com` points to the droplet, and `www` is a `CNAME`.
- `ufw` only allows SSH, HTTP and HTTPS.

#### Deploying new changes

Images are stored in Git LFS, so pull those too:

```bash
cd /var/www/alberse-portfolio
git pull && git lfs pull
npm ci && npm run build
pm2 restart johnalberse
```

One day I might automate this, but I update this site infrequently and it's not worth the effort.

#### Setting up a fresh droplet

`next build` runs out of memory on 512 MB, so add swap first.

```bash
# Swap
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo "/swapfile none swap sw 0 0" >> /etc/fstab

# Packages: Node 20, nginx, git-lfs, PM2, certbot
apt-get update && apt-get install -y git git-lfs nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs
npm install -g pm2
git lfs install --system

# App
mkdir -p /var/www && cd /var/www
git clone https://github.com/jalberse/alberse-website.git alberse-portfolio
cd alberse-portfolio && git lfs pull && npm ci && npm run build
pm2 start npm --name johnalberse -- start -- -H 127.0.0.1 -p 3000
pm2 save && pm2 startup systemd -u root --hp /root

# Firewall
ufw allow OpenSSH && ufw allow "Nginx Full" && ufw --force enable
```

Then write the nginx site, a reverse proxy to `127.0.0.1:3000` with `server_name johnalberse.com www.johnalberse.com`. Link it into `sites-enabled`, remove `default`, and run `nginx -t && systemctl reload nginx`. Point the Cloudflare DNS records at the new droplet's IP. Once requests reach the droplet, add HTTPS:

```bash
certbot --nginx --no-redirect -d johnalberse.com -d www.johnalberse.com
```

Until the certificate is in place, Cloudflare shows error 521 (it can't reach port 443 on the droplet). Error 522 means DNS still points at an old droplet.

### Acknowledgements

The markdown-via-CSS look is principally based on work by [Eliza](https://github.com/hawkw/hawkw.github.io/tree/e5517092936a4b5cb55768ab7099544fd10c4190), and thence [Peter Coles](https://mrcoles.com/demo/markdown-css/)

