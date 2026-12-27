#!/usr/bin/env python3
"""
Quét thư mục ./docs (được rclone đồng bộ từ Google Drive bằng RCLONE_CONF),
tạo ./docs/manifest.json và tự động cập nhật liên kết tải biểu mẫu/tài liệu
vào data.json (bảo toàn các link https:// do Admin thêm thủ công).
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT / "docs"
DATA_FILE = ROOT / "data.json"

SUPPORTED_EXTS = {
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv", ".ppt", ".pptx", ".txt", ".zip"
}


def build_doc_links() -> list[dict]:
    if not DOCS_DIR.exists():
        return []
    files = []
    for path in sorted(DOCS_DIR.rglob("*")):
        if not path.is_file():
            continue
        if path.name.startswith(".") or path.name == "manifest.json":
            continue
        if path.suffix.lower() not in SUPPORTED_EXTS:
            continue
        rel = path.relative_to(DOCS_DIR).as_posix()
        encoded_rel = "/".join(quote(part) for part in rel.split("/"))
        files.append({
            "name": path.name,
            "relativePath": rel,
            "sizeBytes": path.stat().st_size,
            "label": path.stem.replace("_", " ").replace("-", " ").strip(),
            "url": f"./docs/{encoded_rel}",
        })
    return files


def main() -> None:
    docs = build_doc_links()
    if DOCS_DIR.exists():
        manifest = {
            "updatedAt": datetime.now(timezone.utc).isoformat(),
            "count": len(docs),
            "files": docs,
        }
        (DOCS_DIR / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    if not DATA_FILE.exists():
        print("Không tìm thấy data.json, bỏ qua cập nhật liên kết.")
        return

    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    items = data.get("items", [])

    # Tách tài liệu biểu mẫu (từ thư mục bieu_mau hoặc file excel/word) và văn bản khác
    template_links = []
    doc_links = []
    for d in docs:
        rel_lower = d["relativePath"].lower()
        entry = {"label": d["label"], "url": d["url"]}
        if "bieu" in rel_lower or "mau" in rel_lower or d["name"].lower().endswith((".xls", ".xlsx", ".doc", ".docx")):
            template_links.append(entry)
        else:
            doc_links.append(entry)

    def merge_links(existing_links: list[dict], new_local_links: list[dict]) -> list[dict]:
        # Giữ nguyên mọi link https:// thủ công, thay thế phần ./docs/ bằng danh sách mới nhất
        external = [l for l in existing_links if not str(l.get("url", "")).startswith("./docs/")]
        return new_local_links + external

    for item in items:
        if item.get("id") == "bc_03":
            item["links"] = merge_links(item.get("links", []), template_links or [{"label": d["label"], "url": d["url"]} for d in docs])
        elif item.get("id") == "vb_03" and doc_links:
            item["links"] = merge_links(item.get("links", []), doc_links)

    data["updatedAt"] = datetime.now(timezone.utc).isoformat()
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Đã cập nhật {len(docs)} tệp từ ./docs vào manifest.json và data.json.")


if __name__ == "__main__":
    main()
