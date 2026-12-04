<p align="center">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/logo.png" width="96" alt="xCloudy Stats Cards logo">
</p>

# xCloudy Stats Cards für Home Assistant

[English](README.md) · **Deutsch**

Aufgeräumte Karten für Monitoring-Werte: nur die Zahl, ihr Name und ein kleiner Status-Punkt. Keine Gauges, keine Diagramme. Gedacht für Server- und Homelab-Dashboards (CPU, RAM, Platte, Temperatur, Uptime, Online/Offline), funktioniert aber mit jeder Entität.

<p align="center">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/demo-light.png" width="49%" alt="xCloudy Stats Cards, helles Theme">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/demo-dark.png" width="49%" alt="xCloudy Stats Cards, dunkles Theme">
</p>

## Karten

| Karte | Wofür |
|---|---|
| `custom:xstats-card` | Ein Wert, groß. |
| `custom:xstats-row` | Mehrere Werte nebeneinander in einer Karte. |
| `custom:xstats-list` | Mehrere Werte als Liste, einer pro Zeile. |
| `custom:xstats-status` | Ein Status (online/offline, ok/Problem) mit Punkt. |

Alle Karten übernehmen dein Theme (hell und dunkel), erscheinen in der Kartenauswahl und öffnen beim Tippen die Details der Entität.

## Der Status-Punkt

Der Wert bleibt immer neutral. Nur ein kleiner Punkt ändert die Farbe:

- **Zahlen:** `warning` und/oder `critical` setzen. Der Punkt ist unter den Grenzen grün, ab `warning` orange, ab `critical` rot. Ohne Grenzwerte gibt es keinen Punkt. Wenn niedrige Werte schlecht sind (freier Speicher, Akku), `direction: below` ergänzen.
- **Status-Entitäten** (`binary_sensor` oder jede Entität mit `status: true`): Der Punkt folgt dem Zustand. `on`, `online`, `running`, `ok`, `connected`, `home` sind grün, `off`, `offline`, `error`, `problem`, `disconnected`, `failed` rot, alles andere orange. Binary Sensors, bei denen "an" Ärger bedeutet (`problem`, `safety`, `smoke`, `battery`, ...), werden automatisch umgedreht.
- **Nicht verfügbar / unbekannt:** Der Wert zeigt `–`, der Punkt ist grau.

## Installation

### HACS

1. HACS → ⋮ → **Benutzerdefinierte Repositories** → `https://github.com/xarxfy/xcloudy-stats-cards`, Typ **Dashboard**.
2. **xCloudy Stats Cards** installieren und den Browser neu laden (Strg+F5).

### Manuell

`xcloudy-stats-cards.js` nach `/config/www/` kopieren und unter **Einstellungen → Dashboards → ⋮ → Ressourcen** als `/local/xcloudy-stats-cards.js` (Typ *JavaScript-Modul*) eintragen.

## Konfiguration

Die Optionen sind in der [englischen README](README.md#configuration) beschrieben. Ein Beispiel:

```yaml
type: custom:xstats-row
title: Proxmox
entities:
  - entity: sensor.server_cpu
    name: CPU
    warning: 70
    critical: 90
  - entity: sensor.server_ram
    name: RAM
    warning: 80
    critical: 95
  - sensor.server_uptime
```
