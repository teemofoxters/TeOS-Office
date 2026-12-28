# TeOS Office — Project 366 (Tecrosoft Office 366)

Офисный пакет экосистемы **TeOS** в гибридном дизайне **Office 2013 + Apple Office (Pages / Keynote / Numbers)** с поддержкой **18 тем** (3 темы Project 366 + 15 тем эпох **TeOS**, включая пасхалку `TeOS Legacy → linOS Office 1.0`).

Пакет состоит из **4 отдельных приложений** (macOS / Windows / Linux) со своими иконками, процессами, идентификаторами и живой синхронизацией темы, языка и недавних файлов.

## Состав пакета

- **Tecrosoft Office 366 (Launcher)** (`src/launcher`, `com.tecrosoft.office366.launcher`) — единый хаб запуска, быстрые шаблоны и общий список недавних файлов. Открывает остальные 3 программы как отдельные приложения.
- **Terd** (`src/terd`, `com.tecrosoft.office366.terd`) — текстовый процессор (Word 2013 + Apple Pages). Форматы: `.terd`, **`.docx`** (импорт/экспорт OOXML), `.pdf`, `.html`, `.md`, `.txt`.
- **TeroPoint** (`src/teropoint`, `com.tecrosoft.office366.teropoint`) — редактор презентаций (PowerPoint 2013 + Apple Keynote) с фиксированным логическим холстом `1280×720` / `960×720`, drag/resize, редактированием по двойному клику, переходами, заметками докладчика и **автоматическим переходом в полноэкранный режим при показе слайдов** (`Play` / `F5`, выход по `Esc` или кнопке выхода). Форматы: `.terp`, **`.pptx`** (экспорт OOXML), `.pdf`.
- **Texcel** (`src/texcel`, `com.tecrosoft.office366.texcel`) — табличный процессор (Excel 2013 + Apple Numbers) с живым движком формул (`SUM`, `AVERAGE`, `MIN`, `MAX`, `MEDIAN`, `PRODUCT`, `COUNT`, `IF`, `ROUND`, `SQRT`, …), листами, навигацией с клавиатуры, сортировкой, фильтром и SVG-диаграммами. Форматы: `.texc`, **`.xlsx`** (импорт/экспорт OOXML), `.csv`, `.pdf`.

## Особенности

- **18 тем оформления:** 3 темы Project 366 + 15 тем эпох TeOS (синхронизируются между всеми запущенными приложениями в реальном времени).
- **Живая кросс-приложная синхронизация:** тема, язык и недавние файлы хранятся в общем `office366-state.json`, а передача файлов/шаблонов из лаунчера в отдельную программу идёт через handoff-файл и нативный запуск соседнего приложения.
- **Полноценные OOXML-кодеки:** экспорт/импорт `.docx`, `.xlsx`, экспорт `.pptx`, `.csv`, `.pdf`, `.html`, `.md`, `.txt`.

## Скачать (Releases)

Все сборки доступны в разделе [Releases](https://github.com/teemofoxters/TeOS-Office/releases):

| Платформа | Файл | Что внутри |
| --- | --- | --- |
| **macOS Apple Silicon (`arm64`)** | `Tecrosoft-Office-366-Suite-1.0.0-arm64.dmg` | 4 отдельных `.app` |
| **macOS Intel (`x64`)** | `Tecrosoft-Office-366-Suite-1.0.0-x64.dmg` | 4 отдельных `.app` |
| **Windows (`x64`)** | `Tecrosoft-Office-366-Suite-1.0.0-win-x64.zip` | 4 отдельных `.exe` + `.cmd`-ярлыки |
| **Linux (`x64`)** | `Tecrosoft-Office-366-Suite-1.0.0-linux-x64.tar.gz` | 4 отдельных бинарника + `install-desktop.sh` |
| **Linux (`arm64` / планшеты TeOS)** | `Tecrosoft-Office-366-Suite-1.0.0-linux-arm64.tar.gz` | 4 отдельных бинарника + `install-desktop.sh` |
| **Linux (`x64` Universal)** | `TeOS-Office-1.0.0-x86_64.AppImage` | Портативный единый AppImage (запускает отдельные процессы `--app=...`) |

### Установка

- **macOS:** откройте `.dmg` и перетащите **все 4 приложения** (`Tecrosoft Office 366`, `Terd`, `TeroPoint`, `Texcel`) в папку `/Applications`.
- **Windows:** распакуйте архив (оставив все 4 папки рядом) и запустите `Start Tecrosoft Office 366.cmd` или любой нужный `.cmd`.
- **Linux (`tar.gz`):** распакуйте архив и выполните `./install-desktop.sh` для добавления 4 ярлыков с иконками в меню приложений.
- **Linux (`AppImage`):** дайте права на запуск (`chmod +x TeOS-Office-1.0.0-x86_64.AppImage`) и запустите файл.

## Запуск, тесты и сборка

```bash
npm install
npm run test:suite         # автотесты кодеков DOCX/PPTX/XLSX/CSV и формул
npm start                  # запуск в режиме разработки
npm run build:suite-all    # сборка под все ОС (macOS ARM64/x64, Windows x64, Linux x64/ARM64/AppImage)
npm run build:suite-mac    # только macOS ARM64
npm run build:suite-win    # только Windows x64
npm run build:suite-linux  # только Linux (x64, ARM64, AppImage)
```

## Сообщество и новости

- Telegram-канал разработки: [t.me/linosdevelopment](https://t.me/linosdevelopment)

## Благодарности

- **Teemo Foxters** ([@TeemoFoxters](https://t.me/TeemoFoxters)) — создатель и автор экосистемы TeOS
- **Codex & Antigravity** (`GPT6 Sol` & `Gemini 4 Neon`) — разработка, дизайн и архитектура
- **Qwertyks_Tech** — за идеи
- **Виола Фрамитова** — за существование ✨
