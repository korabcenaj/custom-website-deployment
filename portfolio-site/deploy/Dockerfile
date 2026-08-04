FROM caddy:2-alpine

# The CI pipeline runs `npm run build` (which produces the complete Astro site in
# hybrid-cloud/.firebase-public) before building this image, so /srv holds the
# same full site as the Firebase deploy — homepage, projects, engineering hub,
# AETHEL Cloud, blog, assets, fonts, and docs. Build fails loudly if the output
# is missing (run `npm run build` first when building outside CI).
COPY hybrid-cloud/.firebase-public/ /srv/

COPY deploy/Caddyfile /etc/caddy/Caddyfile

EXPOSE 8080
