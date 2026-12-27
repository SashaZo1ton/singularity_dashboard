# Public UI test evidence — 2026-08-16

## Desktop baseline

Публичный домен `https://singularity2026.manus.space/` открылся. React-интерфейс отрисован, HUD отображает SRI 56.3%, все пять доменных панелей, центральный countdown и ленту из 10 981 материалов.

## SRI methodology

Кнопка SRI успешно открывает модальное окно **Singularity Readiness Index**. Внутри видны значение 56.3% ± 3%, график исторической/прогнозной траектории, доменные вклады, переключатели сценариев и кнопка Metric Provenance · 18 Inputs.

## Next checks

Проверить переключение сценариев countdown, фильтрацию и saved state ленты, мобильную компоновку, console errors и публичные endpoints.

## Countdown scenarios

Переключение на **Optimistic** сработало корректно: шапка изменилась на `OPTIMISTIC · target 85%`, а countdown обновился с базовых 8 лет 135 дней до 3 лет 226 дней. При проверке стал доступен регулятор громкости после инициализации audio engine; это ожидаемое поведение компонента.

Также подтверждён **Conservative**: header показывает `CONSERVATIVE · target 99%`, а countdown меняется на 20 лет 284 дня. Возврат к **Base** корректно восстанавливает `BASE · target 95%` и 8 лет 135 дней. Все три сценария обновляют расчёт и активное состояние без визуального сбоя.

## News feed filters

Категории **AI** и **Quantum** применяются без визуального артефакта заливки текста: после выбора AI показаны AI-публикации, после выбора Quantum — специализированные Quantum Insider и тематические материалы. В каждом случае лента сразу обновляет десять строк, HUD остаётся стабильным.

Категория **Cybersecurity** также корректно изолирует профильные публикации; после возврата к **All** общий поток восстанавливается без артефактов текста или ломаного layout.

## Source link

Клик по материалу из общей ленты открывает исходную публикацию на сайте издателя (проверено на Tom’s Hardware); title, URL и полный текст первоисточника загружаются. Таким образом, пользователь может перейти из dashboard к исходному материалу.

## Initial loading state

После повторного открытия страницы лента кратко показывает `SYNCING` и скелетон с нулём записей, затем успешно переходит в `LIVE · 10981` и отображает двадцать статей. Состояние загрузки не блокирует остальные панели HUD.

## Saved articles access

На неавторизованной публичной сессии элементы `SAVED` и bookmark не отображаются. Это соответствует контракту: клиент включает эти элементы только при `isAuthenticated`, а серверные маршруты bookmark требуют аутентифицированной пользовательской сессии. Полный e2e тест private read-later будет выполнен отдельно в авторизованной сессии.

## Browser console

После переходов по фильтрам, scenarios, methodology modal, source link и возврата к приложению консоль не содержит runtime errors или warnings приложения. В ней присутствует только диагностический результат проверки bookmark-контролов.

## Mobile viewport and public endpoints

На ширине **390 px** верхняя часть HUD сохраняет читаемость: центральный SVG countdown помещается в экран, кнопка ASK JARVIS остаётся доступной, а три сценария отображаются в одну строку. Нижняя граница кадра показывает начало Global Intelligence Feed. Headless screenshot сделан в новой сессии и поэтому зафиксировал штатный `SYNCING` skeleton; desktop-проверка подтверждает последующий переход ленты в LIVE.

Публичные `robots.txt` и `sitemap.xml` отдаются с HTTP 200. `robots.txt` разрешает индексирование сайта, закрывает `/api/` и указывает корректный sitemap. В sitemap canonical URL — `https://singularity2026.manus.space/`, `changefreq` — `weekly`. Проверочный запрос `news.list` также вернул HTTP 200 и валидный JSON с AI-статьёй.

## ASK JARVIS

HTML-кнопка **ASK JARVIS** остаётся доступной и реагирует на нажатие без изменения layout или console errors. В headless-среде нельзя подтвердить фактическое воспроизведение речи, поэтому аудиовыход требует отдельной ручной проверки в браузере с включённым звуком.

## Auth and audio prerequisites

Повторная проверка `auth.me` на production-домене вернула HTTP 200 и пустого пользователя: текущая browser-сессия действительно не авторизована. Поэтому private bookmark e2e невозможно выполнить без входа и это не является дефектом публичного UI. Браузер поддерживает `speechSynthesis`, `AudioContext` и `mediaDevices`; страница работает в secure context. Технические предпосылки для JARVIS audio выполнены, а фактическая слышимость требует ручного подтверждения пользователя на устройстве с активным аудиоканалом.

## Public security and API checks

Production homepage отвечает по HTTPS с HSTS, CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` и `Referrer-Policy: strict-origin-when-cross-origin`. Публичный GET `news.stats` вернул HTTP 200 и согласованный набор статистики с общим количеством 10 981. Неавторизованный запрос к `bookmarks.ids` корректно заблокирован HTTP 401 (`UNAUTHORIZED`), что подтверждает защиту private read-later API.

## Persistent scenario state

После повторного открытия production-домена ранее выбранный **Optimistic** countdown-сценарий сохранился: header остался в состоянии `OPTIMISTIC`, target — 85%, а таймер показывает 3 года 26 дней. Лента также восстановилась в `LIVE` с 20 статьями, что подтверждает persistence сценария без регрессии загрузки.

## External access path

Временный URL формата `3000-…manus.computer` — preview внутри рабочей среды и не предназначен для внешнего открытия. Оба опубликованных внешних адреса доступны: `https://singularity2026.manus.space` (основной) и `https://singularitydash-hadcw8q5.manus.space` (резервный) вернули HTTP 200. Во внешней коммуникации следует использовать основной домен `singularity2026.manus.space`.

## Authorization and console diagnostics — follow-up

На production API запрос `auth.me` без пользовательской сессии штатно возвращает HTTP 200 и `json: null`: это означает **анонимное состояние**, а не ошибку авторизации. В таком состоянии `SAVED` и bookmark-кнопки намеренно скрыты, а private API возвращает 401.

Headless-проверка production-консоли не нашла исключений приложения (`Uncaught`, `TypeError`, `ReferenceError`, `SyntaxError`). Найдены две информационные CSP-диагностики: опубликованная платформа добавляет Plausible analytics script и inline analytics snippet, однако CSP приложения корректно блокирует их (`script-src 'self'`). Эти сообщения не нарушают загрузку React/HUD/API; аналитика платформы не выполняется. Источник этих тегов отсутствует в `client/index.html`, поэтому исправление относится к уровню hosting/platform, а не к коду dashboard. Ослаблять CSP ради сторонней аналитики не рекомендуется.
