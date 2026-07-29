# Singularity Dashboard TODO

## Timer Enhancements
- [ ] Добавить анимацию "разлета" колец таймера при наведении курсора
- [ ] Реализовать тихий механический звук (тик) при смене минут

## Voice Control Integration (Completed)
- [x] Upgrade project to full-stack (web-db-user)
- [x] Install backend dependencies (form-data)
- [x] Create JARVIS tRPC router with processVoice and askText mutations
- [x] Implement useVoiceRecorder hook for browser audio capture
- [x] Create VoiceControl component with mic button and status panel
- [x] Add speakText, stopSpeaking, isSpeaking to useAudioEngine
- [x] Integrate VoiceControl into Home.tsx header (desktop and mobile)
- [x] Write vitest tests for JARVIS API
- [x] Голосовая команда для JARVIS: "Сколько времени осталось?" (теперь можно спрашивать любые вопросы)

## Wake-Word Activation
- [x] Создать хук useWakeWord для распознавания "Hey JARVIS"
- [x] Интегрировать wake-word в VoiceControl
- [x] Добавить индикатор прослушивания и настройки
- [x] Исправить обработку сетевых ошибок (retry-логика)

## Layout Fixes
- [x] Исправить наложение в COMPUTE & QUANTUM
- [x] Переработать расположение иконок JARVIS в хедере
- [x] Обеспечить симметрию и системность расположения

## Data Update (December 2025)
- [x] Исследовать актуальные данные по AI (бенчмарки, модели, прогнозы)
- [x] Исследовать данные по вычислительным мощностям (FLOPS, GPU)
- [x] Исследовать данные по робототехнике (humanoid, производство)
- [x] Исследовать данные по квантовым вычислениям (кубиты, quantum volume)
- [x] Исследовать данные по термоядерному синтезу (Q-factor, проекты)
- [x] Обновить data.ts с актуальными данными

## Mobile Optimization (Completed)
- [x] Проверить и улучшить адаптивность таймера на мобильных устройствах
- [x] Добавить VoiceControl для мобильной версии


## Data Update to December 27, 2025
- [x] Исследовать события последних 2 недель по AI (новые модели, анонсы)
- [x] Исследовать последние новости по compute и GPU
- [x] Исследовать обновления по робототехнике
- [x] Исследовать последние достижения в квантовых вычислениях
- [x] Исследовать новости по термоядерному синтезу
- [x] Обновить data.ts с актуальными данными на 27 декабря 2025


## Gemini 3 Flash Integration
- [x] Создать server/_core/gemini.ts для работы с Gemini API
- [x] Обновить server/routers.ts: добавить поддержку Gemini 3 Flash
- [x] Добавить переключатель моделей в VoiceControl (GPT/Gemini)
- [x] Написать vitest тесты для Gemini интеграции


## GitHub Actions Auto-Update
- [ ] Создать .github/workflows/daily-update.yml
- [ ] Создать scripts/update-data.ts для сбора данных
- [ ] Добавить документацию по настройке GitHub Secrets


## Update to Latest AI Models
- [x] Исследовать актуальные релизы моделей (GPT-5.2, Gemini 3, Claude 4)
- [x] Обновить server/_core/llm.ts и gemini.ts с правильными названиями
- [x] Обновить VoiceControl с актуальным списком моделей
- [x] Протестировать работу с новыми моделями


## Claude 3.5 Sonnet Integration
- [x] Создать server/_core/claude.ts для работы с Anthropic API
- [x] Обновить server/routers.ts: добавить поддержку Claude 3.5 Sonnet
- [x] Добавить Claude в выпадающий список моделей VoiceControl
- [x] Написать vitest тесты для Claude интеграции


## Data Update January 18, 2026
- [x] Собрать актуальные данные по AI моделям (Gemini 3 Pro, GPT-5.2, Claude Opus 4.5)
- [x] Собрать данные по вычислительным мощностям (100 zettaflops, NVIDIA $65B Q4)
- [x] Собрать данные по робототехнике (Boston Dynamics Atlas, Tesla Optimus Gen 3, 1X NEO)
- [x] Собрать данные по квантовым вычислениям и термоядерному синтезу
- [x] Обновить файл data.ts с актуальными данными
- [x] Пересчитать SRI индекс (81.2% → 83.5%)


## Data Update January 22, 2026
- [x] Собрать последние данные по AI моделям и бенчмаркам
- [x] Собрать данные по вычислительным мощностям и GPU
- [x] Собрать данные по робототехнике и гуманоидным роботам
- [x] Собрать данные по квантовым вычислениям
- [x] Собрать данные по термоядерному синтезу
- [x] Обновить файл data.ts с новыми данными
- [x] Пересчитать SRI индекс


## News Parsing System - January 22, 2026
- [x] Выбрать авторитетные источники новостей (Nature, Science, arXiv, MIT Tech Review, IEEE, Reuters)
- [x] Создать серверную процедуру для парсинга RSS/API новостей
- [x] Добавить кэширование новостей в базу данных
- [x] Создать tRPC эндпоинт для получения новостей
- [x] Обновить NewsFeed компонент для отображения реальных новостей
- [x] Добавить фильтрацию по категориям (AI, Quantum, Robotics, Fusion)
- [x] Написать тесты для парсинга новостей


## Push Notifications for Breakthrough News - January 24, 2026
- [x] Определить ключевые слова для детекции прорывов (breakthrough, record, first, revolutionary, etc.)
- [x] Создать таблицу для хранения настроек уведомлений и истории алертов
- [x] Реализовать алгоритм анализа новостей на прорывы
- [x] Интегрировать с системой уведомлений владельца (notifyOwner)
- [x] Добавить tRPC эндпоинты для управления алертами
- [x] Создать UI панель настройки уведомлений
- [x] Добавить визуальные алерты в дашборд при обнаружении прорывов
- [x] Написать тесты для системы уведомлений


## Data Update February 19, 2026
- [x] Собрать данные по AI моделям и бенчмаркам (февраль 19, 2026)
- [x] Собрать данные по вычислительным мощностям и GPU
- [x] Собрать данные по робототехнике и гуманоидным роботам
- [x] Собрать данные по квантовым вычислениям
- [x] Собрать данные по термоядерному синтезу
- [x] Обновить файл data.ts с новыми данными
- [x] Пересчитать SRI индекс
- [x] Проверить звуковую систему (hover, click, system voice, modal sounds)
- [x] Исправить проблемы со звуком если есть (увеличено окно новостей с 7 до 30 дней, обновлён JARVIS промпт)
- [x] Протестировать и создать чекпоинт (35 тестов пройдено, 226 новых статей загружено)


## Mobile Responsive Design - Feb 19, 2026
- [x] Проверить мобильную вёрстку всех компонентов
- [x] Исправить header для мобильных устройств
- [x] Исправить основной grid layout для мобильных (grid-cols-1 → lg:grid-cols-4)
- [x] Адаптировать AI Radar Chart для мобильных
- [x] Адаптировать Countdown Timer для мобильных
- [x] Адаптировать Compute Chart для мобильных
- [x] Адаптировать Robotics панель для мобильных
- [x] Адаптировать Fusion Reactor для мобильных
- [x] Адаптировать NewsFeed для мобильных
- [x] Адаптировать модальные окна для мобильных
- [x] Добавить вертикальный скролл для мобильных (overflow-y-auto)
- [x] Протестировать на разных размерах экрана


## Dynamic SRI Calculation - Feb 20, 2026
- [x] Определить пороговые значения (100%) для каждого направления
- [x] Создать формулу расчёта SRI как взвешенного среднего прогресса
- [x] Реализовать экстраполяцию даты сингулярности по скорости роста
- [x] Обновить data.ts с пороговыми значениями и формулой (в sriCalculator.ts)
- [x] Создать модуль sriCalculator.ts для расчётов
- [x] Обновить CountdownTimer для использования динамической даты
- [x] Обновить отображение SRI в header
- [x] Написать тесты для расчёта SRI (21 тест)
- [x] Протестировать и создать чекпоинт (56 тестов пройдено)


## Automatic Daily Update System - Feb 21, 2026
- [x] Создать серверный cron-job для ежедневного обновления новостей
- [x] Реализовать автоматический парсинг RSS при старте сервера и по расписанию
- [x] Создать систему генерации ежедневного отчёта с ключевыми метриками
- [x] Интегрировать отправку отчёта через notifyOwner
- [x] Добавить tRPC эндпоинт для ручного запуска обновления
- [x] Добавить статус последнего обновления в UI
- [x] Написать тесты (18 новых тестов, всего 74)
- [x] Настроить расписание через schedule tool

## Full Design & Visualization Overhaul — Feb 21, 2026
- [x] Обновить глобальные стили: index.css, CSS-переменные, шрифты (Space Grotesk + Inter)
- [x] Добавить глобальные фоновые эффекты: сетка, радиальный градиент, scan-lines
- [x] Обновить header: улучшить HUD-стиль, свечение, типографику
- [x] Обновить CountdownTimer: усилить голографический эффект, кольца, свечение
- [x] Обновить AICore3D: улучшить визуализацию ядра
- [x] Обновить AIRadarChart: усилить cyan свечение и HUD-стиль
- [x] Обновить ComputeChart: улучшить графики и визуализацию
- [x] Обновить QuantumProcessor: усилить визуальные эффекты
- [x] Обновить FusionReactor: улучшить анимацию реактора
- [x] Обновить NewsFeed: HUD-стиль терминала
- [x] Обновить DetailModal: голографический стиль модального окна
- [x] Обновить AudioVisualizer: улучшить визуализацию
- [x] Обновить Home.tsx: общий layout, композиция, фоновые эффекты
- [x] Тестирование и чекпоинт (74 тестов пройдено, WebGL fallback добавлен)

## Arc Reactor Core & Layout Update — Feb 21, 2026
- [x] Создать Arc Reactor CSS-компонент (концентрические кольца, свечение, стиль Iron Man)
- [x] Заменить AICore3D/FallbackCore на Arc Reactor в центре дашборда
- [x] Обновить Robotics панель: иконка человека, progress bars для Autonomy/Cost
- [x] Обновить Fusion панель: визуализация токамаков, метрики Q-factor/Plasma/SMR
- [x] Обновить общий layout Home.tsx согласно референсу
- [x] Тестирование и чекпоинт (74 тестов passed)

## Fix Singularity Date Calculation — Feb 21, 2026
- [x] Исправить расхождение: текущий SRI=53.3% но исторические данные показывают 85.8%
- [x] Привести исторические данные в соответствие с формулой расчёта (19 точек 2020-2026)
- [x] Обеспечить реалистичную дату сингулярности (логистическая модель → ~2035)

## Scenario Switcher — Feb 21, 2026
- [x] Добавить типы сценариев в sriCalculator.ts (optimistic/base/conservative)
- [x] Реализовать расчёт даты для каждого сценария с разными порогами
- [x] Создать UI компонент ScenarioSwitcher в HUD-стиле
- [x] Интегрировать переключатель в CountdownTimer / Home.tsx
- [x] Тестирование и чекпоинт (18 новых тестов, всего 92 passed)

## Revert Timer Visual Style — Feb 21, 2026
- [x] Вернуть чистый визуальный стиль таймера (без избыточных кругов и шума)
- [x] Сохранить функционал сценариев и расчётов
- [x] Тестирование и чекпоинт (92 тестов passed)

## Fix Music Playback — Feb 21, 2026
- [x] Диагностировать причину отсутствия воспроизведения музыки
- [x] Исправить аудио-движок
- [x] Тестирование и чекпоинт (92 тестов passed)

## Fix Music Playback v2 — Feb 22, 2026
- [x] Диагностировать причину — CORS блокировка (CDN не возвращает Access-Control-Allow-Origin)
- [x] Исправить аудио-движок — убрать crossOrigin, plain HTML5 Audio
- [x] Тестирование и чекпоинт (92 теста, консоль: Music playing successfully)

## Remove Spinning Rings from Timer — Feb 22, 2026
- [x] Убрать три вращающихся круга вокруг таймера обратного отсчёта
- [x] Тестирование и чекпоинт

## Fix: Remove AICore3D orbital rings, restore timer rings — Feb 22, 2026
- [x] Вернуть вращающиеся круги в CountdownTimer
- [x] Убрать большие орбитальные кольца из AICore3D (3 EnergyRing + OrbitControls)
- [x] Тестирование и чекпоинт

## Volume Slider in Header — Feb 22, 2026
- [x] Добавить setMusicVolume и musicVolume в useAudioEngine
- [x] Создать слайдер громкости в header (Home.tsx) с HUD-стилем
- [x] Добавить CSS стили volume-slider (webkit + moz) в index.css
- [x] Тестирование (92 теста пройдено) и чекпоинт


## SRI INDEX в header при смене сценариев — Feb 22, 2026
- [x] Проверить логику: SRI = факт, сценарии влияют только на дату
- [x] Добавить прогресс к цели (SRI/target) и цветовую метку сценария
- [x] Тестирование и чекпоинт

## Header SRI: прогресс к цели + метка сценария — Feb 22, 2026
- [x] Добавить расчёт "прогресс к цели" (SRI/targetSRI) в header
- [x] Добавить цветовую метку активного сценария рядом с SRI (dot + label)
- [x] Тестирование (92 теста) и чекпоинт

## SEO Fixes — Feb 22, 2026
- [x] Добавить meta description (141 символ)
- [x] Добавить meta keywords (10 ключевых слов)
- [x] Тестирование и чекпоинт

## Open Graph Tags — Feb 22, 2026
- [x] Создать OG-изображение 2752x1536 в HUD-стиле
- [x] Загрузить изображение на CDN (manuscdn.com)
- [x] Добавить og:type, og:title, og:description, og:image, og:image:width/height/alt
- [x] Добавить Twitter Card теги (summary_large_image)
- [x] Тестирование и чекпоинт

## JSON-LD Schema.org — Feb 22, 2026
- [x] Добавить WebApplication + Dataset JSON-LD разметку в index.html
- [x] Тестирование и чекпоинт

## Canonical URL и robots.txt — Feb 22, 2026
- [x] Добавить canonical link и og:url в index.html
- [x] Создать robots.txt в client/public/ (Allow /, Disallow /api/)
- [x] Тестирование и чекпоинт

## Sitemap.xml — Feb 22, 2026
- [x] Создать sitemap.xml в client/public/ (1 URL + image sitemap extension)
- [x] Обновить robots.txt — добавить Sitemap: /sitemap.xml
- [x] Тестирование: XML валиден, билд проходит, файлы в dist

## GEO Optimization (Generative Engine Optimization) — Feb 22, 2026
- [x] Создать /llms.txt — описание проекта для LLM (25 строк, структура по спецификации llmstxt.org)
- [x] Создать /llms-full.txt — полный контент в Markdown (61 строка, все 5 доменов + методология)
- [x] Добавить FAQPage JSON-LD schema (6 вопросов/ответов)
- [x] Добавить Speakable schema (WebPage + SpeakableSpecification)
- [x] Расширить JSON-LD: about (2 Wikipedia entities), mentions (3 entities)
- [x] Добавить author, og:locale, robots meta-теги
- [x] Тестирование: JSON-LD валиден (4 объекта), билд OK, 92 теста passed

## Обновление SRI + Презентация проекта — Mar 14, 2026
- [x] Исследовать актуальные данные по всем 5 доменам (март 2026)
- [x] Обновить data.ts и sriCalculator.ts (SRI 53.3% → 59.2%)
- [x] Тестирование и чекпоинт
- [x] Создать презентацию (12 слайдов: формула, 5 доменов, сценарии, история)

## Редизайн правых панелей дашборда — Mar 14, 2026
- [x] Изучить текущие компоненты Robotics и FusionReactor
- [x] Переделать Robotics: HUD-чертёж робота, спарклайн, 3 метрики, blueprint фон
- [x] Переделать Fusion: компактный токамак, Q-прогресс, ITER модули, 4 уникальных метрики
- [x] Тестирование (92 теста passed) и чекпоинт

## Редизайн левых панелей дашборда — Mar 14, 2026
- [x] Изучить текущие компоненты AI и Compute & Quantum
- [x] Переделать AI: нейросеть canvas, лидерборд моделей, 3 бенчмарка
- [x] Переделать Compute & Quantum: canvas-график, хитмап кластеров, решётка кубитов
- [x] Тестирование (92 теста passed) и чекпоинт

## Fix Compute & Quantum Layout + Quantum Redesign — Mar 14, 2026
- [x] Исправить layout: overflow-hidden, компактный gap
- [x] Переделать Quantum: CSS qubit lattice, метрики, FT прогресс-бар
- [x] Тестирование (92 теста passed) и чекпоинт

## Переосмысление Compute & Quantum панели — Mar 14, 2026
- [x] Убрать непонятный canvas-график и хитмап кластеров
- [x] Переосмыслить подачу: горизонтальные бары суперкомпьютеров + QPU topology визуализация
- [x] Тестирование (92 теста passed) и чекпоинт

## Упрощение Compute & Quantum панели — Mar 14, 2026
- [x] Убрать перечень суперкомпьютеров из панели во внутреннее окно (модалку)
- [x] Сделать панель визуально привлекательной и симметричной (GPU die + QPU chip)
- [x] Два равных блока: Compute (GPU die 10×6 + 155K ExaFLOPs) + Quantum (QPU 10×6 + 200 logical)
- [x] Тестирование (92 теста passed) и чекпоинт

## Редизайн GLOBAL INTELLIGENCE FEED — Вариант 2 (Featured + список) — Mar 15, 2026
- [x] Переписать NewsFeed: split layout — featured статья слева + компактный список справа
- [x] Мягкая интеграция в существующий HUD-стиль дашборда
- [x] Не перегружать — минимум элементов, хорошая читаемость
- [x] Фильтры по категориям (ALL, AI, QUANTUM, ROBOTICS, FUSION, COMPUTE)
- [x] Тестирование (92 теста passed) и чекпоинт

## Упрощение GLOBAL INTELLIGENCE FEED — один список — Mar 15, 2026
- [x] Убрать featured-блок, сделать один аккуратный компактный список
- [x] Не перегружать — минимум элементов, хорошая читаемость
- [x] Тестирование (92 теста passed) и чекпоинт

## Автообновление NewsFeed с анимацией — Mar 15, 2026
- [x] Отслеживание новых статей между refetch-циклами (prevArticleIdsRef + Set diff)
- [x] Плавная анимация: slide-down + fade-in + cyan glow + ping на точке + NEW бейдж
- [x] CSS keyframes news-slide-in + news-glow-fade + .news-item-new в index.css
- [x] Тестирование (92 теста passed) и чекпоинт

## Бегущая строка Breaking News — Mar 15, 2026
- [x] Тонкая бегущая строка BREAKING с Zap-иконкой + 5 заголовков + дубликат для seamless loop
- [x] CSS news-ticker-scroll 30s linear infinite + pause on hover + gradient fade на краях
- [x] Тестирование (92 теста passed) и чекпоинт

## Фильтр по временному диапазону NewsFeed — Mar 15, 2026
- [x] Переключатель 1h / 24h / 7d с Clock-иконкой в header рядом с refresh
- [x] Передача hoursAgo через TIME_RANGE_HOURS[timeRange] в trpc.news.list.useQuery
- [x] Тестирование (92 теста passed) и чекпоинт

## Расширение RSS-источников — Mar 15, 2026
- [x] Проверить RSS-фиды: OpenAI (200), DeepMind (200), Google AI (200), MS Research (200), NVIDIA (200)
- [x] Проверить RSS-фиды: ScienceDaily AI/Quantum/Robotics/Nuclear (все 200)
- [x] Проверить RSS-фиды: Quanta Magazine (200), Science News (200), The Robot Report (200)
- [x] Проверить RSS-фиды: EE Times (200), Ars Technica Tech Lab (200)
- [x] Недоступные: Phys.org, HPCwire, New Scientist, Anthropic, WNN, ITER (timeout/404)
- [x] Добавить 11 новых рабочих источников в newsParser.ts (20 источников, 28 фидов)
- [x] Сервер перезапущен, новые источники загружаются
- [x] Тестирование (92 теста passed) и чекпоинт

## LLM-классификация + Tier + SRI График — Jun 26, 2026
- [x] LLM-классификация: добавить поля relevanceScore, aiSummary, llmCategory в схему БД (миграция применена)
- [x] LLM-классификация: обогащать статьи через invokeLLM при парсинге (newsEnricher.ts, batch 5, 30 статей обогащено)
- [x] Tier достоверности: sourceTier в схеме, T1/T2 бейджи в NewsFeed, backfill 10534 статей
- [x] Исторический график SRI: компонент SRIHistoryChart (Recharts LineChart, 2020-2026 история + 3 прогнозных линии)
- [x] Интегрировать SRIHistoryChart под CountdownTimer + ScenarioSwitcher в Home.tsx
- [x] Тестирование (92 теста passed) и чекпоинт

## Фильтрация и сортировка новостей по relevanceScore — Jun 26, 2026
- [x] Обновить tRPC news.list: добавить параметры sortBy (relevance|date) и minRelevance (0-100)
- [x] Обновить newsParser.ts getNews(): поддержать сортировку по relevanceScore и фильтр по минимальному порогу
- [x] Обновить NewsFeed UI: кнопки DATE/REL, разворачивающаяся панель с пресетами (ALL/40+/60+/75+/90+) и слайдером
- [x] Добавить цветовой бейдж relevanceScore на каждой карточке (зелёный 90+, жёлтый 75+, циан 60+)
- [x] Написать тесты newsSort.test.ts (6 тестов, все passed)
- [x] Тестирование (99 тестов passed) и чекпоинт

## Анимации переходов в ленте новостей — Jun 26, 2026
- [x] Добавить CSS keyframes: news-card-enter, news-list-fade-in/out, filter-panel-open, news-skeleton-pulse
- [x] Реализовать staggered анимацию: animationDelay idx*40ms на каждой карточке
- [x] Добавить listKey + listPhase (exiting/entering/idle) для полного цикла анимации
- [x] Добавить 6 skeleton-плейсхолдеров во время загрузки (news-skeleton pulsing)
- [x] Анимация панели фильтров: news-filter-panel (slide-down + fade-in)
- [x] Написать тесты newsAnimations.test.ts (15 тестов, все passed)
- [x] Тестирование (114 тестов passed) и чекпоинт

## Мобильная оптимизация bundle — Jul 14, 2026
- [x] Аудит bundle: Three.js 38МБ, Chart.js 6.3МБ, Recharts 5.4МБ, Framer Motion 3.3МБ
- [x] SacredCore: мобильная версия (CSS-only анимации, без RAF), десктоп throttled до 30fps
- [x] Code splitting в vite.config.ts: three/charts/motion/react/vendor в отдельные чанки
- [x] Lazy loading: AIRadarChart, ComputeChart, QuantumProcessor, AudioVisualizer, DetailModal, VoiceControl
- [x] Главный JS-чанк сокращён с 1157 кБ до 188 кБ (в 6 раз), Three.js не грузится при старте
- [x] Тестирование (114 тестов passed) и чекпоинт

## Узор «глаз» + центрирование текста в CountdownTimer — Jul 29, 2026
- [x] Центрировать все данные таймера (TIME TO SINGULARITY, цифры, HRS/MIN/SEC/MS) внутри внутреннего круга (r=131)
- [x] Добавить узор «глаз» между кругами: 36 радиальных сегментов (iris), 24 радиальных линии-волокна, 72 тик-метки
- [x] Добавить 3 пунктирных орбитальных кольца (r=148, 162, 172) и радиальный градиент
- [x] Iris-паттерн медленно вращается (60s/45s) для живости
- [x] Тёмный «зрачок» (fill rgba(5,10,20,0.92)) внутри внутреннего круга
- [x] Тестирование (114 тестов passed) и чекпоинт

## Исправление формулы таймера (динамическая дата по сценариям) — Jul 29, 2026
- [x] Диагностика: таймер использовал статическую дату из data.ts вместо динамической экстраполяции
- [x] CountdownTimer принимает prop scenario и вычисляет дату через extrapolateSingularityDateForScenario()
- [x] Home.tsx передаёт activeScenario в CountdownTimer
- [x] Результат: BASE=8y157d (2035), OPTIMISTIC=3y103d (2029), CONSERVATIVE=22y (2048)
- [x] Тестирование (114 тестов passed) и чекпоинт

## Аудит и обновление RSS-источников новостей — Jul 29, 2026
- [x] Проверить текущие RSS-фиды на доступность и качество контента
- [x] Проанализировать статьи в БД — выявить нерелевантные/низкокачественные
- [x] Исследовать лучшие первоисточники по каждой категории (AI, Compute, Quantum, Robotics, Fusion)
- [x] Заменить нерабочие/некачественные источники на авторитетные первоисточники
- [x] Проверить работу обновлённого парсера и качество новостей
- [x] Тестирование и чекпоинт (114 тестов passed, version d37b339e)

## Категория Cybersecurity (инциденты с AI и роботами) — Jul 29, 2026
- [ ] Добавить категорию 'cybersecurity' в enum схемы БД + миграция
- [ ] Добавить RSS-источники по кибербезопасности AI/роботов в newsParser.ts
- [ ] Добавить CATEGORY_KEYWORDS для cybersecurity
- [ ] Обновить UI NewsFeed — кнопка фильтра CYBERSECURITY
- [ ] Тестирование и чекпоинт
