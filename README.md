# karpovOS — сайт karpov.cloud

Статический сайт в стиле ретро-ОС: рабочий стол с иконками проектов и терминал (`ls`, `open`, `help`).

```
os.yaml        ← всё, что правится: тексты, проекты, ссылки, порядок иконок
src/           ← шаблон index.html, style.css, app.js
build.py       ← os.yaml + src/ → dist/
dist/          ← готовый сайт (в .gitignore)
```

## Работа

```sh
pip install pyyaml            # один раз
python3 build.py --serve      # http://127.0.0.1:8080, пересобирает при сохранении
python3 build.py              # просто собрать в dist/
```

Ошибки в конфиге (дубли id, кривые ссылки, неизвестные иконки) билдер печатает в консоль.

## GitHub Pages

Workflow лежит в `.github/workflows/pages.yml`: на каждый push в `main` он собирает сайт и публикует `dist/`.
В репозитории нужно включить **Settings → Pages → Source: GitHub Actions**.
Свой домен задаётся в `os.yaml` → `site.cname`.
