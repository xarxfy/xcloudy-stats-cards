<p align="center">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/logo.png" width="96" alt="xCloudy Stats Cards logo">
</p>

# xCloudy Stats Cards for Home Assistant

**English** · [Deutsch](README.de.md)

Clean cards for monitoring values: just the number, its label and a small status dot. No gauges, no charts, no clutter. Made for server and homelab dashboards (CPU, RAM, disk, temperature, uptime, up/down status), but they work with any entity.

<p align="center">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/demo-light.png" width="49%" alt="xCloudy Stats Cards, light theme">
  <img src="https://raw.githubusercontent.com/xarxfy/xcloudy-stats-cards/main/docs/images/demo-dark.png" width="49%" alt="xCloudy Stats Cards, dark theme">
</p>

## Cards

| Card | Use it for |
|---|---|
| `custom:xstats-card` | One value, large. |
| `custom:xstats-row` | Several values side by side in one card. |
| `custom:xstats-list` | Several values as a list, one per line. |
| `custom:xstats-status` | One status (online/offline, ok/problem) with a dot. |

All cards follow your theme (light and dark), are available in the card picker, and open the entity's details when tapped.

## The status dot

The value always stays neutral. Only a small dot changes color:

- **Numbers:** set `warning` and/or `critical`. The dot is green below the limits, orange at `warning`, red at `critical`. Without limits there is no dot. For values where low is bad (free space, battery), add `direction: below`.
- **Status entities** (`binary_sensor`, or any entity with `status: true`): the dot follows the state. `on`, `online`, `running`, `ok`, `connected`, `home` are green; `off`, `offline`, `error`, `problem`, `disconnected`, `failed` are red; anything else is orange. Binary sensors where "on" means trouble (`problem`, `safety`, `smoke`, `battery`, ...) are flipped automatically.
- **Unavailable / unknown:** value shows `–`, the dot is gray.

## Installation

### HACS

1. HACS → ⋮ → **Custom repositories** → `https://github.com/xarxfy/xcloudy-stats-cards`, type **Dashboard**.
2. Install **xCloudy Stats Cards** and reload the browser (Ctrl+F5).

### Manual

Copy `xcloudy-stats-cards.js` to `/config/www/`, then add it under **Settings → Dashboards → ⋮ → Resources** as `/local/xcloudy-stats-cards.js` (type *JavaScript module*).

## Configuration

### `xstats-card`

```yaml
type: custom:xstats-card
entity: sensor.server_cpu
name: CPU            # optional, default: friendly name
warning: 70          # optional
critical: 90         # optional
```

| Option | Default | Description |
|---|---|---|
| `entity` | required | Entity to show. |
| `name` | friendly name | Label above the value. |
| `unit` | entity unit | Overrides the unit. |
| `decimals` | automatic | Number of decimals. |
| `warning` / `critical` | none | Limits for the dot color. |
| `direction` | `above` | `below` if low values are bad. |
| `status` | automatic | `true` to treat the state as text status, `false` to force numeric. |
| `ok_states` / `bad_states` | see above | Custom state lists for status mode. |
| `invert` | automatic | Swap green and red for on/off states. |
| `tap_action` | `more-info` | `none` to disable tapping. |

### `xstats-row` and `xstats-list`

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
  - sensor.server_uptime        # plain entity IDs work too
```

Each item accepts the same options as `xstats-card`. `xstats-list` has the same format:

```yaml
type: custom:xstats-list
title: Server
entities:
  - entity: binary_sensor.proxmox
    name: Proxmox
  - entity: sensor.disk_free
    name: Free space
    warning: 50
    critical: 20
    direction: below
```

### `xstats-status`

```yaml
type: custom:xstats-status
entity: binary_sensor.proxmox
name: Proxmox
```

## Notes

- The visual card editor covers the common options; per-item options in rows and lists are set in YAML.
- Colors come from your theme: `--success-color`, `--warning-color`, `--error-color`.
- Translations: English and German (editor labels follow your Home Assistant language).
