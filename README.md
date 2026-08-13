# mcMatchmaking ⚔️

Ein Elo-basiertes 1v1-Matchmaking-System für Minecraft. Spieler registrieren sich über ein Web-Frontend, verknüpfen ihren Minecraft-Account, reihen sich in eine Warteschlange ein und werden automatisch gegen einen passenden Gegner in eine eigens generierte Arena-Welt gematcht – live gesteuert über ein serverseitiges Plugin und in Echtzeit im Browser verfolgbar.

Das Projekt besteht aus drei eigenständigen, aber eng verzahnten Teilprojekten:

| Teilprojekt | Rolle | Technologie |
|---|---|---|
| [`mcMatchMakingPlugin`](#-1-mcmatchmakingplugin-minecraft-plugin) | Steuert das Spielgeschehen direkt auf dem Minecraft-Server | Java, Paper API, Maven |
| [`mcMatchmakingServer/backend`](#-2-mcmatchmakingserverbackend) | Zentrale API, Matchmaking-Logik, Elo-System, Datenhaltung | Node.js, Express, TypeScript, SQLite |
| [`mcMatchmakingServer/frontend`](#-3-mcmatchmakingserverfrontend) | Web-Dashboard für Spieler:innen | React, TypeScript, Vite, Tailwind CSS |
| `mcServer` | Lokale PaperMC-Serverinstanz zum Testen des Plugins | PaperMC/Spigot |

---

## Inhaltsverzeichnis

- [Architektur & Ablauf](#architektur--ablauf)
- [Features](#features)
- [1. mcMatchMakingPlugin (Minecraft-Plugin)](#-1-mcmatchmakingplugin-minecraft-plugin)
- [2. mcMatchmakingServer/backend](#-2-mcmatchmakingserverbackend)
- [3. mcMatchmakingServer/frontend](#-3-mcmatchmakingserverfrontend)
- [Lokales Setup (alle Teile zusammen)](#lokales-setup-alle-teile-zusammen)
- [API-Übersicht](#api-übersicht)
- [Datenmodell](#datenmodell)
- [Projektstruktur](#projektstruktur)
- [Roadmap](#roadmap)
- [Lizenz](#lizenz)

---

## Architektur & Ablauf

Alle drei Teile kommunizieren über eine gemeinsame REST-/SSE-Schnittstelle, die vom Backend bereitgestellt wird:

```
┌─────────────────┐        REST + SSE        ┌──────────────────┐
│  React Frontend  │ ◄──────────────────────► │   Node Backend    │
│  (Spieler-UI)    │   Login, Queue, Stats     │  (API, Elo, DB)   │
└─────────────────┘                           └─────────┬─────────┘
                                                          │ REST + SSE
                                                          ▼
                                               ┌──────────────────┐
                                               │  Minecraft Plugin │
                                               │  (Paper Server)   │
                                               └──────────────────┘
```

**Typischer Spielablauf:**

1. Spieler:in registriert sich im Web-Frontend und verknüpft den eigenen Minecraft-Account über einen temporären Link-Token und den `/registerUUID`-Befehl im Spiel
2. Über das Dashboard tritt die Spielerin/der Spieler der Matchmaking-Queue bei
3. Das Backend matcht zwei wartende Spieler:innen und informiert Plugin und Frontend per Server-Sent Events
4. Das Plugin erstellt automatisch eine frische Arena-Welt aus einer Vorlage, teleportiert beide Spieler hinein und startet ein Best-of-3-Duell
5. Nach jeder gewonnenen Runde meldet das Plugin den Rundenstand zurück; nach 2 gewonnenen Runden wird das Match beendet und die Arena entfernt
6. Das Backend berechnet auf Basis des Ergebnisses neue Elo-Werte für beide Spieler:innen

## Features

- **Automatisches Elo-Matchmaking** – Warteschlange mit periodischem Matching-Job
- **Live-Kommunikation** – Server-Sent Events zwischen Backend, Frontend und Minecraft-Plugin für Echtzeit-Updates
- **Dynamische Arena-Generierung** – Jede Partie erhält eine eigene, aus einer Vorlage kopierte Welt, die nach dem Match automatisch wieder entfernt wird
- **Best-of-3-Duelle** – Automatisches Zurücksetzen der Arena und erneutes Spawnen zwischen den Runden
- **Account-Verknüpfung** – Sichere Verbindung von Web-Account und Minecraft-Account über einmalige Link-Tokens
- **JWT-Authentifizierung** – Session-Handling über HttpOnly-Cookies
- **Spieler-Dashboard** – Übersicht über eigenen Status, Online-Aktivität, letzte Spiele und Ergebnisse
- **Elo-Rating-System** – Klassische Elo-Berechnung nach jedem abgeschlossenen Match

---

## 🔌 1. mcMatchMakingPlugin (Minecraft-Plugin)

Ein Paper-Plugin, das auf dem Minecraft-Server läuft und für alles Spielrelevante zuständig ist: Welt-Erstellung, Spieler-Teleportation, Rundenauswertung und die Kommunikation mit dem Backend.

**Tech Stack:** Java 26, Paper API, Maven (Shade-Plugin), Jackson

**Kernkomponenten:**

| Klasse | Verantwortung |
|---|---|
| `Main` | Plugin-Lifecycle, Registrierung von Listenern und Commands |
| `SSEHandler` | Hält eine dauerhafte Server-Sent-Events-Verbindung zum Backend für eingehende Match-Updates |
| `HTTPHandler` | Ausgehende REST-Aufrufe an das Backend (Spieler-/Spielstatus, Updates) |
| `PlayerListener` | Reagiert auf Join/Quit-Events und wertet Schaden als Rundenverlust innerhalb eines aktiven Matches |
| `GameService` | Spiellogik: Matchstart, Rundenauswertung, Gewinnermittlung |
| `WorldService` | Erstellt, kopiert, resettet und entfernt Arena-Welten pro Match |
| `RegisterMojnagUUIDCoammnd` | Befehl `/registerUUID <token>` zur Verknüpfung von Minecraft- und Web-Account |

### Build & Deployment

```bash
cd mcMatchMakingPlugin
mvn clean package
```

Das gebaute Plugin-JAR liegt anschließend unter `target/mcmatchmakingplugin-1.0-SNAPSHOT.jar`. Über das im `pom.xml` konfigurierte `maven-antrun-plugin` wird es automatisch in den `plugins`-Ordner der lokalen Serverinstanz kopiert (Pfad ggf. anpassen).

### Benötigte Umgebungsvariable (auf dem Minecraft-Server)

| Variable | Beschreibung |
|---|---|
| `SERVER_API_TOKEN` | Muss mit `PLUGIN_API_TOKEN` des Backends übereinstimmen |

---

## 🖥️ 2. mcMatchmakingServer/backend

Die zentrale API. Verwaltet Spieler, Matches, Warteschlange und Elo-Ratings und dient als Vermittler zwischen Frontend und Minecraft-Plugin.

**Tech Stack:** Node.js, Express, TypeScript, better-sqlite3, JWT, bcrypt, Server-Sent Events

**Kernkomponenten:**

| Datei/Modul | Verantwortung |
|---|---|
| `index.ts` | Express-App, Routing, Middleware, Fehlerbehandlung |
| `services/QueueService` | Verwaltung der Warteschlange und periodisches Matching |
| `services/GameService` | Spiel-/Rundenstatus, Verarbeitung von Plugin-Updates |
| `services/PlayerService` | Registrierung, Login, Account-Verknüpfung, Online-Status |
| `services/EloService` | Elo-Ratingberechnung nach Matchende |
| `services/EventService` | Server-Sent-Events-Verteilung an Frontend & Plugin |
| `repositories/*` | Datenzugriffsschicht (SQLite) |
| `errors/*` | Zentrale, typisierte Fehlerklassen |

### Setup

```bash
cd mcMatchmakingServer/backend
npm install
```

Erstelle eine `.env`-Datei:

```bash
PLUGIN_API_TOKEN=ein_sicheres_token_fuer_das_plugin
JWT_SECRET=ein_sicheres_jwt_secret
```

Datenbankschema initialisieren (siehe `sql.txt` als Referenz) und Server starten:

```bash
npm run dev     # Entwicklung (tsx watch)
npm run build   # Produktion: TypeScript-Build
npm start        # Produktion: kompilierten Code ausführen
```

Der Server läuft standardmäßig unter `http://localhost:3000`.

---

## 🎨 3. mcMatchmakingServer/frontend

Das Web-Dashboard, über das sich Spieler:innen registrieren, ihren Account verknüpfen, der Warteschlange beitreten und ihre Match-Historie einsehen.

**Tech Stack:** React 19, TypeScript, Vite, React Router, Tailwind CSS

**Kernkomponenten:**

| Datei | Verantwortung |
|---|---|
| `AuthProvider.tsx` | Globaler Auth-Context, Session-Handling |
| `LoginSignup.tsx` / `Login.tsx` / `SignUp.tsx` | Authentifizierungs-Views |
| `Dashboard.tsx` | Hauptansicht nach dem Login: Status, Queue, letzte Spiele |
| `handler/HTTPHandler.ts` | Zentrale Fetch-Wrapper für Backend-Aufrufe |
| `services/GameService.ts`, `services/PlayerService.ts` | Domänenlogik auf Frontend-Seite |
| `services/SSEStreamService.ts` | Konsumiert den Server-Sent-Events-Stream des Backends für Live-Updates |

### Setup

```bash
cd mcMatchmakingServer/frontend
npm install
npm run dev
```

Die App ist danach unter [http://localhost:5173](http://localhost:5173) erreichbar und erwartet das Backend unter `http://localhost:3000`.

```bash
npm run build     # Produktions-Build
npm run preview   # Produktions-Build lokal testen
npm run lint       # Linting via oxlint
```

---

## Lokales Setup (alle Teile zusammen)

Für einen vollständigen End-to-End-Testlauf werden alle vier Komponenten benötigt:

1. **Backend starten** (`mcMatchmakingServer/backend`) – stellt API, Datenbank und Matchmaking bereit
2. **Frontend starten** (`mcMatchmakingServer/frontend`) – Web-Dashboard für Spieler:innen
3. **Minecraft-Server starten** (`mcServer/start.sh`) – lokale PaperMC-Instanz mit installiertem Plugin
4. **Plugin bauen & deployen** (`mcMatchMakingPlugin`) – via `mvn clean package`, landet automatisch in `mcServer/plugins`

> **Hinweis:** `SERVER_API_TOKEN` (Plugin) und `PLUGIN_API_TOKEN` (Backend) müssen identisch sein, damit die Kommunikation zwischen Plugin und Backend authentifiziert werden kann.

---

## API-Übersicht

### Plugin-API (`/api/plugin/*`, authentifiziert via `PLUGIN_API_TOKEN`)

| Methode | Endpunkt | Beschreibung |
|---|---|---|
| `GET` | `/api/plugin/eventStream` | SSE-Stream für eingehende Match-Events |
| `POST` | `/api/plugin/sendGameUpdate` | Rundenstand/Spielstatus an das Backend melden |
| `POST` | `/api/plugin/sendPlayerActitivityUpdate` | Online-/Offline-Status eines Spielers melden |
| `GET` | `/api/plugin/getPlayerForMojangUUID/:mojangUUID` | Spielerdaten anhand der Minecraft-UUID abrufen |
| `POST` | `/api/plugin/resolveTmpLinkToken` | Temporären Link-Token zur Account-Verknüpfung einlösen |
| `GET` | `/api/plugin/getGame/:gameId` | Spieldaten abrufen |

### Frontend-API (`/api/frontend/*`, authentifiziert via JWT-Cookie)

| Methode | Endpunkt | Beschreibung |
|---|---|---|
| `POST` | `/api/frontend/signUp` | Registrierung |
| `POST` | `/api/frontend/login` | Login, setzt JWT-Cookie |
| `POST` | `/api/frontend/logout` | Logout |
| `GET` | `/api/frontend/me` | Aktuelle Session abrufen |
| `GET` | `/api/frontend/getPlayer` | Eigene Spielerdaten abrufen |
| `GET` | `/api/frontend/getPlayer/:getPlayerId` | Spielerdaten anderer Spieler abrufen |
| `GET` | `/api/frontend/getPlayerActivity` | Online-Status abrufen |
| `GET` | `/api/frontend/createTmpLinkToken` | Link-Token zur Minecraft-Account-Verknüpfung erzeugen |
| `POST` | `/api/frontend/enterQueue` | Der Matchmaking-Queue beitreten |
| `GET` | `/api/frontend/activePlayerGame` | Aktives Match des Spielers abrufen |
| `GET` | `/api/frontend/getGame/:gameId` | Spiel- und Ergebnisdaten abrufen |
| `GET` | `/api/frontend/getLastGames/:limit` | Letzte Spiele abrufen |
| `GET` | `/api/frontend/eventStream` | SSE-Stream für Live-Updates (Match gefunden etc.) |

## Datenmodell

Das Backend nutzt SQLite mit vier Kerntabellen:

- **`players`** – Username, Elo-Rating, verknüpfte Minecraft-UUID
- **`passwords`** – Passwort-Hashes, getrennt von den Spielerdaten
- **`games`** – Aktive und abgeschlossene Matches (Spieler, Status)
- **`gameResults`** – Endergebnisse inkl. Gewinner und Rundenstand

## Projektstruktur

```
mcMatchmaking/
├── mcMatchMakingPlugin/         # Java/Paper-Plugin für den Minecraft-Server
│   ├── src/main/java/de/biller/mcMatchMakingPlugin/
│   │   ├── commands/            # Chat-Befehle (z. B. /registerUUID)
│   │   ├── http/                # HTTP-/SSE-Kommunikation mit dem Backend
│   │   ├── listeners/           # Bukkit-Event-Listener
│   │   ├── models/              # Datenmodelle (Spieler, Spiel, Updates)
│   │   ├── services/            # Spiel-, Welt- und Spielerlogik
│   │   └── utils/                # Hilfsfunktionen (Arena-Generierung etc.)
│   └── pom.xml
│
├── mcMatchmakingServer/
│   ├── backend/                 # Node.js/Express-API
│   │   └── src/
│   │       ├── errors/          # Zentrale Fehlerklassen
│   │       ├── models/          # TypeScript-Interfaces
│   │       ├── repositories/    # Datenbankzugriff (SQLite)
│   │       └── services/        # Domänenlogik (Queue, Elo, Events, ...)
│   │
│   └── frontend/                # React/Vite Web-Dashboard
│       └── src/
│           ├── handler/         # Fetch-Wrapper für die Backend-API
│           ├── modles/          # TypeScript-Interfaces
│           └── services/        # Domänenlogik & SSE-Konsum
│
└── mcServer/                    # Lokale PaperMC-Serverinstanz (nicht versioniert)
```

## Roadmap

- [ ] Berechtigungsprüfung: welche Spielerdaten dürfen von wem eingesehen werden
- [ ] Sauberere Aufteilung der Backend-Routen (API/Frontend/Plugin je eigene Datei)
- [ ] Automatisches Aufräumen bzw. Archivieren alter/verwaister Spiele
- [ ] Stabilisierung des Online-Status-Trackings
- [ ] Erweiterte Statistiken und Ranglisten im Dashboard

## Lizenz

Dieses Projekt steht aktuell ohne öffentliche Lizenz zur Verfügung. Bei Interesse an Nutzung oder Beitrag bitte über GitHub Kontakt aufnehmen.

---

Entwickelt von [@lbiller](https://github.com/laurenzbiller)
