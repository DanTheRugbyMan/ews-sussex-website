# EWS Sussex website

The live website for Eco Waste Solutions (EWS Sussex), https://ews-sussex.co.uk

- `site/` holds every page, picture, sitemap.xml, robots.txt and llms.txt.
- `wrangler.jsonc` tells Cloudflare to publish the `site` folder as it is (no build step).

Any change saved to the `main` branch goes live on Cloudflare within a minute or two.
Cloudflare's production branch is `main`; other branches only make previews.
