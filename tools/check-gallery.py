"""Check the published game links and require SRI for third-party scripts."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

class Gallery(HTMLParser):
    def __init__(self):
        super().__init__()
        self.games = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a' and 'game-card' in attrs.get('class', '').split():
            self.games.add(attrs['href'])
        if tag == 'script' and urlsplit(attrs.get('src', '')).netloc:
            if not attrs.get('integrity') or attrs.get('crossorigin') != 'anonymous':
                raise ValueError(f"Missing integrity metadata in {self.page}")

    def check(self, path):
        self.page = path
        self.feed(path.read_text(encoding='utf-8'))
        self.close()
        self.reset()

gallery = Gallery()
gallery.check(Path('index.html'))
if not gallery.games:
    raise ValueError('No game links found')
for filename in sorted(gallery.games):
    Gallery().check(Path(filename))
print(f'Checked {len(gallery.games)} games')
