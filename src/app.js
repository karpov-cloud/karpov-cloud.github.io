(() => {
  "use strict";

  const RAW = window.OS_DATA; // { langs, default_lang, ru: {...}, en: {...} } — собирает build.py
  const $ = (s, r = document) => r.querySelector(s);
  const mqMobile = matchMedia("(max-width: 720px)");
  const mqCoarse = matchMedia("(pointer: coarse)");
  const bootedAt = Date.now();

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const short = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };

  /* ================= i18n ================= */
  // Язык: ?lang=… в ссылке → выбор посетителя → языки браузера по порядку → язык по умолчанию из os.yaml
  const LANGS = RAW.langs;
  const LANG = (() => {
    const ok = (l) => (LANGS.includes(l) ? l : null);
    const fromUrl = ok(new URLSearchParams(location.search).get("lang"));
    if (fromUrl) return fromUrl;
    const saved = ok(store.get("lang", null));
    if (saved) return saved;
    for (const l of navigator.languages || [navigator.language || ""]) {
      const code = ok(String(l).slice(0, 2).toLowerCase());
      if (code) return code;
    }
    return RAW.default_lang;
  })();
  document.documentElement.lang = LANG;
  const D = RAW[LANG];
  const OS = D.os;
  const LOCALE = { ru: "ru-RU", en: "en-US" }[LANG] || LANG;

  function setLang(next) {
    if (next === LANG || !LANGS.includes(next)) return;
    store.set("lang", next);
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) { url.searchParams.set("lang", next); location.replace(url); }
    else location.reload();
  }

  // Тексты интерфейса. Тексты про проекты и т.п. — в os.yaml.
  const I18N = {
    ru: {
      desktop: "Рабочий стол",
      "app.terminal": "Терминал", "app.projects": "Проекты", "app.notepad": "readme.txt — Блокнот",
      "menu.file": "Файл", "menu.edit": "Правка", "menu.view": "Вид", "menu.search": "Поиск", "menu.help": "Справка",
      "win.min": "Свернуть", "win.max": "Развернуть", "win.close": "Закрыть",
      "readme.pos": "Стр 1, стлб 1", "explorer.count": "Объектов: {n}",
      "kind.web": "веб-приложение", "kind.telegram": "telegram-бот", "kind.infra": "инфраструктура", "kind.site": "сайт",
      "kind.macos": "приложение macOS", "kind.cli": "консольная утилита", "kind.kubectl": "плагин kubectl", "kind.chrome": "расширение Chrome", "kind.browser": "расширение браузера",
      "proj.open": "Открыть", "proj.openBot": "Открыть бота", "proj.active": "● работает", "proj.wip": "◌ в разработке",
      "term.input": "Команда", "term.folder": "папка, {n} шт. — ls {id}", "term.folderLong": "[папка] ls {id}",
      "term.launching": "запускаю {x}…", "term.uptime": "{m} мин {s} с",
      "help.title": "Доступные команды:", "help.footer": "Tab — автодополнение, ↑/↓ — история, Ctrl+L — очистить",
      "cmd.help": "эта справка", "cmd.ls": "проекты и ссылки на GitHub  (ls -l — подробно)",
      "cmd.open": "открыть проект или папку в окне:  open kbzhuoverkill", "cmd.cat": "показать файл:  cat readme.txt",
      "cmd.whoami": "кто здесь", "cmd.github": "открыть профиль на GitHub", "cmd.neofetch": "о системе",
      "cmd.date": "текущая дата", "cmd.echo": "повторить текст", "cmd.history": "история команд",
      "cmd.clear": "очистить экран", "cmd.lang": "язык интерфейса:  lang en | lang ru", "cmd.exit": "закрыть терминал",
      "cmd.msg": "написать мне:  msg zero <текст>  (до 200 символов)",
      "msg.usage": "использование: msg zero &lt;текст&gt;   например: <span class=\"c-hi\">msg zero Привет, Саша!</span>",
      "msg.usage2": "до {max} символов, кириллица уйдёт латиницей, на всех — 30 сообщений в час. Окно, там и картинки: <span class=\"c-hi\">open mail</span>",
      "msg.to": "msg: адресата '{x}' нет. Есть только zero", "msg.long": "msg: слишком длинно — {n}/{max} символов",
      "msg.left": "в этом часе осталось: {n}", "msg.saved": "не отправлено — сохранено в окне «Сообщение», там можно повторить: open mail",
      "err.ls": "ls: нет доступа к '{x}': нет такого файла или каталога",
      "err.openUsage": "использование: open &lt;имя&gt;", "err.openNotFound": "open: '{x}' не найден. Посмотрите ls",
      "err.catUsage": "использование: cat &lt;файл&gt;",
      "err.catDir": "cat: {x}: это каталог. Попробуйте <span class=\"c-hi\">ls {x}</span>", "err.catNoFile": "cat: {x}: нет такого файла",
      "err.notFound": "{x}: команда не найдена. Наберите <span class=\"c-hi\">help</span>",
      "cd.folder": "это витрина, а не настоящая ФС — вот что в {id}/:", "cd.project": "это витрина, а не настоящая ФС — вот что внутри:",
      "cd.home": "здесь только ~, и в ней уютно",
      sudo: "{user} не в файле sudoers. Об этом инциденте будет сообщено.",
      "lang.usage": "использование: lang en | lang ru  (сейчас: {lang})", "lang.switching": "переключаю язык…",
      "start.shutdown": "Завершить работу…",
      "tray.themeDark": "Тема: тёмная", "tray.themeLight": "Тема: светлая", "tray.theme": "Переключить тему",
      "tray.crt": "CRT-эффект", "tray.lang": "Язык: русский. Switch to English",
      "shutdown.wait": "Подождите, идёт завершение работы {os}…",
      "shutdown.key": "нажмите любую клавишу, чтобы включить снова", "shutdown.touch": "коснитесь экрана, чтобы включить снова",
      "app.mail": "Сообщение", "mail.to": "Кому:", "mail.text": "Текст сообщения", "mail.placeholder": "Привет, Саша!",
      "mail.hint": "Кириллица уйдёт латиницей. На всех — 30 сообщений в час.",
      "mail.send": "Отправить", "mail.sentTitle": "Отправленные", "mail.empty": "Здесь пока пусто.",
      "mail.retry": "Повторить", "mail.delete": "Удалить", "mail.failed": "не отправлено",
      "mail.dialTitle": "Соединение с karpov.cloud", "mail.dial1": "Набор номера…", "mail.dial2": "Связь на 56 000 бит/с…",
      "mail.dial3": "Проверка имени и пароля…", "mail.dial4": "Передача сообщения…",
      "mail.ok": "Доставлено:", "mail.limit": "Лимит на час исчерпан. Следующее сообщение пройдёт через {m} мин.",
      "mail.noCarrier": "Нет связи с сервером.", "mail.error": "Сервер не принял сообщение.",
      "mail.left": "В этом часе осталось: {n}", "mail.limitInfo": "Лимит: 30 сообщений в час", "mail.count": "Сообщений: {n}",
      "mail.pic": "Картинка", "mail.picTitle": "Выбор картинки", "mail.capPlaceholder": "Подпись к картинке, можно без неё",
      "mail.picAttached": "Картинка {w}×{h}. Текст уйдёт подписью к ней.", "mail.picRemove": "Убрать",
      "mail.picSent": "картинка {w}×{h}", "mail.dial4pic": "Передача картинки…",
      "mail.badPic": "Сервер не смог прочитать картинку.", "mail.bigPic": "Сервер не принял: слишком большое.",
      "mail.m.send": "Отправить", "mail.m.close": "Закрыть", "mail.m.picture": "Вложить картинку…", "mail.m.unpic": "Убрать картинку",
      "mail.m.clear": "Очистить письмо", "mail.m.clearSent": "Очистить отправленные",
      "mail.m.expand": "Раскрыть все строки", "mail.m.collapse": "Свернуть все строки", "mail.m.max": "Развернуть окно", "mail.m.restore": "Вернуть размер окна",
      "mail.m.how": "Как это работает", "mail.m.about": "О программе",
      "mail.clearAsk": "Удалить из истории {n} шт.? Это только список в вашем браузере: сами сообщения уже доставлены.",
      "mail.help": "Сообщение приходит Саше на карманный экранчик 128×64: только латиница, около 25 символов в строке. Лучше коротко, до 100 символов.\nКириллицу переводить не нужно: <b>Привет</b> уйдёт как <b>Privet</b>.\nКартинка — из галереи, из эмодзи или своя. Она уменьшается до 128×64 и становится чёрно-белой прямо в браузере; превью показывает, как будет на экране. Текст уходит подписью к ней.\nНа всех вместе — 30 сообщений в час. Каждое сообщение будит адресата, так что без проверок «а работает ли».\n<b>Ctrl+Enter</b> — отправить. Из терминала: <b>msg zero &lt;текст&gt;</b>.",
      "mail.about": "<b>Сообщение 1.0</b> для karpovOS.\nМодем 56 000 бит/с, доставка на zero@karpov.cloud.\nОтправленные хранятся только в этом браузере.",
      "pic.tab.gallery": "Галерея", "pic.tab.emoji": "Эмодзи", "pic.tab.file": "Свой файл",
      "pic.invert": "Инверсия", "pic.dither": "Дизеринг", "pic.cancel": "Отмена", "pic.screen": "так будет на экране",
      "pic.none": "Выберите картинку", "pic.noneFile": "Выберите файл", "pic.bad": "Браузер не смог открыть этот файл.",
      "pic.emojiLabel": "Эмодзи или пара букв:", "pic.choose": "Выбрать файл…", "pic.pasted": "из буфера обмена",
      "pic.fileHint": "Любая картинка, которую открывает браузер. Можно перетащить сюда или вставить Ctrl+V. Уменьшится до 128×64 прямо здесь, на сервер уйдёт пара килобайт.",
      "pic.cassette": "Кассета", "pic.floppy": "Дискета", "pic.computer": "Компьютер", "pic.tv": "Телевизор", "pic.phone": "Телефон",
      "pic.handheld": "Карманная консоль", "pic.joystick": "Джойстик", "pic.boombox": "Магнитола", "pic.camera": "Фотоаппарат",
      "pic.pager": "Пейджер", "pic.coffee": "Кофе", "pic.plane": "Самолётик", "pic.sunset": "Закат", "pic.city": "Ночной город", "pic.lake": "Горное озеро",
    },
    en: {
      desktop: "Desktop",
      "app.terminal": "Terminal", "app.projects": "Projects", "app.notepad": "readme.txt — Notepad",
      "menu.file": "File", "menu.edit": "Edit", "menu.view": "View", "menu.search": "Search", "menu.help": "Help",
      "win.min": "Minimize", "win.max": "Maximize", "win.close": "Close",
      "readme.pos": "Ln 1, Col 1", "explorer.count": "{n} object(s)",
      "kind.web": "web app", "kind.telegram": "Telegram bot", "kind.infra": "infrastructure", "kind.site": "website",
      "kind.macos": "macOS app", "kind.cli": "CLI tool", "kind.kubectl": "kubectl plugin", "kind.chrome": "Chrome extension", "kind.browser": "browser extension",
      "proj.open": "Open", "proj.openBot": "Open bot", "proj.active": "● running", "proj.wip": "◌ in progress",
      "term.input": "Command", "term.folder": "folder, {n} items — ls {id}", "term.folderLong": "[folder] ls {id}",
      "term.launching": "launching {x}…", "term.uptime": "{m} min {s} s",
      "help.title": "Available commands:", "help.footer": "Tab — autocomplete, ↑/↓ — history, Ctrl+L — clear",
      "cmd.help": "this help", "cmd.ls": "projects and GitHub links  (ls -l for details)",
      "cmd.open": "open a project or folder in a window:  open kbzhuoverkill", "cmd.cat": "show a file:  cat readme.txt",
      "cmd.whoami": "who's here", "cmd.github": "open the GitHub profile", "cmd.neofetch": "system info",
      "cmd.date": "current date", "cmd.echo": "print text", "cmd.history": "command history",
      "cmd.clear": "clear the screen", "cmd.lang": "interface language:  lang en | lang ru", "cmd.exit": "close the terminal",
      "cmd.msg": "message me:  msg zero <text>  (up to 200 characters)",
      "msg.usage": "usage: msg zero &lt;text&gt;   e.g. <span class=\"c-hi\">msg zero Hello, Sasha!</span>",
      "msg.usage2": "up to {max} characters, Cyrillic is sent as Latin letters, 30 messages an hour for everyone. Window, with pictures too: <span class=\"c-hi\">open mail</span>",
      "msg.to": "msg: no such recipient '{x}'. There is only zero", "msg.long": "msg: too long — {n}/{max} characters",
      "msg.left": "left this hour: {n}", "msg.saved": "not sent — saved in the Message window, you can retry there: open mail",
      "err.ls": "ls: cannot access '{x}': No such file or directory",
      "err.openUsage": "usage: open &lt;name&gt;", "err.openNotFound": "open: '{x}' not found. Try ls",
      "err.catUsage": "usage: cat &lt;file&gt;",
      "err.catDir": "cat: {x}: Is a directory. Try <span class=\"c-hi\">ls {x}</span>", "err.catNoFile": "cat: {x}: No such file",
      "err.notFound": "{x}: command not found. Type <span class=\"c-hi\">help</span>",
      "cd.folder": "this is a showcase, not a real file system — here's what's in {id}/:",
      "cd.project": "this is a showcase, not a real file system — here's what's inside:",
      "cd.home": "there's only ~ here, and it's cozy",
      sudo: "{user} is not in the sudoers file. This incident will be reported.",
      "lang.usage": "usage: lang en | lang ru  (current: {lang})", "lang.switching": "switching language…",
      "start.shutdown": "Shut down…",
      "tray.themeDark": "Theme: dark", "tray.themeLight": "Theme: light", "tray.theme": "Toggle theme",
      "tray.crt": "CRT effect", "tray.lang": "Language: English. Переключить на русский",
      "shutdown.wait": "Please wait while {os} is shutting down…",
      "shutdown.key": "press any key to power on again", "shutdown.touch": "tap the screen to power on again",
      "app.mail": "Message", "mail.to": "To:", "mail.text": "Message text", "mail.placeholder": "Hello, Sasha!",
      "mail.hint": "Cyrillic is sent as Latin letters. 30 messages an hour for everyone.",
      "mail.send": "Send", "mail.sentTitle": "Sent items", "mail.empty": "Nothing here yet.",
      "mail.retry": "Retry", "mail.delete": "Delete", "mail.failed": "not sent",
      "mail.dialTitle": "Connecting to karpov.cloud", "mail.dial1": "Dialing…", "mail.dial2": "Connected at 56,000 bps…",
      "mail.dial3": "Verifying user name and password…", "mail.dial4": "Sending message…",
      "mail.ok": "Delivered:", "mail.limit": "The hourly limit is used up. The next message goes through in {m} min.",
      "mail.noCarrier": "Could not reach the server.", "mail.error": "The server refused the message.",
      "mail.left": "Left this hour: {n}", "mail.limitInfo": "Limit: 30 messages an hour", "mail.count": "{n} message(s)",
      "mail.pic": "Picture", "mail.picTitle": "Choose a picture", "mail.capPlaceholder": "Caption for the picture, optional",
      "mail.picAttached": "Picture {w}×{h}. The text goes as its caption.", "mail.picRemove": "Remove",
      "mail.picSent": "picture {w}×{h}", "mail.dial4pic": "Sending picture…",
      "mail.badPic": "The server could not read the picture.", "mail.bigPic": "The server refused it: too large.",
      "mail.m.send": "Send", "mail.m.close": "Close", "mail.m.picture": "Attach picture…", "mail.m.unpic": "Remove picture",
      "mail.m.clear": "Clear message", "mail.m.clearSent": "Clear sent items",
      "mail.m.expand": "Expand all rows", "mail.m.collapse": "Collapse all rows", "mail.m.max": "Maximize window", "mail.m.restore": "Restore window",
      "mail.m.how": "How it works", "mail.m.about": "About",
      "mail.clearAsk": "Remove {n} item(s) from the history? This is only the list in your browser: the messages are already delivered.",
      "mail.help": "The message lands on Sasha's pocket 128×64 screen: Latin letters only, about 25 characters a line. Shorter is better, up to 100 characters.\nNo need to transliterate: Cyrillic is converted on the way.\nA picture comes from the gallery, from an emoji or from your own file. It is shrunk to 128×64 and turned black and white right in the browser; the preview shows it as it will look. The text goes as its caption.\n30 messages an hour for everyone together. Every message wakes the recipient up, so please no “does it work” tests.\n<b>Ctrl+Enter</b> sends. From the terminal: <b>msg zero &lt;text&gt;</b>.",
      "mail.about": "<b>Message 1.0</b> for karpovOS.\nModem at 56,000 bps, delivery to zero@karpov.cloud.\nSent items are kept only in this browser.",
      "pic.tab.gallery": "Gallery", "pic.tab.emoji": "Emoji", "pic.tab.file": "Your file",
      "pic.invert": "Invert", "pic.dither": "Dithering", "pic.cancel": "Cancel", "pic.screen": "as it looks on the screen",
      "pic.none": "Pick a picture", "pic.noneFile": "Choose a file", "pic.bad": "The browser could not open this file.",
      "pic.emojiLabel": "Emoji or a couple of letters:", "pic.choose": "Choose file…", "pic.pasted": "from the clipboard",
      "pic.fileHint": "Any picture your browser can open. You can also drop it here or paste with Ctrl+V. It is shrunk to 128×64 right here, the server gets a couple of kilobytes.",
      "pic.cassette": "Cassette", "pic.floppy": "Floppy disk", "pic.computer": "Computer", "pic.tv": "TV set", "pic.phone": "Phone",
      "pic.handheld": "Handheld console", "pic.joystick": "Joystick", "pic.boombox": "Boombox", "pic.camera": "Camera",
      "pic.pager": "Pager", "pic.coffee": "Coffee", "pic.plane": "Paper plane", "pic.sunset": "Sunset", "pic.city": "Night city", "pic.lake": "Mountain lake",
    },
  };
  const t = (key, vars = {}) =>
    String(I18N[LANG]?.[key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const kindLabel = (k) => I18N[LANG]?.[`kind.${k}`] ?? k; // kind — ключ (web, cli…) или свободный текст

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  }

  /* ================= pixel icons ================= */
  const PAL = {
    "#": "#141414", w: "#ffffff", g: "#c6c3bd", d: "#85827c", k: "#0c140f", G: "#45ff7d",
    y: "#f7cf3d", Y: "#c99a1e", r: "#e2483d", R: "#9c2a26", l: "#3fa34d", b: "#4d7ee8", B: "#24429c",
    s: "#d6d0c4", f: "#2e2a27",
  };
  const ICONS = {
    // овца: голова поднята / пасётся (смотрит вправо, влево — зеркалим в CSS)
    sheep_up: [
      "................", "................", "................", "....##.##.......",
      "...#ww#ww#..###.", "..#wwwwwwww#fff#", ".#wwwwwwwww#fwf#", ".#wwwwwwwww#fff#",
      ".#swwwwwwwww#f#.", ".#sswwwwwwws#...", "..#sssssssss#...", "...#f#....#f#...",
      "...#f#....#f#...", "...###....###...",
    ],
    sheep_graze: [
      "................", "................", "................", "....##.##.......",
      "...#ww#ww#......", "..#wwwwwwww#....", ".#wwwwwwwwww#...", ".#wwwwwwwwww###.",
      ".#swwwwwwwww#ff#", ".#sswwwwwwws#fw#", "..#sssssssss#ff#", "...#f#....#f#f#.",
      "...#f#....#f#...", "...###....###ll.",
    ],
    terminal: [
      "................", ".##############.", ".#gggggggggggg#.", ".#g##########g#.",
      ".#g#kkkkkkkk#g#.", ".#g#kGkkkkkk#g#.", ".#g#kkGkkkkk#g#.", ".#g#kGkkGGGk#g#.",
      ".#g#kkkkkkkk#g#.", ".#g##########g#.", ".#ggggggggggdg#.", ".##############.",
      ".....#dddd#.....", "...##########...", "...#gggggggg#...", "...##########...",
    ],
    apple: [
      "................", "........##......", ".......#ll#.....", "......#ll#......",
      "...####.####....", "..#rrrr#rrrr#...", ".#rrwrrrrrrrr#..", ".#rwrrrrrrrrr#..",
      ".#rrrrrrrrrrr#..", ".#rrrrrrrrrrr#..", ".#rrrrrrrrrrR#..", "..#rrrrrrrrR#...",
      "..#rrrrrrrRR#...", "...#rrrRRRR#....", "....###.###.....",
    ],
    bot: [
      "................", ".......##.......", "......#yy#......", ".......##.......",
      "...##########...", "..#bbbbbbbbbb#..", "..#bwwbbbbwwb#..", ".##bwkbbbbwkb##.",
      ".#b#bbbbbbbb#b#.", ".##bbbbbbbbbb##.", "..#bbkkkkkkbb#..", "..#bbbGGGGbbb#..",
      "..#BBBBBBBBBB#..", "...##########...", "....#B#..#B#....", "....###..###....",
    ],
    server: [
      "................", "...##########...", "...#gggggggg#...", "...#gGgddddg#...",
      "...#dddddddd#...", "...##########...", "...#gggggggg#...", "...#gGgddddg#...",
      "...#dddddddd#...", "...##########...", "...#gggggggg#...", "...#gygddddg#...",
      "...#dddddddd#...", "...##########...", ".......##.......", ".....######.....",
    ],
    folder: [
      "................", "................", "..#####.........", ".#yyyyy#######..",
      ".#yyyyyyyyyyyy#.", ".##############.", ".#yyyyyyyyyyyy#.", ".#yyyyyyyyyyyy#.",
      ".#yyyyyyyyyyyy#.", ".#yyyyyyyyyyyy#.", ".#yyyyyyyyyyyy#.", ".#YYYYYYYYYYYY#.",
      ".##############.",
    ],
    doc: [
      "................", "..#########.....", "..#wwwwwww##....", "..#wwwwwww#w#...",
      "..#w####ww####..", "..#wwwwwwwwww#..", "..#w#######ww#..", "..#wwwwwwwwww#..",
      "..#w######www#..", "..#wwwwwwwwww#..", "..#w########w#..", "..#wwwwwwwwww#..",
      "..#w#####wwww#..", "..#wwwwwwwwww#..", "..############..",
    ],
    link: [
      "................", ".############...", ".#wwwwwwwwww#...", ".#wbbbbbbbbw#...",
      ".#wwwwwwwwww#...", ".#wwwww#######..", ".#wwwww#bbbbb#..", ".#wwwww#b###b#..",
      ".#wwwww#bb#bb#..", ".#wwwww#b#b#b#..", ".#######b###b#..", "......#bbbbbbb#.",
      "......#########.",
    ],
    sun: [
      ".......YY.......", ".......yy.......", "..Y....yy....Y..", "...y..YYYY..y...",
      ".....YyyyyY.....", "....YyyyyyyY....", ".yy.YyyyyyyY.yy.", ".yy.YyyyyyyY.yy.",
      "....YyyyyyyY....", ".....YyyyyY.....", "...y..YYYY..y...", "..Y....yy....Y..",
      ".......yy.......", ".......YY.......",
    ],
    moon: [
      "................", "......YYYY......", "....YYyyyY......", "...YyyyyY.......",
      "..YyyyyY........", "..YyyyyY........", ".YyyyyyY........", ".YyyyyyY.....w..",
      ".YyyyyyyY..w.w..", ".YyyyyyyyYY..w..", "..YyyyyyyyyYYY..", "..YyyyyyyyyyyY..",
      "...YYyyyyyyYY...", ".....YYYYYY.....",
    ],
    shield: [
      "................", "......####......", "...###bbbb###...", "..#bbbbbbbbbb#..",
      "..#bbbbbbbbbb#..", "..#bbbbbbbbww#..", "..#bbbbbbbwwb#..", "..#bwbbbbwwbb#..",
      "..#bwwbbwwbbb#..", "...#bwwwwbbb#...", "...#bbwwbbbb#...", "....#bbbbbb#....",
      ".....#bbbb#.....", "......####......",
    ],
    news: [
      "................", "..############..", "..#wwwwwwwwww#..", "..#w########w#..",
      "..#wwwwwwwwww#..", "..#wrrrw####w#..", "..#wrrrwwwwww#..", "..#wrrrw####w#..",
      "..#wwwwwwwwww#..", "..#w########w#..", "..#wwwwwwwwww#..", "..#w######www#..",
      "..#wwwwwwwwww#..", "..############..",
    ],
    flame: [
      "......#.........", ".....#r#........", ".....#rr#.......", "....#rrr#..#....",
      "....#rrrr##r#...", "...#rrrrrrrrr#..", "..#rrryrrrrrr#..", "..#rryyyrrrrr#..",
      ".#rrryyyyrrrrr#.", ".#rryyyyyyrrrr#.", ".#rryywwyyyrrr#.", ".#rryywwwyyrrr#.",
      "..#rryyyyyyrr#..", "...##rrrrrr##...", ".....######.....",
    ],
    spark: [
      "................", ".....#..........", "....#y#.........", "....#y#.........",
      "...#yyy#........", "..#yyyyy#....#..", "##yyyyyyy##.#y#.", "..#yyyyy#....#..",
      "...#yyy#........", "....#y#....#....", "....#y#...#y#...", ".....#...#yyy#..",
      "..........#y#...", "...........#....",
    ],
    key: [
      "................", "................", "................", "................",
      "..####..........", ".#yyyy#.........", "#yy##yy#........", "#y#..#y########.",
      "#y#..#yyyyyyyyy#", "#yy##yy####y#y#.", ".#yyyy#....#.#..", "..####..........",
    ],
    bookmark: [
      "................", "....#########...", "....#rwrrrrR#...", "....#rwrrrrR#...",
      "....#rwrrrrR#...", "....#rwrrrrR#...", "....#rrrrrrR#...", "....#rrrrrrR#...",
      "....#rrrrrrR#...", "....#rrrrrrR#...", "....#rrrrrrR#...", "....#rrrrrrR#...",
      "....#rrr#rrR#...", "....#rr#.#rR#...", "....#r#...#R#...", "....##.....##...",
    ],
    puzzle: [
      "................", "................", ".....####.......", ".....#ll#.......",
      "..####ll####....", "..#llllllll#....", "..#llllllll##...", "..#lllllllllll#.",
      "..#lllllllllll#.", "..#llllllll##...", "..#llllllll#....", "..#llllllll#....",
      "..##########....",
    ],
    stop: [
      "................", ".....######.....", "....#rrrrrr#....", "...#rrrrrrrr#...",
      "..#rrrrrrrrrr#..", ".#rrrrrrrrrrrr#.", ".#rrrrrrrrrrrr#.", ".#rwwwwwwwwwwr#.",
      ".#rwwwwwwwwwwr#.", ".#rrrrrrrrrrrr#.", ".#rrrrrrrrrrrr#.", "..#rrrrrrrrrr#..",
      "...#rrrrrrrr#...", "....#rrrrrr#....", ".....######.....",
    ],
    cloud: [
      "................", "................", "................", "......####......",
      ".....#wwww#.....", "..####wwwww###..", ".#wwwwwwwwwwww#.", "#wwwwwwwwwwwwww#",
      "#wwwwwwwwwwwwww#", "#swwwwwwwwwwwws#", ".#ssssssssssss#.", "..############..",
    ],
    // пейджер: корпус, зелёный экран с «текстом», кнопки, красный огонёк
    pager: [
      "................", "................", "................", ".##############.",
      ".#dddddddddddd#.", ".#d#########dd#.", ".#d#GlGGlGl#rd#.", ".#d#lllllll#dd#.",
      ".#d#GGlGGGl#dd#.", ".#d#########dd#.", ".#dddddddddddd#.", ".#dggdggdggddd#.",
      ".#dddddddddddd#.", ".##############.",
    ],
    // картинка в рамке: небо, солнце, горы со снегом
    picture: [
      "................", ".##############.", ".#bbbbbbbbbbbb#.", ".#bbbbbbbbbyyb#.",
      ".#bbbbbbbbyyyy#.", ".#bbbbbbbbbyyb#.", ".#bbbbwbbbbbbb#.", ".#bbbwlwbbbbbb#.",
      ".#bbwlllwbbwbb#.", ".#bwlllllwwlwb#.", ".#wllllllllllw#.", ".#llllllllllll#.",
      ".#llllllllllll#.", ".##############.",
    ],
    power: [
      "................", "......####......", "....##rrrr##....", "...#rr#..#rr#...",
      "..#rr#.##.#rr#..", "..#r#..rr..#r#..", ".#rr#..rr..#rr#.", ".#rr...rr...rr#.",
      ".#rr...rr...rr#.", ".#rr...##...rr#.", "..#rr......rr#..", "..#rrr....rrr#..",
      "...##rrrrrr##...", ".....######.....",
    ],
  };
  const iconCache = {};
  function icon(name) {
    if (iconCache[name]) return iconCache[name];
    const rows = ICONS[name] || ICONS.doc;
    let rects = "";
    rows.forEach((row, y) => {
      row = row.padEnd(16, ".");
      for (let x = 0; x < 16; ) {
        const c = row[x];
        let n = 1;
        while (x + n < 16 && row[x + n] === c) n++;
        if (PAL[c]) rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${PAL[c]}"/>`;
        x += n;
      }
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
    return (iconCache[name] = "data:image/svg+xml," + encodeURIComponent(svg));
  }

  /* ================= apps ================= */
  // {var} → значение из конфига; [hi]…[/] → цветной span; голые URL → ссылки
  const VARS = {
    user: OS.user, host: OS.host, os: OS.name, version: OS.version, github: D.github,
    projects: D.projects.length, date: new Date().toLocaleString(LOCALE),
  };
  const fill = (s) => String(s ?? "").replace(/\{(\w+)\}/g, (m, k) => (k in VARS ? VARS[k] : m));
  const linkify = (html) => html.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${short(u)}</a>`);
  const rich = (s) => linkify(esc(fill(s))).replace(/\[(hi|ok|dim|err|dir)\]/g, '<span class="c-$1">').replace(/\[\/\]/g, "</span>");
  const README = fill(D.readme).replace(/\s+$/, "");

  const APPS = {
    terminal: { title: `${OS.user}@${OS.host}: ~`, icon: "terminal", w: 660, h: 430, build: buildTerminal },
    projects: { title: t("app.projects"), icon: "folder", w: 500, h: 320, build: () => buildExplorer(null), menu: ["menu.file", "menu.edit", "menu.view", "menu.help"].map((k) => t(k)) },
    readme: { title: t("app.notepad"), icon: "doc", w: 460, h: 400, build: buildReadme, menu: ["menu.file", "menu.edit", "menu.search", "menu.help"].map((k) => t(k)) },
    mail: { title: t("app.mail"), icon: "pager", w: 480, h: 500, build: buildMail, menu: ["menu.file", "menu.edit", "menu.view", "menu.help"].map((k) => t(k)) },
  };
  for (const p of D.projects) {
    APPS[p.id] = { title: p.title, icon: p.icon, w: 400, h: 360, build: (win) => buildProject(win, p), project: p };
  }
  for (const f of D.folders) {
    APPS[f.id] = { title: f.title, icon: f.icon, w: 500, h: 320, build: () => buildExplorer(f.id), menu: APPS.projects.menu };
  }
  // проекты без folder лежат в корне (~/projects), остальные — в своей папке
  const inFolder = (fid) => D.projects.filter((p) => (p.folder || null) === fid);

  /* ================= window manager ================= */
  const winLayer = $("#windows");
  const tasks = $("#tasks");
  const open = new Map(); // id -> { el, task }
  let z = 10;
  let cascade = 0;

  function openApp(id) {
    const app = APPS[id];
    if (!app) return false;
    const existing = open.get(id);
    if (existing) {
      existing.el.classList.remove("is-min");
      focusWin(id);
      return true;
    }

    const closeSvg = '<svg viewBox="0 0 10 10"><path d="M1 1h2v1h1v1h2V2h1V1h2v2H8v1H7v2h1v1h1v2H7V8H6V7H4v1H3v1H1V7h1V6h1V4H2V3H1z"/></svg>';
    const maxSvg = '<svg viewBox="0 0 10 10"><path d="M0 0h10v10H0zM1 2v7h8V2z"/></svg>';
    const minSvg = '<svg viewBox="0 0 10 10"><path d="M1 7h6v2H1z"/></svg>';

    const title = h("span", { class: "titlebar__title" }, app.title);
    const bar = h("header", { class: "titlebar" },
      h("img", { class: "titlebar__icon", src: icon(app.icon), alt: "" }),
      title,
      h("div", { class: "titlebar__btns" },
        h("button", { class: "btn tbtn", "aria-label": t("win.min"), html: minSvg, onclick: () => minimize(id) }),
        h("button", { class: "btn tbtn", "aria-label": t("win.max"), html: maxSvg, onclick: () => toggleMax(id) }),
        h("button", { class: "btn tbtn", "aria-label": t("win.close"), html: closeSvg, onclick: () => closeWin(id) }),
      ),
    );
    const body = h("div", { class: "window__body bevel-in" });
    const el = h("section", { class: "window bevel-out is-opening", role: "dialog", "aria-label": app.title, "data-id": id },
      bar,
      app.menu ? h("nav", { class: "menubar", "aria-hidden": "true" }, app.menu.map((m) => h("span", {}, m))) : null,
      body,
    );

    const vw = innerWidth, vh = innerHeight - parseInt(getComputedStyle(document.documentElement).getPropertyValue("--taskbar-h"));
    let w = Math.min(app.w, vw - 16), hgt = Math.min(app.h, vh - 16);
    let x, y;
    if (id === "terminal") {
      // справа от иконок (левая треть экрана) и повыше: справа внизу пасутся овцы
      const iconsRight = $("#icons").getBoundingClientRect().right;
      const avail = vw - iconsRight - 32;
      if (avail >= 440) w = Math.min(w, avail); // сужаемся, но не уже 440px
      x = Math.min(vw - w - 16, Math.max(iconsRight + 16, vw * 0.45 - w / 2));
      y = Math.max(16, vh * 0.32 - hgt / 2);
    }
    else { x = Math.min(140 + cascade * 28, vw - w - 8); y = Math.min(30 + cascade * 26, vh - hgt - 8); cascade = (cascade + 1) % 8; }
    Object.assign(el.style, { left: `${Math.max(0, x)}px`, top: `${Math.max(0, y)}px`, width: `${w}px`, height: `${hgt}px` });
    el.addEventListener("animationend", () => el.classList.remove("is-opening"), { once: true });

    const win = { id, el, body, setStatus: null, onFocus: null };
    const content = app.build(win);
    body.append(content.body || content);
    if (content.menu) el.querySelector(".menubar")?.replaceWith(buildMenubar(content.menu));
    if (content.status) el.append(content.status);
    win.onFocus = content.onFocus;

    el.addEventListener("pointerdown", () => focusWin(id), true);
    bar.addEventListener("dblclick", (e) => { if (!e.target.closest(".tbtn")) toggleMax(id); });
    makeDraggable(el, bar);

    const task = h("button", { class: "btn task", "aria-pressed": "false", title: app.title, onclick: () => onTask(id) },
      h("img", { src: icon(app.icon), alt: "" }), h("span", {}, app.title));
    tasks.append(task);
    winLayer.append(el);
    open.set(id, { el, task, win });
    focusWin(id);
    return true;
  }

  function focusWin(id) {
    for (const [oid, w] of open) {
      const on = oid === id;
      w.el.classList.toggle("is-active", on);
      w.task.setAttribute("aria-pressed", String(on && !w.el.classList.contains("is-min")));
    }
    const w = open.get(id);
    if (!w) return;
    if (w.el.style.zIndex != z) w.el.style.zIndex = ++z;
    w.win.onFocus?.();
  }
  function minimize(id) {
    const w = open.get(id);
    w.el.classList.add("is-min");
    w.el.classList.remove("is-active");
    w.task.setAttribute("aria-pressed", "false");
  }
  function toggleMax(id) { open.get(id).el.classList.toggle("is-max"); }
  function closeWin(id) {
    const w = open.get(id);
    if (!w) return;
    w.el.remove();
    w.task.remove();
    open.delete(id);
  }
  function onTask(id) {
    const w = open.get(id);
    const isTop = w.el.classList.contains("is-active") && !w.el.classList.contains("is-min");
    if (isTop) minimize(id);
    else { w.el.classList.remove("is-min"); focusWin(id); }
  }

  // Меню окна: [{ label, items: [{ label, key, run, disabled: () => bool } | "-"] }].
  // label пункта может быть функцией — пересчитывается при каждом открытии.
  function buildMenubar(menus) {
    const nav = h("nav", { class: "menubar is-live", role: "menubar" });
    let cur = -1;
    const tops = [], pops = [];
    const val = (x) => (typeof x === "function" ? x() : x);
    function close() {
      if (cur < 0) return;
      pops[cur].hidden = true; tops[cur].setAttribute("aria-expanded", "false"); cur = -1;
      document.removeEventListener("pointerdown", outside, true);
    }
    const outside = (e) => { if (!nav.contains(e.target)) close(); };
    function openMenu(i, focusFirst) {
      if (cur === i) return;
      if (cur >= 0) { pops[cur].hidden = true; tops[cur].setAttribute("aria-expanded", "false"); }
      else document.addEventListener("pointerdown", outside, true);
      cur = i;
      const pop = pops[i];
      pop.replaceChildren(...menus[i].items.map((it) => {
        if (it === "-") return h("hr", { class: "menu__sep" });
        return h("button", {
          class: "menu__item", role: "menuitem", disabled: !!it.disabled?.(),
          onclick: () => { close(); it.run(); },
        }, h("span", {}, val(it.label)), h("kbd", {}, it.key || ""));
      }));
      pop.hidden = false; tops[i].setAttribute("aria-expanded", "true");
      // не вылезать за правый край окна (на телефоне «Справка» близко к краю)
      pop.style.left = `${Math.max(0, Math.min(tops[i].offsetLeft, nav.clientWidth - pop.offsetWidth))}px`;
      if (focusFirst) pop.querySelector(".menu__item:not(:disabled)")?.focus();
    }
    nav.addEventListener("keydown", (e) => {
      if (cur < 0) return;
      const items = [...pops[cur].querySelectorAll(".menu__item:not(:disabled)")];
      const at = items.indexOf(document.activeElement);
      if (e.key === "Escape") { e.stopPropagation(); const b = tops[cur]; close(); b.focus(); }
      else if (e.key === "ArrowDown") items[(at + 1) % items.length]?.focus();
      else if (e.key === "ArrowUp") items[(at - 1 + items.length) % items.length]?.focus();
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const n = (cur + (e.key === "ArrowRight" ? 1 : menus.length - 1)) % menus.length;
        openMenu(n, true); tops[n].focus(); pops[n].querySelector(".menu__item:not(:disabled)")?.focus();
      } else return;
      e.preventDefault();
    });
    menus.forEach((m, i) => {
      const b = h("button", { class: "menubar__btn", role: "menuitem", "aria-haspopup": "menu", "aria-expanded": "false",
        onclick: () => (cur === i ? close() : openMenu(i, false)),
        onpointerenter: () => { if (cur >= 0) openMenu(i, false); },
        onkeydown: (e) => { if (e.key === "ArrowDown") { e.preventDefault(); openMenu(i, true); } },
      }, m.label);
      const pop = h("div", { class: "menu bevel-out", role: "menu", hidden: true });
      tops.push(b); pops.push(pop);
      nav.append(b);
    });
    nav.append(...pops);
    return nav;
  }

  function makeDraggable(el, handle) {
    let sx, sy, ox, oy, dragging = false;
    handle.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".tbtn") || mqMobile.matches || el.classList.contains("is-max")) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const desk = winLayer.parentElement.getBoundingClientRect();
      const nx = Math.min(Math.max(ox + e.clientX - sx, 60 - el.offsetWidth), desk.width - 60);
      const ny = Math.min(Math.max(oy + e.clientY - sy, 0), desk.height - 30);
      el.style.left = `${nx}px`; el.style.top = `${ny}px`;
    });
    const stop = () => { dragging = false; };
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  /* ================= icons (desktop + explorer) ================= */
  function iconButton({ label, img, onOpen, href }) {
    const tag = href ? "a" : "button";
    const el = h(tag, { class: "icon", href, target: href ? "_blank" : null, rel: href ? "noopener" : null },
      h("img", { class: "icon__img", src: icon(img), alt: "" }),
      h("span", { class: "icon__label" }, label));
    if (!href) {
      el.addEventListener("click", (e) => {
        document.querySelectorAll(".icon.is-selected").forEach((i) => i.classList.remove("is-selected"));
        el.classList.add("is-selected");
        if (mqCoarse.matches || e.detail === 0) onOpen(); // touch or keyboard: single activation
      });
      el.addEventListener("dblclick", onOpen);
    }
    return el;
  }

  function renderDesktop() {
    const list = $("#icons");
    const SYSTEM = { terminal: t("app.terminal"), projects: t("app.projects"), readme: "readme.txt", mail: t("app.mail") };
    const projectItem = (p) => ({ label: p.title, img: p.icon, onOpen: () => openApp(p.id) });
    const items = (D.desktop || ["terminal", "projects", "*", "readme"]).flatMap((key) => {
      if (key === "*") return inFolder(null).map(projectItem);
      if (SYSTEM[key]) return [{ label: SYSTEM[key], img: APPS[key].icon, onOpen: () => openApp(key) }];
      const f = D.folders.find((x) => x.id === key);
      if (f) return [{ label: f.title, img: f.icon, onOpen: () => openApp(f.id) }];
      const p = D.projects.find((x) => x.id === key);
      return p ? [projectItem(p)] : [];
    });
    for (const it of items) list.append(h("li", {}, iconButton(it)));
    $("#desktop").addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".icon")) document.querySelectorAll(".icon.is-selected").forEach((i) => i.classList.remove("is-selected"));
    });
  }

  /* ================= app builders ================= */
  function buildReadme() {
    const body = h("div", { class: "paper" });
    body.innerHTML = linkify(esc(README));
    return { body, status: h("div", { class: "statusbar" }, h("span", { class: "bevel-in" }, "UTF-8"), h("span", { class: "bevel-in" }, t("readme.pos"))) };
  }

  function buildExplorer(fid = null) {
    const root = fid === null;
    const items = [
      ...(root ? D.folders.map((f) => iconButton({ label: f.title, img: f.icon, onOpen: () => openApp(f.id) })) : []),
      ...inFolder(fid).map((p) => iconButton({ label: p.title, img: p.icon, onOpen: () => openApp(p.id) })),
      ...(root ? D.links.map((l) => iconButton({ label: l.title, img: l.icon || "link", href: l.url })) : []),
    ];
    const body = h("div", { class: "explorer" }, items);
    return { body, status: h("div", { class: "statusbar" }, h("span", { class: "bevel-in" }, t("explorer.count", { n: items.length })), h("span", { class: "bevel-in" }, root ? "~/projects" : `~/projects/${fid}`)) };
  }

  function buildProject(win, p) {
    const linkBtn = (label, href, primary) => h("a", {
      class: `btn${primary ? " btn--primary" : ""}`, href: href || null, target: "_blank", rel: "noopener",
      "aria-disabled": href ? null : "true",
    }, label);
    const body = h("div", { class: "app" },
      h("div", { class: "app__head" },
        h("img", { class: "icon__img", src: icon(p.icon), alt: "" }),
        h("div", {}, h("h2", {}, p.title), h("div", { class: "app__kind" }, kindLabel(p.kind)))),
      h("p", { class: "app__desc bevel-in" }, p.description),
      h("ul", { class: "app__chips" }, p.stack.map((s) => h("li", { class: "bevel-out" }, s))),
      h("div", { class: "app__actions" },
        p.repo || !p.links.length ? linkBtn("GitHub", p.repo) : null,
        p.links.map((l) => linkBtn(l.title, l.url)),
        linkBtn(p.url_label || t(p.kind === "telegram" ? "proj.openBot" : "proj.open"), p.url, true)),
    );
    const st = t(p.status === "active" ? "proj.active" : "proj.wip");
    return { body, status: h("div", { class: "statusbar" }, h("span", { class: "bevel-in" }, st), h("span", { class: "bevel-in", title: p.url || null }, p.url ? short(p.url).split("/")[0] : "—")) };
  }

  /* ================= message (публичный метод noti5s) ================= */
  // Сообщение уходит на публичный метод noti5s. Отправленные (и неотправленные) живут в localStorage.
  const MAIL_URL = "https://noti5s.karpov.cloud/v1/public";
  const MAIL_IMG_URL = "https://noti5s.karpov.cloud/v1/public/image";
  const MAIL_MAX = 200;
  const HTTP = { 0: "NO CARRIER", 201: "Created", 400: "Bad Request", 413: "Payload Too Large", 415: "Unsupported Media Type", 429: "Too Many Requests", 500: "Internal Server Error", 502: "Bad Gateway", 503: "Service Unavailable" };
  const httpLine = (code) => (code ? `${code} ${HTTP[code] || ""}`.trim() : HTTP[0]);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- картинки: 128×64, 1 бит ---------- */
  // Сервер делает то же самое (вписать, растянуть контраст, Atkinson), а готовую 1-битную картинку
  // не меняет. Поэтому браузер всё делает сам: превью точь-в-точь как на Flipper, а запрос — пара КБ PNG.
  const PIC_W = 128, PIC_H = 64;
  const PICS = ["cassette", "floppy", "computer", "tv", "phone", "handheld", "joystick", "boombox",
    "camera", "pager", "coffee", "plane", "sunset", "city", "lake"]; // файлы в static/pics, рисует tools/pics.py
  const EMOJI = ["😎", "🙂", "😂", "🥳", "😺", "🐶", "🦊", "🐸", "👾", "🤖", "👻", "💀",
    "❤️", "⭐", "🌙", "☀️", "☕", "🍕", "🎉", "🎮", "💾", "📼", "🚀", "👍"];
  const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';

  const canvas2d = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return [c, c.getContext("2d", { willReadFrequently: true })];
  };
  function loadImage(src) {
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    return new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => { if (url !== src) URL.revokeObjectURL(url); ok(img); };
      img.onerror = () => { if (url !== src) URL.revokeObjectURL(url); fail(new Error("decode")); };
      img.src = url;
    });
  }
  // вписать в 128×64 с сохранением пропорций; прозрачное — белым
  function fitPixels(img) {
    const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
    if (!sw || !sh) throw new Error("empty");
    let s = Math.min(PIC_W / sw, PIC_H / sh);
    if (s >= 1) s = Math.floor(s); // мелкий пиксель-арт увеличиваем в целое число раз и без размытия
    const w = Math.max(1, Math.round(sw * s)), hh = Math.max(1, Math.round(sh * s));
    let cur = img, cw = sw, ch = sh;
    while (cw > w * 2 && ch > hh * 2) { // большое фото — уменьшаем вдвое за шаг, иначе «лесенка»
      const [c, x] = canvas2d(Math.ceil(cw / 2), Math.ceil(ch / 2));
      x.imageSmoothingQuality = "high";
      x.drawImage(cur, 0, 0, c.width, c.height);
      cur = c; cw = c.width; ch = c.height;
    }
    const [, x] = canvas2d(w, hh);
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, hh);
    x.imageSmoothingEnabled = s < 1;
    x.imageSmoothingQuality = "high";
    x.drawImage(cur, 0, 0, w, hh);
    return x.getImageData(0, 0, w, hh);
  }
  // эмодзи (или пара букв) во весь экран
  function emojiPixels(str) {
    const [, x] = canvas2d(PIC_W, PIC_H);
    x.fillStyle = "#fff"; x.fillRect(0, 0, PIC_W, PIC_H);
    x.fillStyle = "#000"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    let size = 64, m;
    for (; size > 10; size -= 2) {
      x.font = `${size}px ${EMOJI_FONT}`;
      m = x.measureText(str);
      const hgt = (m.actualBoundingBoxAscent || size * .8) + (m.actualBoundingBoxDescent || size * .2);
      if (m.width <= PIC_W - 4 && hgt <= PIC_H - 2) break;
    }
    const asc = m.actualBoundingBoxAscent || size * .8, desc = m.actualBoundingBoxDescent || size * .2;
    const left = m.actualBoundingBoxLeft ?? m.width / 2, right = m.actualBoundingBoxRight ?? m.width / 2;
    x.fillText(str, PIC_W / 2 + (left - right) / 2, PIC_H / 2 + (asc - desc) / 2);
    return x.getImageData(0, 0, PIC_W, PIC_H);
  }
  // серый → растяжка контраста (2–98 %) → 1 бит; как в noti5s/code/picture.py
  function toBits({ data, width: w, height: hh }, { invert = false, dither = true } = {}) {
    const n = w * hh, g = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = (299 * data[i * 4] + 587 * data[i * 4 + 1] + 114 * data[i * 4 + 2]) / 1000;
      g[i] = invert ? 255 - v : v;
    }
    const sorted = Float32Array.from(g).sort();
    const lo = sorted[Math.floor(n * 2 / 100)], hi = sorted[Math.floor(n * 98 / 100)];
    if (hi - lo >= 1) for (let i = 0; i < n; i++) g[i] = Math.min(255, Math.max(0, (g[i] - lo) * 255 / (hi - lo)));
    const black = new Uint8Array(n);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, old = g[i], nv = old < 128 ? 0 : 255;
      black[i] = nv === 0 ? 1 : 0;
      if (!dither) continue;
      const err = (old - nv) / 8; // Atkinson: 6/8 ошибки дальше, остальное теряется — картинка контрастнее
      for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < w && yy < hh) g[yy * w + xx] += err;
      }
    }
    return { w, h: hh, black };
  }
  function bitsToPNG({ w, h: hh, black }) {
    const [c, x] = canvas2d(w, hh);
    const im = x.createImageData(w, hh);
    for (let i = 0; i < w * hh; i++) {
      const v = black[i] ? 0 : 255;
      im.data.set([v, v, v, 255], i * 4);
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL("image/png");
  }
  function dataURLBlob(url) {
    const [head, b64] = url.split(",");
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: head.slice(5).split(";")[0] });
  }
  // картинка на «экране Flipper»: оранжевый фон, чёрные точки (белое растворяется через multiply)
  const flipScreen = (pic, cls = "") => h("span", { class: `flip ${cls}`.trim() },
    h("img", { src: pic.url, alt: "", style: `width:${(pic.w / PIC_W) * 100}%` }));

  // Общий список отправленных для окна и для команды msg в терминале.
  // Сообщение — { text, img? }; img — { url: data:image/png…, w, h }.
  const asMsg = (m) => (typeof m === "string" ? { text: m } : m);
  const mail = {
    sent: store.get("mail.sent", []),
    left: null,        // сколько ещё можно в этом часе, из последнего ответа
    onChange: null,    // окно «Сообщение» перерисовывается, если открыто
    save() { store.set("mail.sent", this.sent.slice(0, 50)); this.onChange?.(); },
    async post(m) {
      const { text, img } = asMsg(m);
      let req = { method: "POST", body: text }; // text/plain — без preflight
      if (img) { // multipart/form-data — тоже простой запрос
        const fd = new FormData();
        fd.append("image", dataURLBlob(img.url), "picture.png");
        if (text) fd.append("caption", text);
        req = { method: "POST", body: fd };
      }
      try {
        const r = await fetch(img ? MAIL_IMG_URL : MAIL_URL, req);
        const raw = await r.text();
        let data = null;
        try { data = JSON.parse(raw); } catch { /* 400/413/415 — просто текст */ }
        return { code: r.status, data, raw };
      } catch { return { code: 0 }; }
    },
    // новое сообщение — наверх списка, повтор обновляет старую запись
    record(res, m, retry) {
      const { text, img } = asMsg(m);
      const e = retry || { id: Date.now(), text, img };
      e.ts = Date.now(); e.code = res.code;
      e.sent = res.code === 201 ? res.data?.text ?? text : null;
      e.noteId = res.data?.id ?? null;
      if (res.data && "left" in res.data) this.left = res.data.left;
      if (res.code === 429) this.left = 0;
      if (!retry) this.sent.unshift(e);
      this.save();
      return e;
    },
    remove(e) { this.sent = this.sent.filter((x) => x !== e); this.save(); },
    // текст результата для человека (окно и терминал)
    explain(res, m) {
      const { text, img } = asMsg(m);
      const what = [img ? t("mail.picSent", { w: img.w, h: img.h }) : null, res.data?.text ?? text].filter(Boolean).join(" · ");
      return res.code === 201 ? `${t("mail.ok")} ${what}`
        : res.code === 429 ? t("mail.limit", { m: Math.max(1, Math.ceil((res.data?.retry_after || 60) / 60)) })
        : res.code === 0 ? t("mail.noCarrier")
        : res.code === 415 ? t("mail.badPic")
        : res.code === 413 ? t("mail.bigPic")
        : `${t("mail.error")}${res.raw && !res.data ? ` (${res.raw.trim().slice(0, 80)})` : ""}`;
    },
  };

  /* ---------- окошко выбора картинки ---------- */
  function buildPicker(onPick, onClose) {
    const tabs = ["gallery", "emoji", "file"];
    const srcs = { gallery: null, emoji: null, file: null }; // у каждой вкладки свой выбор: () => Promise<ImageData>
    let tab = "gallery", result = null, token = 0;
    const once = (fn) => { let p; return () => (p ||= fn()); };

    const emptyScreen = () => h("span", { class: "flip flip--big" });
    const prevScreen = h("div", { class: "picker__screen" }, emptyScreen());
    const prevInfo = h("small", { class: "picker__info" });
    const invert = h("input", { type: "checkbox" });
    const dither = h("input", { type: "checkbox", checked: true });
    const okBtn = h("button", { class: "btn btn--primary", disabled: true, onclick: () => { onPick(result); close(); } }, "OK");
    const close = () => { over.hidden = true; onClose?.(); };

    async function refresh() {
      const my = ++token, src = srcs[tab];
      result = null; okBtn.disabled = true;
      if (!src) { prevScreen.replaceChildren(emptyScreen()); prevInfo.textContent = t(tab === "file" ? "pic.noneFile" : "pic.none"); return; }
      try {
        const px = await src();
        if (my !== token) return;
        const bits = toBits(px, { invert: invert.checked, dither: dither.checked });
        result = { url: bitsToPNG(bits), w: bits.w, h: bits.h };
        prevScreen.replaceChildren(flipScreen(result, "flip--big"));
      } catch {
        if (my !== token) return;
        prevScreen.replaceChildren(emptyScreen()); prevInfo.textContent = t("pic.bad"); return;
      }
      prevInfo.textContent = `${result.w}×${result.h} · ${t("pic.screen")}`;
      okBtn.disabled = false;
    }
    invert.addEventListener("change", refresh);
    dither.addEventListener("change", refresh);

    // галерея
    let picked = null;
    const gallery = h("div", { class: "picker__grid bevel-in", role: "listbox", "aria-label": t("pic.tabGallery") },
      PICS.map((name) => h("button", {
        class: "picker__pic", role: "option", "aria-selected": "false", title: t(`pic.${name}`), "aria-label": t(`pic.${name}`),
        onclick: (e) => {
          picked?.setAttribute("aria-selected", "false");
          picked = e.currentTarget; picked.setAttribute("aria-selected", "true");
          srcs.gallery = once(() => loadImage(`pics/${name}.png`).then(fitPixels));
          refresh();
        },
        ondblclick: () => { if (result) okBtn.click(); },
      }, h("img", { src: `pics/${name}.png`, alt: "", width: PIC_W, height: PIC_H, loading: "lazy" }))));

    // эмодзи
    const emo = h("input", { class: "picker__emoji bevel-in", type: "text", maxlength: 16, placeholder: "😎", autocomplete: "off", "aria-label": t("pic.emojiLabel") });
    const useEmoji = () => { const v = emo.value.trim(); srcs.emoji = v ? once(async () => emojiPixels(v)) : null; refresh(); };
    emo.addEventListener("input", useEmoji);
    const emojiPanel = h("div", { class: "picker__emo" },
      h("label", { class: "picker__row" }, h("span", {}, t("pic.emojiLabel")), emo),
      h("div", { class: "picker__quick" }, EMOJI.map((e) => h("button", { class: "btn", onclick: () => { emo.value = e; useEmoji(); } }, e))));

    // свой файл: кнопка, перетаскивание, вставка из буфера
    const file = h("input", { type: "file", accept: "image/*", hidden: true });
    const fname = h("span", { class: "picker__fname" }, "");
    const useFile = (f) => {
      if (!f) return;
      fname.textContent = f.name || t("pic.pasted");
      srcs.file = once(() => loadImage(f).then(fitPixels));
      if (tab !== "file") show("file"); else refresh();
    };
    file.addEventListener("change", () => { useFile(file.files[0]); file.value = ""; });
    const filePanel = h("div", { class: "picker__drop" },
      h("div", { class: "picker__row" }, h("button", { class: "btn", onclick: () => file.click() }, t("pic.choose")), fname),
      h("small", {}, t("pic.fileHint")), file);

    const panels = { gallery, emoji: emojiPanel, file: filePanel };
    const tabBtns = Object.fromEntries(tabs.map((k) => [k, h("button", {
      class: "picker__tab", role: "tab", "aria-selected": "false", onclick: () => show(k),
    }, t(`pic.tab.${k}`))]));
    function show(k) {
      tab = k;
      for (const x of tabs) { tabBtns[x].setAttribute("aria-selected", String(x === k)); panels[x].hidden = x !== k; }
      if (k === "emoji" && !mqCoarse.matches) emo.focus({ preventScroll: true });
      refresh();
    }

    const dlg = h("div", { class: "dial picker bevel-out", role: "dialog", "aria-label": t("mail.picTitle") },
      h("div", { class: "titlebar" }, h("img", { class: "titlebar__icon", src: icon("picture"), alt: "" }), h("span", { class: "titlebar__title" }, t("mail.picTitle"))),
      h("div", { class: "picker__body" },
        h("div", { class: "picker__tabs", role: "tablist" }, tabs.map((k) => tabBtns[k])),
        h("div", { class: "picker__panel bevel-out" }, gallery, emojiPanel, filePanel),
        h("div", { class: "picker__out" },
          prevScreen,
          h("div", { class: "picker__opts" },
            h("label", {}, invert, ` ${t("pic.invert")}`),
            h("label", {}, dither, ` ${t("pic.dither")}`),
            prevInfo)),
        h("div", { class: "dial__btns picker__btns" }, okBtn, h("button", { class: "btn", onclick: close }, t("pic.cancel")))));
    const over = h("div", { class: "mail__dial mail__over", hidden: true }, dlg);
    over.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
    over.addEventListener("dragover", (e) => { e.preventDefault(); over.classList.add("is-drop"); });
    over.addEventListener("dragleave", (e) => { if (e.target === over) over.classList.remove("is-drop"); });
    over.addEventListener("drop", (e) => { e.preventDefault(); over.classList.remove("is-drop"); useFile([...e.dataTransfer.files].find((f) => f.type.startsWith("image/"))); });
    over.addEventListener("paste", (e) => {
      const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
      if (f) { e.preventDefault(); useFile(f); }
    });
    show("gallery");

    return {
      el: over,
      open() {
        over.hidden = false;
        show(tab);
        if (tab === "gallery") (picked || gallery.querySelector("button"))?.focus({ preventScroll: true });
      },
    };
  }

  function buildMail(win) {
    const text = h("textarea", { class: "mail__text bevel-in", maxlength: MAIL_MAX, rows: 4, placeholder: t("mail.placeholder"), "aria-label": t("mail.text") });
    const count = h("span", { class: "mail__count" });
    const sendBtn = h("button", { class: "btn btn--primary", onclick: () => send() }, t("mail.send"));
    const picBtn = h("button", { class: "btn mail__picbtn", title: t("mail.picTitle"), onclick: () => picker.open() },
      h("img", { src: icon("picture"), alt: "" }), t("mail.pic"));
    const list = h("ul", { class: "mail__list" });
    const leftLbl = h("span", { class: "bevel-in" }, t("mail.limitInfo"));
    const countLbl = h("span", { class: "bevel-in" });
    // на телефоне фокус поднимает клавиатуру — после закрытия окошек она не нужна
    const backToText = () => { if (!mqCoarse.matches) text.focus({ preventScroll: true }); };
    const updateCount = () => { count.textContent = `${text.value.length}/${MAIL_MAX}`; };
    text.addEventListener("input", updateCount);
    text.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });

    // вложенная картинка: одна на сообщение, текст уходит подписью
    let att = null;
    const attBox = h("div", { class: "mail__att bevel-in", hidden: true });
    function attach(pic) {
      att = pic;
      attBox.hidden = !pic;
      text.placeholder = t(pic ? "mail.capPlaceholder" : "mail.placeholder");
      if (!pic) return attBox.replaceChildren();
      attBox.replaceChildren(
        h("button", { class: "mail__attpic", title: t("mail.picTitle"), onclick: () => picker.open() }, flipScreen(pic, "flip--sm")),
        h("small", {}, t("mail.picAttached", { w: pic.w, h: pic.h })),
        h("button", { class: "btn", onclick: () => { attach(null); backToText(); } }, t("mail.picRemove")));
    }
    const picker = buildPicker((pic) => { attach(pic); backToText(); }, () => picBtn.focus({ preventScroll: true }));
    win.el.append(picker.el);

    const body = h("div", { class: "mail" },
      h("div", { class: "mail__to" }, h("b", {}, t("mail.to")), h("span", { class: "bevel-in" }, "zero@karpov.cloud")),
      attBox,
      text,
      h("div", { class: "mail__row" }, h("small", {}, t("mail.hint")), count, h("span", { class: "mail__btns" }, picBtn, sendBtn)),
      h("div", { class: "mail__head" }, h("img", { src: icon("pager"), alt: "" }), t("mail.sentTitle")),
      list,
    );

    // окошко дозвона: модем «набирает номер», пока идёт запрос
    const dStatus = h("p", { class: "dial__status" });
    const dBar = h("i");
    const dCode = h("p", { class: "dial__code" });
    const dMsg = h("p", { class: "dial__msg" });
    const dOk = h("button", { class: "btn", onclick: () => { dial.hidden = true; backToText(); } }, "OK");
    const dResult = h("div", { class: "dial__result" }, dCode, dMsg, h("div", { class: "dial__btns" }, dOk));
    const dDots = h("span", { class: "dial__dots" }, [1, 2, 3, 4, 5].map(() => h("i", {}, "■")));
    const dial = h("div", { class: "mail__dial", hidden: true },
      h("div", { class: "dial bevel-out", role: "alertdialog", "aria-label": t("mail.dialTitle") },
        h("div", { class: "titlebar" }, h("img", { class: "titlebar__icon", src: icon("terminal"), alt: "" }), h("span", { class: "titlebar__title" }, t("mail.dialTitle"))),
        h("div", { class: "dial__body" },
          h("div", { class: "dial__pics" }, h("img", { src: icon("terminal"), alt: "" }), dDots, h("img", { src: icon("cloud"), alt: "" })),
          dStatus, h("div", { class: "dial__bar bevel-in" }, dBar), dResult)));
    win.el.append(dial);

    async function dialUp(m) {
      dial.hidden = false; dial.classList.remove("is-done", "is-ok", "is-fail");
      dResult.hidden = true; dStatus.hidden = false;
      dBar.style.width = "0%";
      const req = mail.post(m);
      const steps = ["mail.dial1", "mail.dial2", "mail.dial3", m.img ? "mail.dial4pic" : "mail.dial4"];
      for (let i = 0; i < steps.length; i++) {
        dStatus.textContent = t(steps[i]);
        dBar.style.width = `${(i + 1) * 22}%`;
        await wait(reducedMotion ? 120 : 650);
      }
      const res = await req;
      dBar.style.width = "100%";
      const ok = res.code === 201;
      dial.classList.add("is-done", ok ? "is-ok" : "is-fail");
      dStatus.hidden = true; dResult.hidden = false;
      dCode.textContent = httpLine(res.code);
      dMsg.textContent = mail.explain(res, m);
      dOk.focus();
      return res;
    }

    let busy = false;
    async function send(retry) {
      if (busy) return;
      const m = retry ? { text: retry.text, img: retry.img } : { text: text.value.trim(), img: att };
      if (!m.text && !m.img) { text.focus(); return; }
      busy = true; sendBtn.disabled = true;
      const res = await dialUp(m);
      mail.record(res, m, retry);
      if (!retry) { text.value = ""; updateCount(); attach(null); }
      busy = false; sendBtn.disabled = false;
    }

    // история — как список на экране Flipper: одна низкая строка, по клику раскрывается
    const expanded = new Set();
    const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
    function row(e) {
      const ok = e.code === 201;
      const open = expanded.has(e.id);
      const when = sameDay(e.ts, Date.now())
        ? new Date(e.ts).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })
        : new Date(e.ts).toLocaleDateString(LOCALE, { day: "2-digit", month: "2-digit" });
      const full = new Date(e.ts).toLocaleString(LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      const words = (ok ? e.sent : e.text) || "";
      const status = ok ? `#${e.noteId}` : e.code ? String(e.code) : "NC";
      const toggle = () => { if (expanded.has(e.id)) expanded.delete(e.id); else expanded.add(e.id); render(); };
      return h("li", { class: `mail__item${ok ? "" : " is-failed"}${open ? " is-open" : ""}` },
        h("button", { class: "mail__line", "aria-expanded": String(open), title: `${full} · ${httpLine(e.code)}`, onclick: toggle },
          h("span", { class: "mail__when" }, when),
          h("span", { class: "mail__body" }, e.img ? h("b", {}, "[pic]") : null, e.img && words ? " " : null, words),
          h("span", { class: "mail__code" }, ok ? status : `! ${status}`)),
        h("span", { class: "mail__acts" },
          ok ? null : h("button", { class: "mail__act", title: t("mail.retry"), "aria-label": t("mail.retry"), onclick: () => send(e) }, "↻"),
          h("button", { class: "mail__act", title: t("mail.delete"), "aria-label": t("mail.delete"), onclick: () => { expanded.delete(e.id); mail.remove(e); } }, "×")),
        open ? h("div", { class: "mail__more" },
          e.img ? flipScreen(e.img, "flip--big") : null,
          words ? h("p", {}, words) : null,
          h("small", {}, `${full} · ${ok ? `${httpLine(201)} · #${e.noteId}` : `${httpLine(e.code)} · ${t("mail.failed")}`}`)) : null);
    }
    function render() {
      list.replaceChildren(...(mail.sent.length ? mail.sent.map(row) : [h("li", { class: "mail__empty" }, t("mail.empty"))]));
      countLbl.textContent = t("mail.count", { n: mail.sent.length });
      leftLbl.textContent = mail.left == null ? t("mail.limitInfo") : t("mail.left", { n: mail.left });
    }
    mail.onChange = render; // msg в терминале тоже попадает в этот список
    updateCount(); render();

    // окошко с текстом и кнопками (справка, «о программе», подтверждение)
    const boxTitle = h("span", { class: "titlebar__title" });
    const boxBody = h("div", { class: "msgbox__text" });
    const boxBtns = h("div", { class: "dial__btns picker__btns" });
    const box = h("div", { class: "mail__dial mail__over", hidden: true },
      h("div", { class: "dial msgbox bevel-out", role: "dialog" },
        h("div", { class: "titlebar" }, h("img", { class: "titlebar__icon", src: icon("pager"), alt: "" }), boxTitle),
        h("div", { class: "picker__body" }, boxBody, boxBtns)));
    box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); box.hidden = true; backToText(); } });
    win.el.append(box);
    function msgBox(title, paras, buttons = [{ label: "OK" }]) {
      boxTitle.textContent = title;
      boxBody.replaceChildren(...paras.map((p) => h("p", { html: p })));
      boxBtns.replaceChildren(...buttons.map((b, i) => h("button", {
        class: `btn${i === 0 ? " btn--primary" : ""}`, onclick: () => { box.hidden = true; b.run?.(); if (!b.run) backToText(); },
      }, b.label)));
      box.hidden = false;
      boxBtns.firstChild.focus();
    }
    const overlays = () => !dial.hidden || !picker.el.hidden || !box.hidden;
    const draft = () => text.value.trim() || att;

    const menu = [
      { label: t("menu.file"), items: [
        { label: t("mail.m.send"), key: "Ctrl+Enter", run: () => send(), disabled: () => busy || !draft() },
        "-",
        { label: t("mail.m.close"), run: () => closeWin(win.id) },
      ] },
      { label: t("menu.edit"), items: [
        { label: t("mail.m.picture"), run: () => picker.open() },
        { label: t("mail.m.unpic"), run: () => attach(null), disabled: () => !att },
        "-",
        { label: t("mail.m.clear"), run: () => { text.value = ""; updateCount(); attach(null); text.focus(); }, disabled: () => !draft() },
        { label: t("mail.m.clearSent"), disabled: () => !mail.sent.length, run: () => msgBox(t("mail.m.clearSent"),
          [t("mail.clearAsk", { n: mail.sent.length })],
          [{ label: t("mail.delete"), run: () => { expanded.clear(); mail.sent = []; mail.save(); backToText(); } }, { label: t("pic.cancel") }]) },
      ] },
      { label: t("menu.view"), items: [
        { label: () => t(expanded.size ? "mail.m.collapse" : "mail.m.expand"), disabled: () => !mail.sent.length,
          run: () => { if (expanded.size) expanded.clear(); else mail.sent.forEach((e) => expanded.add(e.id)); render(); } },
        { label: () => t(win.el.classList.contains("is-max") ? "mail.m.restore" : "mail.m.max"), run: () => toggleMax(win.id) },
      ] },
      { label: t("menu.help"), items: [
        { label: t("mail.m.how"), run: () => msgBox(t("mail.m.how"), t("mail.help").split("\n")) },
        { label: t("mail.m.about"), run: () => msgBox(t("mail.m.about"), t("mail.about").split("\n")) },
      ] },
    ];

    return { body, menu, status: h("div", { class: "statusbar" }, countLbl, leftLbl), onFocus: () => { if (!mqCoarse.matches && !overlays()) text.focus({ preventScroll: true }); } };
  }

  /* ================= terminal ================= */
  let termBooted = false;
  function buildTerminal() {
    const out = h("div", { class: "term__out", role: "log", "aria-live": "polite" });
    const promptHTML = `<span class="c-ok">${esc(OS.user)}@${esc(OS.host)}</span><b>:</b><span class="c-dir">~</span><b>$</b> `;
    const input = h("input", {
      class: "term__input", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false",
      "aria-label": t("term.input"), enterkeyhint: "send",
    });
    const row = h("div", { class: "term__row" }, h("span", { class: "term__prompt", html: promptHTML }), input);
    const body = h("div", { class: "term" }, out, row);

    const history = store.get("term.history", []);
    let hIdx = history.length;

    const print = (html = "", cls) => {
      out.append(h("div", { class: `term__line${cls ? " " + cls : ""}`, html }));
      body.scrollTop = body.scrollHeight;
    };
    const focus = () => { if (!mqCoarse.matches) input.focus({ preventScroll: true }); };

    body.addEventListener("click", () => {
      if (getSelection().toString()) return;
      input.focus({ preventScroll: true });
    });

    const names = () => [...D.folders.map((f) => f.id + "/"), ...D.projects.map((p) => p.id), "readme.txt"];
    // принимает "id", "id/", "folder/id" и "~/…"
    const norm = (q) => q.replace(/^~\/?/, "").replace(/^projects\/?/, "").replace(/\/+$/, "");
    const findProject = (q) => { const n = norm(q).split("/").pop(); return D.projects.find((p) => p.id === n || p.title === n); };
    const findFolder = (q) => D.folders.find((f) => f.id === norm(q) || f.title === norm(q));
    // длинные ссылки (магазины расширений и т.п.) сокращаем до хоста
    const label = (href) => { const s = short(href); return s.length > 48 ? s.split("/")[0] + "/…" : s; };
    const a = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text ?? label(href))}</a>`;
    const linkOf = (p) => (p.repo ? a(p.repo) : p.url ? a(p.url) : `<span class="c-dim">${esc(p.description || "(private)")}</span>`);

    const lsList = (fid) => {
      const list = inFolder(fid);
      const subs = fid === null ? D.folders : [];
      const extra = fid === null ? ["readme.txt"] : [];
      const pad = Math.min(20, Math.max(...list.map((p) => p.id.length + 1), ...subs.map((f) => f.id.length + 1), ...extra.map((x) => x.length)) + 3); // длинные имена просто сдвигают ссылку
      const row = (name, cls, rest) => print(`<span class="ls-name ${cls}" style="--pad:${pad}ch">${esc(name)}</span><span>${rest}</span>`, "ls-row");
      for (const f of subs) row(f.id + "/", "c-dir", `<span class="c-dim">${t("term.folder", { n: inFolder(f.id).length, id: esc(f.id) })}</span>`);
      for (const p of list) row(p.id + "/", "c-dir", linkOf(p));
      if (extra.length) row("readme.txt", "", '<span class="c-dim">cat readme.txt</span>');
    };

    const describe = (p) => {
      print(`<span class="c-dir">${esc(p.id)}/</span>  <span class="c-dim">[${esc(kindLabel(p.kind))}]</span>`);
      print(`  ${esc(p.description)}`);
      print(`  <span class="c-dim">stack:</span> ${esc(p.stack.join(", "))}`);
      print(`  <span class="c-dim">site: </span> ${p.url ? a(p.url) : '<span class="c-dim">—</span>'}`);
      print(`  <span class="c-dim">repo: </span> ${p.repo ? a(p.repo) : '<span class="c-dim">(private)</span>'}`);
      for (const l of p.links) print(`  <span class="c-dim">${esc(l.title)}:</span> ${a(l.url)}`);
    };

    const COMMANDS = {
      help: { d: t("cmd.help"), run() {
        print(t("help.title"));
        for (const [name, c] of Object.entries(COMMANDS)) if (!c.hidden) print(`  <span class="c-hi">${name.padEnd(10)}</span>${esc(c.d)}`);
        print(`<span class="c-dim">${t("help.footer")}</span>`);
      } },
      ls: { d: t("cmd.ls"), run(args) {
        const long = args.some((x) => /^-\w*l/.test(x));
        const target = args.find((x) => !x.startsWith("-"));
        let fid = null;
        if (target && !["~", "~/", ".", "./"].includes(target)) {
          const f = findFolder(target);
          if (f) fid = f.id;
          else {
            const p = findProject(target);
            if (p) return describe(p);
            if (target === "readme.txt") return print("readme.txt");
            return print(t("err.ls", { x: esc(target) }), "c-err");
          }
        }
        if (long) {
          for (const p of inFolder(fid)) { describe(p); print(""); }
          if (fid === null) for (const f of D.folders) print(`<span class="c-dir">${esc(f.id)}/</span>  <span class="c-dim">${t("term.folderLong", { id: esc(f.id) })}</span>`);
          return;
        }
        lsList(fid);
      } },
      open: { d: t("cmd.open"), run(args) {
        const q = args[0];
        if (!q) return print(t("err.openUsage"), "c-err");
        const p = findProject(q), f = findFolder(q);
        const id = f ? f.id : p ? p.id : q === "readme.txt" ? "readme" : APPS[q] ? q : null;
        if (!id) return print(t("err.openNotFound", { x: esc(q) }), "c-err");
        print(`<span class="c-dim">${t("term.launching", { x: esc(q) })}</span>`);
        openApp(id);
      } },
      cat: { d: t("cmd.cat"), run(args) {
        const q = args[0];
        if (!q) return print(t("err.catUsage"), "c-err");
        if (q === "readme.txt") return print(esc(README));
        if (findProject(q) || findFolder(q)) return print(t("err.catDir", { x: esc(q) }), "c-err");
        print(t("err.catNoFile", { x: esc(q) }), "c-err");
      } },
      whoami: { d: t("cmd.whoami"), run() { D.terminal.whoami.forEach((l) => print(rich(l))); } },
      github: { d: t("cmd.github"), run() { print(a(D.github)); window.open(D.github, "_blank", "noopener"); } },
      neofetch: { d: t("cmd.neofetch"), run() {
        const up = Math.floor((Date.now() - bootedAt) / 1000);
        const art = ["      .--.      ", "   .-(    ).    ", "  (___.__)__)   ", "                ", "  karpov.cloud  "];
        const info = [
          `<span class="c-ok">${esc(OS.user)}@${esc(OS.host)}</span>`,
          `<span class="c-hi">OS:</span> ${esc(OS.name)} ${esc(OS.version)}`,
          `<span class="c-hi">Kernel:</span> k3s`,
          `<span class="c-hi">Uptime:</span> ${t("term.uptime", { m: Math.floor(up / 60), s: up % 60 })}`,
          `<span class="c-hi">Projects:</span> ${D.projects.length}`,
          `<span class="c-hi">Shell:</span> ksh (karpov shell)`,
          `<span class="c-hi">Resolution:</span> ${innerWidth}x${innerHeight}`,
        ];
        for (let i = 0; i < Math.max(art.length, info.length); i++) print(`<span class="art">${esc(art[i] || " ".repeat(16))}</span>  ${info[i] || ""}`);
      } },
      date: { d: t("cmd.date"), run() { print(esc(new Date().toLocaleString(LOCALE, { dateStyle: "full", timeStyle: "medium" }))); } },
      echo: { d: t("cmd.echo"), run(args) { print(esc(args.join(" "))); } },
      history: { d: t("cmd.history"), run() { history.forEach((c, i) => print(`${String(i + 1).padStart(4)}  ${esc(c)}`)); } },
      clear: { d: t("cmd.clear"), run() { out.replaceChildren(); } },
      lang: { d: t("cmd.lang"), run(args) {
        const next = (args[0] || "").toLowerCase();
        if (!LANGS.includes(next) || next === LANG) return print(t("lang.usage", { lang: LANG }), next && next !== LANG ? "c-err" : undefined);
        print(`<span class="c-dim">${t("lang.switching")}</span>`);
        setTimeout(() => setLang(next), 300);
      } },
      msg: { d: t("cmd.msg"), async run(args) {
        const [to, ...words] = args;
        const msg = words.join(" ");
        const usage = () => { print(t("msg.usage")); print(`<span class="c-dim">${t("msg.usage2", { max: MAIL_MAX })}</span>`); };
        if (!to) return usage();
        if (!["zero", "zero@karpov.cloud"].includes(to.toLowerCase())) return print(t("msg.to", { x: esc(to) }), "c-err");
        if (!msg) return usage();
        if (msg.length > MAIL_MAX) return print(t("msg.long", { n: msg.length, max: MAIL_MAX }), "c-err");
        row.hidden = true;
        const req = mail.post(msg);
        // модем по-старому: сброс, набор, соединение
        for (const l of ["ATZ", "OK", "ATDT zero@karpov.cloud", "CONNECT 56000"]) {
          print(`<span class="c-dim">${esc(l)}</span>`);
          await wait(reducedMotion ? 0 : 380);
        }
        const res = await req;
        mail.record(res, msg);
        const ok = res.code === 201;
        print(`<span class="${ok ? "c-ok" : "c-err"}">${esc(httpLine(res.code))}</span>${ok && res.data?.id ? `  <span class="c-dim">#${res.data.id}</span>` : ""}  ${esc(mail.explain(res, msg))}`);
        if (ok && res.data && "left" in res.data) print(`<span class="c-dim">${t("msg.left", { n: res.data.left })}</span>`);
        if (!ok) print(`<span class="c-dim">${t("msg.saved")}</span>`);
        row.hidden = false; focus();
      } },
      exit: { d: t("cmd.exit"), run() { setTimeout(() => closeWin("terminal"), 150); } },
      pwd: { hidden: true, run() { print(`/home/${esc(OS.user)}`); } },
      cd: { hidden: true, run(args) {
        const f = args[0] && findFolder(args[0]);
        if (f) { print(`<span class="c-dim">${t("cd.folder", { id: esc(f.id) })}</span>`); return lsList(f.id); }
        const p = args[0] && findProject(args[0]);
        if (p) { print(`<span class="c-dim">${t("cd.project")}</span>`); describe(p); }
        else print(`<span class="c-dim">${t("cd.home")}</span>`);
      } },
      sudo: { hidden: true, run() { print(t("sudo", { user: esc(OS.user) }), "c-err"); } },
      ll: { hidden: true, run() { COMMANDS.ls.run(["-l"]); } },
    };

    const exec = (line) => {
      print(`${promptHTML}${esc(line)}`);
      const trimmed = line.trim();
      if (!trimmed) return;
      if (history[history.length - 1] !== trimmed) { history.push(trimmed); if (history.length > 100) history.shift(); store.set("term.history", history); }
      hIdx = history.length;
      const [cmd, ...args] = trimmed.split(/\s+/);
      const c = COMMANDS[cmd.toLowerCase()];
      if (c) c.run(args);
      else print(t("err.notFound", { x: esc(cmd) }), "c-err");
    };

    const complete = () => {
      const v = input.value;
      const parts = v.split(/\s+/);
      const last = parts[parts.length - 1];
      const pool = parts.length === 1 ? Object.keys(COMMANDS).filter((k) => !COMMANDS[k].hidden)
        : parts.length === 2 && parts[0] === "msg" ? ["zero"] : names();
      const hits = pool.filter((x) => x.startsWith(last));
      if (hits.length === 1) { parts[parts.length - 1] = hits[0] + (parts.length === 1 ? " " : ""); input.value = parts.join(" "); }
      else if (hits.length > 1) { print(`${promptHTML}${esc(v)}`); print(hits.map(esc).join("   ")); }
    };

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { exec(input.value); input.value = ""; }
      else if (e.key === "Tab") { e.preventDefault(); complete(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (hIdx > 0) input.value = history[--hIdx]; }
      else if (e.key === "ArrowDown") { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] ?? ""; }
      else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.replaceChildren(); }
      else if (e.key === "c" && e.ctrlKey && !getSelection().toString()) { print(`${promptHTML}${esc(input.value)}^C`); input.value = ""; }
      body.scrollTop = body.scrollHeight;
    });

    // boot
    const motd = () => D.terminal.motd.forEach((l) => print(rich(l)));
    if (termBooted) { motd(); }
    else {
      termBooted = true;
      row.hidden = true;
      const lines = D.terminal.boot.map(rich);
      const fast = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let i = 0;
      const step = () => {
        if (i < lines.length) { print(lines[i++]); setTimeout(step, fast ? 0 : 110); }
        else { motd(); row.hidden = false; focus(); }
      };
      step();
    }

    return { body, onFocus: focus };
  }

  /* ================= start menu, clock, crt, shutdown ================= */
  function setupChrome() {
    const btn = $("#start-btn"), menu = $("#start-menu"), items = $("#start-items");
    const toggle = (show = menu.hidden) => { menu.hidden = !show; btn.setAttribute("aria-expanded", String(show)); };
    const item = (label, img, onclick) => h("li", {}, h("button", { role: "menuitem", onclick: () => { toggle(false); onclick(); } }, h("img", { src: icon(img), alt: "" }), label));
    items.append(...[
      item(t("app.terminal"), "terminal", () => openApp("terminal")),
      D.desktop.includes("projects") ? item(t("app.projects"), "folder", () => openApp("projects")) : null,
      D.folders.map((f) => item(f.title, f.icon, () => openApp(f.id))),
      item(t("app.mail"), "pager", () => openApp("mail")),
      item("readme.txt", "doc", () => openApp("readme")),
      h("li", {}, h("hr")),
      D.links.length ? h("li", {}, h("hr")) : null,
      D.links.map((l) => h("li", {}, h("a", { role: "menuitem", href: l.url, target: "_blank", rel: "noopener", onclick: () => toggle(false) }, h("img", { src: icon(l.icon || "link"), alt: "" }), l.title))),
      h("li", {}, h("hr")),
      item(t("start.shutdown"), "power", shutdown),
    ].flat().filter(Boolean));
    btn.addEventListener("click", () => toggle());
    document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) toggle(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { toggle(false); btn.focus(); } });

    const clock = $("#clock");
    const tick = () => { const d = new Date(); clock.textContent = d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }); clock.dateTime = d.toISOString(); };
    tick(); setInterval(tick, 10000);

    const themeBtn = $("#theme-toggle");
    const setTheme = (mode) => {
      document.documentElement.dataset.theme = mode;
      themeBtn.querySelector("img").src = icon(mode === "dark" ? "moon" : "sun");
      themeBtn.title = t(mode === "dark" ? "tray.themeDark" : "tray.themeLight");
      themeBtn.setAttribute("aria-pressed", String(mode === "dark"));
    };
    themeBtn.setAttribute("aria-label", t("tray.theme"));
    setTheme(document.documentElement.dataset.theme || OS.theme_default || "dark");
    themeBtn.addEventListener("click", () => {
      const mode = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      setTheme(mode); store.set("theme", mode);
    });

    // язык: кнопка показывает текущий, по клику — следующий (перезагрузка страницы)
    const langBtn = $("#lang-toggle");
    langBtn.textContent = LANG.toUpperCase();
    langBtn.title = t("tray.lang");
    langBtn.addEventListener("click", () => setLang(LANGS[(LANGS.indexOf(LANG) + 1) % LANGS.length]));

    const crtBtn = $("#crt-toggle");
    crtBtn.title = t("tray.crt");
    const setCrt = (on) => { document.body.classList.toggle("crt-on", on); crtBtn.setAttribute("aria-pressed", String(on)); store.set("crt", on); };
    setCrt(store.get("crt", OS.crt_default !== false));
    crtBtn.addEventListener("click", () => setCrt(!document.body.classList.contains("crt-on")));
  }

  function shutdown() {
    const scr = $("#shutdown");
    const [wait, safe, hint] = [".shutdown__wait", ".shutdown__safe", ".shutdown__hint"].map((s) => $(s, scr));
    [...open.keys()].forEach(closeWin);
    wait.hidden = false; safe.hidden = true; hint.hidden = true;
    wait.textContent = t("shutdown.wait", { os: OS.name });
    safe.textContent = OS.shutdown_text;
    hint.firstChild.textContent = t(mqCoarse.matches ? "shutdown.touch" : "shutdown.key");
    scr.hidden = false;
    // как раньше: сначала «подождите…», потом можно выключать
    const timer = setTimeout(() => { wait.hidden = true; safe.hidden = false; hint.hidden = false; }, 1600);
    const wake = () => {
      clearTimeout(timer);
      scr.hidden = true;
      removeEventListener("keydown", wake); scr.removeEventListener("click", wake);
      termBooted = false;
      openApp("terminal");
    };
    setTimeout(() => { addEventListener("keydown", wake); scr.addEventListener("click", wake); }, 1700);
  }

  /* ================= sheep ================= */
  // Пасутся в правой нижней четверти рабочего стола. Наведение/тап — пузырь со «статусом».
  const SPIN = ["·", "✢", "✳", "✶", "✻", "✽", "✻", "✶", "✳", "✢"];
  function renderSheep() {
    const cfg = D.sheep || {};
    const count = cfg.count ?? 3;
    const words = cfg.words && cfg.words.length ? cfg.words : ["Thinking", "Pondering", "Ruminating"];
    if (!count) return;

    const desk = $("#desktop");
    const layer = h("div", { class: "pasture", "aria-hidden": "true" });
    desk.insertBefore(layer, $("#windows"));
    // пузыри — отдельным слоем поверх окон, чтобы не прятались, если овца зашла под окно
    const talk = h("div", { class: "bubbles", "aria-hidden": "true" });
    desk.append(talk);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SIZE = () => (mqMobile.matches ? 52 : 64);
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = (arr, not) => { let w; do { w = arr[Math.floor(Math.random() * arr.length)]; } while (arr.length > 1 && w === not); return w; };

    const zone = () => {
      const r = desk.getBoundingClientRect(), s = SIZE();
      return { x0: r.width * 0.55, x1: r.width - s - 12, y0: r.height * 0.66, y1: r.height - s - 8 };
    };

    const flock = Array.from({ length: count }, (_, i) => {
      const z = zone();
      const img = h("img", { class: "sheep__img", src: icon("sheep_graze"), alt: "", draggable: "false" });
      const text = h("span", { class: "bubble__text" });
      const bubble = h("div", { class: "bubble bevel-out", hidden: true }, text);
      const el = h("div", { class: "sheep" }, img);
      layer.append(el);
      talk.append(bubble);
      const sh = {
        el, img, bubble, text,
        x: rand(z.x0, z.x1), y: z.y0 + (z.y1 - z.y0) * ((i + 0.5) / count) + rand(-10, 10),
        tx: 0, ty: 0, face: Math.random() < 0.5 ? 1 : -1,
        state: "graze", until: performance.now() + rand(500, 4000), chew: 0,
        hover: false, word: null, wordTimer: 0, spinTimer: 0, spin: 0,
      };
      const show = () => {
        sh.hover = true;
        sh.word = pick(words, sh.word);
        sh.spin = 0;
        render(sh);
        bubble.hidden = false;
        place(sh);
        clearInterval(sh.spinTimer); clearInterval(sh.wordTimer);
        sh.spinTimer = setInterval(() => { sh.spin = (sh.spin + 1) % SPIN.length; render(sh); }, 120);
        sh.wordTimer = setInterval(() => { sh.word = pick(words, sh.word); render(sh); }, 2600);
        sh.state = "idle"; sh.img.src = icon("sheep_up");
      };
      const hide = () => {
        sh.hover = false;
        bubble.hidden = true;
        clearInterval(sh.spinTimer); clearInterval(sh.wordTimer);
        sh.until = performance.now() + rand(600, 1500);
      };
      el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(); });
      el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
      el.addEventListener("click", () => (sh.hover && !bubble.hidden && mqCoarse.matches ? hide() : show()));
      document.addEventListener("pointerdown", (e) => { if (sh.hover && !el.contains(e.target)) hide(); });
      return sh;
    });

    function render(sh) {
      sh.text.textContent = `${SPIN[sh.spin]} ${sh.word}…`;
    }

    function place(sh) {
      sh.el.style.transform = `translate(${Math.round(sh.x)}px, ${Math.round(sh.y)}px)`;
      sh.el.style.zIndex = String(Math.round(sh.y)); // кто ниже — тот ближе
      sh.img.classList.toggle("is-left", sh.face < 0);
      if (!sh.bubble.hidden) {
        const s = SIZE(), right = sh.x > desk.clientWidth - 150;
        sh.bubble.classList.toggle("is-right", right);
        sh.bubble.style.transform = right
          ? `translate(${Math.round(sh.x + s)}px, ${Math.round(sh.y - 10)}px) translate(-100%, -100%)`
          : `translate(${Math.round(sh.x + s / 2)}px, ${Math.round(sh.y - 10)}px) translate(-50%, -100%)`;
      }
    }

    function decide(sh, now) {
      const r = Math.random();
      if (reduced || r < 0.5) { sh.state = "graze"; sh.until = now + rand(2500, 7000); sh.img.src = icon("sheep_graze"); }
      else if (r < 0.75) { sh.state = "idle"; sh.until = now + rand(1000, 2500); sh.img.src = icon("sheep_up"); }
      else {
        const z = zone();
        sh.tx = Math.min(z.x1, Math.max(z.x0, sh.x + rand(-140, 140)));
        sh.ty = Math.min(z.y1, Math.max(z.y0, sh.y + rand(-50, 50)));
        sh.face = sh.tx >= sh.x ? 1 : -1;
        sh.state = "walk"; sh.until = Infinity; sh.img.src = icon("sheep_up");
      }
      sh.img.classList.toggle("is-walking", sh.state === "walk");
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const z = zone();
      for (const sh of flock) {
        // окно поменяло размер — загоняем овцу обратно на пастбище
        sh.x = Math.min(z.x1, Math.max(z.x0, sh.x));
        sh.y = Math.min(z.y1, Math.max(z.y0, sh.y));
        if (!sh.hover) {
          if (sh.state === "walk") {
            const dx = sh.tx - sh.x, dy = sh.ty - sh.y, dist = Math.hypot(dx, dy), step = 22 * dt;
            if (dist <= step) { sh.x = sh.tx; sh.y = sh.ty; decide(sh, now); }
            else { sh.x += (dx / dist) * step; sh.y += (dy / dist) * step; }
          } else if (now > sh.until) decide(sh, now);
          else if (sh.state === "graze" && now > sh.chew) {
            // жуёт: изредка поднимает голову на мгновение
            sh.chew = now + rand(900, 2200);
            sh.img.src = icon("sheep_up");
            setTimeout(() => { if (sh.state === "graze" && !sh.hover) sh.img.src = icon("sheep_graze"); }, 350);
          }
        }
        place(sh);
      }
      requestAnimationFrame(tick);
    }
    flock.forEach((sh) => place(sh));
    requestAnimationFrame(tick);
  }

  // статичные тексты страницы — на выбранном языке
  $("#desktop").setAttribute("aria-label", t("desktop"));
  $("#start-btn").textContent = OS.start_label;

  renderDesktop();
  renderSheep();
  setupChrome();
  openApp("terminal");
})();
