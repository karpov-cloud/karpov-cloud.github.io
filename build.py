#!/usr/bin/env python3
"""Сборка karpovOS: os.yaml + src/ → dist/.

  python3 build.py              собрать в dist/
  python3 build.py --serve      собрать, раздать на http://127.0.0.1:8080 и пересобирать при изменениях
  python3 build.py --out DIR    собрать в другую папку

Зависимость одна: PyYAML (pip install pyyaml).
"""
import argparse
import functools
import hashlib
import html
import http.server
import json
import os
import re
import shutil
import struct
import sys
import threading
import time
import zlib
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("Нужен PyYAML: pip install pyyaml")

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
CONFIG = ROOT / "os.yaml"
STATIC = ["style.css", "app.js"]
SYSTEM_APPS = {"terminal", "projects", "readme", "mail"}


class ConfigError(Exception):
    pass


def known_icons():
    """Имена пиксельных иконок, объявленных в src/app.js (ключи объекта ICONS)."""
    js = (SRC / "app.js").read_text(encoding="utf-8")
    block = js[js.index("const ICONS = {"):js.index("const iconCache")]
    return set(re.findall(r"^\s{4}(\w+): \[", block, re.M))


LANGS = ("en", "ru")


def is_loc(v):
    """Локализованное значение: словарь только с ключами языков, например {ru: …, en: …}."""
    return isinstance(v, dict) and v and set(v) <= set(LANGS)


def make_loc(lang, missing):
    """loc(value, where): строка/список как есть, {ru, en} → нужный язык (нет перевода — берём другой и запоминаем)."""
    def loc(v, where):
        if not is_loc(v):
            return v
        if lang in v and v[lang] not in (None, ""):
            return v[lang]
        missing.add(f"{where}: нет перевода на {lang}, беру {next(iter(v))}")
        return next(iter(v.values()))
    return loc


def load_config(path, lang, missing):
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    errors, warnings = [], []
    icons = known_icons()
    loc = make_loc(lang, missing)
    text = lambda v, where, default="": str(loc(v, where) if v is not None else default)
    lst = lambda v, where: [str(loc(x, f"{where}[{i}]")) for i, x in enumerate(loc(v, where) or [])]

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
            "start_label": text(os_.get("start_label"), "os.start_label", "Start"),
            "shutdown_text": text(os_.get("shutdown_text"), "os.shutdown_text", "It's now safe to turn off the internet."),
        },
        "github": raw.get("github") or "",
        "desktop": raw.get("desktop") or ["terminal", "projects", "*", "readme"],
        "links": [],
        "folders": [],
        "readme": text(raw.get("readme"), "readme"),
        "terminal": {k: lst(terminal.get(k), f"terminal.{k}") for k in ("boot", "motd", "whoami")},
        "projects": [],
        "sheep": {
            "count": int((raw.get("sheep") or {}).get("count", 3)),
            "words": lst((raw.get("sheep") or {}).get("words"), "sheep.words"),
        },
    }

    if data["os"]["theme_default"] not in ("dark", "light"):
        errors.append("os.theme_default: dark или light")

    for i, link in enumerate(raw.get("links") or []):
        if not isinstance(link, dict) or not link.get("title") or not link.get("url"):
            errors.append(f"links[{i}]: нужны title и url")
            continue
        data["links"].append({"title": text(link["title"], f"links[{i}].title"), "url": text(link["url"], f"links[{i}].url"),
                              "icon": link.get("icon", "link")})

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
        data["folders"].append({"id": fid, "title": text(f.get("title"), f"folders[{fid}].title", fid), "icon": ficon})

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
        url, repo = loc(p.get("url"), f"{where}.url"), loc(p.get("repo"), f"{where}.repo")
        for key, val in (("url", url), ("repo", repo)):
            if val and not re.match(r"https?://", str(val)):
                errors.append(f"{where}.{key}: ожидается http(s)-ссылка")
        extra = []
        for j, link in enumerate(p.get("links") or []):
            lurl = loc(link.get("url"), f"{where}.links[{j}].url") if isinstance(link, dict) else None
            if not isinstance(link, dict) or not link.get("title") or not lurl:
                errors.append(f"{where}.links[{j}]: нужны title и url")
                continue
            if not re.match(r"https?://", str(lurl)):
                errors.append(f"{where}.links[{j}].url: ожидается http(s)-ссылка")
            extra.append({"title": text(link["title"], f"{where}.links[{j}].title"), "url": str(lurl)})
        data["projects"].append({
            "id": pid,
            "title": text(p.get("title"), f"{where}.title", pid),
            "icon": icon,
            "kind": text(p.get("kind"), f"{where}.kind"),
            "description": text(p.get("description"), f"{where}.description").strip(),
            "stack": lst(p.get("stack"), f"{where}.stack"),
            "url": str(url) if url else None,
            "repo": str(repo) if repo else None,
            "status": str(p.get("status", "active")),
            "folder": str(folder) if folder is not None else None,
            "url_label": text(p["url_label"], f"{where}.url_label") if p.get("url_label") else None,
            "links": extra,
        })

    for key in data["desktop"]:
        if key != "*" and key not in SYSTEM_APPS and key not in seen and key not in folder_ids:
            warnings.append(f"desktop: '{key}' — не системное приложение, не папка и не id проекта, пропущу")

    if errors:
        raise ConfigError("\n".join(f"  ✗ {e}" for e in errors))

    default_lang = str(site.get("default_lang", "en"))
    if default_lang not in LANGS:
        raise ConfigError(f"  ✗ site.default_lang: один из {', '.join(LANGS)}")
    page = {
        "title": text(site.get("title"), "site.title", data["os"]["host"]),
        "description": text(site.get("description"), "site.description"),
        "lang": default_lang,
        "theme_color": str(site.get("theme_color", "#2b6a6e")),
        "os_name": data["os"]["name"],
        "theme_default": data["os"]["theme_default"],
        "cname": str(site.get("cname") or "").strip(),
    }
    return page, data, warnings


# ---------- favicon: рисуем из пиксельной иконки терминала в src/app.js ----------
FAVICON_ICON = "terminal"
TOUCH_BG = (0x14, 0x1C, 0x26)  # фон иконки iOS (цвет рабочего стола тёмной темы): iOS не любит прозрачность


def pixel_icon(name):
    """Палитра и строки иконки из src/app.js → матрица 16×16 цветов (None — прозрачно)."""
    js = (SRC / "app.js").read_text(encoding="utf-8")
    pal_src = js[js.index("const PAL = {"):js.index("};", js.index("const PAL = {"))]
    pal = {(a or b): c for a, b, c in re.findall(r'(?:"(.)"|(\w)):\s*"(#[0-9a-fA-F]{6})"', pal_src)}
    m = re.search(r"^\s{4}" + re.escape(name) + r": \[(.*?)\],", js, re.M | re.S)
    if not m:
        raise ConfigError(f"  ✗ src/app.js: нет иконки {name} для favicon")
    rows = [r.ljust(16, ".") for r in re.findall(r'"([^"]*)"', m.group(1))]
    rows += ["." * 16] * (16 - len(rows))
    return [[pal.get(ch) for ch in row[:16]] for row in rows[:16]]


def favicon_svg(grid):
    rects = "".join(
        f'<rect x="{x}" y="{y}" width="1" height="1" fill="{c}"/>'
        for y, row in enumerate(grid) for x, c in enumerate(row) if c
    )
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">{rects}</svg>\n'


def favicon_png(grid, size, bg=None, pad=0):
    """Минимальный PNG-энкодер (без Pillow): пиксели масштабируются без сглаживания."""
    inner = size - 2 * pad
    raw = bytearray()
    for py in range(size):
        raw.append(0)  # фильтр строки: none
        for px in range(size):
            ix, iy = px - pad, py - pad
            c = grid[iy * 16 // inner][ix * 16 // inner] if 0 <= ix < inner and 0 <= iy < inner else None
            if c:
                raw += bytes((int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255))
            elif bg:
                raw += bytes((*bg, 255))
            else:
                raw += b"\0\0\0\0"

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
            + chunk(b"IEND", b""))


def write_favicons(out):
    grid = pixel_icon(FAVICON_ICON)
    (out / "favicon.svg").write_text(favicon_svg(grid), encoding="utf-8")
    (out / "favicon-32.png").write_bytes(favicon_png(grid, 32))
    (out / "apple-touch-icon.png").write_bytes(favicon_png(grid, 180, bg=TOUCH_BG, pad=18))


def build(out):
    # данные собираем под каждый язык; в HTML (заголовок, описание для поисковиков) — язык по умолчанию
    missing, per_lang = set(), {}
    for lang in LANGS:
        per_lang[lang] = load_config(CONFIG, lang, missing)
    default = per_lang[LANGS[0]][0]["lang"]
    page, data, warnings = per_lang[default]
    for w in warnings + sorted(missing):
        print(f"  ! {w}")
    data = {"langs": list(LANGS), "default_lang": default, **{lang: per_lang[lang][1] for lang in LANGS}}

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
    # ?v=<хэш> у style.css и app.js — чтобы после деплоя браузер не брал старую версию из кэша
    for name in STATIC:
        ver = hashlib.sha1((SRC / name).read_bytes()).hexdigest()[:10]
        rendered = re.sub(rf'((?:href|src)="){re.escape(name)}"', rf'\g<1>{name}?v={ver}"', rendered)

    tmp = out.with_name(out.name + ".tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    (tmp / "index.html").write_text(rendered, encoding="utf-8")
    for name in STATIC:
        shutil.copy2(SRC / name, tmp / name)
    if (SRC / "static").is_dir():  # отдельные страницы (политики и т.п.) — копируются как есть
        shutil.copytree(SRC / "static", tmp, dirs_exist_ok=True)
    (tmp / ".nojekyll").touch()
    write_favicons(tmp)
    if page["cname"]:
        (tmp / "CNAME").write_text(page["cname"] + "\n", encoding="utf-8")
    shutil.rmtree(out, ignore_errors=True)
    tmp.rename(out)
    shown = out.relative_to(ROOT) if out.is_relative_to(ROOT) else out
    d = data[default]
    print(f"✓ собрано: {shown}/  (языки: {', '.join(LANGS)}; проектов: {len(d['projects'])}, папок: {len(d['folders'])}, ссылок: {len(d['links'])})")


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
    files = [CONFIG, Path(__file__).resolve(), *SRC.rglob("*")]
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
