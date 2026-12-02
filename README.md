<div align="center">
  <h1>SMART Daily</h1>
  <p><strong>Gezielt planen. Fokussiert umsetzen. Messbar auswerten.</strong></p>
  <p>Eine lokal betriebene Webanwendung für strukturierte Tagesziele und nachvollziehbare Fortschrittskontrolle.</p>
  <p>
    <img src="https://img.shields.io/badge/Version-1.1.1-161616?style=flat-square" alt="Version 1.1.1">
    <img src="https://img.shields.io/badge/Node.js-22%2B-43853d?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 22 oder neuer">
    <img src="https://img.shields.io/badge/Speicherung-JSON-64748b?style=flat-square" alt="Lokale JSON-Speicherung">
    <img src="https://img.shields.io/badge/Sprache-de--CH-64748b?style=flat-square" alt="Deutsch Schweiz">
  </p>
  <p><a href="#installation">Installation</a> · <a href="#funktionsumfang">Funktionen</a> · <a href="#architektur">Architektur</a> · <a href="docs/technical-reference.md">Technische Referenz</a> · <a href="RELEASE-NOTES.md">Versionshinweise</a></p>
</div>

---

## Projektidee

SMART Daily verbindet die SMART-Methode mit einem klar definierten Arbeitsprozess. Statt einer beliebig langen Aufgabenliste werden pro Arbeitstag maximal drei Ziele mit messbaren Erfolgskriterien erfasst, umgesetzt und anschliessend bewertet.

<p align="center">
  <img src="docs/assets/daily-overview.webp" alt="Tagesübersicht mit drei Beispielzielen und einem gewichteten Zielerreichungsgrad von 75 Prozent" width="100%">
  <br>
  <sub>Anwendungsansicht · Version 1.1.1 · Synthetische Beispieldaten</sub>
</p>

## Funktionsumfang

| Funktion | Nutzen |
| --- | --- |
| Tagesplanung | Maximal drei SMART-Ziele mit verbindlichen Terminen |
| Akzeptanztests | Ausgangslage, Aktion und erwartetes Ergebnis für Softwareziele definieren |
| Zielbewertung | Erreicht, teilweise erreicht oder nicht erreicht |
| Planungsqualität | Optionale Reflexion nach Abschluss eines Ziels |
| Wochenübersicht | Aggregierte Ergebnisse nach ISO-Kalenderwoche |
| Pilotphase | Zwei Wochen vergleichen und eine 14-tägige Pilotphase abschliessen |
| Historie | Abgeschlossene Ziele und Testergebnisse nachvollziehen |
| Lokale Speicherung | JSON-Dateien, serialisierte Schreibvorgänge und rollierende Sicherungen |

### Arbeitsablauf

```mermaid
flowchart LR
    A[Ziele definieren] --> B[Erfolgskriterien festlegen]
    B --> C[Umsetzen]
    C --> D[Bewerten]
    D --> E[Tag abschliessen]
    E --> F[Fortschritt analysieren]
```

| SMART-Kriterium | Leitfrage |
| --- | --- |
| S – Spezifisch | Was soll konkret erreicht werden? |
| M – Messbar | Woran wird der Erfolg erkannt? |
| A – Attraktiv | Weshalb lohnt sich dieses Ziel? |
| R – Realistisch | Ist es mit den verfügbaren Ressourcen erreichbar? |
| T – Terminiert | Bis wann soll es erreicht sein? |

Softwareziele benötigen mindestens einen Akzeptanztest. Bei allgemeinen Zielen sind Tests optional. Abgeschlossene Ziele lassen sich über die API nicht nachträglich bearbeiten oder löschen. Ein Arbeitstag kann erst abgeschlossen werden, wenn mindestens ein Ziel vorhanden und jedes Ziel bewertet ist.

### Auswertung

| Status | Gewicht |
| --- | ---: |
| Erreicht | 100 % |
| Teilweise erreicht | 50 % |
| Nicht erreicht | 0 % |
| Geplant | Nicht berücksichtigt |

Ein erreichtes und ein teilweise erreichtes Ziel ergeben beispielsweise **75 % Zielerreichung**. Wochenwerte werden über alle bewerteten Ziele berechnet, nicht als Mittelwert der Tagesprozente. Die Pilotphase verwendet zusätzlich eine strikte Erreichungsquote und eine Nutzungsquote. Details stehen in der [technischen Referenz](docs/technical-reference.md).

## Installation

Voraussetzungen: Node.js ab Version 22, npm, ein aktueller Browser sowie Zugriff auf das Repository.

```bash
git clone https://github.com/jsmlabs/smart-daily.git
cd smart-daily
npm ci
npm start
```

Die Anwendung ist unter [http://127.0.0.1:3000](http://127.0.0.1:3000) erreichbar. Mit `Ctrl+C` wird der Server beendet. Kein separater Build, keine externe Datenbank und kein Cloud-Konto erforderlich.

Vor einer Aktualisierung bestehender Installationen das gesamte Datenverzeichnis sichern. Hinweise zu Konfiguration und Wiederherstellung finden sich in der [technischen Referenz](docs/technical-reference.md).

## Architektur

```mermaid
flowchart TD
    UI["Browser: HTML, CSS, JavaScript"] -->|"HTTP / JSON"| API["REST-API: Node.js, Express"]
    API --> LOGIC["Geschäftslogik und Validierung"]
    LOGIC --> STORE["Serialisierte JSON-Persistenz"]
    STORE --> DATA[(Lokale Daten)]
    STORE --> BACKUP[(Rollierende Sicherungen)]
```

| Bereich | Implementierung |
| --- | --- |
| Benutzeroberfläche | [public/](public/) |
| REST-API | [server.js](server.js) |
| Geschäftslogik und Persistenz | [lib/](lib/) |
| Regressionstests | [tests/](tests/) |
| Dokumentation | [docs/](docs/) |

Der bewusst kompakte Technologie-Stack verwendet Express als einzige direkte Laufzeitabhängigkeit. Die Trennung zwischen Oberfläche, API, Geschäftsregeln und Persistenz erleichtert Wartung und gezielte Tests.

## Qualitätssicherung

```bash
npm test
npm audit --omit=dev
```

Die Testsuite umfasst 21 Regressionsskripte für Geschäftsregeln, HTTP-Schnittstellen, parallele Schreibvorgänge, Frontend-Zustände und Persistenz nach einem Serverneustart. Optionale Chromium-Tests sind in der technischen Referenz dokumentiert.

Das [Prüfprotokoll vom 25.11.2026](RELEASE-NOTES.md) dokumentiert die damaligen erfolgreichen Tests und offenen Prüfungen. Es ersetzt weder einen aktuellen Testlauf noch eine Sicherheitszertifizierung.

## Datenschutz und Betriebsgrenzen

Die Anwendung bindet standardmässig an `127.0.0.1:3000`. Daten werden lokal im von Git ausgeschlossenen Verzeichnis `data/` gespeichert. SMART Daily ist für einen vertrauenswürdigen lokalen Benutzer und einen Serverprozess pro Datenverzeichnis konzipiert.

Es gibt keine Benutzerauthentifizierung oder Mandantentrennung. Die Anwendung ist nicht für eine öffentliche Netzwerkfreigabe vorgesehen. Lokale Sicherungen ersetzen keine unabhängigen Backups.

## Dokumentation

| Dokument | Inhalt |
| --- | --- |
| [Technische Referenz](docs/technical-reference.md) | Geschäftsregeln, Metriken, Konfiguration, API, Wiederherstellung und Tests |
| [Versionshinweise](RELEASE-NOTES.md) | Änderungen, Prüfprotokolle und bekannte Einschränkungen |

---

<div align="center">
  <sub>SMART Daily · <a href="https://github.com/jsmlabs">JSMLabs</a> · <a href="https://github.com/jsmlabs/smart-daily/commits/main/">Entwicklungshistorie</a></sub>
</div>
