# Мастерская Сатоши — рабочий справочник

**Редакция 1.0.51 · 2026-12-04**  
**Назначение:** единая живая документация разработки, эксплуатации и выпуска модулей Foundry VTT.  
**Каноническая копия:** репозиторий [Satoshi-Live](https://github.com/hauquynhgiao980-prog/Satoshi-Live), файл `docs/WORKSHOP.md`, ветка `main`.  
**Зеркало на VDS:** `Data/satoshi-docs/WORKSHOP.md`.

Это регламент Мастерской и журнал проверенного состояния, а не обещание, что все описанные возможности уже установлены. Статусы «подготовлено», «установлено», «проверено в игре» и «выпущено» различаются. При противоречии между этой записью и живой системой сначала провести диагностику. Решения владельца имеют приоритет над прежними черновиками.

## 1. Цель и принципы

Мастерская создаёт самостоятельные живые игровые локации и приключения: одна карта, несколько состояний, реальные игровые токены, независимые эффекты, звуки, события и единый удобный пульт ведущего. Код движка повторно используется во всех наших картах; визуалы и сюжетные данные принадлежат конкретному модулю. Готовый модуль устанавливается через Foundry Setup и импортируется из компендиума без ручного поиска медиа.

- Проектировать под переиспользование, а не под одноразовый сценарий.
- Сохранять оригиналы, геометрию, идентификаторы документов и пользовательские настройки.
- Для рутины действовать самостоятельно в пределах поручения, группировать связанные правки и проверять результат. Не обходить обязательные подтверждения и не занижать риск операций ради их отключения.
- Не менять чужие модули, Claude Live, «Непреклонный» и другие игровые карты без отдельного поручения. Не вмешиваться в их мосты управления.
- Не перезапускать Foundry без явного запроса владельца; обновление клиентского JS обычно требует Ctrl+F5, изменение списка установленных модулей — перечитывания пакетов из Setup. Перезапуск MCP при установке серверного расширения — отдельная операция, не перезапуск Foundry.
- Документировать ограничения, частичное выполнение, выбранные технические допущения и реальные результаты тестов.

## 2. Системы, репозитории и карта архитектуры

Целевая среда, проверенная в декабре 2026: Foundry VTT 13.351, dnd5e 5.3.3, PIXI 7. Перед изменениями проверять реальные версии, совместимость API и статус службы. Не считать поддержку будущей версии Foundry доказанной.

| Компонент | Назначение | Источник |
| --- | --- | --- |
| Foundry VTT | Миры, сцены, документы, компендиумы, рендер | Установленный VDS |
| Foundry VDS MCP | Файловые операции, диагностика, расширения издателя | Отдельная серверная служба foundry-mcp |
| Satoshi Live 0.1.1 | Диагностика открытого GM-клиента и подтверждаемые действия | [Satoshi-Live](https://github.com/hauquynhgiao980-prog/Satoshi-Live) |
| Satoshi FX 0.3.1 (на диске; клиент 0.3.0) | Map FX и Director F7; отдельный Token FX интегрируется опционально | [Satoshi-Modules/modules/satoshi-fx](https://github.com/hauquynhgiao980-prog/Satoshi-Modules/tree/main/modules/satoshi-fx) |
| Satoshi Token FX 0.3.0 (Studio 1.5, на диске; клиент 0.1.1) | Необязательные живые токены, OWNER/GM, вкладка F7 при FX 0.3.1+ | Data/modules/satoshi-token-fx/ |
| Satoshi Clearing 0.4.0 (на диске; клиент 0.3.1) | «Поляна трёх троп», Adventure, медиа, три вкладки и «Лицо в огне» | Satoshi-Modules |
| Satoshi Publisher 0.1.1 | Приём вложений, сборка ZIP, публикация версий, receipt черновиков | Satoshi-Modules/tools/mcp-publisher (базовый исходник 0.1.0); VDS Data/satoshi-publisher-draft-fix-0.1.1/ |
| Satoshi Media 0.1.0 | Транскодирование и чтение бинарных медиа | Установлено на VDS; оба новых инструмента доступны и проверены из ChatGPT |

Потоки работы:

1. ChatGPT → Foundry VDS MCP → чтение/запись разрешённых файлов на VDS.
2. ChatGPT → Satoshi Live через собственные файлы запроса/ответа → открытый браузер активного ведущего → штатный Foundry API. Это не SSH и не серверный Python.
3. ChatGPT → GitHub MCP → история исходников, коммиты, ветки и манифесты.
4. Локальная генерация/обработка медиа → проверенный архив → Publisher upload_file → VDS staging → установка и тестирование.
5. Publisher build_module → проверенный ZIP → GitHub release → проверка загрузки → продвижение стабильного манифеста.

Satoshi-Live — отдельный репозиторий моста и общей документации. Satoshi-Modules — исходники переиспользуемого движка, отдельных карт, издателя и средств сборки. Оба репозитория публичные: не помещать туда ключи, пароли, закрытые игровые данные, личные материалы или сторонние ресурсы без проверки лицензии и разрешения на публикацию.

## 3. Соглашения о файлах

Все пути ниже относительно Foundry User Data; в MCP обычно начинаются с Data/. Не путать файловое пространство VDS, локальный контейнер ChatGPT и GitHub.

| Путь | Назначение |
| --- | --- |
| Data/satoshi-docs/ | Документация мастерской и регламент её обновления |
| Data/modules/satoshi-live/ | Установленный клиентский модуль наблюдения |
| Data/satoshi-live/status.json | Последний снимок активного GM |
| Data/satoshi-live/request.json | Единственный текущий запрос |
| Data/satoshi-live/actions/ | Проверяемые JS-действия |
| Data/satoshi-live/responses/ | Ответы по уникальному ID |
| Data/modules/satoshi-fx/ | Общий движок и пульт |
| Data/modules/satoshi-clearing/ | Установленная карта |
| Data/modules/satoshi-clearing/assets/media/ | Медиа поляны |
| Data/satoshi-assets/ | Рабочие материалы мастерской |
| Data/satoshi-publisher/inbox/ | Принятые архивы |
| Data/satoshi-publisher/workspaces/<module-id>/ | Подготовленная сборка модуля |
| Data/satoshi-publisher/artifacts/ | Готовые ZIP издателя |
| Data/satoshi-publisher/media-output/<job>/ | Будущие проверенные результаты перекодирования |
| Data/satoshi-publisher-bootstrap/ | Исходники и установщик Publisher |
| Data/satoshi-media-bootstrap/ | Исходники и установщик Media 0.1.0 |
| Data/satoshi-hotfix-backup-20261202/ | Резервные копии текущих исправлений, пример схемы именования |

Новая карта имеет собственный ID, папку, manifest, pack-source, скомпилированные packs, scripts, assets, presets, README, CHANGELOG и паспорт источников. Не хранить секреты в Data (статические файлы могут быть доступны клиентам). Не использовать резервные папки как активные модули. Для каждого существенного изменения сохранять оригинал или предыдущую версию в отдельной датированной папке. Не редактировать LevelDB действующего мира напрямую.

## 4. Инструменты MCP на VDS

### 4.1. Базовые инструменты (21 + 2 Media = 23 доступны)

| Инструмент | Использование |
| --- | --- |
| list_dir | Список разрешённых каталогов, глубина 1–4, фильтр имени |
| read_text | UTF-8 текст, чтение по строкам; бинарники не выгружает |
| file_info | Размер, владелец, режим, время изменения |
| search | Поиск текста, пропускает бинарники и файлы >5 МБ |
| write_text | Создание/замена текста; overwrite=true только при намеренной замене |
| edit_text | Точная замена уникального фрагмента, проверять совпадение |
| write_base64 | Запись небольшого бинарника, до 3 МБ |
| make_dir | Создание каталогов |
| move | Перенос/переименование, по умолчанию без перезаписи |
| delete | Удаление разрешённых путей; предпочтительнее архивировать |
| download | Скачать HTTPS-ресурс НА VDS, до 2 ГБ; это не выгрузка с VDS |
| unzip | Распаковка ZIP, проверка путей, перезапись только явно |
| fix_owner | Исправление владельца файлов Data на ubuntu; не применять без необходимости |
| foundry_status | Состояние службы, версия, порт, диск |
| foundry_restart | Перезапуск игровой службы только по явной просьбе |
| foundry_logs | Серверные журналы; не видит браузерные ошибки JS/WebGL |
| publisher_status | Версия, staging, наличие GitHub credential без раскрытия секрета |
| upload_file | Приём выбранного вложения ChatGPT в inbox; до 1 GiB, optional SHA-256 |
| build_module | ZIP готового staging workspace с уже скомпилированными LevelDB packs |
| github_release | Черновик релиза конкретной версии в Satoshi-Modules |
| github_upload_asset | Проверка и публикация ZIP релиза с явным разрешением на публичное распространение |

В MCP отсутствуют общий shell/SSH, произвольный запуск Python/FFmpeg и возможность менять системный MCP из Data. FFmpeg и ffprobe установлены владельцем на VDS 2026-12-02; наличие libvpx-vp9 и реальное транскодирование подтверждены. Это не добавляет инструментов MCP. Не пытаться превращать файловые инструменты, загрузки и игровой JavaScript в обход этих ограничений. Перед вызовом проверять актуальные схемы инструментов, не выдумывать параметры и не выдавать локальный sandbox path за доступный VDS URL. Для upload_file выбирать реально доступное вложение и сверять полученный SHA-256.

### 4.1.1. Publisher: исправление поиска черновиков 0.1.1 (установлено и проверено)

2026-12-02 подтверждена ошибка Publisher 0.1.0: github_release создаёт draft, однако github_upload_asset не находит его в /releases?per_page=100&page=1 и сообщает Create the release draft with github_release first. Прямые GET по ID и untagged URL возвращают те же черновики с ожидаемыми tag_name, draft=true, assets=[]; GET по будущему тегу возвращает 404. Повтор загрузки не исправляет ошибку. Не создавать повторные черновики. Подготовлен локальный hotfix в Data/satoshi-publisher-draft-fix-0.1.1/: версия 0.1.1, receipt для проверенного ID в Data/satoshi-publisher/draft-receipts, строгая сверка repo/tag/id/url при GET, сохранение ID новых черновиков, отказ при конфликте, после публикации повторное чтение release и asset вместо проверки устаревшего untagged URL. Существующие входные схемы и credential-механизм не изменены. Исходник SHA-256 d39a885cd2fc561e6fb71dfc4e6362d23842fd0f79da73387d231cd63c406ab2; install.sh SHA-256 dd9cd2ad8a9269a534a648782b141356c7a6144aaf8914f373afb22116e9a2f5. Установщик проверяет точный старый исходник 0.1.0, SHA, синтаксис Python, реальные схемы MCP, mock-тесты ID/конфликта, резервирует расширение, перезапускает только foundry-mcp с откатом при ошибке. Владелец подтвердил установку; publisher_status вернул 0.1.1, credential configured=true. Foundry 13.351 active, 0 перезапусков. Оба receipt прочитаны и подтверждены по GitHub ID. github_upload_asset успешно загрузил и опубликовал точные ранее одобренные ZIP обеих версий; GitHub digest и размеры совпали. Оба публичных ZIP скачаны обратно на VDS и распакованы, размеры, версии и манифесты проверены. Установочные манифесты продвинуты атомарным коммитом install 2a0b3b6eea10432e0479211ee0352399d2af40f0; прямые raw URL скачаны и подтверждены. Старый исходник расширения остаётся в bootstrap; установленное исправление хранится в Data/satoshi-publisher-draft-fix-0.1.1/. Не создавать повторные черновики без проверки receipt.

### 4.2. Satoshi Media 0.1.0 — установлено на VDS

Исходники, тесты, README и установщик размещены в Data/satoshi-media-bootstrap/. Архив SATOSHI_MEDIA_MCP_0.1.0.zip загружен в inbox и распакован. 2026-12-02 владелец успешно установил расширение через SSH: подтверждены схемы MCP, кодировщики, download metadata и VP9 smoke test. Установщик сообщил об успешной установке и резервной копии `/opt/foundry-mcp/server.py.bak-media-20261202T121604Z`. После перезапуска только foundry-mcp проверены foundry_status (Foundry 13.351 работает, 0 перезапусков) и publisher_status (Publisher 0.1.0 доступен). После обновления приложения ChatGPT фактически доступны 23 инструмента. Обе новые операции проверены 2026-12-02: download_file подтвердил SHA-256 исходного fox_idle_night.mp4 и вернул 32 байта в Base64; transcode_media с quality=22, drop_audio=true создал отдельный VP9 WebM (768×640, 90 кадров, 24 FPS), 642 288 → 533 281 байт. Тестовый результат оставлен в Data/satoshi-publisher/media-output/17833d3cc8e54f928673cb0ba7bacaf8/; его SHA подтверждён повторным download_file. SHA установленного fox_idle_night.webm остался прежним. Живой модуль не изменён. Полное скачивание и сборка бинарного файла, профили WebP/OGG через ChatGPT и визуальный QA не проверялись в той операции.

Дополнительная проверка WebP из ChatGPT 2026-12-02: `download_file` вернул метаданные сохранённого оригинала `Data/modules/satoshi-clearing/assets/media/day_empty.png` и первые 32 байта в Base64 с проверкой ожидаемого SHA-256; заголовок PNG соответствует 2544×1904. `transcode_media` с профилем `webp`, Q92 и ожидаемым SHA-256 создал отдельный тестовый результат 2544×1904, 1 кадр, 9 639 142 → 1 879 072 байт (80,5% экономии). Повторным вызовом `download_file` подтверждены исходный и выходной SHA-256: `31d7752d75b262f9fa348c0df29d171e8e7d3d2c669e2ff8b53e173cdb29b27d` и `f385c186d20d01f3e223ee044b0c99c4de7bfb6820bc0e4d7b55b6fd4943472b` соответственно. Тестовый результат: `Data/satoshi-publisher/media-output/1f7023e57561476baa3ec33863fff57b/day_empty.webp`. Активные файлы не заменены, оригинал не изменён. Foundry 13.351 active, 0 перезапусков; Publisher 0.1.0 доступен. Таким образом, WebP и VP9 проверены через ChatGPT; OGG, полный бинарный экспорт и браузерный визуальный QA остаются.

Новые инструменты:
- download_file(path, offset=0, limit=0, expected_sha256=""): метаданные при limit=0 или Base64 диапазон до 48 KiB. Закрытая передача через аутентифицированный MCP; не публичная ссылка и не автоматическое вложение ChatGPT. Клиент проверяет SHA-256 восстановленного файла.
- transcode_media(paths, profile, quality=null, drop_audio=false, expected_sha256=null): пакет 1–8 медиа; профили webp (Q92), vp9 (CRF20), ogg (Vorbis Q5). Публикует проверенный результат в отдельной папке media-output. Не перезаписывает оригиналы и не меняет игровые ссылки автоматически. Проверяет кодек, размер, хеш, разрешение, кадры, FPS, применимые параметры аудио; отклоняет результат без экономии. Удаление звуковой дорожки только явно; VP9 с альфа-каналом в этой версии отклоняется вместо потери прозрачности.

Разрешённые области: assets наших satoshi-* модулей (кроме satoshi-live), satoshi-assets, publisher inbox и media-output. Не открывает миры, чужие модули, произвольные команды или публичный экспорт. Ограничения на размер, время, параллельность, пути и символические ссылки сохраняются.

Однократная установка после ревью (SSH, владелец с sudo). Точный SHA сверяется с README подготовленного пакета:

```bash
cd / && sudo bash /home/ubuntu/foundryuserdata/Data/satoshi-media-bootstrap/install.sh 4511f5d92c256177dabb9fcb307eb8cccd95367418331f520c0e7f6564ed75ef
```

Установщик проверяет SHA, реальную MCP SDK, кодировщики FFmpeg, smoke test, резервирует /opt/foundry-mcp/server.py и регистрирует дополнение. Перезапускает только foundry-mcp, откатывает при неудачном старте. При отсутствии FFmpeg сначала установить пакет дистрибутива. Затем обновить список инструментов существующего приложения в ChatGPT и открыть новый чат; проверить фактическую доступность двух инструментов. Запуск из `/root` привёл к PermissionError при проверке `.env` непривилегированным пользователем; повтор из `/` прошёл без изменения прав доступа. Повторно запускать установщик после успешной установки не требуется.

Первоначальная задача конвертации трёх ночных фаз лисы закрыта вручную через SSH после установки FFmpeg: использован `Data/satoshi-publisher/finish_clearing_vp9_grid_api_fix.py`, совместимый с установленной ревизией. Старый скрипт `finish_clearing_vp9.py` оставлен для истории; повторно их не запускать на уже обновлённом модуле. Перечень инструментов ChatGPT обновлён; обе операции Media проверены на отдельном тестовом результате без замены активных файлов. Расширение готово к штатной работе с проверками для каждого нового задания. MP4 сохранять до QA.

## 5. Satoshi Live: управление Foundry без прямого редактирования базы

Основное описание: [README](../README.md), [протокол](PROTOCOL.md). Установленная версия 0.1.1.

### 5.1. Наблюдение

Включить модуль в мире; открыть его пульт в настройках модулей. Нужен активный GM, открытая вкладка, HTTPS или localhost, право загрузки файлов. Снимок публикуется при изменениях и примерно каждые 30 секунд. Старше 45 секунд — считать устаревшим. Просматриваемая сцена scene может отличаться от activeScene игроков. Не путать статус соединения с изображением браузера: мост не передаёт скриншоты, пиксели canvas или консольные ошибки. Несколько вкладок/устройств могут мешать диагностике; работать с одним активным GM.

### 5.2. Протокол satoshi-live/1

Запрос — JSON: protocol, уникальный id, worldId, sessionId, createdAt и expiresAt в миллисекундах Unix, op, args. TTL не более 120 секунд. Перед отправкой проверить актуальный статус, соответствующий мир, сеанс, готовность и отсутствие ожидающего действия. Не перезаписывать живой запрос. При перезагрузке клиента sessionId меняется. Старые или просроченные запросы не выполняются.

Чтение: status, list_compendiums, get_compendium_index, get_document. Для get_document передавать точный UUID; индексы компендиумов читать с пагинацией. Для актуального состояния сцены предпочтителен get_document, если снимок не содержит нужного поля.

Действия: run_action. Сначала сохранить отдельный .js в actions/, вычислить SHA-256 точного содержимого, сформировать args.filename/title/codeSha256. Ведущий видит код и подтверждает каждый запуск; отказ по умолчанию. Модуль проверяет сеанс и хеш, исполняет показанную копию. Действие имеет права GM, не песочница. Не изменять механизм подтверждения ради автоматического обхода.

Проверка результата: читать responses/<id>.json, убедиться в совпадении id, sessionId и status. При ошибке читать точное сообщение и заново инспектировать документ. Успешная запись request.json — не выполнение. При истёкшем запросе создать новый ID и получить свежий статус; не обещать фоновое ожидание.

Особенность Foundry 13.351: scene.grid не обязательно имеет toObject(). Надёжно читать scene.toObject().grid или доступные свойства scene.grid. Предыдущая массовая миграция поляны вернула ошибку scene.grid.toObject is not a function. В редакции 1.0.1 ошибка устранена: чтение сетки через scene.toObject().grid. Повторный подтверждённый запуск успешно обновил один существующий управляемый экземпляр поляны; ответ Foundry получен. Звуки изменять через updateEmbeddedDocuments("AmbientSound", ...), не через прямую запись базы.

## 6. Архитектура модулей и режиссёрский пульт

Satoshi FX — общий движок. API game.modules.get("satoshi-fx").api, общий director в api.director. Карта регистрирует собственный provider с id, title, matches, render и bind. Пульт доступен F7 (настраиваемая клавиша) и через компендиум «Пульт мастера». Открытие пульта не активирует и не меняет сцену.

Разделы: карты/состояния, эффекты, звуки, события, настройки. Кнопки «Смотреть» и «Всем» различают GM view и активацию для игроков. Изменения состояния только по явным командам; сцена хранит flags собственного модуля. Использовать стабильные ID, версионированный декларативный JSON, валидировать типы, диапазоны, разрешение и ссылки. Не использовать eval для пресетов. Общий движок не должен знать конкретный сюжет.

Рекомендуемая модель критериев: mood (день/ночь), variant (наполнение), effect (погода/свет), stage (событие). Они независимы, поэтому не требуется отдельная сцена на каждую комбинацию. DM Andy/Eidolon, Tagger и Monk's Active Tiles — источники архитектурных идей, не обязательные зависимости. Интеграции делать опциональными адаптерами; не копировать чужие материалы или код без лицензии.

FX: foliage (локальные UV-деформации по маскам), particles (искры, пыль, светлячки; листопад только по отдельному согласованию), fog (FBM), glow (локальное свечение), wander (мотылёк). Карта содержит специфичный видео-runtime, погоду, звук и события. Один управляемый ticker на runtime, освобождение текстур, видео, таймеров, обработчиков и геометрии при canvasTearDown. Проверять повторный вход, переключение состояния и отсутствие накопления ресурсов.

Слой фона и ground FX должен находиться ниже обычных токенов. Не поднимать видео костра до elevation .1 при токенах elevation 0. Текущий фикс использует elevation=0 и слой TILES с разными sort для satoshi-fx-ground и satoshi-clearing-ground. Владелец подтвердил, что токен больше не проваливается под эффект. Не менять эту часть без регрессионной проверки.

## 7. Стандарт карт и медиа

Этот раздел уточняет прежний SATOSHI_MAP_STANDARD.md: в поле «сетка пока не согласована» теперь установлен согласованный масштаб, а живой лес предпочтительно выполняется шейдером вместо обязательного полноразмерного видео.

### 7.1. Геометрия и оригиналы

- Оригиналы передавать ZIP/RAR. Превью в чате не считать производственным исходником: возможна автоматическая обработка.
- Проверять фактические размеры, SHA-256, соотношение сторон. Оригиналы отдельно, производные отдельно. Не обрезать, масштабировать, растягивать или регенерировать всю карту без согласования.
- Для каждой локации фиксировать ID, разрешение, ракурс, источник, статичные ориентиры, координаты локальных слоёв, игровую сетку, единицы, смещение и версию паспорта.
- Строгий вертикальный ортографический вид, камера неподвижна. Midjourney Edit применяется только к нужной области; промты на английском. Пользователь предпочитает генерировать карты сам в Midjourney. Ночь и техническое совмещение по возможности делать пиксельной цветокоррекцией без генерации.
- Все полноразмерные состояния совпадают по геометрии. Локальный crop хранит x/y/width/height относительно исходного холста. Проверять размеры после каждого этапа.

### 7.2. Форматы поставки

| Материал | Мастер | Рабочая версия |
| --- | --- | --- |
| Статический фон | PNG | WebP Q92 как старт, без изменения размера |
| Локальная анимация | Оригинальный MP4/видео | WebM VP9, старт CRF20; проверить качество и экономию |
| Звуки | FLAC/WAV/оригинальный MP3 | OGG для фоновых петель; короткие MP3 допустимы до проверки транскодирования |
| Эффекты | Маски, JSON, GLSL | Вычисление в реальном времени |
| Полноразмерное превью | Рендер для оценки | Не включать в рабочий модуль без необходимости |

Сверять FPS, число кадров, длительность, цвет, alpha, звук, начало/конец цикла, бесшовность краёв. Видеопетли не обязаны иметь целое число секунд. Для медиа без нужного звука отделить аудиодорожку явно. Днём и ночью сохранить одинаковый масштаб и координаты. Не ухудшать качество только ради формата; если VP9 не экономит размер, проверять другой CRF, а не снижать разрешение автоматически. WebP экономит диск/сеть, но сам по себе не гарантирует уменьшения декодированной VRAM.

### 7.3. MiniMax H3 / ComfyUI

Локальный workflow владельца: MiniMax H3 Image-to-Video, первый и при необходимости последний кадр; model minimax_h3_fl2va_pruned_int8_convrot.safetensors, LoRA minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors strength 1, CLIP qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors (minimax), video VAE minimax_h3_video_vae_fp16.safetensors, audio VAE minimax_h3_audio_vae_fp32.safetensors. Sampler res_multistep / simple, 8 steps, denoise 1, 24 FPS — рабочий пример, а не универсальная гарантия. Учитывать актуальный workflow и доступную VRAM. Допустимые проверяемые длины задаются генератором; ориентир 17n+5 (например 90, 107, 124, 141, 175, 243, 362), фактический результат проверять ffprobe. Не обещать 40-секундные ролики, если модель их не поддерживает.

Шаблон промта:

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the last second of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Static orthographic overhead camera. Describe only the intended motion and keep surrounding geometry fixed.

overall_soundscape: N/A

non_diegetic_music: N/A
```

Для loop использовать совпадающие опорные кадры; для одного кадра убрать вторую ссылку. Проверять реальные результаты, а не доверять промту. Маленький объект на низком разрешении может давать артефакты: мышь 256×256 не удалась, отложена; не считать готовой. Допускается согласованная генерация локального crop в большем разрешении с последующим приведением только этого crop к точному исходному размеру, если это улучшает результат; полноразмерный фон не масштабировать.

## 8. Паспорт «Поляна трёх троп»

ID модуля satoshi-clearing. Одна игровая локация, шесть фонов: day/night × empty/unlit/lit. Переключение погоды, света, звука, костра и лисы не требует дублировать Scene.

| Параметр | Согласованный эталон |
| --- | --- |
| Холст | 2544 × 1904 px, 159:119 |
| Камера | Вертикально сверху, ортографическая |
| Сетка | Квадратная, 200 px / 5 ft |
| Стиль | solidLines, thickness=1, alpha=0.2 |
| Смещение карты | 0,0; scale 1; padding 0 |
| Цвет подложки за пределами карты | #000000 (чёрный), Scene.backgroundColor |
| Центр костра | (1192,1008) |
| Костёр день | crop x=936, y=752, 512×512; feather 60 |
| Костёр ночь | crop x=472, y=288, 1440×1440; feather 180 |
| Лиса | crop x=0, y=448, 768×640; feather 72 |
| Мотылёк | anchor (1470,1070) |
| Мышь — прежний эксперимент | crop x=1872, y=1008, 256×256; не включён в рабочий модуль |
| Мышь — сохранённый рецепт | crop x=1760, y=832, 640×512; входной PNG, генерация не подтверждена (§8.0) |

200 px — выбранный владельцем масштаб для поляны и её экземпляров; это рабочий стандарт для новых карт мастерской, пока их собственный паспорт не требует согласованного другого размера. Никогда не распространять калибровку на посторонние сцены.

Сетка задаётся через штатный scene.update с grid.type=1, grid.size=200, grid.distance=5, grid.units="ft", grid.style="solidLines", grid.thickness=1, grid.alpha=0.2. Сохранить цвет пользователя и координаты фона. При миграции фильтровать только принадлежащие модулю сцены (managed flag и правильные размеры), сохранять пользовательские настройки и не менять чужие карты.

### 8.0. Исходные промты Midjourney, MiniMax H3 и координаты crop

Зафиксировано 2026-12-02 по тексту владельца и трём предоставленным ZIP. Это воспроизводимые исходники генерации, а не новые параметры рабочей версии модуля. Архивный `map_id=three-paths-clearing` соответствует локации Three Trails Clearing (`satoshi-clearing`). Все три ZIP прошли CRC; шесть PNG полностью декодированы, фактические размеры совпадают с coordinates.json. Промты перенесены дословно. Семь оригинальных текстовых файлов (три промта, три coordinates.json и полный ComfyUI-workflow) сохранены побайтно в [recipes/three-paths-clearing/original/](recipes/three-paths-clearing/original/); SHA-256 каждого сверены с вложениями. [Паспорт исходников](recipes/three-paths-clearing/source-inventory.json) фиксирует имена, размеры и SHA-256 трёх исходных ZIP, шести PNG, семи текстовых файлов и промта Midjourney. На VDS: `Data/satoshi-docs/recipes/three-paths-clearing/`. PNG и полные исходные ZIP в публичную документацию не копируются; хранить оригиналы отдельно.

#### 8.0.1. Midjourney — пустая поляна и основа Edit центра

Владелец передал одинаковый английский текст для пустой поляны и основы редактирования центральной области; сохранить именно его, а не восстановленную моделью версию. [Текст для копирования](recipes/three-paths-clearing/midjourney-empty-and-center-edit.txt). Промт описывает две тропы (north/south), тогда как уже реализованная карта имеет три свободных тропы. Это исходная формулировка, а не указание менять установленную геометрию. Для Edit выделять только нужную область центра, не затрагивать лесной периметр, тропы и камеру. Для добавления конкретного объекта уточнять его описание и конфликтующие отрицания по отдельному заданию владельца; базовый текст запрещает костёр, строения и ритуальные объекты, поэтому не считать его готовым промтом их добавления.

```text
Dark fantasy medieval forest clearing battlemap, true orthographic overhead view, camera looking straight down at 90 degrees. Large circular open grassy clearing surrounded on all sides by dense ancient forest. Massive centuries-old oak trees, twisted trunks, exposed roots, dense overlapping tree canopies, ferns, moss-covered boulders, scattered mushrooms and fallen branches along the perimeter. Two narrow natural forest trails entering the clearing from the north and south. Spacious empty central area with short grass, subtle patches of exposed earth and natural ground textures, suitable for tactical combat. Late afternoon, soft diffused natural daylight, muted emerald greens, earthy browns, realistic botanical detail, atmospheric dark fantasy, photographic realism, highly detailed environmental textures, professional tabletop RPG battlemap. No characters, no structures, no campfire, no ritual objects, no grid, no text, no perspective distortion
```

#### 8.0.2. Кропинг без ресайза

Холст 2544 × 1904; координаты пикселей от верхнего левого угла; scale=1, rotation=0. Границы справа и снизу исключающие: right=x+width, bottom=y+height. При вырезании из полноразмерного PNG использовать эти точные границы, не центрировать и не масштабировать кроп. При размещении Foundry использовать те же x/y/width/height. Feather — существующие настройки смешения из паспорта, а не данные новых архивов.

| Кроп | x | y | Размер (px) | right, bottom | Feather (px) | Вход |
| --- | ---: | ---: | --- | --- | ---: | --- |
| Костёр, день | 936 | 752 | 512 × 512 | 1448, 1264 | 60 | Два PNG: lit / unlit |
| Костёр, ночь | 472 | 288 | 1440 × 1440 | 1912, 1728 | 180 | Два PNG: lit / unlit |
| Лиса, левая опушка | 0 | 448 | 768 × 640 | 768, 1088 | 72 | Один пустой PNG |
| Мышь, правая опушка | 1760 | 832 | 640 × 512 | 2400, 1344 | не задан | Один пустой PNG; эксперимент |

- Дневной костёр: `SATOSHI_CAMPFIRE_LOOP(1).zip`, `campfire_lit_512x512.png`, `campfire_unlit_512x512.png`; оба реально 512×512 RGB. [Исходные координаты](recipes/three-paths-clearing/original/campfire-day/coordinates.json). `source_sha256.lit/unlit` в JSON относится к указанным там источникам; полноразмерные исходники здесь не приложены, их хеши не считать проверенными. Фактические хеши самих кропов находятся в source-inventory.json.
- Ночной костёр: `SATOSHI_CAMPFIRE_NIGHT_1440(1).zip`, `campfire_lit_night_1440x1440.png`, `campfire_unlit_night_1440x1440.png`; оба реально 1440×1440 RGB. [Исходные координаты](recipes/three-paths-clearing/original/campfire-night/coordinates.json). 2 073 600 пикселей при указанном бюджете 2 088 960 (запас 15 360). Архив утверждает pixel-exact crop, no resize, no added illumination; соответствие каждого пикселя полноразмерному источнику в этой проверке не устанавливалось. В архиве прямо отмечено, что принятие разрешения MiniMax и runtime не проверены. Отдельный ночной промт и workflow в этом ZIP отсутствуют.
- Живность: `SATOSHI_WILDLIFE_CROPS(1).zip`, `fox_left_768x640.png` и `mouse_right_640x512.png`, реально 768×640 и 640×512 RGB. [Исходные координаты](recipes/three-paths-clearing/original/wildlife/coordinates.json). Указанный источник `campfire_lit.png`. Первый и последний кадры — один и тот же пустой кроп; one-shot events, без ресайза; целевые 10 секунд, 24 FPS, 240 кадров — проектное пожелание, а не подтверждённая длина генератора. Проверять фактическое число кадров ffprobe и допустимую длину узла. Кроп мыши 640×512 — новый сохранённый рецепт, отдельно от прежнего неудачного 256×256 (x=1872, y=1008); не включать в рабочую карту без успешной генерации и QA. В уже работающем модуле лиса разбита на enter/idle/exit (§8.1), одношотовый промт ниже — исходный вариант эксперимента.

#### 8.0.3. MiniMax H3 — дневной костёр (loop)

[Оригинальный campfire_prompt.txt](recipes/three-paths-clearing/original/campfire-day/campfire_prompt.txt). Для петли оба LoadImage используют `campfire_lit_512x512.png`; unlit-кроп сохранён как отдельное исходное состояние, не последний кадр этой петли. Движутся только пламя и угли, остальное статично. Английский текст дословно:

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the final frame of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] A realistic medieval fantasy tabletop battlemap fragment seen vertically from directly above, exactly as shown in <Picture 1>: a burning campfire within a rough circular stone fire pit, surrounded by grass and stationary camping equipment. <Picture 1> and <Picture 2> are the same image. The video is a short continuous loop, beginning and ending with the original flame appearance.

The golden orange flames flicker continuously and naturally above the stacked firewood, curling, splitting and merging. Red embers pulse gently between the logs. The fire keeps a consistent average size and brightness, confined to the existing fire pit. In the final frames the flame shape smoothly returns toward its original appearance, without stopping the motion.

Only the flames and embers move. All stones, logs, grass, shadows, camping equipment and surrounding ground remain completely still and retain the original textures, lighting and geometry. No smoke, no flying sparks outside the fire pit, no new objects, no changing illumination outside the fire pit. The camera is perfectly locked directly overhead, with no zoom, pan, tilt, rotation, parallax or reframing.

overall_soundscape: N/A

non_diegetic_music: N/A
```

#### 8.0.4. MiniMax H3 — лиса (исходный одношотовый сценарий)

[Оригинальный fox_prompt.txt](recipes/three-paths-clearing/original/wildlife/fox_prompt.txt). Первый и последний кадры — `fox_left_768x640.png`, пустая опушка; выход слева, остановка, сидение, возвращение в укрытие.

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the last second of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] A small fragment of a photorealistic medieval forest battlemap, seen exactly vertically from above. <Picture 1> and <Picture 2> are identical empty forest-edge images. Dense foliage, a large rooted tree and ferns on the left, open grass on the right. A single naturally proportioned adult red fox, small compared with the tree, emerges from beneath the foliage on the left into the grass just beside the tree roots. The fox takes a few cautious steps to the right, stops near the forest edge, sits down facing the right side of the image, and watches the clearing quietly for about half of the shot. During the long pause only its ears, head and tail move subtly. In the final quarter of the shot it stands, turns back toward the left and walks behind the same roots and foliage until completely hidden. The final image contains no visible animal, exactly like the first image. The fox never crosses the open clearing or reaches the image border. Realistic overhead anatomy, natural gait and scale, soft contact shadow matching the existing lighting. Every tree, branch, root, rock, fern and patch of grass stays fixed. Perfectly locked orthographic camera, no pan, tilt, zoom, rotation, parallax, reframing, morphing or new objects. One continuous shot, no cuts.

overall_soundscape: N/A

non_diegetic_music: N/A
```

#### 8.0.5. MiniMax H3 — мышь (эксперимент)

[Оригинальный mouse_prompt.txt](recipes/three-paths-clearing/original/wildlife/mouse_prompt.txt). Первый и последний кадры — `mouse_right_640x512.png`, пустая опушка; выход из правых папоротников, короткие перебежки, возвращение. Не считать готовой анимацией.

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the last second of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] A small fragment of a photorealistic medieval forest battlemap, viewed exactly vertically from above. <Picture 1> and <Picture 2> are identical empty forest-edge images. Open grass on the left, dense ferns, roots and undergrowth on the right. One tiny brown field mouse emerges from the right-hand ferns, makes a few quick short dashes across the nearby grass parallel to the forest edge, pauses briefly to sniff, then scurries back into the right-hand undergrowth and becomes entirely hidden. The mouse is very small, a subtle natural detail, not a rat or a giant creature. Natural quick movement and a tiny soft contact shadow. It remains near the ferns, never crosses the whole clearing, never reaches the image border. The final image contains no visible animal, exactly like the first image. All vegetation, stones, branches and ground textures remain fixed. Perfectly locked orthographic overhead camera, no pan, zoom, rotation, reframing, morphing or new objects. One continuous shot, no cuts.

overall_soundscape: N/A

non_diegetic_music: N/A
```

#### 8.0.6. Оригинальный ComfyUI workflow костра

[campfire_workflow_90.json](recipes/three-paths-clearing/original/campfire-day/campfire_workflow_90.json) — исходный импортируемый JSON из архива, 18 607 байт, SHA-256 `9b1e1e3441a497c8b1d3e307c44179304af964c237f4844df5d95aa9ffe01350`, 17 nodes / 20 links, workflow version 0.4, frontendVersion 1.59.10. Никаких изменений узлов или промта при сохранении не сделано. Проверено, что промт внутри MiniMaxH3ImageToVideo совпадает с campfire_prompt.txt без конечного перевода строки. Workflow не запускался в этой проверке.

| Узел / параметр | Значение из JSON |
| --- | --- |
| LoadImage × 2 | `campfire_lit_512x512.png` → first_frame и last_frame |
| UNETLoader | `minimax_h3_fl2va_pruned_int8_convrot.safetensors`, weight_dtype=default |
| LoraLoaderModelOnly | `minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors`, strength_model=1 |
| CLIPLoader | `qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors`, type=minimax, device=default |
| Video VAE | `minimax_h3_video_vae_fp16.safetensors` |
| Audio VAE | `minimax_h3_audio_vae_fp32.safetensors` |
| MiniMaxH3ImageToVideo | width=512, height=512, length=90; исходный промт выше |
| RandomNoise | noise_seed=993827650829142, control_after_generate=randomize |
| KSamplerSelect | res_multistep |
| BasicScheduler | scheduler=simple, steps=8, denoise=1 |
| Сэмплирование | BasicGuider → SamplerCustomAdvanced; noise, guider, sampler, sigmas, latent_image |
| Декодирование | VAEDecode + VAEDecodeAudio из выхода SamplerCustomAdvanced |
| CreateVideo | fps=24, bit_depth=auto, color_space=sRGB, chroma_subsampling=auto, codec=none; подключены images и audio |
| SaveVideo | filename_prefix=`video/satoshi/three_paths/campfire_loop`, format/codec=auto |

В дневном coordinates.json: length=90, fps=24, next_length=107; 3,75 с только если length равен фактическому числу кадров; verified_runtime=false. Архивный workflow имеет аудиодекодер и подключённый audio вход CreateVideo, хотя промт задаёт overall_soundscape и non_diegetic_music = N/A. При подготовке игрового видео проверить дорожки и убрать ненужный звук согласно §7.2; не предполагать, что N/A гарантирует отсутствие audio stream. Для ночного костра отдельного workflow в приложениях нет; не выдавать дневной JSON за проверенный запуск 1440×1440. Фактические опубликованные ролики остаются как в §8.1 (день 107, ночь 56 кадров, лиса 121/90/123 при 24 FPS). Перед новыми генерациями сверить входы, размеры, допустимую длину, FPS, цвет, статичность окружения и бесшовность. Ни один рабочий фон, видеоролик, эффект или установленная сцена этой записью не изменяется.

#### 8.0.7. MiniMax H3 — ночные феи (новый эксперимент)

По запросу владельца подготовлен one-shot появления и исчезновения летящих миниатюрных фей. Вход: `campfire_unlit_night_1440x1440.png` из `SATOSHI_CAMPFIRE_NIGHT_1440(1).zip`. Использован ранее сохранённый кроп ночного лагеря с погасшим костром, не пустой фон. Файл извлечён без преобразований под именем `fairies_night_1440x1440.png`, 3 185 239 байт, SHA-256 `05b97a800a4bfcce6becfb099771ea99aa69b0bafcfaeb85d9a0eac009b3073a`. Размер проверен декодированием: 1440×1440 RGB; x=472, y=288, right=1912, bottom=1728; feather=180 для будущего размещения. Оба опорных кадра одинаковы. Предложенные творческие параметры: три миниатюрные взрослые феи, серебристо-голубое свечение, изогнутые траектории, полное исчезновение в последней четверти. Камера и окружение неподвижны. Настройки для первого теста: 24 FPS, length=175 (номинально около 7,3 с при 175 фактических кадрах); допустимость длины и 1440×1440 проверять в реальном узле MiniMax H3. Это новый промт, не извлечённый из исходного архива. Результат генерации ещё не получен; не включать в рабочий модуль до QA. [Текст для копирования](recipes/three-paths-clearing/fairies_minimax_prompt.txt).

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the last second of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] A photorealistic dark medieval forest clearing at night, seen exactly vertically from above at 90 degrees. <Picture 1> and <Picture 2> are identical images of the quiet campsite without fairies. Three tiny adult female woodland fairies with delicate translucent insect-like wings gradually emerge from the dark foliage at different points near the edge of the clearing. Each fairy is a distinct miniature human figure in a flowing pale dress, with clearly visible wings and a subtle cool silver-blue glow. They fly gracefully over the open grass in gentle curved paths around the existing stone fire ring, occasionally crossing paths at different heights, with quick delicate wingbeats and softly trailing garments. Their movement is light, natural and continuous, never walking on the ground. Keep their size small relative to the logs and fire ring. A few faint magical sparkles follow the fairies briefly and fade away. During the final quarter of the shot, the three fairies gradually fly back into the shadowed foliage and disappear completely. The last image matches the first image, with no remaining fairies, particles or glow. Preserve the existing dark blue nighttime exposure, all grass, trees, roots, stones, logs, bedrolls and campsite objects exactly. No new campfire, no changes to the terrain, no large light flashes. Perfectly locked orthographic overhead camera, no pan, tilt, zoom, rotation, parallax, reframing, morphing or cuts. One continuous shot.

overall_soundscape: N/A

non_diegetic_music: N/A
```

#### 8.0.8. MiniMax H3 — ночные феи на пустой поляне (уточнённое задание)

Владелец уточнил: без костра. Предыдущий рецепт с погасшим кострищем (§8.0.7) не использовать для этого события. Источник именно оригинальный night_empty.png из Data/satoshi-hotfix-backup-20261202/pre-clean-install-0.3.1/satoshi-clearing/assets/media/, размер файла 8 104 531 байт, ожидаемый SHA-256 по паспорту 3a4ecb61c99bb17a9534188fa505768861074392f6991f60aaee014964f65d18. Холст 2544×1904, x=472, y=288, width=height=1440, right=1912, bottom=1728, feather=180. Локальная копия тактической карты 1448×1086 не соответствует оригиналу, WebP не использовать. Подготовлен Data/satoshi-assets/clearing/fairies-empty-v1/crop_empty.py: проверяет SHA исходника и IHDR, декодирует 8-битный RGB/RGBA, выбирает строки пикселей без масштабирования, сохраняет PNG и сравнивает декодированные пиксели с точным crop; не перезаписывает существующие файлы. Владелец успешно запустил скрипт от ubuntu по SSH. Результат `Data/satoshi-assets/clearing/fairies-empty-v1/fairies_night_empty_1440x1440.png` — 3 340 381 байт, SHA-256 `170081ae917802ace68702158137bb8f58e5ce70ac2981eb5930597d5c0fff8f`; `crop-result.json` подтвердил исходный SHA, 2544×1904, RGB24, координаты и точное совпадение пикселей без масштабирования. SHA-256 выходных декодированных пикселей `373ade1baff4bbdcfbb3396747bb1ab4cfe214081b1c29d7b949a4aa633c1904`. Хеш и размер PNG независимо сверены через download_file (метаданные). PNG сохранён на VDS; передача на компьютер владельца через SFTP, не через публичную публикацию. Проверка не включает новую генерацию фей или изменение игрового модуля. First/last frame одинаковые; прежний предложенный length=175, 24 FPS, steps=8, denoise=1 остаётся тестовым. Отдельный [уточнённый промт](recipes/three-paths-clearing/fairies_empty_minimax_prompt.txt), без лагеря, кострища, палаток и изменений местности. Генерация ещё не проверена.

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. At the last second of the target video, <Picture 2> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] A quiet, empty dark fantasy forest clearing at night, viewed exactly vertically from above at 90 degrees. <Picture 1> and <Picture 2> are identical images of the untouched empty clearing. Three tiny adult female woodland fairies with delicate translucent wings emerge gradually from the shadows beneath the surrounding trees. Each is a distinct miniature human figure in a flowing pale dress, with visible wings and a soft silver-blue glow. They fly gracefully over the open grass, tracing gentle curved paths and briefly circling one another, with delicate rapid wingbeats and trailing garments. A few faint magical sparkles follow them and quickly fade. Keep the fairies small relative to the surrounding trees and rocks. In the final quarter of the shot, they fly back into the shadowed forest and disappear completely. The last frame matches the first, with no remaining fairies, particles or glow. Preserve the exact existing nocturnal exposure, grass, trees, roots, rocks, paths and terrain. No campsite, no campfire, no fire ring, no tents, no new objects on the ground, no new lighting except the subtle glow of the fairies. Perfectly locked orthographic overhead camera, no pan, tilt, zoom, rotation, parallax, reframing, morphing or cuts. One continuous shot.

overall_soundscape: N/A

non_diegetic_music: N/A
```

### 8.1. Звук и события

Костёр: радиус 780 px = 19,5 ft при 200 px / 5 ft. Фоновые звуки покрывают карту: hypot(2544,1904) px = 79,44 ft. Радиус Foundry указывается в единицах сцены, пересчитывается как radiusPx × distance / grid.size. Фоновая петля без стен, костёр локализован, громкость и включение сохраняются. Менять только управляемые AmbientSound с флагом модуля; уникальные пользовательские источники не трогать. Данные прежней сцены содержали старые 39 и 158,88 ft. После успешной миграции Foundry вернул 19,5 ft для campfire и 79,44 ft для forest, crickets, rain и morning.

Лиса: enter → idle (повторяемое ожидание) → exit → hidden. Выход после завершения idle, чтобы не было скачка позы. Дневные ролики 121/90/123 кадра, 24 FPS, 768×640. Ночная версия — цветокоррекция тех же фаз. Костёр: день 107 кадров/24 FPS, ночь 56 кадров/24 FPS; локальное пламя и отражения, мягкое смешение края. Имеется эксперимент зажигания, но он не включён в готовую схему как отдельное подтверждённое событие.

Звуки установлены: campfire, crickets, forest, morning, rain (OGG); wolf, owl, fox, raven, wings, rustle, twig, sobbing, undead, bones, whisper, ghost, ghost_female (MP3). Реалистичные записи природы предпочтительнее синтетических шумов. Звук грома, отдельный ветер, порывы, скрип дерева и шаги ещё не добавлены. Визуальный дождь и молнии есть; пресет «Гроза (без грома)» отражает это ограничение. Для будущей грозы: независимая непрерывная петля дождя, световая вспышка, задержанный гром и тихая/скрытая живность.

### 8.2. Свет и ветер

11 масок отдельных крон, амплитуда до 2,7 px, неподвижная земля. Летающие листья исключены из обычного режима; допускаются как отдельный будущий штормовой/осенний эффект. Солнечные лучи мягкие или выраженные, основная геометрия практически неподвижна; облачная маска постепенно закрывает и открывает свет, пятна на земле реагируют. Не превращать лучи в движущиеся прожекторы. Ночные эффекты: лунные лучи, туман, светлячки, мотылёк, огонь. Проверка реальных WebGL-эффектов и производительности остаётся частью QA.

### 8.3. Фактическая оптимизация на VDS

Состояние на 2026-12-02: 6 WebP-фонов + 8 WebM VP9 (два костра и шесть фаз лисы) установлены; код использует их. 14 файлов: 66 590 838 → 20 165 455 байт, 69,7% экономии в рабочем комплекте. Исходные PNG/MP4 сохранены рядом для совместимости и отката. Фактическое уменьшение занимаемого места наступит после вынесения дубликатов, не раньше.

Три ночных ролика успешно конвертированы в VP9 CRF22, без аудио, 768×640, 24 FPS, enter/idle/exit — 121/90/123 кадра. Размеры: 998 830 → 888 820, 642 288 → 533 436, 990 807 → 868 148 байт соответственно. Скрипт проверил исходные SHA-256, кодек, геометрию, FPS, число кадров и экономию; каталог и точные размеры WebM повторно проверены через MCP. ASSET_SOURCES.json и encoding-report.json согласованы по всем 14 производным. Код использует `.webm` для обеих фаз суток; ревизия `sunlight-1+grid-200+webp-vp9-all+grid-api-fix`. Резервные копии кода и паспортов в `Data/satoshi-hotfix-backup-20261202/fox-night-vp9-g49t88lp/`. Проверка воспроизведения и бесшовности в браузере ещё требуется; новый публичный релиз не выпускался.

Сетку 200 px и радиусы исправили в исходнике Adventure и коде будущих импортов. На открытой поляне владелец вручную подтвердил квадратную сетку 200 px, 5 ft, 20%, 1 px. Повторная массовая миграция после исправления API успешно завершилась: один управляемый экземпляр, сетка 200 px / 5 ft, solidLines, thickness 1, alpha 0.2; фон night_lit.webp; пять управляемых источников звука с корректными радиусами. Скрипт калибровки обновлён на VDS, синтаксис и повторное чтение проверены. pack-source JSON — не то же самое, что скомпилированный packs/adventures.

### 8.4. Тактические стены и освещение

Стены: владелец согласовал Terrain Walls вместо сплошной стены по лесной опушке. Приближённая ручная разметка по обзорной WebP-копии оригинальной day_empty.png в неизменном размере 2544×1904; 16 замкнутых контуров. 115 штатных Wall созданы в одном управляемом экземпляре сцены и проверены повторным чтением в GM-действии. 86 сегментов стволов/валунов: move NORMAL; 29 сегментов кустов: move NONE. Для всех sight/light LIMITED, sound NONE, двусторонние, без дверей; у крон стен нет. Три тропы намеренно оставлены свободными. Не считать точность контуров и проходимость проверенными до визуального и игрового QA. Труднопроходимые зоны исключены из текущего объёма по решению владельца; отдельные регионы и штрафы движения не добавлять. До операции в целевой сцене стен не было; план и откат: Data/satoshi-hotfix-backup-20261202/clearing-terrain-walls-v1-plan.json и Data/satoshi-live/actions/clearing-terrain-walls-v1-rollback.js. Сохранены чужие сцены и активная сцена. Штатное зрение оставалось выключенным после создания стен.

Тактический свет: локально установлен opt-in патч main.mjs ревизии sunlight-1+grid-200+webp-vp9-all+grid-api-fix+tactical-light-v1. В существующем commit при флаге tacticalLighting=true синхронизируются tokenVision, глобальное освещение (день включено, ночь выключено), darknessLevel (0/0,35) и hidden одного собственного AmbientLight с флагом tacticalLight=campfire-v1 в зависимости от camp. Без флага прежнее поведение сохраняется. Визуальный свет/видео карты не заменяются; выбран мягкий пробный свет костра в точке (1192,1008), bright=10 ft, dim=20 ft, цвет #ffb36a, alpha=0,16, luminosity=0,25, walls=true, vision=false. Настройка сцены отдельным GM-действием clearing-tactical-light-v1.js, откат clearing-tactical-light-v1-rollback.js (предыдущие параметры сохраняются во флаге сцены). GM-действие успешно выполнено: подтверждены 115 стен, tokenVision=true, день, горящий костёр, darknessLevel=0, globalLight=true, один AmbientLight в (1192,1008) с bright=10 ft, dim=20 ft, hidden=false, walls=true, vision=false. Активная сцена не менялась. Последующий свежий снимок открытой поляны после нового сеанса показывает 115 стен, один источник света, сетку 200 px / 5 ft, неизменные размеры 2544×1904. Переключение пресетов день/ночь, тушение/зажигание, реальные ограничения зрения/движения и качество контуров в браузере пока не проверены. Проверены синтаксис и повторное чтение патча, локальный README обновлён; резервная копия Data/satoshi-hotfix-backup-20261202/tactical-light-v1/. После изменения кода обновить браузер Ctrl+F5; затем проверить видимость от токена, дневной/ночной режим и зажигание/тушение костра. Новый compiled pack и публичный релиз не изменены.

Ночной свет (moonlight-v1): по согласованию с владельцем установлен локальный патч F7 → Карты → Время суток с тремя кнопками: День, Лунная ночь, Безлунная ночь. Доступны при tacticalLighting=true. В state хранится nightLight=moon/dark (по умолчанию moon); обычный пресет ночи сохраняет выбор. Днём глобальное освещение включено, bright=true, darknessLevel=0; лунной ночью включено, bright=false, darknessLevel=0,35; безлунной ночью выключено, bright=false, darknessLevel=0,35. В обоих ночных режимах tokenVision=true, штатные стены и костёр 10/20 ft сохраняются. Ночной фон не меняет правила зрения. Вход в ночь из дня применяет существующий ночной пресет, выбор режима в уже ночной сцене не меняет погоду или наполнение. Безлунный пресет отключает визуальные лунные лучи; прямой выбор лунной ночи включает их, отдельные FX остаются управляемыми. Свежая инспекция существующей сцены перед патчем подтвердила 86 стен move=20 и 29 move=0, все sight/light=10, sound=0, один источник костра, день с глобальным светом, tokenVision=true; владелец сообщил, что всё в порядке. Синтаксис нового main.mjs и изолированные тесты четырёх комбинаций (день с каждым сохранённым выбором, две ночи), opt-out и дефолт состояния пройдены. Патч записан на VDS и повторно прочитан; резервные копии Data/satoshi-hotfix-backup-20261202/moonlight-v1/. Локальный README обновлён. Для загрузки новой ревизии обновить браузер Ctrl+F5. Новые кнопки и фактическую видимость в Foundry ещё проверить. Состояние игровой сцены данным патчем не изменялось. GitHub Satoshi-Modules/main содержит более старый исходник 0.2.0; не заменять его отдельной частичной правкой без согласованной синхронизации всего комплекта 0.3.0 и QA. Публичный релиз и compiled pack не заменены.

Завершение функционального объёма: 2026-12-02 владелец признал модуль в целом готовым, отказался от реализации труднопроходимых регионов и дальнейшего добавления звуков на текущем этапе. Сохранить имеющиеся 18 записей, звуковые радиусы, стены, три режима освещения и геометрию. Утверждена чёрная подложка за пределами карты (Scene.backgroundColor=#000000, штатное поле Foundry 13). Не перекрашивать исходные фоны, не увеличивать padding, не менять координаты. В локальном pack-source/adventures/clearing.json поле backgroundColor добавлено в единственную управляемую сцену; JSON повторно прочитан и проверен, остальные поля сохранены. Для существующей сцены подготовлено отдельное GM-действие clearing-black-background-v1.js, меняющее только цвет и проверяющее неизменность прочих полей сцены. Применение в мире требует подтверждения и проверки ответа. Резервные копии Data/satoshi-hotfix-backup-20261202/black-background-v1/. Приёмка объёма функций не означает выпуск новой версии: перенос остальных hotfix в исходники, сборка LevelDB, лицензии и QA будущего импорта остаются перед публикацией. Не добавлять новые функции по собственной инициативе.

Финальная сборка (локальный кандидат): по поручению владельца видимое название модуля на английском без Satoshi — **Three Trails Clearing 0.3.1**. Парный движок с накопленными исправлениями — **Map Effects & Director 0.2.1**. Технические IDs satoshi-clearing и satoshi-fx, пути, флаги и API сохранены ради совместимости; название игровой сцены и русские кнопки сохранены. Версии кандидатов увеличены отдельно от установленных 0.3.0/0.2.0; будущие ссылки в manifest ещё не опубликованы. Подготовлены 14 проверенных текстовых файлов в Data/satoshi-publisher/final-build-0.3.1/, включая полный Adventure JSON, оба манифеста, актуальный runtime, preset, отчёты медиа, макрос и README. Свежий get_document подтвердил 115 стен, их параметры, штатное зрение и свет. Координаты стен сверены со всем утверждённым планом, в исходнике кандидата назначены стабильные IDs. Новый Adventure не содержит Actor, игровых токенов, пользовательских звуков и документов частного мира; старт день с костром, moon по умолчанию, 2544×1904, 200 px / 5 ft, чёрная подложка #000000, 115 Terrain Walls, один AmbientLight. Исходный compiled pack действующего модуля старый, его не копировать в новую сборку. Медиа: 6 WebP, 8 VP9 и 18 звуков, 32 994 124 байт без обложки; обложка 83 974 байта. Исходные PNG/MP4 не включать и не удалять. SHA-256 всех 14 текстовых исходников и 33 медиа/обложки зафиксированы в build-plan.json; размеры исходников сверены. Подготовлен build.mjs: запуск от ubuntu, без root, в изолированном временном workspace; проверяет SHA/размеры, ffprobe, node --check, ставит официальный Foundry CLI из зафиксированного коммита 7d1f61a2b5a5afc700dc760238c84eed93e80708 (package version 0.0.6) только во временную папку, компилирует оба LevelDB, извлекает обратно и требует точного совпадения JSON, затем создаёт workspaces/satoshi-clearing и workspaces/satoshi-fx без перезаписи, отчёт build-result.json и toolchain-lock.json. Владелец успешно запустил build.mjs на VDS от ubuntu (Node v20.19.6). Отчёт build-result.json подтверждён повторным чтением: 32 медиа прошли ffprobe, оба LevelDB скомпилированы официальным CLI 0.0.6, roundTrip=exact для каждого из двух документов. Статус workspaces-ready. Затем Publisher build_module успешно создал два локальных ZIP. Проверены размер, manifest, CRC и структура LevelDB штатным Publisher; оба архива распакованы в отдельные verification/final-* каталоги (44 и 11 файлов). Извлечённые Adventure и Macro JSON полностью совпали с подготовленными источниками; CURRENT обоих packs указывает на MANIFEST-000006. Извлечённый Adventure содержит 115 стен, один свет, чёрную подложку и включённое зрение. Пути и SHA-256: Data/satoshi-publisher/artifacts/satoshi-clearing-0.3.1.zip — 32 904 074 байта, 1285d3828488a5739a9594529b0f1bdc9bd397ba77faf4d44dd110b9a421eaa5; Data/satoshi-publisher/artifacts/satoshi-fx-0.2.1.zip — 15 826 байт, bc99114364742ecd25a473b008e34d0a32df5f47d983fb262fb8bb088770f9ac. Чистый импорт/браузерный QA ещё не выполнены. Повторный запуск build.mjs не требуется. Не публиковать архивы или обновлять stable manifest до разрешения и проверки прав. GitHub Satoshi-Modules/main остаётся старым исходником, синхронизация кандидатов после QA. Действующие модули, мир и сервис Foundry не изменены; отдельное GM-действие чёрной подложки в существующей сцене ещё не подтверждено.

Подготовка чистой установки: по явному поручению владельца старые каталоги Data/modules/satoshi-clearing (0.3.0) и Data/modules/satoshi-fx (0.2.0) перенесены целиком, без удаления оригиналов, в Data/satoshi-hotfix-backup-20261202/pre-clean-install-0.3.1/. Манифесты резервных копий повторно прочитаны; проверка Data/modules по satoshi-* показывает только satoshi-live. Новые ZIP в artifacts сохранены и проверены по размеру перед переносом. Другие модули, мир, сцены, прегены, портреты и настройки не изменялись. Исходные PNG/MP4 и старые документы сохраняются в резервной папке. Foundry не перезапускался; в открытом клиенте возможны отсутствующие ресурсы, а список пакетов может быть кэширован. Владелец планирует записать новые версии самостоятельно. Перед запуском карты заново установить оба модуля и перечитать список пакетов из Setup; повторный импорт Adventure не должен затирать пользовательскую сцену без решения владельца. Старые версии не считать установленными на диске после переноса. Публичные манифесты и архивы не изменены.

Разрешение публикации: владелец явно согласовал публичное распространение обоих точных архивов 0.3.1/0.2.1 и обновление установочных ссылок. Сопоставлены 17 источников Pixabay по именам и asset ID, просмотрены страницы с Content License и действующие условия https://pixabay.com/service/terms/ (раздел 5). Использование звуков рассматривается только как часть оригинального интерактивного приключения, не самостоятельная раздача/перепродажа аудио. Визуалы и звук костра из предоставленных проектом материалов включены на основании разрешения владельца; индивидуальные download certificates и независимое доказательство прав на все исходные генерации не получены. Зафиксированы ссылки, кредиты и ограничение в modules/satoshi-clearing/THIRD_PARTY_ASSETS.md на GitHub и Data/satoshi-publisher/final-build-0.3.1/THIRD_PARTY_ASSETS.md. Коммит исходников обоих модулей Satoshi-Modules/main: 7d2f6bf19bddee71b5bc6782b0ba8c9445548131 (14 текстовых исходников и документ кредитов, без бинарных медиа и частных документов). Точные ранее одобренные ZIP не перепаковывались; их README сохраняет исторический текст кандидата. Два пустых черновика релиза созданы и подтверждены по GitHub ID. Загрузка FX не удалась из-за ошибки поиска draft в Publisher 0.1.0; подготовлено исправление 0.1.1, см. §4.1.1. После установки 0.1.1 оба релиза опубликованы с исходного коммита 7d2f6bf19bddee71b5bc6782b0ba8c9445548131. Map Effects & Director 0.2.1: satoshi-fx-0.2.1.zip, 15 826 байт, SHA-256 bc99114364742ecd25a473b008e34d0a32df5f47d983fb262fb8bb088770f9ac; Three Trails Clearing 0.3.1: satoshi-clearing-0.3.1.zip, 32 904 074 байта, SHA-256 1285d3828488a5739a9594529b0f1bdc9bd397ba77faf4d44dd110b9a421eaa5. Digest GitHub подтверждён; контрольные публичные скачивания, распаковка 11/44 файлов и проверка манифестов выполнены в Data/satoshi-publisher/verification/published-20261202/. Коммит install 2a0b3b6eea10432e0479211ee0352399d2af40f0 атомарно обновил оба стабильных и два версионных манифеста. Проверенные URL: https://raw.githubusercontent.com/hauquynhgiao980-prog/Satoshi-Modules/install/satoshi-fx/module.json и https://raw.githubusercontent.com/hauquynhgiao980-prog/Satoshi-Modules/install/satoshi-clearing/module.json. Порядок установки: сначала FX, затем Clearing. Публикация не заменяет браузерную проверку и чистый импорт; в действующий мир ничего не установлено, служба Foundry не перезапускалась.

Приёмка опубликованной сборки: 2026-12-02 владелец сообщил «Все работает. Делаем следующие корректировки карты». На VDS повторным чтением манифестов подтверждены установленные Three Trails Clearing 0.3.1 и Map Effects & Director 0.2.1; свежий status.json подтвердил обе версии среди активных модулей мира warhammer, просмотр Scene.SatClearScene001 с геометрией 2544×1904, сеткой 200 px / 5 ft, 115 стенами, одним источником света, четырьмя звуковыми источниками, без токенов, плиток и регионов. Сцена на момент проверки не активирована для игроков. Это подтверждение общей работоспособности владельцем и фактической установки, не независимый покадровый визуальный QA и не доказательство каждого теста чистого импорта. Зафиксировать опубликованные архивы 0.3.1/0.2.1 как контрольную рабочую версию. Новые корректировки выполнять отдельными локальными патчами с резервными копиями; конкретные изменения согласовывать, геометрию и оригиналы сохранять, опубликованные архивы не заменять. В момент проверки Live занят другим запросом на подтверждение; его не изменяли. Игровые документы, файлы модулей и служба Foundry не изменены.

### 8.5. Готовые персонажи первого уровня

Ранее в мире созданы пять отдельных Actor типа character из штатного компендиума системы D&D 5e `dnd5e.heroes` (Готовые персонажи SRD, редакция 2014). Этот прежний набор сохранён отдельно; для русскоязычных игр по D&D 2024 использовать основной набор из раздела 8.7. Источник прочитан через Satoshi Live; классы и уровни проверены перед созданием и после импорта. Не использованы прегены «Непреклонного». Папка: «Мастерская Сатоши — прегены 1 уровня». Персонажи не назначены игрокам, на сцену автоматически не размещены; сохранены исходные вложенные предметы, способности, характеристики и токены.

| Имя | Раса | Класс | Уровень | ОЗ |
| --- | --- | --- | --- | --- |
| Рэндал | Человек | Воин | 1 | 12 |
| Занна | Гном | Волшебник | 1 | 8 |
| Акра | Драконорождённый | Жрец | 1 | 9 |
| Рисвинн | Дварф | Плут | 1 | 11 |
| Квиллате | Эльф | Следопыт | 1 | 12 |

Импорт подтверждён результатом GM-действия. Флаг satoshi-clearing.pregenSource хранит UUID исходного героя, satoshi-clearing.pregenSet=srd-level-1 предотвращает дублирование при повторной калибровке/импорте. Пока это документы мира, а не новый compiled pack в архиве карты. Для будущего релиза предусмотреть штатный импорт из системного компендиума и проверить лицензии до включения любых сторонних портретов в пакет.

### 8.6. Десять прегенов D&D 2024 (SRD 5.2; прежний англоязычный набор)

2026-12-02 через штатный Foundry API и подтверждённое GM-действие Satoshi Live созданы 10 новых Actor типа character из компендиума `dnd5e.actors24`. Источник содержит 12 штатных героев первого уровня. Выбраны десять разных классов; монах и чародей не входят в этот набор. Использованы готовые листы системы, а не заново сгенерированные механики. Имена актёров и прототипов токенов транслитерированы на русский; названия и описания встроенных предметов сохранены из источника. Папка: «Мастерская Сатоши — прегены D&D 2024».

| Имя | Раса | Класс | Происхождение (как в источнике) | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Рэндал | Человек | Воин | Soldier | 16/8/16/10/13/12 | 13 | 17 | 0 |
| Меррик | Голиаф | Варвар | Vigilante | 17/14/14/8/10/12 | 14 | 14 | 0 |
| Краск | Орк | Паладин | Local Champion | 17/8/14/10/12/14 | 12 | 18 | 2 |
| Квиллате | Лесной эльф | Следопыт | Monster Hunter | 8/17/14/10/14/12 | 12 | 15 | 5 |
| Рисвинн | Дварф | Плут | Bureaucrat | 10/17/14/14/12/8 | 11 | 14 | 0 |
| Акра | Драконорождённый | Жрец | Acolyte | 13/8/14/14/16/10 | 10 | 14 | 10 |
| Аот | Человек | Друид | Recluse | 10/14/14/12/17/8 | 10 | 15 | 7 |
| Бейро | Высший эльф | Бард | Musician | 8/14/14/12/8/17 | 10 | 13 | 10 |
| Занна | Скальный гном | Волшебник | Sage | 8/14/14/17/12/10 | 8 | 12 | 14 |
| Сефрис | Дроу | Колдун | Criminal | 12/14/16/10/8/15 | 11 | 13 | 5 |

Все 10 героев имеют уровень 1, бонус мастерства +2, классы, расы и происхождения с маркировкой правил 2024. Прочитаны после создания; подтверждено совпадение характеристик, ОЗ, КД, количества и идентификаторов вложенных предметов, числа способностей, заклинаний и снаряжения с источником. Число заклинаний в листе не равно числу подготовленных заклинаний или ячеек. Прототипы токенов связаны с Actor; стандартное владение NONE, назначения игрокам и автоматическое размещение на сцене не выполнялись.

Первый запуск остановился до создания актёров: у штатной Занны предмет Spellbook (loot) имел маркировку SRD 5.2 / rules 2014. Во втором подтверждённом действии для единственного известного предмета в создаваемой копии обновлены маркировка и описание книги по правилам 2024; вес, цена, embedded ID, прочие предметы и исходный компендиум сохранены. Повторный запуск вернул created=10, verified=10. Скрипт `Data/satoshi-live/actions/pregens-2024-ten-v2.js`, SHA-256 `d75ed759b1d60ba89ab59755410fb1c2db2db9acba309ea659210c31ae0e75da`. Синтаксис и read-back кода проверены. Флаги `satoshi-clearing.pregenSet=srd-2024-level-1` и `pregenSource` обеспечивают защиту от повторного создания того же набора. Прежние пять прегенов, чужие актёры, сцены, пользователи, настройки и системные компендиумы не изменены.

Это документы мира, не выпущенный модуль и не собранный компендиум. Визуальный QA портретов и токенов, проверка бросков и заклинаний на клиенте, а также индивидуальная проверка лицензий перед распространением ещё требуются. В частности, у Рисвинн (дварф) исходный путь токена содержит имя RogueHalfling.webp; внешний вид токена нужно проверить, не заменяя автоматически.

### 8.7. Русскоязычные прегены Fifthpendium — основной набор D&D 2024

2026-12-02 на запрос владельца пересобраны десять героев первого уровня на основе установленного и активированного Fifthpendium 5.5.5.5 (Foundry 13.351, dnd5e 5.3.3). Для русскоязычной игры использовать папку «Мастерская Сатоши — прегены Fifthpendium 2024». Системный SRD-набор из раздела 8.6 и прежние пять героев сохранены отдельно; английские листы не переименованы и не удалены. Новые Actor созданы штатным API только после проверки всех десяти черновиков. Использованы оригинальные русскоязычные документы установленного Fifthpendium с маркировкой rules 2024, включая класс, вид, предысторию, продвижения, способности, заклинания, стартовые комплекты и вложенное содержимое снаряжения. Не использованы документы «Непреклонного». Русские имена, прежние портреты и прототипы токенов сохранены. Выбраны стандартный массив характеристик 15/14/13/12/10/8, бонусы предыстории; предыстории заменены на доступные варианты PHB 2024. Идентификаторы видов эльфа и гнома теперь общие, родословные реализуются через продвижения. Бейро и Сефрис имеют изменённое распределение характеристик. 

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Рэндал | Человек | Воин | Солдат | 16/8/16/10/13/12 | 13 | 17 | 0 | 18 |
| Меррик | Голиаф | Варвар | Солдат | 17/14/14/8/10/12 | 14 | 14 | 0 | 29 |
| Краск | Орк | Паладин | Дворянин | 17/8/14/10/12/14 | 12 | 18 | 2 | 38 |
| Квиллате | Эльф | Следопыт | Проводник | 8/17/14/10/14/12 | 12 | 15 | 7 | 10 |
| Рисвинн | Дварф | Плут | Писарь | 10/17/14/14/12/8 | 11 | 14 | 0 | 31 |
| Акра | Драконорождённый | Жрец | Послушник | 13/8/14/14/16/10 | 10 | 14 | 10 | 15 |
| Аот | Человек | Друид | Отшельник | 10/14/14/12/17/8 | 10 | 15 | 7 | 25 |
| Бейро | Эльф | Бард | Артист | 8/14/14/12/10/17 | 10 | 13 | 8 | 30 |
| Занна | Гном | Волшебник | Мудрец | 8/14/14/17/12/10 | 8 | 12 | 14 | 13 |
| Сефрис | Эльф | Колдун | Преступник | 12/14/16/10/8/15 | 11 | 13 | 5 | 31 |

Предварительный аудит: 10 героев, 6 Item-компендиумов, 2260 индексированных записей, 195 уникальных позиций старого набора; 140 имели прямое соответствие по типу и идентификатору, 55 не имели, 20 имели несколько кандидатов. Поэтому выполнена нативная пересборка, а не механическая замена названий. Первый запуск подготовил семь черновиков, но не создал ни одного Actor из-за ошибки фильтрации выбора заклинаний барда, волшебника и колдуна. Исправлен разбор ограничений уровня ItemChoice; повторный подтверждённый запуск завершился 13:38:44 UTC: created=10, verified=10, mismatches=[], oldActorsPreserved=10. Скрипт `Data/satoshi-live/actions/pregens-fifthpendium-native-v2.js`, SHA-256 `f7c14b3b0e02482a1bbe5f3143f5d886037b54ad66df9454d96bf06ecda45b40`. Проверены синтаксис и read-back, уровень 1, бонус мастерства +2, ОЗ, КД, количество вложенных документов и принадлежность источников к Fifthpendium / 2024. При предварительной проверке все имена вложенных документов содержали кириллицу; штатные английские подсказки в квадратных скобках допустимы. Защита от дублей: `satoshi-clearing.pregenSet=fifthpendium-2024-level-1` и отдельная управляемая папка.

Ограничения: механические броски, фактическое отображение листов и описаний, выбранные родословные, подготовленные заклинания, полнота продвижений и переход на второй уровень требуют игрового QA. Число заклинаний в листе не равно числу подготовленных или ячеек. Сцены, пользователи, настройки и исходные компендиумы не менялись, игрокам персонажи не назначены. Набор остаётся локальными документами мира; сторонние материалы Fifthpendium не включать в публичный GitHub или релиз модуля без проверки прав на распространение.

### 8.8. Портреты и токены русскоязычных прегенов

2026-12-02 назначены первые пять пар оригинальных сгенерированных иллюстраций в едином живописном тёмно-фэнтезийном стиле. Рабочий каталог `Data/satoshi-assets/pregens/fifthpendium-2024/v1/`: `portraits/`, `tokens/`, `originals/`. Портреты 1086×1448, круглые токены 1254×1254 с альфа-каналом, WebP Q92; геометрия оригиналов не изменялась. Сохранены десять исходных PNG. Конвертация Satoshi Media: 27 069 438 → 4 077 482 байт рабочего набора (84,9% экономии). У всех десяти производных проверены SHA-256 после переноса, а в GM-действии также декодирование браузером, размеры, хеш и прозрачные углы токенов. Из-за слегка неполной непрозрачности центральных пикселей исходного изображения первая проверка exact alpha=255 остановилась до изменения Actor; во второй версии проверяется практически непрозрачная внутренняя область (alpha≥250) и прозрачные углы (alpha=0).

| Герой | Портрет | Токен |
| --- | --- | --- |
| Рэндал | `rendal.webp` | `rendal.webp` |
| Меррик | `merric.webp` | `merric.webp` |
| Краск | `krusk.webp` | `krusk.webp` |
| Квиллате | `quillathe.webp` | `quillathe.webp` |
| Рисвинн | `riswynn.webp` | `riswynn.webp` |

Изменены только пять Actor с флагом `satoshi-clearing.pregenSet=fifthpendium-2024-level-1` в папке русскоязычных прегенов. Использованы отдельные изображения Actor.img и prototypeToken.texture.src, масштаб текстуры 1×1, штатная динамическая рамка отключена во избежание двойного обрамления. Предыдущие ссылки и масштаб сохранены во флаге `satoshi-clearing.pregenArtBackupV1`. Скрипт `Data/satoshi-live/actions/pregens-fifthpendium-art-first-five-v2.js`, SHA-256 `be4e50f8e39c942a34713f9669b0e3a19b8e9743d4e32729b1d59e61b6cff12d`. Результат подтверждён: updated=5, verified=5, завершение 15:56:54 UTC. Сцены, другие актёры, игровые характеристики и назначения игрокам не изменены. Уже размещённые токены не мигрировали; требуется визуальный QA на сцене. 

**Вторая пятёрка — завершена 2026-12-02.** Архив `SATOSHI_PREGENS_ART_V2.zip` (20 108 281 байт, SHA-256 `6bbf093039199cfd7e05a0f74d513cae7eff123e51a225e65057f1bf0346cc1f`) загружен и распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v2/`. Сохранены исходники, исходная панель из четырёх портретов, предыдущий вариант Аота и manifest.json с контрольными суммами. Токены вручную собраны из соответствующих портретов: круговая маска, индивидуальная рамка, WebP 1254×1254 с альфа-каналом. Четыре портрета вырезаны из общей панели без искусственного увеличения. 

| Герой | Портрет | Токен | Размер портрета |
| --- | --- | --- | --- |
| Акра | `akra.webp` | `akra.webp` | 1086×1448 |
| Аот | `aoth.webp` | `aoth.webp` | 534×712 |
| Бейро | `beiro.webp` | `beiro.webp` | 534×712 |
| Занна | `zanna.webp` | `zanna.webp` | 534×712 |
| Сефрис | `sefris.webp` | `sefris.webp` | 534×712 |

Все десять файлов проверены по SHA-256 после распаковки, затем непосредственно в браузере GM проверены декодирование, размеры, прозрачные углы и непрозрачность внутренней области токенов. Первая попытка остановилась из-за слишком строгой проверки состава/расположения управляемой папки без изменения Actor. Исправленная версия находит пять уникальных целей по флагу набора, точному имени и классу из Fifthpendium с rules 2024, независимо от папки и уровня. Действие `Data/satoshi-live/actions/pregens-fifthpendium-art-second-five-v2.js`, SHA-256 `83da897b46eef9c3213053826cfafd2270c9e3df26c7dbb7f4c0b45e4f2b89bb`: updated=5, verified=5, managedCount=10, завершено 16:27:08 UTC. Сохранены предыдущие ссылки, масштаб и состояние рамки во флаге `satoshi-clearing.pregenArtBackupV2`. Первые пять героев не изменены; масштаб новых текстур 1×1, штатная динамическая рамка отключена. Все десять прегенов получили свои портреты и прототипы токенов по двум подтверждённым операциям. Уже размещённые на сценах токены не мигрировали, визуальный QA в игре остаётся.

### 8.9. Третья пятёрка — расширение основного набора до 15 героев

2026-12-02 добавлены пять новых русскоязычных прегенов первого уровня в существующую папку «Мастерская Сатоши — прегены Fifthpendium 2024». Четыре класса/персонажа используют PHB 2024, Торвальд — нативный Артефактор из EFotA (rules 2024). Источник Fifthpendium 5.5.5.5, dnd5e 5.3.3. Первые десять героев и прежние наборы не менялись. Выбраны стандартный массив характеристик, бонусы предысторий, подходящие стартовые комплекты, языки, навыки и краткие биографии; сохранены штатные документы и продвижения.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Финник | Полурослик [Halfling] | Монах | Моряк [Sailor] | 10/17/13/8/15/12 | 9 | 15 | 0 | 31 |
| Вейра | Тифлинг [Tiefling] | Чародей | Шарлатан [Charlatan] | 8/14/14/12/10/17 | 8 | 12 | 8 | 43 |
| Торвальд | Дварф [Dwarf] | Артефактор | Ремесленник [Artisan] | 10/14/14/17/12/8 | 11 | 14 | 5 | 48 |
| Элиара | Аасимар [Aasimar] | Паладин | Дворянин [Noble] | 16/10/13/8/12/16 | 11 | 18 | 3 | 38 |
| Варгаш | Драконорождённый [Dragonborn] | Следопыт | Проводник [Guide] | 10/17/13/8/15/12 | 11 | 15 | 6 | 10 |

Архив `SATOSHI_PREGENS_ART_V3.zip` (27 753 412 байт, SHA-256 `f58a91cc939b4d46681fa2cb562eb3f4f86f5610e0d83eb9c1e397d544fa7639`) сохранён в `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v3/` (21 файл). Исходники и manifest.json сохранены. Портреты 1086×1448, вручную собранные круглые токены 1254×1254 с индивидуальными рамками, WebP с прозрачным фоном у токенов. Все десять рабочих изображений проверены по SHA-256 и декодированы в браузере GM; проверены размеры, прозрачные углы и непрозрачная внутренняя область токенов.

| Герой | Портрет | Токен |
| --- | --- | --- |
| Финник | `finnik.webp` | `finnik.webp` |
| Вейра | `veyra.webp` | `veyra.webp` |
| Торвальд | `torvald.webp` | `torvald.webp` |
| Элиара | `eliara.webp` | `eliara.webp` |
| Варгаш | `vargash.webp` | `vargash.webp` |

Две предварительные попытки сборки завершились без создания Actor: первая не нашла подходящие заговоры через реестр spellLists для артефактора, вторая ошибочно считала все заговоры из списка вместо двух выбранных через классовое продвижение. Исправление использует непосредственно нативную страницу списка заклинаний Fifthpendium для Артефактора и проверяет отдельные записи ItemChoice, два подготовленных заклинания первого уровня, источники, отсутствие дублей. Реестр системы и исходные компендиумы не менялись. Проверенный набор Торвальда: выбранные заговоры Брызги кислоты [Acid Splash], Фокусы [Prestidigitation], подготовленные заклинания Лечение ран [Cure Wounds], Намасливание [Grease], дополнительный заговор Починка [Mending] не расходует выбор двух заговоров.

Действие `Data/satoshi-live/actions/pregens-fifthpendium-third-five-v3.js`, SHA-256 `410c71e088bbd0cbd4fcde22aed4407db6b1847b8fbbf2ec0b9b798f997b444c`: завершено 17:22:35 UTC, created=5, verified=5, mismatches=[], oldActorsPreserved=10, managedCount=15, artVerified=5. Проверены чтение сохранённых Actor, уровень 1, бонус мастерства +2, характеристики, ОЗ, КД, число документов, их нативные источники, изображения и аудит заклинаний артефактора. Для Вейры подтверждено инфернальное наследие, для Варгаша — серебряное драконье наследие. Маркеры `satoshi-clearing.pregenSet=fifthpendium-2024-level-1`, `satoshi-clearing.pregenBatch=third-five-v3`, artVersion=v3; защита от дублей. Сцены не изменены, игрокам персонажи не назначены. Все 15 героев оформлены. Визуальный QA, броски, дальнейшие продвижения и проверка прав перед распространением остаются.

### 8.10. Четвёртая пятёрка — расширение основного набора до 20 героев

2026-12-02 добавлены пять русскоязычных прегенов первого уровня в существующую папку «Мастерская Сатоши — прегены Fifthpendium 2024». Источник — нативные документы PHB 2024 из Fifthpendium 5.5.5.5, dnd5e 5.3.3. Первые пятнадцать героев и прежние наборы не менялись. Распределение стандартного массива характеристик, предыстории, языки, навыки, биографии и стартовое снаряжение подобраны по образам героев; дорогие доспехи с иллюстраций не выдавались автоматически.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Брандор | Человек [Human] | Воин | Стражник [Guard] | 17/10/14/12/14/8 | 12 | 17 | 0 | 16 |
| Мириэль | Эльф [Elf] | Жрец | Послушник [Acolyte] | 10/14/13/13/17/8 | 9 | 17 | 12 | 15 |
| Доррик | Дварф [Dwarf] | Плут | Преступник [Criminal] | 10/17/14/14/12/8 | 11 | 14 | 0 | 24 |
| Ваэлис | Тифлинг [Tiefling] | Монах | Бродяга [Wayfarer] | 10/16/13/8/16/12 | 9 | 16 | 2 | 27 |
| Олена | Орк [Orc] | Волшебник | Мудрец [Sage] | 10/14/14/17/12/8 | 8 | 12 | 12 | 13 |

Архив `SATOSHI_PREGENS_ART_V4.zip` (26 551 602 байт, SHA-256 `24cd6fbc9abc39785750fcc349e496a9e65867ae9746f5385a2533b81a9095ea`) сохранён в `Data/satoshi-publisher/inbox/` и библиотеке владельца, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v4/` (22 файла: originals, portraits, tokens, manifest.json, prompts.md). Ошибочные сгенерированные варианты токенов не назначались: для каждого героя токен собран вручную из соответствующего портрета. Портреты 1086×1448, токены 1254×1254, WebP, прозрачные углы, индивидуальные рамки (щит, луна, ключ, лотос, книга). Все десять рабочих изображений сверены по SHA-256, декодированию, размерам, прозрачности и непрозрачности внутренней области токенов.

| Герой | Портрет | Токен |
| --- | --- | --- |
| Брандор | `brandor.webp` | `brandor.webp` |
| Мириэль | `miriel.webp` | `miriel.webp` |
| Доррик | `dorrik.webp` | `dorrik.webp` |
| Ваэлис | `vaelis.webp` | `vaelis.webp` |
| Олена | `olena.webp` | `olena.webp` |

Действие `Data/satoshi-live/actions/pregens-fifthpendium-fourth-five-v1.js`, SHA-256 `af4f89e4b8d5abe12d360749846d4fafc31447609c1e7e805f6f90a16452df76`: завершено 17:35:35 UTC; created=5, verified=5, mismatches=[], oldActorsPreserved=15, managedCount=20, artVerified=5. Проверены сохранённые Actor, уровень 1, бонус мастерства +2, характеристики, ОЗ, КД, количество вложенных документов, нативные источники rules 2024, ссылки портретов и прототипов токенов. У Ваэлис подтверждено инфернальное наследие; у Мириэль выбран нативный документ с названием «Лесной эльф» и идентификатором drou. Это несоответствие идентификатора названию исходного документа не исправлялось; фактическое действие наследия требует игрового QA. Маркеры `satoshi-clearing.pregenSet=fifthpendium-2024-level-1`, `satoshi-clearing.pregenBatch=fourth-five-v4`, artVersion=v4. Все двадцать героев оформлены, сцены не менялись, игрокам персонажи не назначены. Визуальный QA, броски, дальнейшие продвижения и проверка прав перед распространением остаются.

### 8.11. Пятая пятёрка — расширение основного набора до 25 героев

2026-12-02 добавлены пять русскоязычных прегенов первого уровня в существующую папку «Мастерская Сатоши — прегены Fifthpendium 2024». Источник — нативные документы PHB 2024 из Fifthpendium 5.5.5.5, dnd5e 5.3.3. Первые двадцать героев и прежние наборы не менялись. Стандартный массив характеристик, предыстории, языки, навыки, биографии и штатные стартовые комплекты подобраны по образам героев.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Бруна | Орк [Orc] | Варвар | Солдат [Soldier] | 17/13/15/8/12/10 | 14 | 13 | 0 | 29 |
| Лианна | Полурослик [Halfling] | Бард | Артист [Entertainer] | 8/15/13/12/10/17 | 9 | 13 | 6 | 30 |
| Нивар | Гном [Gnome] | Колдун | Шарлатан [Charlatan] | 8/14/14/12/10/17 | 10 | 13 | 11 | 30 |
| Дариан | Человек [Human] | Чародей | Дворянин [Noble] | 8/14/13/13/10/17 | 7 | 12 | 6 | 57 |
| Таррок | Голиаф [Goliath] | Друид | Отшельник [Hermit] | 12/10/15/13/17/8 | 10 | 13 | 7 | 25 |

Архив `SATOSHI_PREGENS_ART_V5.zip` (24 961 574 байта, SHA-256 `9b48895671f2a65a7e7a5530eb005db4472c226eda4948371f45ddc3aac2aa99`) сохранён в `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v5/` (22 файла: originals, portraits, tokens, manifest.json, prompts.md). Сгенерированные варианты токенов не назначались: каждый токен собран вручную из соответствующего портрета. Портреты 1086×1448, токены 1254×1254, WebP, прозрачные углы, индивидуальные рамки (топор, лира, глаз, снежинка, лист). Все десять рабочих изображений сверены по SHA-256, декодированию, размерам и прозрачности.

| Герой | Портрет | Токен |
| --- | --- | --- |
| Бруна | `bruna.webp` | `bruna.webp` |
| Лианна | `lianna.webp` | `lianna.webp` |
| Нивар | `nivar.webp` | `nivar.webp` |
| Дариан | `darian.webp` | `darian.webp` |
| Таррок | `tarrok.webp` | `tarrok.webp` |

Действие `Data/satoshi-live/actions/pregens-fifthpendium-fifth-five-v1.js`, SHA-256 `a80784a636594529909e155802051d1eff86bd78291c1c2bf949efec3d518760`: завершено 2026-12-02 18:32:24 UTC; created=5, verified=5, mismatches=[], oldActorsPreserved=20, managedCount=25, artVerified=5. Проверены сохранённые Actor, уровень 1, бонус мастерства +2, характеристики, ОЗ, КД, количество вложенных документов, нативные источники rules 2024, ссылки портретов и прототипов токенов. У Нивара подтверждена родословная лесного гнома, у Таррока — выносливость каменного великана. Маркеры `satoshi-clearing.pregenSet=fifthpendium-2024-level-1`, `satoshi-clearing.pregenBatch=fifth-five-v5`, artVersion=v5. Все двадцать пять героев оформлены, сцены не менялись, игрокам персонажи не назначены. Повторный запуск 2026-12-03 не потребовался: исходный отчёт подтверждает успешную операцию. Визуальный QA, броски, дальнейшие продвижения и проверка прав перед распространением остаются.

### 8.12. Шестая пятёрка — 30 героев

2026-12-03 созданы пять русскоязычных прегенов первого уровня в существующей папке «Мастерская Сатоши — прегены Fifthpendium 2024». Источник — нативные документы PHB 2024 из Fifthpendium 5.5.5.5, dnd5e 5.3.3. Первые 25 героев сохранены без изменений.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Серафина | Аасимар [Aasimar] | Бард | Артист [Entertainer] | 8/15/13/12/10/17 | 9 | 13 | 7 | 30 |
| Келдрак | Драконорождённый [Dragonborn] | Воин | Солдат [Soldier] | 17/10/15/8/13/12 | 12 | 17 | 0 | 18 |
| Морвен | Эльф [Elf] | Жрец | Послушник [Acolyte] | 10/14/13/13/17/8 | 9 | 17 | 12 | 15 |
| Тибальт | Эльф [Elf] | Плут | Шарлатан [Charlatan] | 8/17/14/10/12/14 | 10 | 14 | 2 | 23 |
| Ысра | Гном [Gnome] | Волшебник | Мудрец [Sage] | 8/14/14/17/12/10 | 8 | 12 | 14 | 13 |

Архив `SATOSHI_PREGENS_ART_V6.zip` (39 195 497 байт, SHA-256 `e9651451bd624eaa5acdd95bf047f77cdc74dca4091b5231c3b2bc5cb54030f2`) сохранён в `Data/satoshi-publisher/inbox/` и библиотеке владельца, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v6/` (27 файлов). Оригиналы, промты, manifest.json и сгенерированные варианты токенов сохранены; рабочие круглые токены собраны из точных кропов соответствующих портретов, с индивидуальными рамками. Портреты 1086×1448, токены 1254×1254, WebP с прозрачными углами и непрозрачной внутренней областью. Все десять рабочих изображений сверены по SHA-256 и декодированы в браузере GM.

| Герой | Портрет | Токен |
| --- | --- | --- |
| Серафина | `serafina.webp` | `serafina.webp` |
| Келдрак | `keldrak.webp` | `keldrak.webp` |
| Морвен | `morven.webp` | `morven.webp` |
| Тибальт | `tibalt.webp` | `tibalt.webp` |
| Ысра | `ysra.webp` | `ysra.webp` |

Действие `Data/satoshi-live/actions/pregens-fifthpendium-sixth-five-v1.js`, SHA-256 `094286f5791845316a13beb43d17f5e73a32086f763b973532d005dd1edc9b3d`: завершено 2026-12-03T06:26:41.509Z, created=5, verified=5, mismatches=[], oldActorsPreserved=25, managedCount=30, artVerified=5. Проверены сохранённые Actor, уровень, бонус мастерства +2, характеристики, ОЗ, КД, количество вложенных документов, нативные источники rules 2024 и изображения. У Келдрака подтверждено наследие бронзового дракона, у Морвен — Дроу, у Ысры — лесной гном. У Тибальта документ «Высший эльф» имеет внутренний идентификатор drou, аналогичная особенность исходного Fifthpendium ранее отмечалась у Мириэль; требуется проверка механики, исходный компендиум не менялся. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=sixth-five-v6, artVersion=v6. Сцены не менялись, игрокам персонажи не назначены.

### 8.13. Седьмая пятёрка — 35 героев

2026-12-03 подготовлены портреты и точные круговые кропы Алтеи (аасимар-паладин, дворянин), Фаррена (человек-следопыт, проводник), Рука (дварф-варвар, солдат), Селис (тифлинг-колдунья, шарлатан) и Нима (лесной гном-монах, бродяга). Исходный портрет Фаррена восстановлен из отдельного вложения из-за совпадения имени файла с вариантом токена. Портреты 1086×1448 без изменения размеров, токены 1254×1254, WebP Q92, индивидуальные рамки (солнце, лук, топор, луна, лотос), прозрачные углы и непрозрачная внутренняя область проверены локально. Сгенерированные медальоны сохранены как references, в рабочие токены не назначаются. prompts.md содержит восстановленные описания образов, а не точные исходные запросы генератора.

Архив `SATOSHI_PREGENS_ART_V7.zip` (29 608 238 байт, SHA-256 `818068b31035accc3e3679792d932b2008637319fc7db8af48c8b8ed26940241`) сохранён в библиотеке владельца и `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v7/` (22 файла). SHA-256 всех десяти рабочих изображений проверены после распаковки. Подготовлено действие `Data/satoshi-live/actions/pregens-fifthpendium-seventh-five-v1.js`, SHA-256 `c1a1ddcd6ae6315d9fb6f4a964612cd038103c7959ab90cb5b401d6d473100a2`, синтаксис и read-back проверены. Создание листов успешно завершено 2026-12-03T07:32:37.465Z: created=5, verified=5, mismatches=[], oldActorsPreserved=30, managedCount=35, artVerified=5. Проверены сохранённые Actor первого уровня, бонус мастерства +2, характеристики, ОЗ, КД, количество документов, нативные источники rules 2024, портреты и прототипы токенов. У Нима подтверждён документ наследия лесного гнома. Сцены не изменены, игрокам персонажи не назначены. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=seventh-five-v7, artVersion=v7.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Алтея | Аасимар [Aasimar] | Паладин | Дворянин [Noble] | 17/10/14/8/12/14 | 12 | 18 | 3 | 38 |
| Фаррен | Человек [Human] | Следопыт | Проводник [Guide] | 10/17/13/8/15/12 | 11 | 15 | 6 | 10 |
| Рук | Дварф [Dwarf] | Варвар | Солдат [Soldier] | 17/13/15/8/12/10 | 15 | 13 | 0 | 29 |
| Селис | Тифлинг [Tiefling] | Колдун | Шарлатан [Charlatan] | 8/14/14/12/10/17 | 10 | 13 | 11 | 30 |
| Ним | Гном [Gnome] | Монах | Бродяга [Wayfarer] | 10/17/13/8/15/12 | 9 | 15 | 2 | 27 |

### 8.14. Восьмая пятёрка — 40 героев

2026-12-03 подготовлены пять отдельных портретов: Грета (дварф-жрец, послушник), Раван (чёрный драконорождённый-колдун, шарлатан), Ильвен (лесная эльфийка-следопыт, проводник), Брам (человек-артефактор, ремесленник), Тесса (полурослик-плут, преступник). Все планируются первого уровня из нативных источников Fifthpendium 5.5.5.5 (PHB 2024, артефактор EFotA), dnd5e 5.3.3. Тема кузни Греты — образ жрицы, не назначенный преждевременно подкласс. Подбор предысторий, стандартного массива характеристик, языков, навыков, стартового снаряжения и биографий выполнен по портретам. Для Брама применяется ранее проверенный нативный алгоритм подбора и аудита заклинаний артефактора.

Портреты 1086×1448 без изменения размеров, токены 1254×1254, WebP Q92, точно вырезанные из соответствующих портретов, с вручную нарисованными металлическими рамками (наковальня, глаз, лук, шестерёнка, ключ). Перепутанные сгенерированные медальоны оставлены только в references. Проверены декодирование, размеры, прозрачные углы и непрозрачная внутренняя область; исходные PNG сохранены без изменения. prompts.md содержит восстановленные описания образов, не дословные запросы генератора.

Архив `SATOSHI_PREGENS_ART_V8.zip` (26 988 609 байт, SHA-256 `5501c2f64d4f7ea0ab714d0eec289c17f8f25e40fa6944a1d2fc1e2f63692179`) сохранён в библиотеке владельца и `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v8/` (22 файла). SHA-256 всех десяти рабочих изображений совпадают с manifest.json. Подготовлено действие `Data/satoshi-live/actions/pregens-fifthpendium-eighth-five-v1.js`, SHA-256 `b3ad2262918b5e8518d2e6af629faf6736142b83ba5b2b3cc4627b2c939102c8`, проверены синтаксис и read-back. Создание листов успешно завершено 2026-12-03T08:09:48.768Z: created=5, verified=5, mismatches=[], oldActorsPreserved=35, managedCount=40, artVerified=5. Проверены сохранённые Actor первого уровня, бонус мастерства +2, характеристики, ОЗ, КД, количество документов, нативные источники rules 2024, портреты и прототипы токенов. У Равана подтверждено наследие чёрного дракона, у Ильвен — документ «Лесной эльф» с внутренним идентификатором drou; механика наследия остаётся предметом QA, как у Мириэль и Тибальта. У Брама проверены два выбранных заговора (Брызги кислоты [Acid Splash], Фокусы [Prestidigitation]), два подготовленных заклинания (Лечение ран [Cure Wounds], Намасливание [Grease]) и отдельная «Починка». Сцены не изменены, игрокам персонажи не назначены. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=eighth-five-v8, artVersion=v8.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Грета | Дварф [Dwarf] | Жрец | Послушник [Acolyte] | 13/10/14/13/17/8 | 11 | 15 | 10 | 15 |
| Раван | Драконорождённый [Dragonborn] | Колдун | Шарлатан [Charlatan] | 8/14/14/12/10/17 | 10 | 13 | 9 | 30 |
| Ильвен | Эльф [Elf] | Следопыт | Проводник [Guide] | 10/17/13/8/15/12 | 11 | 15 | 7 | 10 |
| Брам | Человек [Human] | Артефактор | Ремесленник [Artisan] | 10/14/14/17/12/8 | 10 | 14 | 5 | 48 |
| Тесса | Полурослик [Halfling] | Плут | Преступник [Criminal] | 8/17/15/13/12/10 | 10 | 14 | 0 | 24 |

### 8.15. Девятая пятёрка — 45 героев

2026-12-03 подготовлены пять отдельных портретов: Марек (человек-паладин, дворянин), Эшира (орк-чародей, дворянин), Корвин (тифлинг-бард, артист), Бальдур (дварф-следопыт, проводник), Фенна (лесная гномка-друид, отшельник). Все планируются первого уровня из нативных источников PHB 2024, Fifthpendium 5.5.5.5, dnd5e 5.3.3. Характеристики, происхождения, языки, навыки, заклинания, биографии и штатные стартовые комплекты подобраны по образам героев; иллюстрации не означают автоматической выдачи дорогого снаряжения.

Портреты 1086×1448 без изменения размеров, токены 1254×1254, WebP Q92, вручную собранные из точных квадратных кропов соответствующих портретов и металлических рамок (солнце, молния, лира, лук, лист). Исходники Эширы и Фенны восстановлены из отдельных вложений вследствие совпадения имён файлов с вариантами медальонов. Сгенерированные варианты сохранены только в references. Проверены декодирование, размеры, прозрачные углы и непрозрачная внутренняя область, визуальное соответствие портретов и токенов. Оригинальные PNG сохранены, prompts.md содержит восстановленные описания образов, не дословные запросы генератора.

Архив `SATOSHI_PREGENS_ART_V9.zip` (28 441 554 байта, SHA-256 `811df332c24a1f6529fa1e50df38be60a838098b331974a3e2f727f9f02bf22f`) сохранён в библиотеке владельца и `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v9/` (22 файла). SHA-256 всех десяти рабочих изображений совпадают с manifest.json. Подготовлено действие `Data/satoshi-live/actions/pregens-fifthpendium-ninth-five-v1.js`, SHA-256 `6b6142f78e400a01dd2e2f504f7ecee42d2e24f3afaf0a08984a34064f35ae87`, синтаксис и точное повторное чтение проверены. Создание листов успешно завершено 2026-12-03T08:33:39.424Z: created=5, verified=5, mismatches=[], oldActorsPreserved=40, managedCount=45, artVerified=5. Проверены сохранённые Actor первого уровня, бонус мастерства +2, характеристики, ОЗ, КД, количество документов, нативные источники rules 2024, портреты и прототипы токенов. У Фенны подтверждён документ лесного гнома, у Корвина — «Инфернальное наследие» с внутренним идентификатором nasledie-bezdny; фактическая механика наследия остаётся предметом игрового QA. Сцены не изменены, игрокам персонажи не назначены. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=ninth-five-v9, artVersion=v9.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Марек | Человек [Human] | Паладин | Дворянин [Noble] | 17/8/14/10/12/14 | 12 | 18 | 2 | 38 |
| Эшира | Орк [Orc] | Чародей | Дворянин [Noble] | 8/14/13/13/10/17 | 7 | 12 | 6 | 57 |
| Корвин | Тифлинг [Tiefling] | Бард | Артист [Entertainer] | 8/15/13/12/10/17 | 9 | 13 | 8 | 30 |
| Бальдур | Дварф [Dwarf] | Следопыт | Проводник [Guide] | 12/17/14/8/14/10 | 13 | 15 | 6 | 10 |
| Фенна | Гном [Gnome] | Друид | Отшельник [Hermit] | 8/14/14/12/17/10 | 10 | 15 | 10 | 25 |

### 8.16. Десятая пятёрка — 50 героев

2026-12-03 подготовлены пять отдельных портретов: Аурик (человек-воин, стражник), Шая (тифлинг-жрец, послушник), Торбек (дварф-следопыт, проводник), Лиориэль (высшая эльфийка-волшебник, мудрец), Мило (полурослик-бард, артист). Все планируются первого уровня из нативных источников PHB 2024, Fifthpendium 5.5.5.5, dnd5e 5.3.3. Стандартный массив характеристик, происхождения, языки, навыки, заклинания, биографии и штатные стартовые комплекты подобраны по образам героев; иллюстрации не означают автоматической выдачи дорогого снаряжения или преждевременного подкласса.

Портреты 1086×1448 без изменения размеров, токены 1254×1254, WebP Q92, точно вырезанные из соответствующих портретов и вручную собранные с металлическими рамками (щит, луна, лук, книга, лира). Сгенерированные медальоны оставлены только в references, в частности сохранён зелёный костюм оригинала Лиориэль. Исходные PNG сохранены; prompts.md содержит восстановленные описания образов, не дословные запросы генератора. Проверены декодирование, размеры, прозрачные углы, непрозрачная внутренняя область и визуальное соответствие.

Архив `SATOSHI_PREGENS_ART_V10.zip` (28 477 774 байта, SHA-256 `1ebc9907eb589a8f3b8de0e6ee0730c8c7d38ba2e2e75a8bcd5ee09544f9657c`) сохранён в библиотеке владельца и `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v10/` (22 файла). SHA-256 всех десяти рабочих изображений совпадают с manifest.json. Подготовлено действие `Data/satoshi-live/actions/pregens-fifthpendium-tenth-five-v1.js`, SHA-256 `dfefbcc5d17f98e40a807e17b376f50b0c41ad4f071075001f447b9ce39bfe7e`, синтаксис и точное повторное чтение проверены. Создание листов успешно завершено 2026-12-03T09:01:09.412Z: created=5, verified=5, mismatches=[], oldActorsPreserved=45, managedCount=50, artVerified=5. Проверены сохранённые Actor первого уровня, бонус мастерства +2, характеристики, ОЗ, КД, количество документов, нативные источники rules 2024, портреты и прототипы токенов. У Шаи подтверждён документ «Инфернальное наследие» с внутренним идентификатором nasledie-bezdny, у Лиориэль — «Высший эльф» с внутренним идентификатором drou; игровая механика наследия остаётся предметом QA. Сцены не изменены, игрокам персонажи не назначены. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=tenth-five-v10, artVersion=v10.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Аурик | Человек [Human] | Воин | Стражник [Guard] | 17/10/14/12/14/8 | 12 | 17 | 0 | 16 |
| Шая | Тифлинг [Tiefling] | Жрец | Послушник [Acolyte] | 8/14/13/12/17/11 | 9 | 17 | 13 | 15 |
| Торбек | Дварф [Dwarf] | Следопыт | Проводник [Guide] | 12/17/13/8/15/10 | 12 | 15 | 6 | 10 |
| Лиориэль | Эльф [Elf] | Волшебник | Мудрец [Sage] | 8/14/14/17/12/10 | 8 | 12 | 14 | 13 |
| Мило | Полурослик [Halfling] | Бард | Артист [Entertainer] | 8/15/13/10/12/17 | 9 | 13 | 6 | 30 |

### 8.17. Одиннадцатая пятёрка — 55 героев

2026-12-03 подготовлены пять отдельных портретов: Валдис (человек-колдун, шарлатан), Норра (дварф-жрец, послушник), Эландор (высший эльф-волшебник, мудрец), Мира (полурослик-плут, преступник), Горн (орк-воин, солдат). Все планируются первого уровня из нативных источников PHB 2024, Fifthpendium 5.5.5.5, dnd5e 5.3.3. Характеристики, происхождение, языки, навыки, заклинания, биографии и штатные стартовые комплекты подобраны по образам героев. У Валдиса предпочтение договору цепи; отдельный Actor фамильяра не создаётся. Громовая тема Норры не означает назначения подкласса первого уровня. Иллюстрации не означают автоматической выдачи изображённого дорогостоящего снаряжения.

Портреты 1086×1448 без изменения размеров, токены 1254×1254, WebP Q92, точно вырезанные из соответствующих портретов и вручную собранные с металлическими рамками (глаз, молния, книга, ключ, щит). Ошибочные сгенерированные медальоны оставлены только в references под исходными именами. Исходные PNG сохранены; prompts.md содержит восстановленные описания образов, не дословные запросы генератора. Проверены декодирование, размеры, прозрачные углы, непрозрачная внутренняя область и визуальное соответствие.

Архив `SATOSHI_PREGENS_ART_V11.zip` (28 161 901 байт, SHA-256 `7af84821b8b8b8fdc8ddfc2dbc4574fd09411d5cd6eeac32246ce7057e78879b`) сохранён в библиотеке владельца и `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/pregens/fifthpendium-2024/v11/` (22 файла). SHA-256 всех десяти рабочих изображений совпадают с manifest.json. Подготовлено действие `Data/satoshi-live/actions/pregens-fifthpendium-eleventh-five-v1.js`, SHA-256 `963c65aeea62723472a9560a4168e20c39713cc1072cd971f8a5cb702c6ca601`, синтаксис и точное повторное чтение проверены. Создание листов успешно завершено 2026-12-03T10:56:27.253Z: created=5, verified=5, mismatches=[], oldActorsPreserved=50, managedCount=55, artVerified=5. Проверены сохранённые Actor первого уровня, бонус мастерства +2, характеристики, ОЗ, КД, количество документов, нативные источники rules 2024, портреты и прототипы токенов. У Эландора подтверждён документ «Высший эльф» с внутренним идентификатором drou; игровая механика наследия остаётся предметом QA. Выбор договора Валдиса отдельно не подтверждён итоговым отчётом. Сцены не изменены, игрокам персонажи не назначены. Маркеры pregenSet=fifthpendium-2024-level-1, pregenBatch=eleventh-five-v11, artVersion=v11.

| Имя | Вид | Класс | Предыстория | СИЛ/ЛОВ/ТЕЛ/ИНТ/МДР/ХАР | ОЗ | КД | Заклинаний в листе | ЗМ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Валдис | Человек [Human] | Колдун | Шарлатан [Charlatan] | 8/14/14/12/10/17 | 10 | 13 | 4 | 30 |
| Норра | Дварф [Dwarf] | Жрец | Послушник [Acolyte] | 13/10/14/13/17/8 | 11 | 15 | 10 | 15 |
| Эландор | Эльф [Elf] | Волшебник | Мудрец [Sage] | 8/14/14/17/12/10 | 8 | 12 | 14 | 13 |
| Мира | Полурослик [Halfling] | Плут | Преступник [Criminal] | 8/17/15/13/12/10 | 10 | 14 | 0 | 24 |
| Горн | Орк [Orc] | Воин | Солдат [Soldier] | 17/10/15/8/13/12 | 12 | 17 | 0 | 18 |

### 8.18. Эксперимент живых токенов — Валдис, PIXI Shader Lab V1

2026-12-03 по запросу владельца прекращены эксперименты с нейрогенерацией GIF и покадровой деформацией видео для токенов: требуется исходная чёткая текстура без ряби, локальное дыхание и живые эффекты GPU в языке собственных карт. Прочитаны без изменений установленные исходники «Непреклонного» 3.12.3 (`scripts/weaponfx-core.mjs`, `scripts/spellfx-core.mjs`, `scripts/dela/blockfx.mjs`, `scripts/dela/postfx.mjs`, `scripts/dela/gl.mjs`) и Satoshi FX (`scripts/main.mjs`): PIXI Geometry/Program/Shader/Mesh, локальные маски смещения, аддитивный свет, плавные временные огибающие и отдельные слои поверх неподвижной основы. Ни один из этих модулей не менялся.

Эксперимент использует оригинальный токен Валдиса `satoshi-assets/pregens/fifthpendium-2024/v11/tokens/valdis.webp` 1254×1254, SHA-256 `74a02ff79673555de52bef7acd63ff56ef27c01eb111776bae6c642d863eec5f`. Два Mesh с общим временем: BODY — локальное UV-смещение груди до 2.8 px и малый поворот головы ворона, короткое моргание; FX — фиолетовая магия по цветовой маске исходного арта, мягкие потоки, семь детерминированных искр с затуханием, аддитивная пульсация медальона и глаз ворона. Восьмисекундный аналитический цикл, лицо и внешняя рамка защищены масками, нет случайных выборок по кадрам и видеотекстуры. Это отдельный тест одного героя, не установленный игровой движок живых токенов.

Архив `VALDIS_SHADER_LAB_V1.zip` (620 338 байт, SHA-256 `1eba78237fea55ea29c493066ede8dee01220fdb224b0e810f3d3829c56a8330`) загружен в `Data/satoshi-publisher/inbox/`, распакован в `Data/satoshi-assets/token-fx/valdis-preview-v1/`. В составе — переиспользуемый `valdis-fx.mjs`, оригинальная текстура, README, автономный HTML с теми же GLSL и опциональным PIXI 7.4.3 через CDN, действие GM. Локальный Chromium не создал WebGL-контекст, CDN недоступен из контейнера: реальный GPU-рендер и визуальный QA ещё не подтверждены. Синтаксис JS проверен. Действие `Data/satoshi-live/actions/valdis-pixi-preview-v1.js`, SHA-256 `74d9384e4f78ebe2f65ed4525e440e9b165a480854f266de527b55754f940669`, сверено с архивом и повторным чтением. После подтверждения GM создаёт отдельное локальное окно нативного PIXI 7, проверяет размеры и SHA источника, пиксельную стабильность рамки/alpha/стыка, позволяет включать и выключать четыре эффекта и закрыть окно с освобождением ресурсов. Не меняет Actor, TokenDocument, Scene, настройки или другие модули. До проверки в браузере ведущего не считать визуально готовым, не назначать эффекты остальным 54 героям и не публиковать.

#### 8.18.1. Результат V1 в нативном PIXI

Подтверждённое действие завершено 2026-12-03T12:40:41.893Z, status=ok, PIXI 7.4.3, 1254×1254, два Mesh, цикл 8 с. По результату считывания кадров frameMax=0, alphaMax=0, loopMax=0, faceMax=0, changed=587263. Оригинальная текстура сверена по SHA-256. Окно локального предпросмотра GM создано; сцены, Actor и настройки не изменялись. Техническая проверка пройдена, художественная оценка и игровая производительность остаются отдельными задачами. Локальная недоступность WebGL в контейнере не мешает нативному рендеру в Foundry.

#### 8.18.2. V2 — вихрь магии и перья

По прямому уточнению владельца менять только существующий код шейдерного стенда, не генерировать изображения, GIF и видео. V2 сохраняет рабочий V1 отдельно, использует ту же исходную текстуру 1254×1254 с тем же SHA-256 и два PIXI Mesh. BODY дополнен четырьмя мягкими масками групп кончиков перьев, низкочастотными периодическими смещениями с пределом дополнительного смещения 2.2 px. FX дополнен небольшим двухрукавным фиолетовым вихрем над пальцами (центр 1088,630; радиусы 91×104 px; один оборот за 8 с), мягким аддитивным светом и тремя детерминированными орбитальными искрами. Исходные дыхание, ворон, магия и медальон сохранены. Шесть независимых переключателей. Никакого случайного покадрового шума. Маски и параметры выбраны по оригинальному арту, ещё требуют художественного QA владельцем.

Новые исходники на VDS в `Data/satoshi-assets/token-fx/valdis-preview-v2/`: README.md, valdis-fx.mjs (SHA-256 `796fede6f44687b532d193bf47e089234d7082e2e3e61125900c3e354d0c45f1`, 7765 байт), valdis-pixi-preview-v2.js. Действие `Data/satoshi-live/actions/valdis-pixi-preview-v2.js`, SHA-256 `ad325da87d146f5e9af8eb9e00c95c643112f5cdcfe178f5ec9631ba61da140a`, 15 522 байта; синтаксис, read-back, совпадение встроенного ядра и неизменность действия V1 проверены. Дополнительный native QA отдельно выключает вихрь и перья, требует ненулевого локального изменения RGB, отсутствия изменений за пределами заданных зон и неизменности alpha; строгая проверка лица, рамки и стыка. Старое окно закрывается только после успешной проверки V2. Это обновление экспериментального стенда, не установленный игровой модуль; эффекты не назначены токенам на сцене. Другие модули, персонажи, медиа и настройки не менялись.

Нативный тест V2 подтверждён: GM-действие `valdis-pixi-preview-v2-1796302130503` завершилось status=ok 2026-12-03T12:49:09.988Z, ответ `Data/satoshi-live/responses/valdis-pixi-preview-v2-1796302130503.json`, codeSha256 `ad325da87d146f5e9af8eb9e00c95c643112f5cdcfe178f5ec9631ba61da140a`. Native PIXI Mesh / Shader 7.4.3, оригинал 1254×1254 с прежним SHA-256, 2 слоя, цикл 8 секунд. QA: frameMax=0, alphaMax=0, loopMax=0, faceMax=0, changed=732570, vortexPixels=14344, featherPixels=27153, vortexOutside=0, featherOutside=0, featureAlphaMax=0. Тест сравнивает выбранные фазы и маски, не является проверкой каждого кадра или художественной оценкой. sceneChanges=false, actorChanges=false, settingsChanges=false, localGMOnly=true. Зафиксирован V2 как рабочий технический baseline стенда. Художественные корректировки выполнять отдельным V3 по результатам визуальной оценки владельца; сохранить оригинальную текстуру, рамку, лицо, независимость шести эффектов, периодичность и возможность отката. Не переносить на все токены до согласования и проверки производительности.

#### 8.18.3. V3 — яркий амулет и змеевидные магические потоки

По запросу владельца усилено свечение амулета и сделано более выразительное волнообразное движение магии над ладонью. Изменён только блок FX локального Shader Lab, без генерации изображений, GIF и видео. В V3 две сужающиеся S-образные ленты поднимаются из области ладони; волна бежит вверх по траектории, бело-сиреневая сердцевина окружена насыщенным фиолетовым телом и мягким ореолом; семь искр движутся по тем же траекториям с плавным затуханием. Это магическая энергия, не буквальная змея. Независимый двухрукавный вихрь ярче, его центр (1088,630), радиусы 91×104 и три орбитальные искры сохранены. Амулет (759,805) и подвеска (779,912) получили насыщенное постоянное свечение с периодической пульсацией, вращающийся блик, локальную подсветку оправы и ткани. Художественные амплитуды, цвет и яркость выбраны для первого теста; не считать визуально утверждёнными.

Оригинальная текстура `satoshi-assets/pregens/fifthpendium-2024/v11/tokens/valdis.webp`, 1254×1254, SHA-256 `74a02ff79673555de52bef7acd63ff56ef27c01eb111776bae6c642d863eec5f` не менялась. Содержимое COMMON, BODY и создания Mesh совпадает с V2; эффекты дыхания, ворона, перьев, шесть отдельных переключателей, два Mesh и 8-секундный цикл сохранены. Для магии, амулета и вихря применены отдельные мягкие границы. Native QA сохраняет проверки V2 и дополнительно сравнивает включение/выключение магии и амулета в фазе 2 с: ненулевое изменение RGB, пиковый вклад каждого из двух эффектов ≥40/255, нулевое число выходов за соответствующие маски при разнице >2, неизменность alpha, проверка защищённых рамки и лица при выключении эффектов. Это проверки выбранных фаз и порогов, а не покадровая гарантия. Старый предпросмотр закрывается только после успешной проверки нового.

Исходники `Data/satoshi-assets/token-fx/valdis-preview-v3/`: `valdis-fx.mjs` (8907 байт, SHA-256 `714e93fe212daa8e2424ce65c86df33f3c95758677ae40366097dcaaf84b476c`), `valdis-pixi-preview-v3.js` и README.md. GM-действие `Data/satoshi-live/actions/valdis-pixi-preview-v3.js` (17933 байта, SHA-256 `ba6e49fe07383d81b89d464a561ee5a39be8e207b0d69974299d28e361bc1271`); синтаксис JavaScript проверен компиляцией тела async-функции без запуска, исходники V2 сверены по SHA, встроенное ядро совпадает, запись проверена повторным чтением и размером. V3 прошёл нативную GLSL-компиляцию и QA после GM-подтверждения: ответ `Data/satoshi-live/responses/valdis-pixi-preview-v3-1796302533695.json`, status=ok, completedAtISO=2026-12-03T12:56:04.956Z, PIXI 7.4.3, оригинальный SHA, 1254×1254, 2 Mesh, цикл 8 с, codeSha256 соответствует указанному действию. QA: frameMax=0, faceMax=0, alphaMax=0, loopMax=0, changed=774838, vortexPixels=16272, featherPixels=27153, vortexOutside=0, featherOutside=0, featureAlphaMax=0, magicPixels=59872, pendantPixels=35099, magicOutside=0, pendantOutside=0, magicPeak=234, pendantPeak=245, featureProtectedMax=0. Это результат выбранных контрольных фаз, а не покадровая гарантия. Пользователь подтвердил «Ок» и согласовал разработку универсального редактора. V3 — последняя технически проверенная версия индивидуального стенда, V2 сохранён для отката. Никаких изменений Actor, Scene, TokenDocument, игровых модулей или настроек.

#### 8.18.4. Satoshi Token FX Studio — локальный прототип 1

Владелец согласовал плавающий редактор над Foundry: выбрать один токен, настроить универсальные GPU-эффекты на нём, сохранить профиль. Рабочая архитектура — отдельный будущий модуль `satoshi-token-fx` (предлагаемый ID), редактор GM на ApplicationV2 и независимый runtime для клиентов после QA. Кнопку Token Controls/HUD, настраиваемую клавишу и постоянное хранилище добавлять позднее; F7/F8 и действующие модули не менять. На первом этапе создан локальный GM-only прототип через Satoshi Live с явным подтверждением, без установки нового модуля и записи в игровые документы.

Прототип 1: плавающее перемещаемое окно, выбор одного контролируемого токена через controlToken, пять универсальных типов — glow (свечение), breath (дыхание), sway (колыхание), flow (змеевидный поток), vortex (вихрь); максимум шесть экземпляров на профиль, независимое включение/удаление, цвет, интенсивность, скорость (целое число циклов на 8 секунд), амплитуда и размеры. Нормализованные координаты UV, эллиптические маски и начало/конец потока, разметка кликом и перетаскиванием на исходном портрете; регулируемая маска лица, защита круглой рамки. Геометрия эллипсов и дуг — предлагаемая реализация, произвольные кистевые/полигональные маски, сложные траектории, отдельные частицы/пламя/дым/моргание/поворот и полный точный перенос V3 ещё не реализованы. Есть пробный пресет пяти универсальных эффектов Валдиса, не идентичный V3; только для соответствующего пути исходника и разрешения. Исходная текстура на диске не меняется. Локальные черновики для разных выделенных токенов, отмена до 30 шагов, пауза, очистка, экспорт и импорт JSON схемы `satoshi-token-fx/1`, с проверкой пути и размера исходника, но без SHA для произвольных текстур. Применение в мире и показ игрокам пока отсутствуют; закрытие окна уничтожает черновики, экспорт позволяет их сохранить.

Экспериментальный runtime: один выбранный токен, исходный native PrimarySpriteMesh сохраняется, временно подставляется производная RenderTexture точного исходного размера (TokenDocument.texture.src не изменяется). Один Mesh GPU-движка, единый ticker, номинально 12 FPS; не более 2048 px по каждой стороне и 4 194 304 пикселей, статические целые текстуры без атласа, видео, скрытые токены и динамические кольца исключены. Не меняются shader native mesh, transform, глубина, освещение или игровые документы. Проверяются совпадение исходной текстуры, возможность присвоения texture и отсутствие конфликта с иным эффектом. При смене выделения, отключении Live, ошибке, уничтожении токена, закрытии окна или canvasTearDown восстановление оригинала и очистка принадлежащих стенду ресурсов; если native mesh уже обновлён, остановка без перезаписи чужой текстуры. При ошибке восстановления не уничтожать ещё используемую производную текстуру. Нативная QA перед первым включением: обычный Sprite и выключенный shader сравниваются при том же разрешении (baseMax ≤1), тест свечения требует изменения RGB, alphaMax=0 и protectedMax ≤1 за пределом круговой зоны. Это проверка конкретной текстуры и одного теста свечения, не всех эффектов, не покадровый QA и не доказательство корректной интеграции с native mesh, depth, fog, vision или производительности. При несовместимости безопасно остановить предпросмотр. До оценки на реальной сцене не подключать остальные токены и не публиковать.

Исходники `Data/satoshi-assets/token-fx/studio-preview-v1/`: `studio-engine.mjs` (6800 байт, SHA-256 `d21735eb062c405b994319083074c94fb891aa8e59925c81b869bb0f37926d5a`), `token-fx-studio-v1.js` и README.md. GM-действие `Data/satoshi-live/actions/token-fx-studio-v1.js` (30771 байт, SHA-256 `2a9bcbf0957f00ab00b8efab40902f1678a56d0d595276ed0371095302676d38`). JS синтаксис проверен компиляцией, встроенное ядро и точные хеши исходников проверены при повторном чтении; локальная копия действия и Live совпадают. Предложенные пять типов, лимиты и способ временной интеграции — принятые для MVP инженерные решения, ещё требуют подтверждения практикой. Запуск окна подтверждён: GM-действие `token-fx-studio-v1-1796303140002` завершилось status=ok 2026-12-03T13:06:23.400Z, PIXI 7.4.3, windowRendered=true, выбран Валдис (1254×1254), пять типов, sceneChanges=false, actorChanges=false, settingsChanges=false. На предоставленном владельцем скриншоте виден статус «GPU QA пройден», однако изображение в редакторе сплющено. Это наблюдение интерфейса, не полный QA игрового runtime. Оригинальные текстуры, стабильные модули, сцены, Actor и настройки не изменены. Следующие проверки: выбор/переключение токенов, движение/поворот/масштаб, маски и все типы, видимость/свет/туман, смена сцены, остановка и восстановление текстуры, экспорт/импорт, оценка GPU. Только затем сохранение instance-профиля в namespace нового модуля, отдельное сохранение прототипа персонажа и runtime для игроков. Основание API Foundry 13: https://foundryvtt.com/api/v13/classes/foundry.applications.api.ApplicationV2.html , https://foundryvtt.com/api/v13/classes/foundry.canvas.placeables.Token.html , https://foundryvtt.com/api/v13/classes/foundry.canvas.primary.PrimarySpriteMesh.html , https://foundryvtt.com/api/v13/modules/hookEvents.html .

#### 8.18.5. Token FX Studio 1.1 — исправление геометрии окна

Владелец показал скриншот: круглый токен Валдиса 1254×1254 в превью сжат в широкий эллипс, часть элементов панели обрезана. В V1 изображение имело принудительные width/height=100% и object-fit:fill внутри сжимаемого flex-контейнера. V1.1 изменяет только компоновку: локальный CSS в пределах ID `satoshi-token-fx-studio-v1`, нескладываемая область превью до 290 CSS px по ширине, естественное соотношение сторон изображения (height:auto, object-fit:contain), SVG поверх точно той же области, рамка через outline без влияния на координаты указателя. Содержимое окна прокручивается по вертикали, слайдеры, select и кнопки не должны создавать горизонтальное переполнение. Размер исходной текстуры и UV-координаты эффектов не меняются.

Если окно V1 уже открыто, действие 1.1 устанавливает только CSS на существующий интерфейс, сохраняет локальные черновики, действующие обработчики и runtime. Если окно закрыто, запускает исправленный V1 с той же логикой. Нативная проверка после img.decode сравнивает фактическое соотношение сторон и прямоугольники изображения, SVG и контейнера с допуском 1 CSS px. При ошибке стиль откатывается, при невыбранном токене проверка пропускается. Не считать проверенными изменение размера окна, точность мыши и геометрию самого игрового токена до оценки владельцем. CSS — локальный до перезагрузки клиента, не установленный модуль. Исходники `Data/satoshi-assets/token-fx/studio-preview-v1.1/` (studio-layout.css, token-fx-studio-v1-1.js, README.md), действие `Data/satoshi-live/actions/token-fx-studio-v1-1.js` — 35 627 байт, SHA-256 `5d411a569662c839743c9192d3df5a6bd18641b080d489aab4e62fe3876c04c9`. Синтаксис JS проверен, точное чтение и хеши проверены, ядро V1 совпадает побайтно. Старый V1 сохранён. Нативная проверка 1.1 пройдена: `token-fx-studio-v1-1-1796303694774`, status=ok, 2026-12-03T13:15:59.355Z, PIXI 7.4.3, mode=new-window (старые черновики не переносились), исходник Валдиса 1254×1254, фактическое превью 290×290, ratioErrorPx=0, maskAndPointerAlignmentPx=0, scrollable=false на момент проверки. Сравнение границ подтверждено; динамический resize и точность действий пользователя по-прежнему проверять отдельно. Игровые документы, оригиналы, стабильные модули и служба Foundry не изменены.

#### 8.18.6. Token FX Studio 1.2 / satoshi-token-fx 0.1.0 — сохранение профилей и независимый runtime

Владелец согласовал постоянное сохранение эффектов на токене и для персонажа, удаление и анимацию после закрытия редактора. Создан отдельный локальный пакет `Data/modules/satoshi-token-fx/`, видимое название Token FX Studio, версия 0.1.0, Foundry 13/13.351, esmodules scripts/main.mjs, styles/studio.css, README.md, manifest. Это кандидат на диске VDS, не подтверждённая активация в мире, не публичный релиз и не изменение существующих satoshi-fx, satoshi-clearing или satoshi-live. Настраиваемая GM-клавиша F6 предложена для открытия; F7/F8 и их регистрация не изменены. При активном модуле runtime загружается на каждом клиенте; для появления в списке пакетов может требоваться возврат в Setup/перезагрузка мира или санкционированный перезапуск, не выполнять автоматически. После активации переподключить клиентов. До отдельной проверки клиента игрока не считать показ игрокам подтверждённым.

Сохранение: schema `satoshi-token-fx/1` осталась совместима с экспортом V1/1.1. Хранить канонический JSON как строку в уникальном world-флаге `satoshiTokenFx` (`flags.world.satoshiTokenFx`). Выбран world scope для совместимости локального GM-действия и будущего активного модуля, без регистрации нового scope до активации. Только GM-кнопки вызывают штатные TokenDocument.setFlag/unsetFlag либо Actor.update поля `prototypeToken.flags.world.satoshiTokenFx`; не менять исходную картинку, игровые характеристики, права, освещение, сцену или другие flags. «Сохранить на токене» записывает только экземпляр. «Для персонажа» записывает только prototypeToken базового Actor мира (не synthetic Actor), проверяет соответствие пути изображения и проверяет наследование через Actor.getTokenDocument (новый несохранённый документ; токен на сцене не создаётся). Уже существующие экземпляры не переписываются автоматически. «Удалить эффекты» удаляет только флаг текущего токена и очищает черновик; «Удалить у персонажа» отдельно удаляет профиль будущих токенов. Существующий профиль загружается в редактор; есть импорт/экспорт, загрузка из прототипа, подтверждение замены/удаления и отмена последней записи (до 20 в памяти окна). Сверять прежнее/новое значение, при неуспешной проверке наследования откатывать только если флаг всё ещё равен записанному значению. Не сохранять автоматически при выборе/открытии/закрытии. Проверка source path/dimensions и диапазонов параметров, лимит 6 эффектов, строка не более 64 КБ для чтения; не принимать произвольный код. Источник API: https://foundryvtt.com/api/v13/classes/foundry.documents.TokenDocument.html и https://foundryvtt.com/api/v13/classes/foundry.documents.Actor.html .

Постоянный runtime локального клиента: читает только профили самих токенов (без автоматического fallback к Actor для уже созданных экземпляров), проверяет видимость, статическую исходную текстуру, размеры, отсутствие video/dynamic ring/preview/hidden, и отсутствие конфликта за mesh. Тот же GPU core V1, отдельный RenderTexture, native GPU probe (выключенный shader против исходника, alpha, защита рамки и ненулевой RGB тестового свечения), один ticker, номинально 12 FPS. Стартовый бюджет четыре сохранённых видимых токена и 8 388 608 пикселей на клиент плюс отдельный выбранный черновик (до 4 194 304 пикселей), без снижения размера источника; выбран инженерно, измерения производительности ещё нужны. Пропущенные из-за бюджета или несовместимости токены остаются статичными. При изменении/удалении токена, исчезновении видимости, смене сцены и teardown восстанавливать исходную runtime-текстуру, не уничтожать чужую. Editor при выборе приостанавливает независимый runtime этого токена, при закрытии/смене выделения/выключении чернового Live отдаёт его сохранённому runtime. В текущем клиенте GM действие запускает runtime независимо от активации модуля, но не обеспечивает загрузку кода на других клиентах и после полного reload; для этого активировать пакет. Новое окно 1.2 требует отдельного подтверждения замены 1.1: несохранённый черновик прежнего окна нельзя получить из замыкания, экспортировать JSON до подтверждения. Сохранены V1, 1.1 и индивидуальный Valdis V3.

Исходники `Data/satoshi-assets/token-fx/studio-preview-v1.2/`: runtime-source.js 11788 байт SHA-256 `54bc6e50c2222a1f19853ca5e9b252af48252b7866235ace1ef8c4060f1b38de`, token-fx-studio-v1-2.js, README.md, build-record.json и preflight-result.json. Модуль main.mjs 48194 байт SHA-256 `ab0a0a460fece93516dbe462473b0b8f552dbb73a550ed377110c1864975f9da`, studio.css 2217 байт SHA-256 `d153e9e8ff9a739107f2ddc279383432d8c9264ca60b973da8daa76b636d326c`, module.json 495 байт SHA-256 `0c5cafd44ae768943e38e02eb8c52063eb516ea937dd13fe1403c5183d904f26`. GM-действие `Data/satoshi-live/actions/token-fx-studio-v1-2.js` 50250 байт SHA-256 `495f4c8e8471c787e60f3a868071e86293cd51430b675aa1288759526e25f9ef`. Ядро сохранено побайтно от V1 `d21735eb062c405b994319083074c94fb891aa8e59925c81b869bb0f37926d5a`. JS синтаксис, 7 исходных файлов по хешам, manifest и встроенные исходники сверены повторным чтением. Mock preflight 2026-12-03T13:23:56.719Z: tokenSave, prototypeSave, profileReload, inheritanceRollback, cancelDelete, remove, undo, gmGuard=true; это тест на имитации API, не фактическая запись в Foundry. Нативный запуск 1.2 подтверждён: `token-fx-studio-v1-2-1796304312774`, status=ok, completedAtISO=2026-12-03T13:26:52.895Z, PIXI 7.4.3, окно открыто, выбран Валдис, layout 290×290, ratioErrorPx=0, maskAndPointerAlignmentPx=0, runtime errors=0 при открытии, moduleActive=false. Ответ подтверждает запуск, не факт сохранения, наследования или работы после закрытия. Фактические записи профилей в мире в этом ответе не проверены. До запуска ни один игровой документ не изменён. Следующий тест: импорт текущего черновика, сохранить на одном выбранном токене, закрыть редактор, убедиться в анимации, открыть и прочитать профиль, отдельно проверить запись прототипа и создание нового токена по согласованию, удаление/откат, затем активация и клиент игрока. Не публиковать до QA и разрешения.

#### 8.18.7. Token FX Studio 1.3 / satoshi-token-fx 0.1.1 — редактор из листа и доступ владельцам персонажей

Владелец согласовал красивый удобный редактор непосредственно из листа персонажа и доступ игрокам, не только GM. Выбрана явная кнопка «Живой токен» в шапке листа (и резервный пункт меню ApplicationV2), а не автоматическое открытие при каждом просмотре листа. Используются публичные hooks Foundry 13 getHeaderControlsApplicationV2, renderApplicationV2, getApplicationV1HeaderButtons и renderApplicationV1, с проверкой ActorSheetV2/ActorSheet и Actor; для открытого листа отдельная установка кнопки. Не подменять шаблоны листа и не менять D&D5e. Предлагаемая F6 остаётся дополнительным способом открытия для выбранного собственного токена; restricted=false, проверка владельца при запуске. F7/F8 и существующие модули не меняются. API: https://foundryvtt.com/api/v13/functions/hookEvents.getHeaderControlsApplicationV2.html , https://foundryvtt.com/api/v13/functions/hookEvents.renderApplicationV2.html , https://foundryvtt.com/api/v13/interfaces/foundry.applications.types.ApplicationHeaderControlsEntry.html , https://foundryvtt.com/api/v13/classes/foundry.applications.sheets.ActorSheetV2.html , https://foundryvtt.com/api/v13/functions/hookEvents.getApplicationV1HeaderButtons.html . Совместимость с конкретной версией игрового листа ещё требуется подтвердить в клиенте.

Новый ApplicationV2 920×740 (ограничен viewport), тёмная фиолетовая палитра, две колонки и одна при узком окне. Слева анимированное GPU-превью исходного размера, визуальные маски, режимы центра/конца потока/защиты лица, оригинал, пауза, защита рамки и лица. Справа библиотека пяти типов, до шести слоёв, переключатели, настройки интенсивности/скорости/цвета/геометрии, тестовый пресет Валдиса для исходного пути и размера. Сохранение и удаление, отмена правки/сохранения, JSON import/export, загрузка профиля из персонажа, проверка несохранённого черновика при смене области и закрытии. Scope selector явно разделяет прототип (будущие токены) и допустимый экземпляр на текущей сцене. Лист основного Actor работает без размещённого токена и независимо от выделения; synthetic Actor ограничен собственным экземпляром. Сохранение прототипа не меняет уже размещённые токены. Для экземпляра дополнительно предусмотрен локальный Live на карте с безопасным восстановлением mesh и возобновлением сохранённого runtime; при смене области, закрытии, ошибке и сохранении освобождать временную текстуру. В новом превью отдельный PIXI Application, целевое обновление до 24 FPS, точное исходное разрешение 64–2048 px и до 4 Мп, source path/dimensions; только локальные статические PNG/WebP/JPEG/AVIF, без wildcard/video/dynamic rings. Сверка отключённого shader с обычным Sprite (delta ≤1), проверка исходной геометрии и SVG в браузере (допуск 1,5 CSS px). Существующие shader core, format `satoshi-token-fx/1`, `flags.world.satoshiTokenFx` и runtime V1.2 сохранены, без генерации изображений и перезаписи исходных текстур. Лимит сохранённых видимых токенов 4 / 8 МиПикс, runtime 12 FPS; новый preview добавляет собственный GPU бюджет, производительность ещё не измерялась.

Права: GM или нативный OWNER Actor с testUserPermission и canUserModify(update). Запрет чужих Actor, compendium и наблюдателей, отказ при отозванном праве. Для экземпляра дополнительно требуется точное совпадение Actor/TokenDocument, канонический токен текущей сцены, разрешение TokenDocument.canUserModify(update), отсутствие скрытого чужого токена; при записи проверяется и фактический expanded patch. Не менять ownership, не поднимать привилегии, не использовать GM-посредника или Satoshi Live для игрока. Синтетический лист не редактирует прототип базового персонажа. Каждая запись только точного world-флага нативным Actor.update или TokenDocument.setFlag/unsetFlag от текущего пользователя, сверка ожидаемого прежнего значения, контроль конфликтов, повторное чтение, проверка наследования getTokenDocument, условный откат при сбое. Исходная текстура, характеристики, другие flags не изменяются. Если Foundry запрещает изменение конкретного TokenDocument, не обходить это; игрок может редактировать доступный прототип персонажа. Серверное разрешение фактической записи является окончательным. Тестовая модель прав не заменяет проверку с настоящим не-GM клиентом.

Локальный пакет 0.1.1 подготовлен в `Data/satoshi-assets/token-fx/studio-preview-v1.3/` (main.mjs, module.json, studio.css, editor-final.js, README.md, build-record.json, preflight-result.json), проверен и установлен на диск в `Data/modules/satoshi-token-fx/` вместо неактивного 0.1.0. Полный каталог 0.1.0 перенесён в `Data/satoshi-hotfix-backup-20261202/token-fx-studio-v1.3/module-0.1.0`, исходники и Live 1.2 сохранены. Повторное чтение четырёх файлов установленного пакета совпало с кандидатом. main.mjs 50651 байт SHA-256 `bd69b57b0e6ebecaf78aaf8badd67497acdf0421774e58001254bf044da122f6`, studio.css 7495 байт SHA-256 `8b8694c20024c91b281220d89a34e2f1d3cc11794de3815c9f40f7f8697c4dcf`, manifest 503 байт SHA-256 `573d5ba5164654f24751f7a15ba9e8b41825992b402a249d98e3b838a36feb45`, editor 34535 байт SHA-256 `926a3647e5a0822be1a0c223176c0340efc5236102e0eb8f42a73750fc7d30ea`, ядро `d21735eb062c405b994319083074c94fb891aa8e59925c81b869bb0f37926d5a` неизменно, runtime excerpt `442132063085c8b5bd8bafddca188e28d5edf741739bdeec45420c34739b838b` без изменений. GM-действие `Data/satoshi-live/actions/token-fx-studio-v1-3.js` 58714 байт SHA-256 `e28039b97155b34ff4dbeb56465959ed4cb11d25742cecb17dc7641b35879bc3`, запускает локальные sheet hooks и окно из листа выбранного персонажа после GM-подтверждения, показывает обнаружение/активность модуля, выполняет native layout/source QA; если персонаж не выбран, регистрирует hooks для дальнейшего открытия листов. Прежнее окно 1.2 может потребовать отдельного подтверждения замены; несохранённые черновики экспортировать до закрытия, сохранённый формат совместим. JS синтаксис, 6 исходных файлов по хешам, manifest, встроенное ядро и runtime сверены. Mock preflight 2026-12-03T13:36:30.133Z: ownerPrototypeSave, ownerTokenSave, observerDenied, foreignActorDenied, foreignTokenDenied, syntheticRestricted, hiddenTokenDenied, nativePermissionDenial, revocationDenied, gmAllowed, cancelDelete, concurrentChangeRejected, ownerDelete, inheritanceRollback=true. Нативный клиентский запуск, фактическая запись/удаление, показ игрокам и сохранение после reload ещё не подтверждены. Модуль не активирован, настройка мира и владельцы не изменялись, Foundry не перезапускался, стабильные модули не затронуты. Для доступа игроков активировать Token FX Studio в управлении модулями мира и переподключить клиентов; если пакет не обнаружен, отдельное согласованное обновление списка пакетов. Проверить на настоящем игроке с OWNER, наблюдателе, synthetic Actor, при отключении видимости, закрытии, смене сцены, reload и на нескольких токенах. Не публиковать до приёмки и разрешения.

#### 8.18.8. Studio 1.3 — исправление запуска Live из листа Селис

Выполнение `token-fx-studio-v1-3-1796305282219` 2026-12-03T13:41:52.130Z завершилось status=error, `Identifier 'api' has already been declared`: Live компилирует действие с аргументом api, а исходный action объявлял const api в том же scope. Поэтому кнопка не была создана. По скриншоту владельца открыт отдельный ImagePopout Селис; heartbeat подтвердил основной CharacterActorSheet-Actor-hY4wvSxIfw88ebAY. Новый action `Data/satoshi-live/actions/token-fx-studio-v1-3-sheet-hotfix.js` (59311 байт, SHA-256 `68c0af3c0154d8322137cf392bc95619f2b91c6b5a8d09b8b7d5c42bbf9d9826`) оборачивает прежние определения в async-функцию, компилируется с аргументами api/game/canvas/ui/foundry/request/log, проверены точный SHA и повторное чтение обеих копий. Сохраняет ядро и редактор 1.3, регистрирует sheet hooks, находит основной Actor Селис по проверенному ID/имени, добавляет кнопку «Живой токен» в уже открытый лист (либо открывает лист при необходимости) и проверяет наличие и ненулевой размер кнопки в DOM. Сам редактор не открывает автоматически; владелец нажимает кнопку. Старый черновик не закрывается при добавлении кнопки. Это отдельное GM Live-действие, не исправление установленного main.mjs: конфликт аргумента специфичен для Live, где api уже передаётся параметром. Нативный результат hotfix подтверждён: `token-fx-studio-v1-3-sheet-hotfix-1796305524116`, status=ok, completedAtISO=2026-12-03T13:45:31.654Z, PIXI 7.4.3, CharacterActorSheet Селис, sheetButton=true, label «Живой токен», размеры DOM 99.28125×24 CSS px, moduleActive=false, worldWritesAtOpen=false. Следующий скриншот владельца показывает открытый новый редактор и диалог замены сохранённого профиля; это подтверждает использование интерфейса GM, но не подтверждает результат записи или работу не-GM. Игроки ещё не проверены, отдельный пакет оставался неактивным.

#### 8.18.9. Единый Satoshi FX 0.3.0 — объединение эффектов карты и токенов

По предложению владельца подготовлен единый локальный кандидат с техническим ID `satoshi-fx` и видимым названием Satoshi FX. Объединяются только Map FX, общий GM Director и Token FX Studio 1.3 (ранее отдельный satoshi-token-fx 0.1.1). Карты/приключения, их медиа, компендиумы, Satoshi Live и чужие модули остаются самостоятельными. Сохраняются существующие `scripts/main.mjs`, `scripts/director.mjs`, director.css, preset, макрос и compiled pack действующего 0.2.1; пакет не перепаковывался. Кандидат — аддитивная накладка: `scripts/token-studio.mjs`, `styles/token-studio.css`, обновлённый manifest и README. Существующий map API `game.modules.get("satoshi-fx").api` не заменяется; его version 0.2.1 сохранён ради совместимости, при ready добавляется только `api.tokenFX` (version 1.3, enabled, open, hasPermission, status). `api.director` и все provider-регистрации сохраняются, требование карты satoshi-clearing минимум 0.2.1 остаётся совместимым с 0.3.0. F7 — прежний пульт мастера; F6 — настраиваемый shortcut `satoshi-fx.tokenStudio`, доступен владельцу выбранного токена, и кнопка «Живой токен» в листе. F8 не трогать. Если отдельный satoshi-token-fx активен, unified bootstrap не регистрирует второй shortcut и не запускает второй token runtime, показывает GM предупреждение. При переходе использовать только unified module, отдельный 0.1.1 пока оставить на диске неактивным для отката. Индивидуальные переназначения F6 старого namespace автоматически не переносились. Права OWNER/GM, source validation, нативные update checks и сохранённый формат `satoshi-token-fx/1`, `flags.world.satoshiTokenFx` неизменны; миграция данных не нужна, никаких записей в мир при запуске. Сохранение на прототипе и текущем экземпляре остаётся раздельным. Старые несохранённые черновики перед reload экспортировать в JSON.

Кандидат лежит отдельно в `Data/satoshi-assets/token-fx/unified-satoshi-fx-0.3.0/`; `integration-record.json` содержит baseline нормализованного текста и SHA новых файлов, результаты mock preflight. Token Studio изменён только в module bootstrap; core, runtime и editor тела сохранены, CSS идентичен отдельному 0.1.1. SHA-256 token-studio.mjs `3e9f1419fb90829756488c2e666e018c86f7239e300ab8a69241d1767f1e594c` (51616 байт), token-studio.css `8b8694c20024c91b281220d89a34e2f1d3cc11794de3815c9f40f7f8697c4dcf`, module.json `015ddc9f90286bbe49389ddf61ade733bb111d976796c99eae8f38fcbc133af1`. JS синтаксис и read-back SHA четырёх новых файлов проверены. В тесте init/setup/ready исполнены реальные тексты map main и director, с имитацией API Foundry и заглушками token runtime/sheet hooks: сохранены identity map API, director, map version, регистрация provider и F7; F6 регистрируется один раз при выключенном legacy, при включённом legacy unified tokenFX disabled. Это preflight архитектуры, не реальный рендер, запись профиля или тест клиента игрока. Проверка перед переносом на действующий модуль остановлена, так как heartbeat GM старше регламентных 45 секунд. На момент диагностики manifest активного пакета на диске по-прежнему 0.2.1, отдельного 0.1.1, новых файлов в Data/modules/satoshi-fx нет. Существующий пакет не перезаписывался, служба и настройки не изменены. Объединённая версия 0.3.0 не установлена и не опубликована; старые release/install URL 0.2.1 не менялись. В локальном manifest кандидата удалены старые distribution metadata manifest/download/readme, чтобы не выдавать публичный 0.2.1 за 0.3.0. Перед установкой сверить свежий status, точные старые тексты/размеры, сделать backup manifest/README, добавить новые файлы, затем заменить manifest последним, проверить read-back; compiled pack и старые map-файлы не трогать. После перечитывания пакетов и клиентского reload проверить активную версию 0.3.0, map API/director/tokenFX, F7, состояния поляны, кнопку и сохранение у реального владельца-игрока, отсутствие дублирования, восстановление текстур и производительность. Публикация нового ZIP только после отдельной приёмки и разрешения.

#### 8.18.10. Satoshi FX 0.3.0 — редактор живых токенов внутри F7

Последующее решение владельца: не назначать Token FX Studio на F6; интегрировать редактор в само окно F7, сохранив кнопку «Живой токен» в листе персонажа для OWNER/GM. Подготовлена новая изолированная накладка `Data/satoshi-assets/token-fx/unified-satoshi-fx-0.3.0-f7-inline/` поверх прежнего локального кандидата из 8.18.9. Старый кандидат, рабочий satoshi-fx 0.2.1, отдельный satoshi-token-fx 0.1.1, карты, мир и публичные манифесты не изменены. В прежнем кандидате F6 оставался только как устаревший вариант; для дальнейшего объединения использовать новую накладку. Director расширен вкладкой «ЖИВЫЕ ТОКЕНЫ»: выбор одного токена на canvas и кнопка открытия полноценного редактора внутри той же панели. Не требуется зарегистрированная карта. При переключении вкладок или закрытии F7 проверяются занятость и несохранённый черновик; при отмене остаётся прежняя вкладка, при подтверждении закрывается общий редактор с освобождением GPU и восстановлением исходной текстуры. Это логика кандидата, а не подтверждённый нативный результат. Лист персонажа по-прежнему открывает самостоятельный редактор с проверками владения. Один общий сеанс редактора; F7 только GM, F8 не изменён, F6 не регистрируется. Map FX main.mjs, старый map API, флаги, данные и compiled pack не заменяются; Director изменяется только для единого интерфейса.

В накладке 5 файлов и `integration-record.json`: SHA-256 по повторному чтению UTF-8 с одним финальным LF — director.mjs `1bed3977896e4e4699a85a482a7073a4e69997879a71e6be485b1204c30be5ac`, token-studio.mjs `6e4b054c34a2efa1c84df901b215a4b20eeec38d19a267ce1bfbb47df12df723`, token-studio.css `63a2d6c71031c31bb1510205450ada1a86509f5ab7f3ff9565870c2be21e309a`, module.json `015ddc9f90286bbe49389ddf61ade733bb111d976796c99eae8f38fcbc133af1`, README.md `e8716b82c71f39629c8520b58c6d8545c0855dd7ee54db69cf9e2350f0dd27bf`. Проверены синтаксис JS, mock init/setup/ready с реальным map main, новым Director и bootstrap Studio (GPU runtime заглушен), единая клавиша F7, identity map API, регистрация и render/bind map provider, запрет embedded для non-GM, OWNER gate, доступ без карты, выбор токена, маршрутизация в контейнер вкладки, защита от фонового перерендера, отмена и подтверждение выхода (mock editor), отключение при активном legacy. Native Foundry/PIXI, геометрия, запись профиля, освобождение ресурсов, игровой клиент OWNER и визуальная проверка не выполнены. Установленный manifest повторно подтверждён как 0.2.1; Foundry 13.351 active, 0 перезапусков. Из-за параллельной разработки остановлено на отдельной staging-накладке, без изменения активного пакета и без Live-запроса. Перед cutover сверить с последними изменениями, зарезервировать также director.mjs (в отличие от прежнего кандидата), проверить свежий GM status, подготовить rollback, перенести файлы с manifest последним, перечитать пакеты и провести нативную приёмку.

#### 8.18.11. Token FX Studio 1.4 — расширенная библиотека процедурных эффектов

По запросу владельца добавлено восемь типов: heart (пульсирующее сердечко, код 6), star (вращающаяся пятиконечная звезда, 7), spiral (тонкая спираль, 8), orbit (три орбитальные искры, 9), lightning (ветвящиеся молнии, 10), seal (магическая печать, 11), embers (угольки, 12), frost (ледяные кристаллы, 13). Всего 13 типов в четырёх группах: тело, символы, энергия, частицы. Старые коды 1–5, поля и результат нормализации существующих профилей сохранены. Общий каталог управляет валидацией, shader ID, редактором, цветом по умолчанию и API effects(). Для новых типов доступны координаты, размеры зоны, цвет, интенсивность, скорость; старые параметры остаются. Эффекты находятся внутри исходной альфы токена и маски защиты, не рисуются за пределами силуэта. Лимиты неизменны: 6 эффектов/токен, до 4 анимированных токенов в runtime на клиенте и 8388608 пикселей суммарно, текстуры до 2048 px. Старые клиенты не понимают новые типы; перед сохранением новых профилей обновить все клиенты, перед откатом экспортировать/убрать новые типы. Схема satoshi-token-fx/1 и storage неизменны, автоматической миграции нет.

Изолированная накладка `Data/satoshi-assets/token-fx/unified-satoshi-fx-0.3.0-f7-effects/` поверх F7-inline; версия модуля-кандидата 0.3.0, Studio 1.4. Director и manifest побайтно совпадают с F7-inline, F6 не добавлен. Старый кандидат, рабочий 0.2.1, карты, мир и публикация не изменены. SHA-256 по повторному чтению UTF-8 с одним финальным LF: token-studio.mjs `35d620de20b4636a997a69970a36f98f5a912b1f32524206ff7fdf93ad0dff3a`, token-studio.css `0902f64451ff522c00a40ecb1e149ef099da40207aecb786ee25adb93cdf6d89`; остальные хеши, каталог и результаты в integration-record.json. Синтаксис, round-trip и uniform mapping всех 13 типов, отключение, 6 слоёв, отклонение неизвестных типов и превышения лимита, идентичность старых профилей/веток glow/flow/vortex и alpha/protection main проверены.

Локальный тест шейдера в отдельном surfaceless EGL OpenGL ES 3.2 Mesa llvmpipe на синтетической текстуре 128×128: точные канонические тексты vertex/fragment сверены FNV-1a b92ec999/1920530f; компиляция и линковка прошли. На кадрах t=0, 0.61, 8 все 8 новых типов меняют RGB и анимируются, baselineMax=0, alphaMax=roundMax=faceMax=zoneMax=loopMax=0 у всех. Комбинация 6 эффектов (6–11) изменила 6421 пиксель. Chromium WebGL попытка не завершилась в тестовой среде, заменена успешным EGL тестом. Это не нативный Foundry PIXI/WebGL и не измерение FPS. Нужны визуальный QA на реальном токене, браузерный тест и проверка производительности/сохранения/OWNER. Новая накладка не установлена и не опубликована; продолжить с неё после сверки параллельной разработки.

#### 8.18.12. Локальная установка Satoshi FX 0.3.0 / Studio 1.4

По поручению владельца выполнен cutover на диск VDS 2026-12-03 (проверка результата 14:34 UTC). Использована накладка `Data/satoshi-assets/token-fx/unified-satoshi-fx-0.3.0-f7-effects/`. До переноса создан и проверен резерв `Data/satoshi-hotfix-backup-20261203/satoshi-fx-0.2.1-before-0.3.0-f7-effects/` (module.json, README.md, scripts/director.mjs). Подготовлены INSTALL.md и install-preflight.json в накладке. Сверены SHA-256 всех 12 проверяемых текстов baseline/backup/candidate с нормализацией одного финального LF; синтаксис JS пройден. Свежий GM heartbeat, мир warhammer, отдельный satoshi-token-fx не активен, прежний Live request истёк и имеет подтверждённый ответ ok. Добавлены только scripts/token-studio.mjs и styles/token-studio.css, заменены scripts/director.mjs, README.md и последним module.json; все пять повторно прочитаны и совпадают с staging, контрольные суммы — в installation-receipt.json. Старые main.mjs, director.css, preset, pack-source, compiled pack, карты, игровые документы и остальные модули не изменены. ID satoshi-fx сохранён, manifest на диске 0.3.0. Foundry 13.351 active, 0 перезапусков. Публичный релиз и стабильные ссылки не менялись.

На момент контрольного heartbeat 14:34:13 UTC открытый GM-клиент всё ещё сообщает satoshi-fx 0.2.1. Установлено на диск, но не подтверждено активное выполнение 0.3.0. Не выдавать серверный manifest за клиентскую версию. После сохранения/экспорта черновиков владельцу обновить клиент (Ctrl+F5), при сохранении старой версии штатно перечитать пакеты через Setup, не перезапускать службу автоматически. До native QA не сохранять новые типы на рабочих персонажах; проверять на согласованном тестовом токене. Приёмка: F7/карты/provider, встроенная вкладка и кнопка листа, 13 типов, реальные PIXI/WebGL и маски, сохранение/откат, OWNER/non-owner и производительность. Откат — по INSTALL.md с восстановлением трёх baseline-файлов, архивированием только двух добавленных и контролем актуальных хешей; при конкурентном изменении остановиться. Новые типы несовместимы со старыми клиентами, поэтому синхронизировать версии до сохранения.

#### 8.18.13. Диагностика первого reload после установки

По скриншоту владельца новый интерфейс Director F7 загружен, вкладка живых токенов сообщает «Token FX Studio ещё не инициализирован». После reload подтверждена новая GM-сессия Satoshi Live, heartbeat 14:36:59 UTC, активный клиент по-прежнему сообщает satoshi-fx 0.2.1 с прежним title Map Effects & Director. Manifest на диске 0.3.0 с scripts/token-studio.mjs и styles/token-studio.css, standalone не активен. Это подтверждает рассогласование метаданных активного пакета и диска; наиболее вероятная причина отсутствия tokenFX — старый список esmodules в загруженных метаданных. Серверный лог не содержит строк satoshi-fx; браузерная консоль недоступна через MCP, поэтому ошибки выполнения Studio пока не исключены. Рекомендовано сохранить черновики, штатно вернуться в Setup, снова запустить мир и обновить клиент, затем сверить heartbeat/version и F7. Код и служба не изменялись, restart=0. При сохранении старой версии отдельно согласовать перезапуск, не выполнять автоматически. Native QA остаётся.

#### 8.18.14. Подтверждение активации Satoshi FX 0.3.0

Владелец подтвердил, что после предыдущей диагностики модуль работает. Свежий heartbeat Satoshi Live 2026-12-03 14:59:21 UTC: новая GM-сессия, активный satoshi-fx 0.3.0 (Satoshi FX), satoshi-clearing 0.3.1, satoshi-live 0.1.1, canvasReady=true, сцена «Поляна трёх троп», отдельный satoshi-token-fx не активен. Foundry 13.351 active, 0 перезапусков. Рассогласование версии клиента и manifest устранено, точный способ действий владельца отдельно не подтверждён. Успешная активация и сообщение владельца о работе зафиксированы; подробная нативная проверка каждого из 13 эффектов, сохранения/отката профилей, OWNER/non-owner и измерение производительности остаются. Код и игровые документы в рамках этой проверки не изменялись, публичный релиз не выполнялся.

#### 8.18.15. Разделение модулей и актуальные версии на 2026-12-04

После параллельной разработки владельца проверены локальные manifest и README: Satoshi FX 0.3.1 — только Map FX и F7 Director, без собственного Token FX runtime; отдельный необязательный satoshi-token-fx 0.3.0 (Studio 1.5) предоставляет кнопку OWNER/GM и вкладку F7 при совместном включении с FX 0.3.1+. Код Director запрашивает API satoshi-token-fx, скрывает вкладку при выключенном модуле; provider.tabs может задаваться картой. 13 эффектов, до 6 слоёв, прежний flags.world.satoshiTokenFx и формат satoshi-token-fx/1. По README Studio 1.5: компактный редактор, рабочая длинная сторона 512 px по умолчанию (384/512/768/исходник), до 12 токенов, бюджет 4 Мп рабочих пикселей; внеэкранные токены не перерисовываются. Это заявленные параметры установленной версии, не новая нативная проверка. Исторический объединённый 0.3.0 не считать актуальной архитектурой.

Satoshi Clearing 0.4.0 на диске: три вкладки «Сцена», «Атмосфера», «Звуки» при FX 0.3.1+, добавлено событие «Лицо в огне» (ночь + горящий костёр), выбор портрета/токена героя, адресность показа, синхронизация по серверному времени. Публичный выпуск не проверялся. Свежий heartbeat 09:44:41 UTC показывает ранее загруженные версии FX 0.3.0, Token FX 0.1.1, Clearing 0.3.1, Live 0.1.1. Не путать номера в клиентских метаданных с manifest на диске; перед тестами новых функций проверить свежую загрузку. Код модулей не менялся в рамках этой сверки, перезапуск не выполнялся.

#### 8.18.16. Персонажи поляны — лиса

По поручению владельца сохранена графика в `Data/modules/satoshi-clearing/assets/characters/fox/`, отдельная папка персонажей, без изменения существующего видео зверя. Портрет лесной лисы ImageGen 1086×1448 WebP 524490 байт SHA-256 `64b53cbc848a14ef86935d7260f779edc8c109804b5333f3c147ef76a783f3cc`; последний золотой медальон 1254×1254 WebP Q92 с альфа-каналом 583078 байт SHA-256 `0ebdc2f6cba1e3e41c9346e833494d88dd659d6d9f1cfeabd69d52a23f1d1497`. Проверены размер и флаг альфы WebP, SHA-256 после записи обоих файлов. Портрет скопирован из рабочего fox-v1, оригинал последнего токена в inbox/fox-token-gold-1254.png. README.md в папке отмечает «Персонажи · Лиса» и происхождение. Оригиналы сохранены, разрешение не уменьшено. Только локальные медиа: Actor Fifthpendium не импортирован, компендиум, packs, карты, игровые документы и manifest не изменены; не опубликовано, отображение в игре не подтверждено.

#### 8.18.17. Персонажи поляны — пять гоблинов-лучников

По повторному поручению владельца выполнен новый комплект с нуля: пять отдельных полноразмерных портретов гоблинов с луками, колчанами и кинжалами на поясе. Все портреты получены как самостоятельные изображения ImageGen, предыдущие варианты и сгенерированные коллажи не используются. Пять токенов собраны вручную из соответствующих портретов (кадрирование, локальное продолжение верхнего края, круглая маска, общий процедурный бронзовый медальон с различающимися небольшими камнями); лицо не генерировалось заново. Исходные PNG 1086×1448 сохранены отдельно в `Data/satoshi-assets/creatures/goblins-v1/originals/`. В `Data/modules/satoshi-clearing/assets/characters/goblins/` помещены десять WebP Q92: goblin-01…05-portrait.webp 1086×1448 и goblin-01…05-token.webp 1254×1254 с альфа-каналом. Общий объём изображений 4668776 байт. README.md и manifest.json содержат пометку «Персонажи · Гоблины-лучники», происхождение, размеры, параметры и SHA-256 каждого файла. Загрузка через Publisher: SATOSHI_GOBLINS_RESTART_ART.zip, SHA-256 `d430be284eaacf90675a0977a9efb6cfaf18ff65d9cb0442e7107c0cefb722c3`; SATOSHI_GOBLINS_RESTART_ORIGINALS.zip, SHA-256 `0cd56a0396eaa70bfb4149e8aba2f6f9db9c817ecb8db41c0a3085ef5234ab60`. Архивы проверены при загрузке, распакованы без перезаписи; сверены SHA-256 всех 15 изображений, размеры десяти WebP и наличие альфа-канала пяти токенов. Прозрачность углов и совпадение лиц проверены локально. Только графика, без Actor, изменения компендиума, сцен, кода, manifest модуля или публичного выпуска. Нативное игровое отображение пока не проверено.

#### 8.18.18. Персонажи поляны — пять гоблинов-шаманов

По поручению владельца создано пять отдельных новых портретов в едином стиле реалистичной тёмной фэнтези-живописи на лесном фоне: старейшина с оленьими рогами, шаман в вороньих перьях, травница с бирюзой, седой знахарь и заклинатель с фиолетовым кристаллом. Из соответствующих портретов вручную собраны пять токенов: кадрирование, круглая альфа-маска, общий бронзовый медальон предыдущего набора и индивидуальные камни (рубин, сапфир, янтарь, изумруд, аметист); лица не генерировались повторно.

Десять WebP Q92 находятся в `Data/modules/satoshi-clearing/assets/characters/goblin-shamans/`, пары `goblin-shaman-01-portrait.webp` / `goblin-shaman-01-token.webp` и аналогично 02–05. Портреты 1086×1448 (исходный размер); токены 1254×1254 RGBA, прозрачные углы. Пять исходных PNG сохранены в `Data/satoshi-assets/creatures/goblin-shamans-v1/originals/`. В папке медиа также README.md и manifest.json с SHA-256, происхождением и параметрами crop. Архивы приняты в inbox: SATOSHI_GOBLIN_SHAMANS_ART.zip (4290867 байт, SHA-256 `3f8e2c13b57b4d54212f535924752f2f73eeed3a7a75ab1736cd713f160f7852`), SATOSHI_GOBLIN_SHAMANS_ORIGINALS.zip (14102170 байт, SHA-256 `4c0f51683c3515b240dbbb1d8ee78790851218a3140741f0fdd6accc094f1ddf`). Проверены обе контрольные суммы архивов и все 15 изображений после распаковки, размеры и альфа проверены локально. Только графические материалы: оригиналы лучников, лиса, manifest модуля, packs, код и игровые документы не менялись. Actor не создан, нативная проверка и публикация не выполнены.

#### 8.18.19. Персонажи поляны — пять гоблинов-воинов

По поручению владельца создано пять отдельных вертикальных портретов в стиле Мастерской: воин с булавой, копейщик, воительница с саблей и два топорщика. Сборные сгенерированные листы исключены. Токены вручную скомпонованы из соответствующих исходников (кадрирование, маска, бронзовый медальон того же шаблона, что у лучников и шаманов, пять цветных камней); лица не перегенерировались. WebP Q92, портреты 1086×1448 без уменьшения, токены 1254×1254 с альфа-каналом, прозрачность углов проверена при декодировании локально, визуальный QA контактного листа выполнен. На VDS: `Data/modules/satoshi-clearing/assets/characters/goblin-warriors/` — 10 WebP, README.md, manifest.json с индивидуальными SHA-256 и геометрией. Пять исходных PNG сохранены в `Data/satoshi-assets/creatures/goblin-warriors-v1/originals/`. Архивы в inbox: SATOSHI_GOBLIN_WARRIORS_ART.zip SHA-256 `3df4966c712343072311726381217295cdcf9e2b0b18a53785dd673a709fc83f`; SATOSHI_GOBLIN_WARRIORS_ORIGINALS.zip SHA-256 `a5e1a5486b02769106eb0917297774c890599d373d13ec4d9641b0873be572a4`. Проверены все 15 индивидуальных SHA-256, размеры из заголовков и наличие альфа-канала токенов на VDS. Общий объём 19 030 273 байта. Другие наборы не изменены; только локальная графика, Actor, игровые сцены, код, манифест модуля и packs не изменялись, публикация и native QA не выполнены.

## 9. Сборка и выпуск

1. Новая задача: прочитать этот регламент и паспорт карты, проверить инструменты, статус службы, актуальный исходник, git head и существующие установленные версии.
2. Сформулировать изменение и его область; сделать резервную копию. При необходимости протестировать в отдельной staging папке, а не поверх действующего мира.
3. Обновить исходный код, декларативные пресеты, README, паспорт и журнал. Синтаксис JS/JSON, валидация диапазонов, тесты разрушения/повторного создания, проверка ссылок на файлы.
4. Скомпилировать pack-source в LevelDB packs штатным Foundry CLI для поддерживаемой версии. Publisher build_module только упаковывает уже готовые packs; не компилирует их. Проверить CURRENT, MANIFEST и записи LevelDB, стабильные IDs, версии и зависимости. Не копировать открытые базы мира в релиз.
5. Собрать модуль в Data/satoshi-publisher/workspaces/<module-id>/ или создать готовый ZIP в локальной среде. Manifest должен находиться в корне ZIP для Publisher; Satoshi-Live старых выпусков имеет собственную структуру с папкой модуля.
6. Проверить состав, CRC, SHA-256, размеры, отсутствие секретов/чужих ресурсов, совпадение manifest ID/version/download. Не включать исходные дубликаты, экспериментальные превью, временные файлы и рабочие архивы без цели. Не использовать прежний номер публичного релиза для другого архива.
7. Установить тестовую сборку; активировать только нужные модули, сделать чистый импорт, проверить управление и несколько состояний, перезагрузить клиента и проверить игрока. Существующую сцену с правками владельца не перезаписывать без резервной копии и согласования.
8. Проверить права на все ресурсы. Фиксировать имя автора, прямой источник, дату получения, лицензию, разрешение на распространение, атрибуцию и локальный файл в THIRD_PARTY_ASSETS.md / ASSET_SOURCES.json. Pixabay и другие источники не означают автоматическое право на самостоятельную перепродажу исходника. До индивидуальной проверки не считать коммерческое распространение разрешённым. Не публиковать частные исходники.
9. Коммит исходников в Satoshi-Modules. Publisher github_release создаёт черновик. github_upload_asset требует явного разрешения владельца на публичную публикацию именно этого архива; проверяет ZIP, manifest, размер и digest, публикует только после подтверждения GitHub. Не перезаписывать опубликованные assets.
10. Скачать опубликованный архив для проверки; проверить manifest и SHA, затем обновить стабильный манифест ветки install. Проверить установку по этому URL. Если QA не пройден — оставить предыдущую стабильную ссылку.
11. Обновить этот справочник и AGENTS.md при изменении правил; зафиксировать статус, версию, коммит, путь, проверки, блокеры и оставшиеся работы на GitHub и VDS. Нельзя считать выпуск завершённым без актуальной документации.

Публичные манифесты на момент проверки:
- Satoshi FX 0.2.0: https://raw.githubusercontent.com/hauquynhgiao980-prog/Satoshi-Modules/install/satoshi-fx/module.json
- Satoshi Clearing 0.3.0: https://raw.githubusercontent.com/hauquynhgiao980-prog/Satoshi-Modules/install/satoshi-clearing/module.json

Локальные VDS hotfix не равны релизу GitHub. Следующая версия должна содержать все исправления, заново собранный компендиум, оптимизированные медиа и changelog. Не подменять публичный ZIP 0.3.0.

## 10. Контроль качества перед сдачей

- [ ] Свежая диагностика сервера, правильный модуль/мир, сохранён rollback.
- [ ] Оригиналы ZIP/RAR, точное разрешение, SHA, совмещение всех вариантов.
- [ ] Согласованная сетка, статичные координаты, размеры токенов и расстояния.
- [ ] Токен поверх видео, шейдеров и всех ground-эффектов; слой воспроизводится после смены сцены.
- [ ] Видео сохраняет geometry/FPS/frames; нет видимых границ, прыжков между фазами и случайных дорожек звука.
- [ ] Эффекты независимы, не дёргают землю, не мигают синхронно; отсутствует листопад по умолчанию.
- [ ] Звук локализован, радиусы пересчитаны, петли и уровни проверены, mute/stop работают.
- [ ] Пульт переключает фон, погоду, звук, события; GM-only действия защищены; «Смотреть» не равно «Всем».
- [ ] Проверено повторное открытие, переходы день/ночь/дождь, вход/idle/выход лисы, загрузка игрока и отсутствие ошибок WebGL/консоли.
- [ ] Замерена производительность на реальном клиенте; нет накопления ticker, video texture и таймеров.
- [ ] Код, исходный Adventure и собранный LevelDB синхронизированы; чистый импорт работает.
- [ ] Проверены права, опубликованная версия, скачивание, SHA и установка манифеста.
- [ ] Документация, история и статусы обновлены в обоих местах.

## 11. Текущий реестр и незакрытые задачи (2026-12-02)

| Элемент | Состояние | Следующее действие |
| --- | --- | --- |
| Foundry VDS | 23 инструмента доступны | Использовать штатные инструменты с проверкой результатов |
| Satoshi Publisher 0.1.1 | Установлен; upload_file, сборка и публикация с receipt подтверждены | Использовать staging и контроль SHA; синхронизировать исправление расширения с репозиторием |
| Satoshi Media 0.1.0 | Установлен; download_file и transcode_media (VP9 и WebP Q92) проверены из ChatGPT | Проверять результаты новых задач; при необходимости отдельно тестировать OGG и полное скачивание |
| Satoshi Live 0.1.1 | Установлен; чтение снимков/документов работает | Не менять защиту GM; использовать корректный Foundry API |
| Map Effects & Director (satoshi-fx) | 0.2.1 опубликован, установлен и активен; общая работоспособность подтверждена владельцем | Базовая рабочая версия для следующих согласованных корректировок |
| Three Trails Clearing (satoshi-clearing) | 0.3.1 опубликован, установлен и активен; общая работоспособность подтверждена владельцем | Базовая рабочая версия для следующих согласованных корректировок |
| Сетка | 200 px / 5 ft, 20%, 1 px; массовая миграция одного существующего экземпляра подтверждена | Проверить будущий compiled pack и чистый импорт |
| Слой токенов | Владелец подтвердил исправление | Не ломать регрессией |
| Звуковые радиусы | 19,5 ft костёр / 79,44 ft фон; миграция подтверждена Foundry | Проверка на слух и новый compiled pack |
| Медиа | 14 производных установлены: 6 WebP, 8 VP9; оригиналы сохранены | Браузерный QA, затем безопасное архивирование дубликатов |
| Погода | Реализованы базовые визуальные эффекты | Проверить лучи, листву, дождь, лунный свет |
| Стены и свет | 115 Terrain Walls, tokenVision=true, один управляемый AmbientLight подтверждены; переключатель ночи установлен; регионы труднопроходимости исключены | Проверить режимы, перенести стены и свет в pack-source/compiled pack |
| Подложка за картой | Чёрный #000000 утверждён и внесён в исходник кандидата | Подтвердить изменение существующей сцены; проверить чистый импорт |
| Прегены | 55 русскоязычных героев Fifthpendium (PHB 2024 и EFotA, rules 2024) с индивидуальными портретами и круглыми прозрачными токенами; все 11 пятёрок установлены и проверены | Визуальный QA на сцене, QA бросков/продвижений, проверка выбора договора Валдиса, наследия Мириэль, Тибальта, Ильвен, Корвина, Шаи, Лиориэль и Эландора и прав до распространения |
| Живые токены | Отдельный satoshi-token-fx 0.3.0 / Studio 1.5 на диске, FX 0.3.1, 13 эффектов; клиент пока прежних версий | Проверить свежую загрузку метаданных, F7, OWNER, сохранение и FPS; предыдущая объединённая версия историческая |
| Аудио | 18 установленных записей; состав утверждён для текущего объёма | Сохранить без расширения; проверка лицензий перед выпуском |
| Лиса | Все шесть дневных/ночных фаз в VP9, ссылки переключены | Проверить воспроизведение и стыки в браузере |
| Мышь | Неудачный эксперимент, отложена | Позднее: качественный sprite или контролируемый crop |
| Природа | Базовые частицы/мотылёк | Тени птиц, независимые события, QA |
| Сюжет | Не готов | Костяная насыпь, скелеты, плачущая девушка, цветок |
| Режиссёрский пульт | Общий provider и основные вкладки есть | Плавные переходы, сохранение пресетов, автоматика |
| Пакетное обновление | Идея согласована | Отдельный безопасный инструмент с backup и проверкой, не реализован |
| Выпуск | Three Trails Clearing 0.3.1 / Map Effects & Director 0.2.1 опубликованы и установлены; владелец подтвердил работу | Следующий цикл согласованных корректировок; детальный визуальный QA по необходимости |

## 12. Регламент ведения документации

По поручению владельца от 2026-12-02: документация — обязательная часть каждого изменения инструментов, принципов, архитектуры, модулей и релизов. Это рабочее правило, не самостоятельная фоновая задача.

- Перед работой читать актуальный WORKSHOP.md на VDS и/или GitHub. Сверять редакцию, при расхождении изучать коммиты и реальные файлы. Каноническая история Git — источник версий, фактическое состояние VDS проверяется инструментами.
- После изменения обновить затронутый раздел и реестр. Для новых карт добавить отдельный паспорт; для инструмента — имя, входы, выходы, ограничения, установка, проверки и rollback; для релиза — версию, manifest/download, commit, SHA и результаты QA.
- Обновить номер редакции и дату, добавить запись в историю ниже. Не переписывать прошлые результаты задним числом; уточнять ошибки и изменения статуса.
- Сохранить согласованный текст в Data/satoshi-docs/WORKSHOP.md и в Satoshi-Live/docs/WORKSHOP.md. При обновлении Git использовать текущий blob SHA, не затирать чужие правки. Сравнить сохранённые тексты повторным чтением.
- В финальном отчёте о задаче указывать, обновлена ли документация, путь/коммит и что не удалось. Не помечать операцию выполненной только потому, что написан скрипт, отправлен запрос или создан черновик.
- Если меняются правила обслуживания, обновить и AGENTS.md в Satoshi-Live и его зеркало Data/satoshi-docs/AGENTS.md.
- Никаких секретов, адресов с токенами, временных подписанных URL, личных данных, UUID частного мира и снимков игроков в публичной документации. Служебные команды описывать без credentials.

## 13. История справочника

| Редакция | Дата | Изменение |
| --- | --- | --- |
| 1.0.0 | 2026-12-02 | Первая единая документация: архитектура, доступные 21 MCP-инструмент, подготовленный Media, Satoshi Live, карта и форматы, сетка 200 px, QA и выпуск, порядок синхронизации, актуальные хвосты. Зафиксирована ошибка последней массовой миграции и разница локальных hotfix/релизов. |
| 1.0.1 | 2026-12-02 | Устранена ошибка scene.grid.toObject; подтверждены калибровка 200 px, WebP и звуковые радиусы. Созданы пять прегенов 1 уровня из dnd5e.heroes. Добавлен план тактического света и стен. Ночные MP4 остаются до установки Media; повторное получение исходного ZIP из GitHub в рабочий контейнер не удалось. |
| 1.0.2 | 2026-12-02 | FFmpeg установлен владельцем; ночные фазы лисы конвертированы в VP9 CRF22, все 14 производных подтверждены отчётом и каталогом VDS, runtime переключён на WebM, оригиналы сохранены. Синхронизация справочника с GitHub; визуальный QA и установка Media остаются. |
| 1.0.3 | 2026-12-02 | Satoshi Media 0.1.0 установлен владельцем; устранена ошибка рабочего каталога запуском из /, серверный preflight успешен. Foundry и Publisher проверены. Обновление клиентского списка инструментов и реальные вызовы Media остаются. |
| 1.0.4 | 2026-12-02 | Подтверждены 23 инструмента MCP в ChatGPT; download_file проверен на метаданных и бинарном диапазоне, transcode_media — реальным VP9-тестом в staging. SHA результата и неизменность установленного ролика проверены. |
| 1.0.5 | 2026-12-02 | Дополнительно проверен WebP Q92 из ChatGPT на сохранённом PNG поляны: 2544×1904 без ресайза, 80,5% экономии, контроль исходного и выходного SHA. Активные медиа не изменены; сохранены результаты предыдущего VP9-теста. OGG, полный бинарный экспорт и браузерный QA ещё не проверены. |
| 1.0.6 | 2026-12-02 | Подтверждено создание 115 Terrain Walls в поляне. Установлен локальный opt-in патч синхронизации тактического света с пультом; подготовлены GM-действие настройки и откат. Настройка сцены и визуальный QA ещё требуют проверки. |
| 1.0.7 | 2026-12-02 | Созданы и проверены 10 разных прегенов D&D 2024 из dnd5e.actors24, уровень 1; исправлена маркировка и описание единственного старого предмета Spellbook в копии Занны. Старый набор из пяти героев и прочие документы не изменены. Визуальный QA и упаковка остаются. |
| 1.0.8 | 2026-12-02 | Подтверждена настройка штатного тактического света: GM-действие успешно, 115 стен, один источник костра 10/20 ft, tokenVision включён, дневное глобальное освещение включено. Свежий снимок сцены подтверждает количество стен/света и прежние размеры. Проверка зрения от токена, переключений пульта и будущего чистого импорта остаётся. |
| 1.0.9 | 2026-12-02 | Установлен локальный патч moonlight-v1: три режима времени суток, штатный тусклый глобальный свет лунной ночи и отключённый глобальный свет безлунной ночи, сохранение выбора. Синтаксис и изолированные тесты пройдены; игровое состояние не менялось, требуется обновление браузера и QA новых режимов. |
| 1.0.10 | 2026-12-02 | Владелец утвердил текущий функциональный объём поляны, отказался от труднопроходимых регионов и новых звуков. Зафиксирован чёрный Scene.backgroundColor, обновлён локальный pack-source, подготовлено подтверждаемое GM-действие для существующей сцены. Сборка/выпуск не выполнялись. |
| 1.0.11 | 2026-12-02 | Созданы и проверены 10 русскоязычных прегенов непосредственно из Fifthpendium 2024; исправлен фильтр выбора заклинаний. Все прежние наборы сохранены, новый набор — основной для русскоязычной игры. Игровой QA и проверка прав перед распространением остаются. |
| 1.0.12 | 2026-12-02 | Подготовлены отдельные локальные исходники Three Trails Clearing 0.3.1 и Map Effects & Director 0.2.1 с английскими названиями, прежними IDs, стенами, светом, чёрной подложкой и оптимизированными медиа. Контрольный план и build.mjs готовы; компиляция LevelDB и ZIP ещё не выполнены, нужен один запуск от ubuntu. Публичные версии и действующий мир не изменены. |
| 1.0.13 | 2026-12-02 | Владелец успешно выполнил build.mjs; проверены медиа и точный LevelDB round-trip обоих пакетов. Publisher создал локальные ZIP 0.3.1/0.2.1; размеры, SHA-256, распаковка и Adventure/Macro JSON подтверждены. Чистая установка и публикация ещё не выполнялись. |
| 1.0.14 | 2026-12-02 | Подтверждено назначение пяти пар новых портретов и круглых прозрачных токенов русскоязычным прегенам, WebP Q92 без ресайза, оригиналы и резервные ссылки сохранены. Вторая пятёрка и визуальный QA остаются. |
| 1.0.15 | 2026-12-02 | Старые каталоги Clearing 0.3.0 и FX 0.2.0 по поручению владельца вынесены из Data/modules в резервную папку pre-clean-install-0.3.1. Новые ZIP и оригиналы сохранены, рабочий каталог проверен. Новые версии ещё не установлены; Foundry не перезапускался. |
| 1.0.16 | 2026-12-02 | Установлены и проверены портреты и вручную собранные прозрачные токены второй пятёрки прегенов. Архив V2 и исходники сохранены, все 10 героев оформлены. Визуальный QA на сцене остаётся. |
| 1.0.17 | 2026-12-02 | Получено явное разрешение на публикацию двух точных ZIP; источники Pixabay и условия использования проверены, кредиты и код обоих кандидатов синхронизированы с Satoshi-Modules/main. Созданы два пустых draft; обнаружена ошибка поиска черновиков Publisher, подготовлен hotfix 0.1.1 с проверяемыми receipt. Загрузка и продвижение манифестов заблокированы до установки исправления; действующие публичные релизы не изменены. |
| 1.0.18 | 2026-12-02 | Publisher 0.1.1 установлен и проверен. Оба одобренных ZIP опубликованы, GitHub digest подтверждён, публичные ZIP скачаны и распакованы. Stable manifest обоих модулей обновлены коммитом 2a0b3b6eea10432e0479211ee0352399d2af40f0 и проверены через raw URL. Установка и игровой QA остаются. |
| 1.0.19 | 2026-12-02 | Подтверждена установка и активность опубликованных версий Clearing 0.3.1 / FX 0.2.1. Владелец сообщил об общей работоспособности. Зафиксирована контрольная версия для новых корректировок; сцену, модули и службу не меняли. |
| 1.0.20 | 2026-12-02 | Созданы и проверены пять новых прегенов с портретами и токенами V3, в том числе нативный Артефактор EFotA; исправлены подбор и аудит его заклинаний. Основной набор расширен до 15 героев, первые десять сохранены без изменений. |
| 1.0.21 | 2026-12-02 | Сохранены дословные промты владельца для Midjourney (пустая поляна / основа Edit центра), три исходных промта MiniMax, точные координаты четырёх кропов, полный ComfyUI workflow и паспорт SHA-256 трёх архивов и их содержимого. Семь текстовых оригиналов сверены побайтно. Различены архивные цели генерации и фактические рабочие видео; игровые файлы не менялись. |
| 1.0.22 | 2026-12-02 | Созданы и проверены пять новых прегенов с портретами и вручную собранными токенами V4; основной набор расширен до 20 героев, первые пятнадцать сохранены без изменений. Зафиксирован нюанс идентификатора наследия Мириэль для игрового QA. |
| 1.0.23 | 2026-12-02 | Сохранён новый эксперимент MiniMax H3: ночные феи, проверенный архивный кроп 1440×1440 без изменения пикселей, промт и предложенные параметры первого теста. Генерация и runtime ещё не проверены; рабочая карта не изменена. |
| 1.0.24 | 2026-12-02 | Уточнён рецепт ночных фей: пустая поляна без кострища, исходник night_empty.png, прежние координаты 1440×1440. Подготовлен точный crop-скрипт и новый промт; запуск и получение PNG ещё не подтверждены. |
| 1.0.25 | 2026-12-02 | Подтверждён точный ночной crop пустой поляны 1440×1440, x=472, y=288 из оригинального night_empty.png; исходный SHA, pixel_exact=true, resized=false, выходной SHA и размер сверены. PNG сохранён на VDS. Генерация фей ещё не выполнена. |
| 1.0.26 | 2026-12-03 | Зафиксирован подтверждённый результат создания пятой пятёрки с портретами и вручную собранными токенами V5 (операция 2026-12-02). Основной набор расширен до 25 героев, первые двадцать сохранены без изменений; повторный запуск не потребовался. |
| 1.0.27 | 2026-12-03 | Зафиксирована успешная установка шестой пятёрки (30 героев), подготовлены и загружены портреты и токены V7, проверен скрипт создания героев 31–35. Создание V7 ещё не подтверждено. |
| 1.0.28 | 2026-12-03 | Зафиксирована успешная установка седьмой пятёрки (35 героев); загружены и проверены портреты и вручную собранные токены V8, подготовлен скрипт создания героев 36–40. Создание V8 ещё не подтверждено. |
| 1.0.29 | 2026-12-03 | Зафиксирована успешная установка восьмой пятёрки (40 героев); загружены и проверены портреты и вручную собранные токены V9, подготовлен скрипт создания героев 41–45. Создание V9 ещё не подтверждено. |
| 1.0.30 | 2026-12-03 | Зафиксирована успешная установка девятой пятёрки (45 героев); загружены и проверены портреты и вручную собранные токены V10, подготовлен скрипт создания героев 46–50. Создание V10 ещё не подтверждено. |
| 1.0.31 | 2026-12-03 | Зафиксирована успешная установка десятой пятёрки (50 героев); загружены и проверены портреты и вручную собранные токены V11, подготовлен скрипт создания героев 51–55. Создание V11 ещё не подтверждено. |
| 1.0.32 | 2026-12-03 | Зафиксирована успешная установка одиннадцатой пятёрки (55 героев), пять новых листов, портретов и токенов проверены; предыдущие 50 героев не изменены. |
| 1.0.33 | 2026-12-03 | Подготовлен независимый эксперимент живого токена Валдиса на PIXI Mesh/Shader; исходники и маски на VDS, нативный локальный предпросмотр ожидает подтверждения GM. Не установлен в мир. |
| 1.0.34 | 2026-12-03 | Зафиксирован успешный нативный тест Валдиса V1. Расширен код PIXI Shader Lab V2: локальное колыхание перьев, вращающийся вихрь, три орбитальные искры, независимые переключатели и проверки масок. V2 подготовлен, ожидает native QA. |
| 1.0.35 | 2026-12-03 | Подтверждён нативный результат Shader Lab V2: шесть эффектов, вихрь и перья активны в своих масках, frameMax/faceMax/alphaMax/loopMax/vortexOutside/featherOutside/featureAlphaMax=0. V2 — рабочий технический baseline локального стенда; визуальная оценка и игровой runtime остаются. Игровые документы и код не изменены. |
| 1.0.36 | 2026-12-03 | Подготовлен Shader Lab V3 Валдиса: яркий амулет, две извивающиеся ленты магии, усиленный вихрь и локальные проверки яркости/масок. V2 и BODY сохранены. Синтаксис JS и read-back пройдены, native QA ожидает GM. |
| 1.0.37 | 2026-12-03 | Подтверждён native QA Валдиса V3. По согласованию подготовлен GM-only Token FX Studio 1: пять универсальных эффектов, разметка UV, локальные черновики и JSON, пробная интеграция одного native mesh с восстановлением. Синтаксис и read-back пройдены, клиентский запуск и GPU QA ещё не подтверждены. |
| 1.0.38 | 2026-12-03 | Подтверждён запуск Studio V1. По скриншоту владельца подготовлен UI-патч 1.1 для пропорций превью, прокрутки и совмещения UV; открытые черновики сохраняются, ядро неизменно. Native DOM QA ожидает GM. |
| 1.0.39 | 2026-12-03 | Подтверждена геометрия Studio 1.1 (290×290, ratio/UV error=0). По согласию владельца подготовлены Studio 1.2, независимый runtime и локальный пакет satoshi-token-fx 0.1.0: сохранение экземпляра/прототипа, удаление, отмена. Проверены хеши, синтаксис и mock storage; пакет не активирован, запуск и запись в мире ещё не подтверждены. |
| 1.0.40 | 2026-12-03 | Подтверждён нативный запуск Studio 1.2. По запросу владельца создан редактор 1.3 с кнопкой в листе, новым интерфейсом и правами OWNER/GM. Пакет 0.1.1 установлен на диск, 0.1.0 сохранён, mock прав и хеши проверены. Модуль не активирован; реальный клиентский тест ещё требуется. |
| 1.0.41 | 2026-12-03 | Зафиксирован отказ первого Live-запуска Studio 1.3 из-за повторного объявления api; подготовлен изолированный hotfix для кнопки в основном листе Селис, синтаксис с параметрами Live и хеши проверены. Native QA ожидается. |
| 1.0.42 | 2026-12-03 | Подтверждена кнопка Studio 1.3 в листе Селис. Подготовлена локальная аддитивная накладка Satoshi FX 0.3.0 с единым ID, tokenFX API, сохранением Map FX/Director и старых профилей; mock init/setup/ready и SHA пройдены. Из-за устаревшего heartbeat установка остановлена, 0.2.1 не изменён. |
| 1.0.43 | 2026-12-03 | По решению владельца подготовлена отдельная накладка Satoshi FX 0.3.0 с полным редактором внутри F7, без F6; сохранена кнопка OWNER/GM в листе, mock навигации и совместимости пройден. Активный 0.2.1 и предыдущий кандидат сохранены; native QA и установка остаются. |
| 1.0.44 | 2026-12-03 | Подготовлена отдельная накладка Studio 1.4 с 13 эффектами (8 новых), каталогом, старой схемой профилей, прежними лимитами и F7-inline. JS/profile/uniform и отдельный EGL pixel QA пройдены, active 0.2.1 сохранён; native QA и установка остаются. |
| 1.0.45 | 2026-12-03 | По поручению владельца установлена локальная накладка Satoshi FX 0.3.0 / Studio 1.4 на диск VDS; 12 SHA preflight, backup и 5 read-back пройдены, manifest заменён последним. Служба не перезапускалась; клиент ещё 0.2.1, reload и native QA ожидаются. Публичный релиз не менялся. |
| 1.0.46 | 2026-12-03 | После reload новый F7 виден, но Studio не инициализирован: свежий heartbeat новой GM-сессии подтверждает старые метаданные 0.2.1 при manifest 0.3.0 на диске. Рекомендован штатный возврат в Setup и повторный запуск мира; служба и код не изменены. |
| 1.0.47 | 2026-12-03 | Владелец подтвердил работу Satoshi FX; свежий heartbeat подтверждает активный 0.3.0 и готовую сцену. Сервер не перезапускался. Расширенный native QA и публикация остаются. |
| 1.0.48 | 2026-12-04 | Сверены изменения владельца: FX 0.3.1, отдельный Token FX 0.3.0 / Studio 1.5, Clearing 0.4.0 на диске; клиент сообщает старые версии. Сохранены портрет и последний токен лисы в assets/characters/fox, размеры и SHA проверены. Actor и нативная проверка ожидаются. |
| 1.0.49 | 2026-12-04 | Сохранён новый набор персонажей поляны: пять отдельных портретов гоблинов и пять вручную собранных токенов, WebP и оригиналы PNG. Проверены все 15 SHA-256 и размеры WebP; игровой импорт и публикация не выполнялись. |
| 1.0.50 | 2026-12-04 | Сохранён отдельный набор пяти гоблинов-шаманов: 5 портретов и 5 вручную собранных токенов в assets/characters/goblin-shamans, 5 PNG в originals. Все 15 SHA-256 совпали; игровые документы не изменены. |
| 1.0.51 | 2026-12-04 | Сохранены пять отдельных портретов гоблинов-воинов и пять вручную собранных токенов в assets/characters/goblin-warriors, исходники PNG отдельно. Все 15 SHA-256 и размеры проверены; игровые документы не изменены. |
