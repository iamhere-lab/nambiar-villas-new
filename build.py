#!/usr/bin/env python3
"""Sync the inlined config, tag loader and CSS into the HTML pages, and write the domain files.

Sources of truth:
  assets/js/config.js    -> <script id="site-config"> in every page
  assets/js/tags.js      -> <script id="site-tags">   in every page
  assets/css/styles.css  -> <style id="site-css">     in index.html (other pages link the file)

Usage:
  python3 build.py                    update the pages in place (run after editing any source above)
  python3 build.py --preview OUT_DIR  also write a copy for Claude preview links (never sends leads or loads tags)
"""
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
PAGES = ["index.html", "thank-you.html", "privacy.html"]


def strip_js(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return "\n".join(line.rstrip() for line in src.splitlines() if line.strip())


def strip_css(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return re.sub(r"\s*\n\s*", "", src).strip()


def put(html, tag, ident, body):
    pat = re.compile(r'(<%s id="%s">)(.*?)(</%s>)' % (tag, ident, tag), re.S)
    if not pat.search(html):
        return html
    return pat.sub(lambda m: m.group(1) + body + m.group(3), html, count=1)


def build(root):
    config = strip_js((root / "assets/js/config.js").read_text(encoding="utf-8"))
    tags = strip_js((root / "assets/js/tags.js").read_text(encoding="utf-8"))
    css = strip_css((root / "assets/css/styles.css").read_text(encoding="utf-8"))
    css_inline = css.replace("url(../fonts/", "url(assets/fonts/").replace("url(../img/", "url(assets/img/")

    m = re.search(r'siteUrl:\s*"([^"]*)"', config)
    site = (m.group(1).strip() if m else "")
    if site and not site.endswith("/"):
        site += "/"

    for name in PAGES:
        path = root / name
        html = path.read_text(encoding="utf-8")
        html = put(html, "script", "site-config", config)
        html = put(html, "script", "site-tags", tags)
        html = put(html, "style", "site-css", css_inline)
        if name == "index.html":
            block = ""
            if site:
                block = ('<link rel="canonical" href="%s">'
                         '<meta property="og:url" content="%s">'
                         '<meta property="og:image" content="%sassets/img/hero-1280.webp">'
                         '<meta name="twitter:image" content="%sassets/img/hero-1280.webp">') % (site, site, site, site)
            html = re.sub(r"(<!--build:canonical-->).*?(<!--/build:canonical-->)",
                          lambda mm: mm.group(1) + block + mm.group(2), html, count=1, flags=re.S)
        path.write_text(html, encoding="utf-8")

    robots = "User-agent: *\nAllow: /\n"
    if site:
        host = re.sub(r"^https?://", "", site).strip("/")
        (root / "CNAME").write_text(host + "\n", encoding="utf-8")
        (root / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            "  <url><loc>%s</loc></url>\n"
            "  <url><loc>%sprivacy.html</loc></url>\n"
            "</urlset>\n" % (site, site), encoding="utf-8")
        robots += "Sitemap: %ssitemap.xml\n" % site
    (root / "robots.txt").write_text(robots, encoding="utf-8")
    return site


SEARCH = {
    "index.html": "Landing page for Nambiar Ultra-Luxury Villas on Bannerghatta Road, Bengaluru, published by an authorised channel partner. Visitors read villa sizes, prices, plans, amenities and location, and fill an enquiry form to ask for the cost sheet or a site visit. Charcoal and lime real-estate microsite with a split hero, image gallery and FAQ. This preview copy never sends an enquiry.",
    "thank-you.html": "Thank-you page of the Nambiar Ultra-Luxury Villas, Bannerghatta Road landing site. It confirms an enquiry, lists the next three steps and shows the master plan and floor plans. Charcoal and lime real-estate microsite page.",
    "privacy.html": "Privacy policy page of the Nambiar Ultra-Luxury Villas, Bannerghatta Road landing site, operated by an authorised channel partner. Plain text page in a charcoal and lime real-estate style.",
}
TITLES = {"index.html": "Nambiar villas Harbor site"}
HOT = ("""<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>""")


def preview(out):
    out = pathlib.Path(out).resolve()
    if out.exists():
        shutil.rmtree(out)
    skip = shutil.ignore_patterns("build.py", "README.md", ".git", "__pycache__", "CNAME", "sitemap.xml",
                                  "robots.txt", ".nojekyll", "LICENSE-*.txt")
    shutil.copytree(ROOT, out, ignore=skip)
    for name in PAGES:
        path = out / name
        html = path.read_text(encoding="utf-8")
        if name in TITLES:
            html = re.sub(r"<title>.*?</title>", "<title>%s</title>" % TITLES[name], html, count=1, flags=re.S)
        html = html.replace("</title>", '</title>\n<meta name="claude:search" content="%s">' % SEARCH[name], 1)
        html = html.replace('<script id="site-tags">', '<script>window.SS_FORCE_PREVIEW=true</script>\n<script id="site-tags">', 1)
        html = html.replace('href="privacy.html" target="_blank" rel="noopener"', 'href="privacy.html"')
        if name == "index.html":
            html = html.replace("</body>", HOT + "\n</body>", 1)
        path.write_text(html, encoding="utf-8")
    return out


if __name__ == "__main__":
    site = build(ROOT)
    print("built in place; siteUrl =", site or "(not set: no canonical, CNAME or sitemap written)")
    if "--preview" in sys.argv:
        print("preview copy:", preview(sys.argv[sys.argv.index("--preview") + 1]))
