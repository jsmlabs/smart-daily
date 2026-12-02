# Technische Referenz

[← Zurück zu SMART Daily](../README.md)

Implementierungsdetails, Konfiguration, Wiederherstellung, API-Verträge und Prüfkommandos für SMART Daily v1.1.1.

## Geschäftsregeln

- Jedes Ziel benötigt ein gültiges Datum, einen Titel mit maximal 160 Zeichen, einen Zieltyp und alle SMART-Felder. Der Termin darf nicht vor dem Zieldatum liegen.
- Pro Arbeitstag sind maximal drei Ziele zulässig.
- Ein Ziel beginnt im Status `Geplant`. Der Abschluss ist irreversibel. Für `Erreicht` müssen alle definierten Akzeptanztests bestanden sein. Fehlgeschlagene Tests erlauben `Teilweise erreicht` oder `Nicht erreicht`.
- Die Planungsqualität kann nach Abschluss einmal bewertet werden. Historische Zielinhalte können über die API weder bearbeitet noch gelöscht werden.
- Ein Tag kann nur abgeschlossen werden, wenn mindestens ein Ziel vorhanden und kein Ziel mehr geplant ist. Abgeschlossene Tage nehmen keine neuen Ziele an.
- Eine finale Pilotbewertung erfordert einen 14-tägigen Zeitraum, ein erreichtes Enddatum, mindestens ein bewertetes Ziel und keine verbleibenden geplanten Ziele. Finale Bewertungen sind unveränderlich; die zugrunde liegenden Tage werden nicht automatisch gesperrt.

### Auswertungsmetriken

| Kennzahl | Berechnung |
| --- | --- |
| Tages- und Wochenzielerreichung | `(erreicht + 0.5 × teilweise erreicht) / bewertete Ziele × 100` |
| Pilot-Erreichungsquote | `erreicht / bewertete Ziele × 100` |
| Pilot-Nutzungsquote | `genutzte Werktage / Werktage im Zeitraum × 100` |

Geplante Ziele werden ausgeschlossen. Wochenwerte basieren auf allen bewerteten Zielen der Woche. Prozentwerte werden auf ganze Zahlen gerundet; bei einem Nenner von null liefert das Backend null Prozent. Als Werktage gelten Montag bis Freitag ohne Feiertagskorrektur.

## Architektur

```text
Browser (HTML / CSS / JavaScript)
            │ HTTP / JSON
       Express-Server
            │
   Validierung und Geschäftslogik (lib/)
            │
   Serialisierte Mutationen und atomare Schreibvorgänge
            │
      Lokale JSON-Dateien und rollierende Sicherungen
```

```text
smart-daily/
├── lib/             Geschäftslogik, Validierung, Auswertung und Persistenz
├── public/          Deutsche Oberfläche, CSS und Markdown-Renderer
├── tests/           Unit-, HTTP-, Persistenz- und Browser-Regressionstests
├── docs/            Technische Referenz und Anwendungsabbildung
├── server.js        Express-Einstiegspunkt und API-Routen
├── package.json     Laufzeitmetadaten und Kommandos
├── package-lock.json
├── README.md
└── RELEASE-NOTES.md
```

Express ist die einzige direkte Laufzeitabhängigkeit. Kein Build-Schritt, Frontend-Framework oder externer Datenbankdienst erforderlich.

## Konfiguration

| Variable | Standard | Zweck |
| --- | --- | --- |
| `PORT` | `3000` | HTTP-Port; `0` wählt einen freien Port |
| `HOST` | `127.0.0.1` | Netzwerkbindung; für lokale Nutzung beibehalten |
| `SMART_DAILY_DATA_DIR` | `<Projekt>/data` | Absoluter oder relativer Datenpfad |

Beispiel für PowerShell:

```powershell
$env:PORT = '3100'
$env:SMART_DAILY_DATA_DIR = 'C:\SMART-Daily\data'
npm start
```

Umgebungsvariablen werden aus dem Prozess gelesen. `.env`-Dateien werden nicht automatisch geladen.

## Lokale Daten und Wiederherstellung

| Datei | Inhalt |
| --- | --- |
| `data/goals.json` | Ziele, Akzeptanztests und Abschlussmetadaten |
| `data/day-closures.json` | Tagesabschlüsse |
| `data/pilot-reviews.json` | Qualitative Pilotbewertungen |
| `data/backups/` | Vorherige persistierte Version jeder geänderten JSON-Datei |

Daten entstehen lokal nach Bedarf und sind von Git ausgeschlossen. Mutationen werden innerhalb eines Serverprozesses serialisiert. Schreibvorgänge verwenden eindeutig benannte temporäre Dateien und atomaren Austausch. Vor dem Austausch bleibt die vorherige Datei erhalten. Eine beschädigte Primärdatei oder eine fehlende Primärdatei bei vorhandener Sicherung wird nicht stillschweigend zurückgesetzt.

**Aktualisierung:** Server stoppen, gesamtes konfiguriertes Datenverzeichnis separat sichern, Quellcode aktualisieren (`git pull --ff-only origin main` in einem sauberen Checkout), `npm ci` und `npm test` ausführen, anschliessend neu starten. Für 1.1.x ist keine Datenmigration erforderlich.

**Wiederherstellung:** Server stoppen, Primärdatei und Sicherung separat kopieren, Sicherung auf gültiges JSON prüfen und die ausgewählte Sicherung über die entsprechende Primärdatei kopieren. Erst nach Prüfung neu starten. Rollierende lokale Sicherungen ersetzen keine unabhängigen Backups. Niemals mehrere Serverprozesse mit demselben Datenverzeichnis betreiben.

## API-Referenz

Die lokale HTTP-API verwendet JSON. POST-Anfragen benötigen `Content-Type: application/json` und ein JSON-Objekt. Datumswerte verwenden `YYYY-MM-DD`, Kalenderwochen `YYYY-Www`; Termine enthalten eine Uhrzeit.

| Methode | Endpunkt | Zweck |
| --- | --- | --- |
| GET | `/api/goals?date=YYYY-MM-DD` | Tagesziele; ohne Datum alle Ziele |
| POST | `/api/goals` | Ziel erstellen |
| POST | `/api/goals/:id/complete` | Ziel abschliessen |
| POST | `/api/goals/:id/planning-quality` | Planungsqualität speichern |
| GET | `/api/daily-summary?date=…` | Tagesauswertung |
| GET | `/api/weekly-summary?week=…` | Wochenauswertung |
| GET / POST | `/api/day-closure` | Tagesabschluss lesen oder erstellen |
| GET | `/api/pilot-summary?startDate=…&endDate=…` | Pilotmetriken |
| GET / POST | `/api/pilot-review` | Pilotbewertung lesen oder speichern |
| GET | `/api/history` | Abgeschlossene Ziele nach Datum |

Validierungsfehler verwenden HTTP 400, Zustandskonflikte 409, unbekannte Ressourcen 404, nicht unterstützte Medientypen 415, zu grosse Anfragen 413 und blockierte lokale Zugriffe 403. Fehlerantworten enthalten einen `error`-String und optional feldbezogene Details.

## Entwicklung und Qualitätssicherung

```sh
npm test
npm audit --omit=dev
```

`npm test` führt 21 Regressionsskripte aus, darunter reale HTTP-Anfragen, parallele Schreibvorgänge, Validierung, Frontend-Zustände und einen vollständigen Neustartzyklus. Die Tests verwenden isolierte temporäre Daten.

Optionale Chromium-Prüfungen (Python und Playwright sind ausschliesslich Testwerkzeuge):

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/ui-browser.py
python tests/frontend-browser.py
```

`ui-browser.py` lädt die tatsächlichen Anwendungsdateien mit synthetischen API-Antworten. `frontend-browser.py` prüft HTTP-Kommunikation zwischen Browser und Server. `CHROMIUM_PATH` kann auf eine installierte Chromium-Datei verweisen. Die [Versionshinweise](../RELEASE-NOTES.md) dokumentieren tatsächlich ausgeführte und offene Prüfungen.

## Sicherheit und Betriebsgrenzen

SMART Daily ist für einen vertrauenswürdigen lokalen Benutzer ausgelegt. Die standardmässige Loopback-Zugriffsprüfung weist beliebige Host-Header ab; ursprungsfremde API-Anfragen mit Origin-Header werden abgelehnt. API-Antworten sind als nicht zwischenspeicherbar gekennzeichnet. Diese Schutzmassnahmen ergänzen die Eingabevalidierung, ersetzen aber keine Authentifizierung.

Öffentliche Netzwerkfreigabe, Mandantentrennung und Mehrprozessbetrieb werden nicht unterstützt. Ein manuell konfigurierter Nicht-Loopback-`HOST` umgeht die standardmässige Loopback-Host-Beschränkung und darf nicht für einen öffentlichen Betrieb verwendet werden. Persönliche Datensätze und Zugangsdaten gehören nicht in Git.
