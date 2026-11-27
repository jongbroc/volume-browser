# Publishing the Volume Browser

The site goes to its own Cloudflare Pages project, so the portfolio loads none of it until someone clicks through.
Nothing here has been published yet.

1. Build the clean copy. Run this from `volume-site/`, after the last change to the site:

   ```bash
   python -I _tools/package.py
   ```

2. Publish `_dist/` as a new Pages project:

   ```bash
   npx wrangler@4 pages deploy _dist --project-name volume-browser
   ```

3. In Cloudflare, open the project, choose **Custom domains**, and add `volume.jonathang.ch`.

4. Add the link at the top of `links:` in `site/src/content/projects/volume.md`, then publish the portfolio:

   ```yaml
   - label: Volume Browser
     href: https://volume.jonathang.ch
   ```

Test the package locally with the `volume-dist` launch configuration (port 8757).
