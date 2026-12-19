# rGdbet - Android Application Context for Claude Code

## Project Overview
rGdbet is an advanced Android betting analysis and management app combining native Kotlin (Activities, Services, BillingManager) with an ultra-polished Obsidian/Neon Web App frontend loaded via WebView / assets (`index.html`, `script.js`, `social.js`, etc.).

## Build & Test Commands
- **Build Debug APK:** `./gradlew.bat app:assembleDebug`
- **Run Unit Tests:** `./gradlew.bat app:testDebugUnitTests`
- **Clean Build:** `./gradlew.bat clean app:assembleDebug`

## Connected Devices
- **Active ADB Device:** `ANQLVB3A26002200` (Physical phone connected via USB debugging)
- **Install & Run on Device:** `./gradlew.bat installDebug` or via Android Studio Run button.

## Directory Structure
- `app/src/main/java/com/rgdbet/app/`: Native Kotlin sources (UI Activities, Billing, Premium Manager, Application class).
- `app/src/main/assets/`: Frontend assets (HTML, CSS, JavaScript modules for AI Analyst, Social Feed, Slots, Simulator, Quests).
- `docs/`: Web/GitHub Pages static site mirror of the frontend assets.

## Coding Conventions
- **Kotlin:** Follow idiomatic Kotlin conventions, lifecycle safety, Coroutines.
- **Frontend JavaScript:** Strict mode (`'use strict'`), global window functions for JS-Android bridge interoperability, modular design (`utils.js`, `social.js`, `auth.js`, `ai-analyst.js`, etc.).
- **Security:** Never commit API keys or secrets (GitHub Push Protection enforced).
