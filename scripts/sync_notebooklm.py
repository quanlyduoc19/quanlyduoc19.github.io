#!/usr/bin/env python3
"""
Đồng bộ tri thức hỏi đáp từ NotebookLM (sử dụng secret NOTEBOOKLM_AUTH_STORAGE_B64)
vào mục `aiKnowledge` trong `data.json`.

Lưu ý:
- Cookie NotebookLM có thể hết hạn theo chu kỳ; khi gặp lỗi xác thực hãy tạo lại
  NOTEBOOKLM_AUTH_STORAGE_B64 và cập nhật trong GitHub Secrets.
- Dùng cho bước tổng hợp tri thức định kỳ/thủ công; Hỏi đáp thời gian thực trên web
  vẫn ưu tiên Gemini API qua Google Apps Script để đảm bảo độ ổn định.
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data.json"

DEFAULT_QUESTIONS = [
    {
        "id": "kb_nlm_1",
        "topic": "bc_dinh_ky",
        "question": "Tổng hợp các loại báo cáo định kỳ bắt buộc đối với nhà thuốc, quầy thuốc và cơ sở bán buôn dược?",
        "sourceRef": "NotebookLM · Tài liệu pháp quy Dược",
    },
    {
        "id": "kb_nlm_2",
        "topic": "d_ksdb",
        "question": "Các mốc thời gian và yêu cầu chính khi báo cáo thuốc kiểm soát đặc biệt (gây nghiện, hướng thần, tiền chất)?",
        "sourceRef": "NotebookLM · Thuốc KSĐB",
    },
    {
        "id": "kb_nlm_3",
        "topic": "mp_cong_bo",
        "question": "Quy định lưu giữ hồ sơ PIF và chế độ báo cáo hậu kiểm đối với cơ sở sản xuất, công bố mỹ phẩm?",
        "sourceRef": "NotebookLM · Quản lý Mỹ phẩm",
    },
]


def ensure_auth_storage() -> Path:
    storage_dir = Path.home() / ".notebooklm"
    storage_dir.mkdir(parents=True, exist_ok=True)
    storage_file = storage_dir / "storage_state.json"

    b64 = os.environ.get("NOTEBOOKLM_AUTH_STORAGE_B64", "").strip()
    if b64:
        decoded = base64.b64decode(b64)
        storage_file.write_bytes(decoded)
    if not storage_file.exists():
        raise RuntimeError("Thiếu NOTEBOOKLM_AUTH_STORAGE_B64 và chưa có ~/.notebooklm/storage_state.json")
    return storage_file


def load_questions() -> list[dict]:
    raw = os.environ.get("AI_SYNC_QUESTIONS", "").strip()
    if not raw:
        return DEFAULT_QUESTIONS
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list) and parsed:
            return parsed
    except json.JSONDecodeError:
        lines = [ln.strip() for ln in raw.splitlines() if ln.strip()]
        return [
            {"id": f"kb_nlm_{i+1}", "topic": "bc_dinh_ky", "question": q, "sourceRef": "NotebookLM"}
            for i, q in enumerate(lines)
        ]
    return DEFAULT_QUESTIONS


async def query_notebook(notebook_id: str, questions: list[dict]) -> list[dict]:
    try:
        from notebooklm import NotebookLMClient  # type: ignore
    except ImportError as exc:
        raise RuntimeError("Chưa cài đặt gói 'notebooklm-py'. Chạy: pip install notebooklm-py") from exc

    results: list[dict] = []
    async with await NotebookLMClient.from_storage() as client:
        for q in questions:
            prompt = (
                f"{q['question']}\n"
                "Hãy trả lời ngắn gọn bằng tiếng Việt (3-5 ý gạch đầu dòng), chỉ nêu thông tin có trong nguồn tài liệu của notebook."
            )
            res = await client.chat.ask(notebook_id, prompt)
            answer_text = getattr(res, "answer", None) or str(res)
            results.append({
                "id": q.get("id", f"kb_nlm_{len(results)+1}"),
                "topic": q.get("topic", "bc_dinh_ky"),
                "question": q["question"],
                "answer": answer_text.strip(),
                "sourceRef": q.get("sourceRef", "NotebookLM"),
            })
    return results


def main() -> int:
    notebook_id = os.environ.get("NOTEBOOKLM_ID", "").strip()
    if not notebook_id:
        print("Bỏ qua NotebookLM sync: chưa cấu hình biến NOTEBOOKLM_ID.")
        return 0

    try:
        ensure_auth_storage()
        questions = load_questions()
        nlm_entries = asyncio.run(query_notebook(notebook_id, questions))
    except Exception as exc:
        print(f"Cảnh báo đồng bộ NotebookLM thất bại (có thể cookie đã hết hạn): {exc}", file=sys.stderr)
        return 1 if os.environ.get("STRICT_NLM") == "1" else 0

    if not DATA_FILE.exists():
        print("Không tìm thấy data.json.")
        return 1

    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    existing = [k for k in data.get("aiKnowledge", []) if not str(k.get("id", "")).startswith("kb_nlm_")]
    data["aiKnowledge"] = existing + nlm_entries
    data["updatedAt"] = datetime.now(timezone.utc).isoformat()
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Đã cập nhật {len(nlm_entries)} mục tri thức từ NotebookLM vào data.json.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
