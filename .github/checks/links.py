from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                self.ids.add(value)
            if key in ("href", "src") and value:
                self.links.append((self.getpos()[0], value))


page = Page()
page.feed(Path("index.html").read_text(encoding="utf-8"))
page.close()
errors = []
for line, link in page.links:
    url = urlsplit(link)
    if url.scheme or url.netloc:
        continue
    path = unquote(url.path).lstrip("/") or "index.html"
    if not Path(path).is_file():
        errors.append(f"index.html:{line}: missing file {link}")
    elif path == "index.html" and url.fragment and unquote(url.fragment) not in page.ids:
        errors.append(f"index.html:{line}: missing anchor {link}")

if errors:
    raise SystemExit("\n".join(errors))
print("Local links and assets passed")
