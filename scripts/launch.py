#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import socket
import threading
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DATA_FILE = DATA_DIR / "knowledge-graph-data.json"
SAMPLE_FILE = ROOT / "sample-data.json"


def find_free_port(start: int = 4173, end: int = 4299) -> int:
    for port in range(start, end + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            if sock.connect_ex(("127.0.0.1", port)) != 0:
                return port
    raise RuntimeError("没有找到可用端口。")


def ensure_data_file() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if DATA_FILE.exists():
        return
    if SAMPLE_FILE.exists():
        DATA_FILE.write_text(SAMPLE_FILE.read_text(encoding="utf-8"), encoding="utf-8")
    else:
        DATA_FILE.write_text('{"trees":[]}\n', encoding="utf-8")


def read_data() -> dict:
    ensure_data_file()
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def write_data(payload: dict) -> None:
    ensure_data_file()
    DATA_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


class KnowledgeGraphHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/data":
            self.handle_get_data()
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/data":
            self.handle_post_data()
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Not Found")

    def handle_get_data(self) -> None:
        try:
            payload = read_data()
            self.send_json(payload, HTTPStatus.OK)
        except Exception as error:
            self.send_json({"error": f"读取数据失败：{error}"}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def handle_post_data(self) -> None:
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(content_length).decode("utf-8")
            payload = json.loads(raw)
            if not isinstance(payload, dict) or "trees" not in payload or not isinstance(payload["trees"], list):
                raise ValueError("顶层必须是包含 trees 数组的对象。")
            write_data(payload)
            self.send_json({"ok": True, "path": str(DATA_FILE)}, HTTPStatus.OK)
        except Exception as error:
            self.send_json({"error": f"保存失败：{error}"}, HTTPStatus.BAD_REQUEST)

    def send_json(self, payload: dict, status: HTTPStatus) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main() -> None:
    os.chdir(ROOT)
    ensure_data_file()
    port = find_free_port()
    httpd = ThreadingHTTPServer(("127.0.0.1", port), KnowledgeGraphHandler)
    url = f"http://127.0.0.1:{port}"
    print(f"Knowledge Graph 正在运行：{url}")
    print(f"数据文件：{DATA_FILE}")
    print("关闭这个窗口即可停止服务。")
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    httpd.serve_forever()


if __name__ == "__main__":
    main()
