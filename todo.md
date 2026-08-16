# Singularity Dashboard — TODO

## Completed

- [x] Core HUD dashboard with JARVIS aesthetic
- [x] SRI calculation with logistic extrapolation model
- [x] Three-scenario countdown timer (Optimistic/Base/Conservative)
- [x] Eye-pattern SVG design in CountdownTimer
- [x] News feed with 25+ curated RSS sources (6 categories)
- [x] LLM-powered article enrichment (summaries, relevance, tiers)
- [x] Breakthrough detection & notification system
- [x] JARVIS voice assistant (Whisper + multi-model LLM)
- [x] Audio engine with ambient sounds & wake word
- [x] Interactive detail modals (AI, Compute, Robotics, Fusion)
- [x] Cybersecurity category added to news feed
- [x] Project cleanup & refactoring for GitHub readiness
- [x] Server routers split into modules (alerts, news, jarvis, dailyUpdate)
- [x] Removed 40+ unused files and components
- [x] README.md and ARCHITECTURE.md documentation

## Backlog

- [ ] Mobile-responsive layout optimization
- [ ] Dark/light theme toggle in UI
- [ ] User preferences persistence (scenario, mute state)
- [ ] News bookmarking / read-later
- [ ] Historical SRI chart with interactive timeline
- [ ] Push notifications for breakthrough alerts
- [ ] Admin panel for managing sources and thresholds

## Исправления NewsFeed — Jul 29, 2026

- [x] Убрать бегущую строку (ticker) сверху новостей — освободить место под статьи
- [x] Исправить глюк заливки текста при переключении категорий

## Аудит GitHub — Aug 12, 2026

- [x] Проанализировать изменения в удалённой ветке main и оценить их влияние на проект

## Отложено по решению владельца — верификация SRI-источников

- [ ] Провести первичную проверку и при необходимости ручное обновление SWE-bench Verified только по воспроизводимому официальному leaderboard
- [ ] Провести первичную проверку MMLU и GPQA Diamond; не подменять сравнимость метрик маркетинговыми результатами моделей
- [ ] Проверить FLOP Cost и Global AI Compute по воспроизводимым первичным данным перед изменением estimated-показателей
- [ ] Вернуться к поиску machine-readable источников для manual-only метрик только после отдельного запроса владельца
