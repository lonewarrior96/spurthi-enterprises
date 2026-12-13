# Spurthi Enterprises website

Plain static HTML. Pages are assembled by `build.py` (Python 3 standard library only) from `src/pages/` and `src/partials/`, and written to the repository root. Edit the sources, then run:

    SITE_URL=https://USER.github.io/REPO python3 build.py

`SITE_URL` (no trailing slash) sets the canonical links, social previews, sitemap and the 404 page links. All other links are relative. Enquiry backend: see `apps-script/SETUP.md`.
