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
