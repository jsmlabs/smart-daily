# SMART Daily – Versionshinweise

## Dokumentationspflege – 02.12.2026

- README und technische Referenz in Schweizer Hochdeutsch überarbeitet.
- Projektidee, Funktionsumfang, Architektur und Betriebsgrenzen für eine nachvollziehbare Projektpräsentation strukturiert.
- Keine Änderung der Anwendungslogik, Datenformate oder Versionsnummer.
- Die nachfolgenden Testergebnisse sind historische Nachweise, keine erneute Laufzeitprüfung.

## 1.1.1 – Repository-Qualität und lokale Absicherung

### Änderungen

- README mit Installation, Arbeitsablauf, Geschäftsregeln, Metriken, Architektur, Konfiguration, Wiederherstellung und API-Referenz aktualisiert.
- Standardmässige Loopback-Host-Validierung zur Reduktion von DNS-Rebinding-Risiken ergänzt; API-Anfragen mit fremdem oder opakem Origin werden abgewiesen. Native Clients ohne Origin bleiben unterstützt. API-Antworten verwenden `Cache-Control: no-store`; weitere Header verhindern MIME-Sniffing, Frame-Einbettung und Referrer-Übermittlung.
- Bestehende Titelbegrenzung auf 160 Zeichen serverseitig durchgesetzt und Grenzfälle getestet.
- Standard-Datenverzeichnis, Umgebungsdateien, Logs und optionale Python-/Browser-Testartefakte aus Git ausgeschlossen.
- Node.js 22+ in Paketmetadaten festgelegt, Version in Paketmetadaten, Lockfile und Oberfläche synchronisiert; Abhängigkeiten unverändert.
- Vollbreite Tagesoberfläche, JSON-Format und Arbeitsablauf erhalten. Keine Migration, neue Laufzeitabhängigkeit oder Release-Automatisierung.

### Prüfprotokoll – 25.11.2026

Node.js 22.16.0 mit vorhandenen, zum Lockfile passenden Abhängigkeiten. HTTP-Tests verwendeten isolierte Datenverzeichnisse, keine produktiven Daten.

| Prüfung | Ergebnis |
| --- | --- |
| `npm test` | Bestanden – alle 21 Skripte |
| Backend-Absicherung | Bestanden – 91 reale HTTP-Anfragen einschliesslich fremder Host-/Origin-Header und überlanger Titel |
| HTTP-Persistenz | Bestanden – parallele Schreibvorgänge, konkurrierende Abschlüsse und simulierte Fehlerwiederherstellung |
| Release-Smoke-Test | Bestanden – 20 HTTP-Anfragen, vollständiger Lebenszyklus, Neustart und unveränderte persistierte Dateien |
| `python tests/ui-browser.py` | Bestanden – tatsächliche Assets, simulierte API, Tastatur- und Bestätigungsabläufe, 320/390/768/1440 px |
| `npm ls --all` | Bestanden |
| `npm audit --omit=dev` | Blockiert – Registry-DNS (`EAI_AGAIN`); Schwachstellenstatus unbekannt |
| `python tests/frontend-browser.py` | Blockiert – Browsernavigation verweigert (`ERR_BLOCKED_BY_ADMINISTRATOR`) |
| Frische Installation mit `npm ci` | Nicht verifiziert; Registry nicht erreichbar |

Dateisystem- und JSON-Ausnahmen werden in Wiederherstellungstests absichtlich ausgelöst. Bei erfolgreichem Exit-Code stellen diese Meldungen allein keinen Testfehler dar.

### Kompatibilität und Einschränkungen

Keine Datenmigration. Pro Datenverzeichnis nur einen Serverprozess betreiben. Die Standard-Loopback-Bindung beibehalten; ein manuell konfigurierter Nicht-Loopback-`HOST` umgeht die standardmässige Loopback-Host-Prüfung. Lokale Zugriffskontrollen bieten weder Authentifizierung noch Benutzerisolation oder eine vollständige Netzwerksicherheitsgrenze. Sicherungen erhalten den vorherigen Stand, sind aber keine externe Kopie oder Garantie gegen Datenverlust bei Stromausfall. Keine formale Barrierefreiheits- oder Sicherheitszertifizierung. Entwürfe bleiben bei Browser-Neuladen nicht erhalten; finale Pilotbewertungen sperren nicht automatisch alle zugrunde liegenden Ziele.

Vor einer vollständigen Freigabe sind eine frische Installation, ein Abhängigkeitsaudit und ein direkter Browser-Server-Test in einer geeigneten Umgebung erforderlich. Siehe [technische Referenz](docs/technical-reference.md).

## 1.1.0 – Zuverlässigkeit und Datenintegrität

- Serialisierte JSON-Mutationen über alle Speicherbereiche, atomarer Austausch, rollierende Sicherungen und kontrollierte Fehlerbehandlung bei beschädigten Daten.
- Strikte Datums- und Terminvalidierung, konsistente API-Fehler, Standard-Loopback-Bindung und Bedingungen für finale Pilotbewertungen.
- Ansichtsbezogene Request-Tokens, Schutz vor Mehrfachübermittlung, vorsichtige Behandlung unbekannter Zielverfügbarkeit und lokale Terminverarbeitung.
- Sichere Markdown-Links und Code-Darstellung, Statusbeschriftungen, per Tastatur bedienbare aufklappbare Elemente, Fokusindikatoren und Bestätigung irreversibler Aktionen.
- Korrekturen an ISO-Kalenderwochengrenzen, Werktagsberechnung in konstanter Zeit und vollständige HTTP-Lebenszyklus-/Neustartregression.
- Nachträgliche UI-Korrektur: vollbreite Tagesbereiche, standardmässig geöffnetes Zielformular; Markdown-Editorhinweise und Live-Vorschau entfernt, Darstellung gespeicherter Inhalte erhalten.

Die frühere Entwicklungshistorie ist in den Git-Commits dokumentiert. Dieses Dokument erzeugt keine GitHub-Releases oder Tags.
