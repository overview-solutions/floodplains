#!/usr/bin/env python3
"""Open the Pages site with its local-only concept model on the same port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
import argparse
import errno
import re
import webbrowser

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / 'docs'
CONCEPT = ROOT / 'concept' / 'Shorts-Farm.html'
CONCEPT_LINK = (b'<a href="./Shorts-Farm.html" data-page="concept" '
                b'data-find="original model timeline RFP schedule local">Design &amp; timeline</a>')


LOCAL_ASSET = re.compile(rb'((?:href|src)="\./)([\w.-]+\.(?:css|js))"')


def asset_version(match):
    # Refresh edited scripts and styles even when a browser reuses an older tab's cache.
    path = DOCS / match[2].decode('ascii')
    if not path.is_file() or path.resolve() != path:
        return match[0]
    return match[0][:-1] + f'?v={path.stat().st_mtime_ns}"'.encode('ascii')


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        if self.headers.get_all('Host') != [f'127.0.0.1:{self.server.server_port}']:
            return self.send_error(403)
        # Advertise the private companion only in this launcher's response.
        if urlsplit(self.path).path in ('/', '/index.html'):
            index = DOCS / 'index.html'
            if not index.is_file() or index.resolve() != index:
                return self.send_error(404)
            body = LOCAL_ASSET.sub(asset_version, index.read_bytes())
            if CONCEPT.is_file():
                body = body.replace(b'<!-- local index entry -->', CONCEPT_LINK, 1)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            return BytesIO(body)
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


def start_server(port):
    if not (DOCS / 'index.html').is_file():
        raise SystemExit(
            f'Atlas missing at {DOCS / "index.html"}.\n'
            'Run Start-Floodplains.command inside the floodplains repository beside docs/.'
        )
    try:
        return ThreadingHTTPServer(('127.0.0.1', port if port is not None else 8794), Preview)
    except OSError as exc:
        if port is not None or exc.errno != errno.EADDRINUSE:
            raise
        print('Port 8794 is in use. Choosing a free port.', flush=True)
        return ThreadingHTTPServer(('127.0.0.1', 0), Preview)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, help='Require a specific port, or 0 for any free port. Default tries 8794 first.')
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    if args.port is not None and not 0 <= args.port <= 65535:
        parser.error('--port must be between 0 and 65535')
    try:
        server = start_server(args.port)
    except OSError as exc:
        if exc.errno == errno.EADDRINUSE:
            raise SystemExit(f'Port {args.port} is in use. Stop the other preview or choose --port 0.')
        if exc.errno in (errno.EACCES, errno.EPERM):
            raise SystemExit(
                f'This process lacks permission to listen on 127.0.0.1 ({exc}).\n'
                f'For an offline atlas, run this command in {ROOT} and open the resulting file.\n'
                'node scripts/standalone.cjs Chimacum-LiDAR.html'
            )
        raise SystemExit(f'Could not start the preview on 127.0.0.1 ({exc}).')
    with server:
        base = f'http://127.0.0.1:{server.server_port}/'
        for path in ['#farm', '?index#farm', '?projects#farm', '#port', '#port/kelp', '#port/mill', '?water=cascade#farm', 'Shorts-Farm-Proposal.html', '?clocks#farm', '#peninsula', 'Shorts-Farm-Field-Plan.html', 'Shorts-Farm.html']:
            print(base + path, flush=True)
        if not args.no_browser:
            webbrowser.open(base + '#farm')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
