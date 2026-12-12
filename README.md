# OpenCodeLimits

Плагин для Rune показывает, сколько осталось от пятичасового и недельного лимитов Codex и Claude Code и когда они сбросятся.

## Установка на Linux

Нужны Rune с API плагинов 1.15+, Node.js 20+, Git. На новом компьютере войдите в Codex CLI, Claude Code или оба приложения. Плагин показывает только установленные CLI из PATH. Если нет ни одного, появится `No subscriptions detected`. Плагин использует местные сессии.

```sh
git clone https://github.com/dobrianskyi/OpenCodeLimits.git
cd OpenCodeLimits
./install.sh
```

Откройте Rune и включите «OpenCodeLimits» в Settings → Extensions → Plugins.
Нажмите значок спидометра «OpenCodeLimits» вверху левой панели рядом с поиском или вызовите `/limits`.

## Обновление

В папке OpenCodeLimits выполните:

```sh
git pull --ff-only
./install.sh
```

Перезагрузите плагин в Settings → Extensions → Plugins.

## Источники данных

Запросы идут при открытии и по кнопке «Refresh». Проценты показывают остаток, время сброса местное.
Codex: локальный `codex app-server`, метод `account/rateLimits/read`. Если в Rune выбран другой аккаунт, показания относятся к CLI.
Claude Code: локальная сессия из `$CLAUDE_CONFIG_DIR/.credentials.json` (по умолчанию ~/.claude) для запроса к https://api.anthropic.com/api/oauth/usage. При истечении сессии откройте Claude Code и выполните /usage. Этот интерфейс Anthropic может измениться.
В окно Rune передаются только лимиты, время и диагностические сообщения.

Проверка: `node --test test.cjs`, живой запрос: `node worker.cjs`.
