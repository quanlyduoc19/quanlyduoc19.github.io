#!/usr/bin/env python3
"""
Tự động sinh các trang tĩnh HTTP 200 cho đường dẫn ngắn (VD: /baocao/myphamnam2026)
từ data.json để khi chia sẻ qua Zalo/Facebook/Trình duyệt đều hiện đúng tiêu đề
và mở thẳng tới đợt báo cáo hoặc văn bản tương ứng.
"""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data.json"
MARKER = "<!-- GENERATED_SHORT_LINK -->"
RESERVED_DIRS = {"gas", "scripts", "docs", ".github", ".git"}


def safe_slug(val: str) -> str:
    s = re.sub(r"[^a-z0-9-]+", "-", str(val or "").strip().lower()).strip("-")
    return s[:64]


def render_stub_html(title: str, desc: str, site_title: str, route_path: str) -> str:
    esc_title = html.escape(f"{title} · {site_title}")
    esc_og_title = html.escape(title)
    esc_desc = html.escape(desc or site_title)
    encoded_route = quote(route_path, safe="/")
    js_route = json.dumps(route_path)

    return f"""{MARKER}
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc_title}</title>
  <meta name="description" content="{esc_desc}" />
  <meta property="og:title" content="{esc_og_title}" />
  <meta property="og:description" content="{esc_desc}" />
  <meta property="og:type" content="website" />
  <meta http-equiv="refresh" content="0; url=/?route={encoded_route}" />
  <script>
    try {{ sessionStorage.setItem('qld_spa_route', {js_route}); }} catch (e) {{}}
    window.location.replace('/?route=' + encodeURIComponent({js_route}));
  </script>
</head>
<body style="font-family:system-ui,sans-serif;padding:32px;text-align:center;color:#334155">
  <p>Đang mở: <strong>{esc_og_title}</strong></p>
  <p><a href="/?route={encoded_route}" style="color:#005C9C;font-weight:700">Nhấn vào đây nếu trang không tự chuyển hướng</a></p>
</body>
</html>
"""


def cleanup_old_generated() -> None:
    for idx_file in ROOT.glob("*/*/index.html"):
        if idx_file.parts[-3] in RESERVED_DIRS:
            continue
        try:
            content = idx_file.read_text(encoding="utf-8", errors="ignore")
            if MARKER in content:
                idx_file.unlink()
                parent = idx_file.parent
                if parent.exists() and not any(parent.iterdir()):
                    parent.rmdir()
        except OSError:
            pass
    for idx_file in ROOT.glob("*/index.html"):
        if idx_file.parent.name in RESERVED_DIRS:
            continue
        try:
            content = idx_file.read_text(encoding="utf-8", errors="ignore")
            if MARKER in content:
                idx_file.unlink()
        except OSError:
            pass


def write_route_page(rel_dir: str, title: str, desc: str, site_title: str) -> None:
    parts = [p for p in rel_dir.strip("/").split("/") if p]
    if not parts or parts[0] in RESERVED_DIRS:
        return
    target_dir = ROOT.joinpath(*parts)
    target_dir.mkdir(parents=True, exist_ok=True)
    route_path = "/" + "/".join(parts)
    (target_dir / "index.html").write_text(
        render_stub_html(title, desc, site_title, route_path),
        encoding="utf-8",
    )


def main() -> None:
    if not DATA_FILE.exists():
        print("Không tìm thấy data.json")
        return

    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    site_title = data.get("siteSettings", {}).get("siteTitle") or "Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên"
    tabs = data.get("tabs", [])
    items = data.get("items", [])
    periods = data.get("reportPeriods", [])

    cleanup_old_generated()
    created_count = 0

    # 1. Đường dẫn ngắn cho từng Tab (/duoc, /mypham, /baocao, /vanban, ...)
    topic_to_tab = {}
    for t in tabs:
        tab_id = safe_slug(t.get("id", ""))
        if not tab_id or tab_id in RESERVED_DIRS:
            continue
        for tp in t.get("topics", []):
            topic_to_tab[tp.get("id", "")] = tab_id
        write_route_page(tab_id, t.get("label", tab_id), f"Chuyên mục {t.get('label', tab_id)}", site_title)
        created_count += 1

    # 2. Đường dẫn ngắn cho từng Đợt báo cáo (/baocao/<slug>)
    for p in periods:
        slug = safe_slug(p.get("slug") or p.get("id") or "")
        if not slug:
            continue
        desc = p.get("dispatchTitle") or p.get("instructions") or f"Đợt báo cáo {p.get('frequency', '')}".strip()
        write_route_page(f"baocao/{slug}", p.get("title", slug), desc[:200], site_title)
        created_count += 1

    # 3. Đường dẫn ngắn cho từng Bài đăng/Văn bản (/<tabId>/<slug>)
    for it in items:
        tab_id = topic_to_tab.get(it.get("topic", ""), "")
        slug = safe_slug(it.get("slug") or it.get("id") or "")
        if not tab_id or not slug or tab_id in RESERVED_DIRS:
            continue
        desc = it.get("summary") or it.get("detail") or it.get("title", "")
        write_route_page(f"{tab_id}/{slug}", it.get("title", slug), str(desc)[:200], site_title)
        created_count += 1

    print(f"Đã sinh {created_count} đường dẫn ngắn tĩnh trong kho lưu trữ.")


if __name__ == "__main__":
    main()
