"""Serve this checkout on loopback with a separate, local-only catalog."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = Path(__file__).resolve().parents[1]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("catalog", type=Path)
    cli.add_argument("--port", type=int, default=8000)
    args = cli.parse_args()
    catalog = args.catalog.resolve()
    if not (catalog / "manifest.json").is_file():
        cli.error("Select a compiled catalog directory.")

    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            parts = Path(unquote(urlsplit(path).path).lstrip("/")).parts
            root = SITE
            if parts[:1] == ("catalog",):
                root, parts = catalog, parts[1:]
            if any(p.startswith(".") for p in parts):
                return str(SITE / ".unavailable")
            result = root.joinpath(*parts).resolve()
            return str(result if result.is_relative_to(root) else SITE / ".unavailable")

        def list_directory(self, path):
            self.send_error(404)
            return None

    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print(f"Local preview at http://127.0.0.1:{server.server_port}/#bank",flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
