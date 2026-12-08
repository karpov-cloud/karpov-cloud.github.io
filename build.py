#!/usr/bin/env python3
"""Сборка karpovOS: os.yaml + src/ → dist/.

  python3 build.py              собрать в dist/
  python3 build.py --serve      собрать, раздать на http://127.0.0.1:8080 и пересобирать при изменениях
  python3 build.py --out DIR    собрать в другую папку

Зависимость одна: PyYAML (pip install pyyaml).
"""
import argparse
import functools
import html
import http.server
import json
import os
import re
import shutil
import sys
import threading
import time
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("Нужен PyYAML: pip install pyyaml")

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
CONFIG = ROOT / "os.yaml"
STATIC = ["style.css", "app.js"]
SYSTEM_APPS = {"terminal", "projects", "readme"}


class ConfigError(Exception):
    pass


def known_icons():
    """Имена пиксельных иконок, объявленных в src/app.js (ключи объекта ICONS)."""
    js = (SRC / "app.js").read_text(encoding="utf-8")
    block = js[js.index("const ICONS = {"):js.index("const iconCache")]
    return set(re.findall(r"^\s{4}(\w+): \[", block, re.M))


def load_config(path):
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    errors, warnings = [], []
    icons = known_icons()

    site = raw.get("site") or {}
    os_ = raw.get("os") or {}
    terminal = raw.get("terminal") or {}

    data = {
        "os": {
            "name": str(os_.get("name", "karpovOS")),
            "version": str(os_.get("version", "1.0")),
            "user": str(os_.get("user", "user")),
            "host": str(os_.get("host", "localhost")),
            "crt_default": bool(os_.get("crt_default", True)),
            "theme_default": str(os_.get("theme_default", "dark")),
        },
        "github": raw.get("github") or "",
        "desktop": raw.get("desktop") or ["terminal", "projects", "*", "readme"],
        "links": [],
        "folders": [],
        "readme": raw.get("readme") or "",
        "terminal": {k: [str(x) for x in (terminal.get(k) or [])] for k in ("boot", "motd", "whoami")},
        "projects": [],
        "sheep": {
            "count": int((raw.get("sheep") or {}).get("count", 3)),
            "words": [str(w) for w in ((raw.get("sheep") or {}).get("words") or [])],
        },
    }

    if data["os"]["theme_default"] not in ("dark", "light"):
        errors.append("os.theme_default: dark или light")

    for i, link in enumerate(raw.get("links") or []):
        if not isinstance(link, dict) or not link.get("title") or not link.get("url"):
            errors.append(f"links[{i}]: нужны title и url")
            continue
        data["links"].append({"title": str(link["title"]), "url": str(link["url"]), "icon": link.get("icon", "link")})

    folder_ids = set()
    for i, f in enumerate(raw.get("folders") or []):
        if not isinstance(f, dict) or not f.get("id"):
            errors.append(f"folders[{i}]: нужен id")
            continue
        fid = str(f["id"])
        if not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", fid):
            errors.append(f"folders[{fid}]: id только из a-z 0-9 . _ -")
        if fid in folder_ids or fid in SYSTEM_APPS:
            errors.append(f"folders[{fid}]: id занят")
        folder_ids.add(fid)
        ficon = f.get("icon", "folder")
        if ficon not in icons:
            warnings.append(f"folders[{fid}]: иконки '{ficon}' нет, будет doc")
        data["folders"].append({"id": fid, "title": str(f.get("title") or fid), "icon": ficon})

    seen = set()
    for i, p in enumerate(raw.get("projects") or []):
        where = f"projects[{i}]"
        if not isinstance(p, dict) or not p.get("id"):
            errors.append(f"{where}: нужен id")
            continue
        pid = str(p["id"])
        where = f"projects[{pid}]"
        if not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", pid):
            errors.append(f"{where}: id только из a-z 0-9 . _ - (его набирают в терминале)")
        if pid in seen or pid in SYSTEM_APPS or pid in folder_ids:
            errors.append(f"{where}: id занят")
        seen.add(pid)
        icon = p.get("icon", "folder")
        if icon not in icons:
            warnings.append(f"{where}: иконки '{icon}' нет (есть: {', '.join(sorted(icons))}), будет doc")
        folder = p.get("folder")
        if folder is not None and str(folder) not in folder_ids:
            errors.append(f"{where}.folder: папки '{folder}' нет в folders")
        for key in ("url", "repo"):
            if p.get(key) and not re.match(r"https?://", str(p[key])):
                errors.append(f"{where}.{key}: ожидается http(s)-ссылка")
        data["projects"].append({
            "id": pid,
            "title": str(p.get("title") or pid),
            "icon": icon,
            "kind": str(p.get("kind", "")),
            "description": str(p.get("description", "")).strip(),
            "stack": [str(s) for s in (p.get("stack") or [])],
            "url": p.get("url") or None,
            "repo": p.get("repo") or None,
            "status": str(p.get("status", "active")),
            "folder": str(folder) if folder is not None else None,
            "url_label": str(p["url_label"]) if p.get("url_label") else None,
        })

    for key in data["desktop"]:
        if key != "*" and key not in SYSTEM_APPS and key not in seen and key not in folder_ids:
            warnings.append(f"desktop: '{key}' — не системное приложение, не папка и не id проекта, пропущу")

    if errors:
        raise ConfigError("\n".join(f"  ✗ {e}" for e in errors))

    page = {
        "title": str(site.get("title", data["os"]["host"])),
        "description": str(site.get("description", "")),
        "lang": str(site.get("lang", "ru")),
        "theme_color": str(site.get("theme_color", "#2b6a6e")),
        "os_name": data["os"]["name"],
        "theme_default": data["os"]["theme_default"],
        "start_label": str(os_.get("start_label", "Пуск")),
        "shutdown_text": str(os_.get("shutdown_text", "Теперь питание интернета можно отключить")),
        "cname": str(site.get("cname") or "").strip(),
    }
    return page, data, warnings


def build(out):
    page, data, warnings = load_config(CONFIG)
    for w in warnings:
        print(f"  ! {w}")

    tpl = (SRC / "index.html").read_text(encoding="utf-8")
    # JSON внутри <script>: экранируем "</", чтобы строка из конфига не закрыла тег
    payload = json.dumps(data, ensure_ascii=False, indent=1).replace("</", "<\\/")
    values = {k: html.escape(v) for k, v in page.items()}
    values["data"] = payload

    def sub(m):
        key = m.group(1)
        if key not in values:
            raise ConfigError(f"  ✗ src/index.html: неизвестная переменная {{{{{key}}}}}")
        return values[key]

    rendered = re.sub(r"\{\{(\w+)\}\}", sub, tpl)

    tmp = out.with_name(out.name + ".tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    (tmp / "index.html").write_text(rendered, encoding="utf-8")
    for name in STATIC:
        shutil.copy2(SRC / name, tmp / name)
    (tmp / ".nojekyll").touch()
    if page["cname"]:
        (tmp / "CNAME").write_text(page["cname"] + "\n", encoding="utf-8")
    shutil.rmtree(out, ignore_errors=True)
    tmp.rename(out)
    shown = out.relative_to(ROOT) if out.is_relative_to(ROOT) else out
    print(f"✓ собрано: {shown}/  (проектов: {len(data['projects'])}, папок: {len(data['folders'])}, ссылок: {len(data['links'])})")


def safe_build(out):
    try:
        build(out)
        return True
    except ConfigError as e:
        print(f"✗ ошибка в конфиге:\n{e}")
    except yaml.YAMLError as e:
        print(f"✗ os.yaml не парсится:\n  {e}")
    return False


def watched_mtimes():
    files = [CONFIG, Path(__file__).resolve(), *SRC.iterdir()]
    return {f: f.stat().st_mtime for f in files if f.is_file()}


def serve(out, port):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    handler = functools.partial(Handler, directory=str(out))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print(f"→ http://127.0.0.1:{port}  (Ctrl+C — выход, правки os.yaml и src/ пересобираются сами)")
    last = watched_mtimes()
    try:
        while True:
            time.sleep(0.5)
            now = watched_mtimes()
            if now != last:
                me = Path(__file__).resolve()
                if now.get(me) != last.get(me):
                    print("↻ build.py изменился, перезапускаюсь")
                    httpd.shutdown()
                    httpd.server_close()
                    os.execv(sys.executable, [sys.executable, *sys.argv])
                last = now
                safe_build(out)
    except KeyboardInterrupt:
        httpd.shutdown()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=str(ROOT / "dist"), help="куда собирать (по умолчанию dist/)")
    ap.add_argument("--serve", action="store_true", help="раздать локально и пересобирать при изменениях")
    ap.add_argument("--port", type=int, default=8080)
    args = ap.parse_args()
    out = Path(args.out).resolve()

    ok = safe_build(out)
    if args.serve:
        serve(out, args.port)
    elif not ok:
        sys.exit(1)


if __name__ == "__main__":
    main()
