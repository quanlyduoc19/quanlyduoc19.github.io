#!/usr/bin/env python3
"""May chu web noi bo (localhost & mang LAN) cho Cong thong tin QLD19."""

from __future__ import annotations

import argparse
import functools
import http.server
import posixpath
import socket
import socketserver
import sys
import threading
import urllib.parse
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

# Cac duoi tep tinh duoc phuc vu truc tiep (khong fallback sang index.html)
STATIC_EXTENSIONS = {
    ".html",
    ".htm",
    ".css",
    ".js",
    ".mjs",
    ".json",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".svg",
    ".ico",
    ".pdf",
    ".xlsx",
    ".xls",
    ".docx",
    ".doc",
    ".csv",
    ".txt",
    ".woff",
    ".woff2",
}


class ReusableThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


class PortalHttpHandler(http.server.SimpleHTTPRequestHandler):
    """Phuc vu file tinh trong thu muc qld19 kem SPA fallback cho link ngan."""

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def do_GET(self) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        req_path = urllib.parse.unquote(parsed.path or "/")

        if req_path == "/favicon.ico":
            fav = Path(self.directory) / "favicon.ico"
            if not fav.is_file():
                self.send_response(204)
                self.end_headers()
                return

        # Kiem tra xem URL co khop tep hoac thu muc chua index.html hay khong
        fs_target = Path(self.translate_path(self.path))
        if fs_target.is_dir():
            has_index = (fs_target / "index.html").is_file() or (fs_target / "index.htm").is_file()
            if has_index:
                super().do_GET()
                return
        elif fs_target.is_file():
            super().do_GET()
            return

        # Route dang /baocao/myphamnam2026 hoac /duoc/slug khong co duoi tep -> phuc vu index.html
        clean_name = posixpath.basename(req_path.rstrip("/"))
        ext = Path(clean_name).suffix.lower() if clean_name else ""
        if ext not in STATIC_EXTENSIONS:
            self.path = "/index.html" + (f"?{parsed.query}" if parsed.query else "")
            super().do_GET()
            return

        self.send_error(404, "File not found")

    def log_message(self, format: str, *args: object) -> None:
        # Chi in loi >= 400 de man hinh console gon gang
        if len(args) >= 2 and str(args[1]).isdigit() and int(str(args[1])) >= 400:
            super().log_message(format, *args)


def get_lan_ips() -> list[str]:
    ips: list[str] = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                ips.append(ip)
    except OSError:
        pass
    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            if ip and not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except OSError:
        pass
    return ips


def bind_available_server(host: str, start_port: int, directory: Path) -> tuple[ReusableThreadingTCPServer, int]:
    handler = functools.partial(PortalHttpHandler, directory=str(directory))
    last_err: OSError | None = None
    for port in range(start_port, start_port + 21):
        try:
            srv = ReusableThreadingTCPServer((host, port), handler)
            return srv, port
        except OSError as err:
            last_err = err
    raise RuntimeError(f"Khong tim duoc cong trong tu {start_port}..{start_port + 20}: {last_err}")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Chay web noi bo Nghiep vu Duoc - QLD19")
    parser.add_argument("--host", default="0.0.0.0", help="Dia chi bind (mac dinh 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8000, help="Cong bat dau (mac dinh 8000)")
    parser.add_argument("--no-browser", action="store_true", help="Khong tu mo trinh duyet")
    args = parser.parse_args()

    if not (ROOT_DIR / "index.html").is_file():
        print(f"Loi: Khong tim thay index.html trong {ROOT_DIR}", file=sys.stderr)
        return 1

    server, port = bind_available_server(args.host, args.port, ROOT_DIR)
    local_url = f"http://localhost:{port}"
    admin_url = f"{local_url}/?admin=1"
    lan_ips = get_lan_ips()

    print("=" * 64)
    print("  CONG THONG TIN NGHIEP VU DUOC - SO Y TE THAI NGUYEN (WEB NOI BO)")
    print("=" * 64)
    print(f"  Thu muc web : {ROOT_DIR}")
    print(f"  File config : {ROOT_DIR / 'config.json'}")
    print(f"  Mo tren may : {local_url}")
    print(f"  Trang Admin : {admin_url}")
    for ip in lan_ips:
        print(f"  Mang LAN    : http://{ip}:{port}")
    print("-" * 64)
    print("  Nhan Ctrl + C hoac dong cua so nay de dung web noi bo.")
    print("=" * 64)
    sys.stdout.flush()

    if not args.no_browser:
        threading.Timer(0.5, lambda: webbrowser.open(local_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDa dung may chu web noi bo.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
