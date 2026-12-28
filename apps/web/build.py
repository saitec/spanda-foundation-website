"""Writes dist/: the site as it is hosted, and dist/spanda.html, the whole site in one file
that opens from anywhere, even an email."""
import base64, mimetypes, os, re, shutil
from pathlib import Path

root = Path(__file__).resolve().parent
site = root / 'site'
out = root / 'dist'
mimetypes.add_type('image/webp', '.webp')
mimetypes.add_type('font/woff2', '.woff2')


def data(path):
    kind = mimetypes.guess_type(path.name)[0]
    return f'data:{kind};base64,{base64.b64encode(path.read_bytes()).decode()}'


html = (site / 'index.html').read_text('utf8')
css = (site / 'css/site.css').read_text('utf8')
css = re.sub(r'url\(\.\./(.*?)\)', lambda m: f'url({data(site / m[1])})', css)

# The modules, in the order they need each other, as one script.
js = []
for name in ('motion', 'shadow', 'reach', 'scenes', 'main'):
    code = (site / f'js/{name}.js').read_text('utf8')
    code = re.sub(r"^import .*?;\n", '', code, flags=re.M)
    code = re.sub(r'^export ', '', code, flags=re.M)
    # Each file keeps its own names; only what it exported is shared.
    shared = re.findall(r'^export (?:const|function) (\w+)', (site / f'js/{name}.js').read_text('utf8'), re.M)
    js.append(f"const {{ {', '.join(shared)} }} = (() => {{\n{code}\nreturn {{ {', '.join(shared)} }};\n}})();" if shared else f'{{\n{code}\n}}')
gsap = (site / 'js/gsap.min.js').read_text('utf8')
assert '</script' not in gsap

html = re.sub(r'<link rel="preload".*?>\n', '', html)
html = re.sub(r'<meta property="og:image".*?>\n', '', html)
html = re.sub(r' srcset="[^"]*, [^"]*" sizes="[^"]*"', '', html)
html = html.replace('<link rel="stylesheet" href="css/site.css">', f'<style>{css}</style>')
html = html.replace('<script src="js/gsap.min.js" defer></script>\n', '')
html = html.replace('<script type="module" src="js/main.js"></script>', '@@JS@@')
html = re.sub(r'(src|srcset|href)="(img/[^"]+)"', lambda m: f'{m[1]}="{data(site / m[2])}"', html)
html = html.replace('@@JS@@', f'<script>{gsap}</script>\n<script type="module">\n' + '\n'.join(js) + '\n</script>')
left = re.findall(r'(?:src|href)="(?!data:|https:|#)[^"]*"', html)
assert not left, left

if out.exists():
    shutil.rmtree(out)
shutil.copytree(site, out)
# Shared links need the picture's full address. On GitHub the repo's name gives it.
address = os.environ.get('SITE_URL', '')
if not address and '/' in os.environ.get('GITHUB_REPOSITORY', ''):
    owner, repo = os.environ['GITHUB_REPOSITORY'].split('/')
    address = f'https://{owner.lower()}.github.io/{repo}/'
if address:
    page = (site / 'index.html').read_text('utf8')
    page = page.replace('content="img/share.jpg"', f'content="{address.rstrip("/")}/img/share.jpg"')
    (out / 'index.html').write_text(page, 'utf8')
(out / 'spanda.html').write_text(html, 'utf8')
print(f'apps/web/dist/spanda.html, {len(html) / 1e6:.1f} MB')
