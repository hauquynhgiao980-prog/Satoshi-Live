# Satoshi Live 0.1.1

Модуль Мастерской Сатоши для Foundry VTT 13.

## Начало работы

Включите **Satoshi Live — Мастерская Сатоши** в настройках модулей мира и перезагрузите клиент ведущего. Пульт доступен в настройках модулей кнопкой **Открыть пульт Satoshi Live**.

Активный GM-клиент автоматически записывает `Data/satoshi-live/status.json`: мир, система, просматриваемая и активная сцены, открытые окна Foundry, выбранные токены, пользователи, компендиумы и включённые модули. Для свежего снимка нужен открытый браузер GM по HTTPS или localhost. Снимок старше 45 секунд считается устаревшим.

Публичный клиентский API:

```js
SatoshiLive.open();    // пульт
SatoshiLive.status();  // локальный снимок ведущего клиента или null
await SatoshiLive.publish(); // обновить status.json
```

То же API доступно через `game.modules.get('satoshi-live').api`.

## Канал разработки

- Запрос: `Data/satoshi-live/request.json`.
- Ответ: `Data/satoshi-live/responses/<id>.json`.
- Исходники действий: `Data/satoshi-live/actions/<filename>.js`.
- Протокол: `satoshi-live/1`; обязательны актуальные worldId/sessionId, уникальный id, createdAt/expiresAt, op и args.

Операции: `status`, `list_compendiums`, `get_compendium_index`, `get_document`, `run_action`. Последняя всегда показывает код и требует подтверждения ведущего; по умолчанию выбран отказ. Старые сеансы и истёкшие команды не исполняются.

Полные исходники, примеры и описание протокола находятся в source-архиве той же версии. JavaScript-действия имеют права GM; это не песочница. Модуль использует только собственную папку `satoshi-live`.
