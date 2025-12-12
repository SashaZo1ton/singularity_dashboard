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

## Mobile Optimization (Completed)
- [x] Проверить и улучшить адаптивность таймера на мобильных устройствах
- [x] Добавить VoiceControl для мобильной версии
