#!/usr/bin/env python3
"""Open the Pages site with its local-only concept model on the same port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import argparse
import webbrowser

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / 'docs'
CONCEPT = ROOT / 'concept' / 'Shorts-Farm.html'


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        if self.headers.get_all('Host') != [f'127.0.0.1:{self.server.server_port}']:
            return self.send_error(403)
        return super().send_head()

    def translate_path(self, path):
        if urlsplit(path).path == '/Shorts-Farm.html':
            return str(CONCEPT)
        candidate = Path(super().translate_path(path))
        if candidate.resolve() != candidate or not candidate.is_relative_to(DOCS):
            return str(DOCS / '.missing')
        return str(candidate)

    def list_directory(self, path):
        return self.send_error(404)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS), **kwargs)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8794)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), Preview)
    except OSError as exc:
        raise SystemExit(f'Port {args.port} unavailable. Stop the other preview or choose --port 0. {exc}')
    with server:
        base = f'http://127.0.0.1:{server.server_port}/'
        for path in ['#farm', '#peninsula', 'Shorts-Farm-Field-Plan.html', 'Shorts-Farm.html']:
            print(base + path, flush=True)
        if not args.no_browser:
            webbrowser.open(base + '#farm')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
