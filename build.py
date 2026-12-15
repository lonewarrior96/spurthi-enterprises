#!/usr/bin/env python3
"""Static site builder for Spurthi Enterprises. Python 3 standard library only.

Usage:
    python3 build.py                      # build into the repository root
    SITE_URL=https://user.github.io/repo python3 build.py
    python3 build.py --out /some/dir      # build somewhere else (for testing)

Pages live in src/pages/*.html (a small header block, then the page body).
Shared header, footer and head live in src/partials/. Every internal link is
relative, so the site works under a project path such as /repo/.
"""
import argparse
import datetime
import html
import json
import math
import os
import re
import sys
from urllib.parse import quote, urlparse

HERE = os.path.dirname(os.path.abspath(__file__))

# Set this to the address the site is published at, with no trailing slash.
# It is used only for canonical links, social previews, the sitemap and the
# structured data. Replace the placeholder before publishing, then rebuild.
SITE_URL = os.environ.get("SITE_URL", "https://OWNER.github.io/REPO").rstrip("/")

BUSINESS = {
    "NAME": "Spurthi Enterprises",
    "PHONE_DISPLAY": "+91 98451 41431",
    "PHONE_TEL": "+919845141431",
    "WA_NUM": "919845141431",
    "EMAIL": "spurthienterprises3v@gmail.com",
    "GSTIN": "29ABTPA3709N1Z5",
    "ADDRESS": "15 Magadi Main Road, Behind Bank of Baroda, Vishwaneedam Post, Siriganda Kaval, Sunkadakatte, Bengaluru, Karnataka 560091",
    "GOOGLE_URL": "https://www.google.com/maps/place/?q=place_id:ChIJiQDOGdY_rjsR-nFySxhoXps",
    "MAPS_URL": "https://www.google.com/maps/search/?api=1&amp;query=15%20Magadi%20Main%20Road%2C%20Behind%20Bank%20of%20Baroda%2C%20Vishwaneedam%20Post%2C%20Siriganda%20Kaval%2C%20Sunkadakatte%2C%20Bengaluru%2C%20Karnataka%20560091",
}

NAV = [
    ("products", "Products", "products/"),
    ("industries", "Industries", "industries/"),
    ("guide", "Guide", "guide/"),
    ("about", "About", "about/"),
    ("contact", "Contact", "contact/"),
]

FOOT_LINKS = [
    ("Products", "products/"),
    ("3 ply boxes", "products/3-ply-boxes/"),
    ("5 ply boxes", "products/5-ply-boxes/"),
    ("7 ply boxes", "products/7-ply-boxes/"),
    ("Printed cartons", "products/printed-cartons/"),
    ("Packaging materials", "products/packaging-materials/"),
    ("Industries", "industries/"),
    ("Buying guide", "guide/"),
    ("About", "about/"),
    ("Request a quote", "quote/"),
    ("Contact", "contact/"),
]


def ply_svg(n):
    """Cross-section of corrugated board: alternating liners and flutes."""
    liners, flutes = (n + 1) // 2, (n - 1) // 2
    w, lh, fh = 360, 10, 30
    total = liners * lh + flutes * fh
    parts, y = [], 0
    for i in range(n):
        if i % 2 == 0:
            parts.append(f'<rect x="0" y="{y}" width="{w}" height="{lh}" fill="#d9a96e"/>')
            y += lh
        else:
            pts = []
            for x in range(0, w + 1, 4):
                yy = y + fh / 2 + (fh / 2 - 4) * math.sin(x / 30.0 * math.pi)
                pts.append(f"{x},{yy:.1f}")
            parts.append(f'<rect x="0" y="{y}" width="{w}" height="{fh}" fill="#2c2e2e"/>')
            parts.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="#b9824a" stroke-width="5" stroke-linejoin="round"/>')
            y += fh
    label = f"Cross-section of {n} ply board: {liners} liners and {flutes} flute{'s' if flutes > 1 else ''}"
    return (f'<svg class="plysvg" viewBox="0 0 {w} {total}" role="img" aria-label="{label}" '
            f'width="{w}" height="{total}">{"".join(parts)}</svg>')


def parse_page(path):
    raw = open(path, encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
    if not m:
        raise SystemExit(f"{path}: missing header block")
    meta = {}
    for line in m.group(1).splitlines():
        if line.strip():
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, m.group(2)


def render(text, tokens, where):
    def sub(mt):
        k = mt.group(1)
        if k not in tokens:
            raise SystemExit(f"{where}: unknown token {{{{{k}}}}}")
        return tokens[k]
    return re.sub(r"\{\{(\w+)\}\}", sub, text)


def jsonld(kind):
    a = {
        "@type": "PostalAddress",
        "streetAddress": "15 Magadi Main Road, Behind Bank of Baroda, Vishwaneedam Post, Siriganda Kaval, Sunkadakatte",
        "addressLocality": "Bengaluru",
        "addressRegion": "Karnataka",
        "postalCode": "560091",
        "addressCountry": "IN",
    }
    graph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": SITE_URL + "/#organization",
                "name": BUSINESS["NAME"],
                "taxID": BUSINESS["GSTIN"],
                "url": SITE_URL + "/",
                "email": BUSINESS["EMAIL"],
                "telephone": BUSINESS["PHONE_TEL"],
                "address": a,
            },
            {
                "@type": "LocalBusiness",
                "@id": SITE_URL + "/#localbusiness",
                "name": BUSINESS["NAME"],
                "description": "Corrugated boxes, custom cartons and packaging materials in Bengaluru. 30+ years in the packaging industry.",
                "url": SITE_URL + "/",
                "image": SITE_URL + "/assets/img/og.jpg",
                "email": BUSINESS["EMAIL"],
                "telephone": BUSINESS["PHONE_TEL"],
                "address": a,
                "openingHoursSpecification": [{
                    "@type": "OpeningHoursSpecification",
                    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                    "opens": "08:30",
                    "closes": "18:30",
                }],
                "hasMap": BUSINESS["GOOGLE_URL"],
                "sameAs": [BUSINESS["GOOGLE_URL"]],
                "parentOrganization": {"@id": SITE_URL + "/#organization"},
            },
        ],
    }
    return ('<script type="application/ld+json">' + json.dumps(graph, ensure_ascii=False, separators=(",", ":")) + "</script>")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=HERE)
    args = ap.parse_args()
    out = os.path.abspath(args.out)
    site_path = urlparse(SITE_URL).path.rstrip("/")

    partial = lambda n: open(os.path.join(HERE, "src", "partials", n), encoding="utf-8").read()
    head_t, header_t, footer_t = partial("head.html"), partial("header.html"), partial("footer.html")

    pages = []
    pdir = os.path.join(HERE, "src", "pages")
    for fn in sorted(os.listdir(pdir)):
        if fn.endswith(".html"):
            meta, body = parse_page(os.path.join(pdir, fn))
            meta["_body"], meta["_src"] = body, fn
            pages.append(meta)

    today = datetime.date.today().isoformat()
    sitemap = []
    for pg in pages:
        path = pg["path"]  # e.g. "" , "products/", "404.html"
        is404 = path == "404.html"
        depth = 0 if is404 else path.count("/")
        root = (site_path + "/") if is404 else ("../" * depth if depth else "./")
        url = SITE_URL + "/" + path
        wa_text = quote(f"Hello Spurthi Enterprises, I have a packaging enquiry (from the website page: {pg.get('wa', pg['title'].split('|')[0].strip())}).")
        tokens = dict(BUSINESS)
        tokens.update({
            "ROOT": root,
            "ASSET": root + "assets/",
            "SITE_URL": SITE_URL,
            "URL": url,
            "TITLE": html.escape(pg["title"]),
            "DESC": html.escape(pg["description"]),
            "WA_TEXT": wa_text,
            "ROBOTS": pg.get("robots", "index, follow"),
            "JSONLD": jsonld(pg.get("schema", "")),
            "PRELOAD": (f'\n<link rel="preload" as="image" href="{root}assets/img/hero-corrugated.webp" type="image/webp" fetchpriority="high">' if pg.get("preloadhero") else ""),
            "EXTRA_JS": f'<script src="{root}assets/studio.js" defer></script>' if pg.get("studio") else "",
            "PLY3": ply_svg(3), "PLY5": ply_svg(5), "PLY7": ply_svg(7),
        })
        for key, _, _ in NAV:
            tokens["CUR_" + key] = ' aria-current="page"' if pg.get("nav") == key else ""
        tokens["NAVLINKS"] = "".join(
            f'<a href="{root}{href}"{tokens["CUR_" + key]}>{label}</a>' for key, label, href in NAV)
        tokens["FOOTLINKS"] = "".join(f'<li><a href="{root}{href}">{label}</a></li>' for label, href in FOOT_LINKS)
        tokens["HEAD"] = render(head_t, tokens, "head")
        tokens["HEADER"] = render(header_t, tokens, "header")
        tokens["FOOTER"] = render(footer_t, tokens, "footer")
        body = render(pg["_body"], tokens, pg["_src"])
        doc = ('<!doctype html>\n<html lang="en-IN"><head>\n' + tokens["HEAD"] + '\n</head>\n<body>\n'
               + tokens["HEADER"] + '\n<main id="main">\n' + body + '\n</main>\n' + tokens["FOOTER"] + '\n</body></html>\n')
        # OWNER notes are for the source only; keep them out of the published pages.
        doc = re.sub(r"[ \t]*<!-- OWNER:.*?-->\n?", "", doc, flags=re.S)
        target = os.path.join(out, "404.html" if is404 else os.path.join(path, "index.html"))
        os.makedirs(os.path.dirname(target), exist_ok=True)
        open(target, "w", encoding="utf-8").write(doc)
        if not is404 and "noindex" not in pg.get("robots", ""):
            sitemap.append((url, pg.get("priority", "0.6")))

    sitemap.append((SITE_URL + "/card/", "0.5"))  # standalone page, not built from src/pages
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, pr in sitemap:
        sm.append(f"<url><loc>{u}</loc><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    open(os.path.join(out, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
    open(os.path.join(out, "robots.txt"), "w", encoding="utf-8").write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n")
    open(os.path.join(out, ".nojekyll"), "w").close()
    if out != HERE:
        import shutil
        shutil.copytree(os.path.join(HERE, "assets"), os.path.join(out, "assets"), dirs_exist_ok=True)
    print(f"built {len(pages)} pages into {out} (SITE_URL={SITE_URL})")


if __name__ == "__main__":
    main()
