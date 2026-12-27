# Singularity Index Dashboard — TODO

## Готово

### Продукт

- [x] HUD-дашборд с пятью доменными панелями и модальными деталями
- [x] SRI с логистической проекцией и тремя сценариями
- [x] Countdown Timer с SVG-геометрией «глаз»
- [x] Лента новостей: 30 отобранных RSS-источников, 6 категорий, фильтры и релевантность
- [x] LLM-обогащение статей: оценка релевантности и краткая сводка
- [x] Детектор прорывов с оценкой важности и уведомлениями владельцу
- [x] Голосовой JARVIS: Whisper, GPT/Gemini/Claude и wake word
- [x] Аудиодвижок с синтезированными UI-звуками и ambient-треком
- [x] Убрана бегущая строка из NewsFeed; исправлен визуальный глюк переключения категорий

### Инженерная база

- [x] ESLint, строгий TypeScript и CI с полным quality gate
- [x] Удалён неиспользуемый код и служебные .manus/db-артефакты
- [x] Контроль доступа tRPC, rate limit, security headers, сжатие и redacted errors
- [x] Единый источник правды для метрик, источников и категорий в shared/
- [x] Исправлены очередь прорывов и присвоение source tier
- [x] Метрики: ingestion, валидация, provenance, confidence, staleness и SRI snapshots
- [x] SRI Trend Chart построен на фактической fitted-модели
- [x] Сценарий и фильтры новостей сохраняются между сессиями
- [x] Первая загрузка оптимизирована: HTML 380 KB → 14 KB; тяжёлые модали отложены
- [x] Исправлено противоречивое отображение SRI в шапке; крупное значение и детализация используют одну формулу
- [x] Усилен фильтр новостей и удалены сохранённые consumer-статьи вне тематики индекса
- [x] На mobile дашборд переведён на естественную вертикальную прокрутку, доступны все панели
- [x] SEO-файлы sitemap/robots/llms генерируются при сборке

## Релизный цикл — Aug 2026

- [x] Синхронизировать и критически оценить ветку Claude без потери stable main
- [x] Выполнить технический аудит, проверку TypeScript, ESLint, тестов и production build
- [x] Завершить безопасную интеграцию изменений Claude в main
- [x] Визуально проверить ключевые сценарии на desktop и mobile
- [x] Настроить безопасный pipeline обновления метрик и индикацию свежести данных
- [x] Прогнать финальный quality gate и сохранить milestone-чекпоинт

## Backlog — данные и достоверность

- [x] Прозондировать и включить подтверждённые источники метрик через pnpm metrics:probe (ARC Prize Results verified; остальные остаются disabled)
- [x] Сверить все 18 метрик с первоисточниками (2026-12-27): 8 подтверждены, 10 без данных моложе 60 дней; источники и оговорки в shared/metricEvidence.ts
- [x] Включить автообновление GPQA Diamond; SWE-bench выключен, потому что официальный файл не обновлялся с февраля 2026
- [ ] Обновлять 10 метрик со статусом no-fresh-data по мере появления источников: через панель владельца или pnpm metrics:update
- [x] Поднять уже пройденные пороги (2026-12-27): ARC-AGI-2 и SWE-bench Verified 95 → 100, Quantum Volume 10M → 1B; обоснование в shared/metricEvidence.ts
- [ ] Заменить SWE-bench Verified более новым тестом: OpenAI перестала его использовать в феврале 2026
- [x] Заменить показатели без издателя (решение владельца 2026-12-27): Multimodal → OSWorld 2.0, Training Speed → Remote Labor Index, FLOP Cost → цена чипа Nvidia за PFLOP/s, Autonomy Level → BEHAVIOR-1K; GPU Market Maturity убран
- [ ] Заменить MMLU, который лаборатории перестали публиковать
- [ ] Добавлять machine-readable источники для manual-only метрик
- [x] Заменить составленную вручную HISTORICAL_SRI расчётом по датированным источникам (shared/metricHistory.ts)

## Backlog — продукт

- [x] Финальная mobile-полировка header, фильтров ленты и интерактивных панелей
- [x] News bookmarking / read-later
- [x] Браузерные уведомления о high/critical breakthrough alerts при неактивной вкладке
- [ ] Background Web Push через service worker и VAPID, если уведомления должны приходить после закрытия вкладки
- [x] Панель владельца: управление порогами и категориями alert-уведомлений, статус источников SRI
- [x] Добавить ручной allowlist только для верифицированных metric sources после успешного probe

## Backlog — инфраструктура

- [ ] Перенести rate limit в Redis/KV при запуске на нескольких инстансах
- [x] Принять решение: Manus Forge остаётся production runtime; portability — через будущие server-side adapters
- [x] Перенести legacy ambient audio, HUD background и OG image в project-linked asset storage
- [x] Устранить оставшиеся lint warnings в платформенном \_core-слое
- [x] Устранены предупреждения lint в клиентских эффектах, Audio и Web Speech hooks; pnpm lint проходит без предупреждений

## Дополнительная полировка — Aug 2026

- [x] Браузерные уведомления high/critical alert после явного согласия владельца; активируются только при неактивной вкладке
- [x] Статус ленты различает SYNCING, LIVE и OFFLINE; первая загрузка больше не выглядит как ошибка сети
- [x] Усилен фильтр tutorial-материалов и спекулятивного stock-шума; добавлены регрессионные тесты
- [x] Статус устаревших SRI-данных явно маркируется в шапке

## Операционная готовность — Aug 2026

- [x] Подготовить OPERATIONS.md: безопасное обновление данных, alerts, quality gate и production checklist
- [x] Установить production canonical URL для sitemap, robots и social metadata
- [x] Добавить canonical и OG URL в HTML-шаблон, убрать дублирующую загрузку шрифтов
- [x] Показать в SRI-модальном окне компактный список метрик, источников и дат верификации
- [x] Обновить ARC-AGI-2 с 77.1% до 92.5% по официальной странице ARC Prize Results (2026-08-16)
- [x] Устранить статичное дублирование ARC-AGI-2 в AI-панели и деталях после обновления модели SRI

## Отложено по решению владельца — production integrations

- [ ] Подключить VAPID_PUBLIC_KEY и VAPID_PRIVATE_KEY, затем реализовать Web Push после закрытия вкладки
- [ ] Подключить REDIS_URL или KV-провайдер и перенести rate limit из памяти процесса в распределённое хранилище

- [x] Добавить и верифицировать безопасный regex-max extractor для официальной страницы ARC Prize Results

- [x] Добавить owner-only ручное обновление метрик с валидацией, provenance и журналом чтений
- [x] Обновить fusion investment: 11.2 → 14.24 млрд долларов по FIA Global Fusion Industry Report 2026 (2026-08-16)

- [x] Принять решение: Manus Forge остаётся production runtime; portability реализуется через будущие узкие server-side adapters
- [x] Скорректировать субъективный autonomy level: 4.8 → 2.5, явно обозначить его как internal maturity rubric, не как стандартизованную шкалу
- [x] Явно маркировать SRI history как сочетание reconstructed и recorded points в легенде графика
- [x] Развести NIF target gain и коммерческую готовность fusion в HUD и SRI-описаниях; убрать вводящую в заблуждение надпись Q=10 commercial
- [x] Документировать безопасные prerequisites и fallback для VAPID Web Push и Redis/KV в OPERATIONS.md
- [x] Ограничить Cybersecurity incidents AI/robotics-контекстом и удалить из ленты generic cybercrime без такой связи
- [x] Отфильтровать generic cybercrime, PC-market и solar-шум из сохранённой intelligence feed; сохранить только AI/robotics cybersecurity-инциденты
- [x] Обновить Logical Qubits: 200 → 96 по первичной публикации QuEra (2026-08-16; с 2026-12-27 значение 48, потому что 96 показаны только с обнаружением ошибок) и показать manual source links в SRI ledger
- [x] Исключить generic hack-back policy из intelligence feed с регрессионным тестом
- [x] Зафиксировать первый recorded SRI snapshot: 53.8 ±3.1, data quality 30%, 1 automated metric (2026-08-16)
- [x] Обновить Quantum Volume: 1,500 → 8,388,608 по первичному результату Quantinuum; перекалибровать порог до 10M и вывести source link в SRI ledger
- [x] Исправить открытие SRI methodology modal и визуально проверить provenance links в ledger (ARC Prize, QuEra, Quantinuum, FIA)
- [x] Восстановить historical robotics sparkline после точечной Quantum Volume калибровки
- [x] Уточнить fusion HUD: заменить неоднозначный ITER label на MULTI-SOURCE и добавить контекст разделённых experimental / construction метрик
- [x] Стабилизировать owner access-тест metrics.refresh: изолировать его от outbound ingestion mock-ом
- [x] Обновить Unit Cost: $15,000 → $13,500 по официальной базовой цене Unitree G1; явно обозначить показатель как per-model proxy и вывести manual source link
- [x] Связать HUD Global AI Compute с единой SRI-метрикой и явно пометить 155K ExaFLOPs как project estimate
- [x] Подтвердить EAST plasma confinement 1,066s по первичной публикации Chinese Academy of Sciences, обновить verifiedAt и вывести manual source link
- [x] Исправить helper pnpm metrics:update: повторная верификация того же значения теперь обновляет verifiedAt; добавить регрессионный plasma test
- [x] Явно пометить 55,000 deployed humanoids как PROJECT EST. UNITS в Robotics HUD
- [x] Сделать в шапке SRI число stale metrics явным: STALE · n/18 REVIEW вместо одной неоднозначной даты
- [x] Обновить NIF target gain: 4.2 → 4.13 по LLNL FY2025 Annual Report; добавить manual source link и сохранить distinction от facility net energy

## Доступность preview — Aug 2026

- [x] Проверить preview: сервер работает, но временный Manus URL может быть недоступен вне рабочей среды
- [ ] Опубликовать актуальный checkpoint через кнопку Publish, чтобы основной домен получил последнюю рабочую версию

## Отложено по решению владельца — верификация SRI-источников

- [ ] Провести первичную проверку и при необходимости ручное обновление SWE-bench Verified только по воспроизводимому официальному leaderboard
- [ ] Провести первичную проверку MMLU и GPQA Diamond; не подменять сравнимость метрик маркетинговыми результатами моделей
- [ ] Проверить Global AI Compute по воспроизводимым первичным данным перед изменением estimated-показателей
- [ ] Вернуться к поиску machine-readable источников для manual-only метрик только после отдельного запроса владельца

## Проверка публичного развёртывания — Aug 2026

- [x] Проверить доступность основного и резервного публичных доменов: оба открываются и отдают актуальный интерфейс

## Финальный релизный аудит — Aug 2026

- [x] Проверить фронтенд: доступность, responsive-поведение, UX-сценарии и runtime-ошибки
- [x] Проверить бэкенд: маршруты, права доступа, rate limit, обработку ошибок и данные
- [x] Проверить тесты, production build, SEO и публичное развёртывание
- [x] Подготовить критический отчёт с приоритизированными релизными рисками и исправлениями

## Critical release audit findings — Aug 16, 2026

- [x] Провести полный критический аудит frontend, backend, данных, безопасности, SEO, CI и deploy
- [x] P0: обновить high-risk production dependencies и довести pnpm audit --prod до отсутствия high findings (2026-08-16: audit clean)
- [x] P1: устранить initial countdown flash и добавить touch/keyboard-доступ к ASK JARVIS (2 regression tests)
- [x] P1: расширить prefers-reduced-motion, focus-visible и touch targets до 44px
- [ ] P1: внедрить singleton scheduler, distributed Redis/KV rate limit и JARVIS audio retention policy перед autoscale
- [x] P2: синхронизировать sitemap changefreq с фактической freshness SRI-метрик (weekly + regression test)
- [x] P2: добавить CI dependency audit, public-domain smoke test и coverage policy
- [ ] P3: выполнить bundle analysis и оптимизировать vendor chunk без разрыва React graph

## Финальное тестирование опубликованной версии — Aug 2026

- [x] Проверить загрузку основного домена, HUD, таймер и SRI methodology
- [x] Проверить фильтры ленты, публичное auth-gated состояние Saved и ключевые интерактивные сценарии
- [x] Проверить mobile viewport, browser console и критические public endpoints

- [ ] Выполнить e2e-проверку добавления и удаления bookmark в авторизованной пользовательской сессии
- [ ] Вручную подтвердить аудиовыход ASK JARVIS в браузере с включённым звуком

- [x] Уточнить в документации и финальной проверке, что внешний доступ выполняется через опубликованный домен, а не временный preview URL

- [ ] Разобрать проблему внешней страницы авторизации перед повторной e2e-проверкой private bookmarks

- [x] Проверить текущий статус авторизации и ошибки production-страницы после входа пользователя
