/*!
 * xCloudy Stats Cards – clean monitoring cards for Home Assistant.
 * Cards: xstats-card, xstats-row, xstats-list, xstats-status
 * https://github.com/xarxfy/xcloudy-stats-cards
 */
(() => {
  const VERSION = "0.1.0";
  if (customElements.get("xstats-card")) return;

  // ------------------------------------------------------------------ helpers
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const OK_STATES = ["on", "online", "running", "ok", "connected", "home", "true", "healthy", "up", "active", "open"];
  const BAD_STATES = ["off", "offline", "error", "problem", "disconnected", "failed", "false", "down", "unhealthy", "closed", "stopped"];
  const GONE = ["unavailable", "unknown", "none", ""];
  // binary sensors where "on" means something is wrong
  const ON_IS_BAD = ["problem", "safety", "smoke", "gas", "carbon_monoxide", "moisture", "tamper", "battery", "heat", "cold", "vibration", "update"];

  const lang = (hass) => (hass?.locale?.language || hass?.language || "en");
  const isDe = (hass) => lang(hass).toLowerCase().startsWith("de");

  const normItem = (item) => {
    const it = typeof item === "string" ? { entity: item } : { ...item };
    if (!it.entity || typeof it.entity !== "string") throw new Error("Each item needs an `entity`.");
    return it;
  };

  /** Turn an entity (+ per-item options) into everything a card needs to draw it. */
  function model(hass, item) {
    const st = hass.states[item.entity];
    const domain = item.entity.split(".")[0];
    const name = item.name ?? st?.attributes?.friendly_name ?? item.entity;
    const m = { entity: item.entity, name, value: "–", unit: "", level: "none", gone: false };
    if (!st || GONE.includes(String(st.state).toLowerCase())) {
      m.gone = true;
      m.level = item.status || item.warning != null || item.critical != null || domain === "binary_sensor" ? "unknown" : "none";
      return m;
    }
    const raw = st.state;
    const n = raw.trim() !== "" ? Number(raw) : NaN;
    const status = item.status === true || (item.status !== false && domain === "binary_sensor");

    if (Number.isFinite(n) && !status) {
      const reg = hass.entities?.[item.entity]?.display_precision;
      const d = item.decimals ?? reg;
      m.value = n.toLocaleString(lang(hass), d != null ? { minimumFractionDigits: d, maximumFractionDigits: d } : { maximumFractionDigits: 2 });
      m.unit = item.unit ?? st.attributes.unit_of_measurement ?? "";
      m.level = numericLevel(n, item);
    } else {
      m.value = typeof hass.formatEntityState === "function" ? hass.formatEntityState(st) : raw;
      m.unit = item.unit ?? "";
      m.level = status ? statusLevel(raw, st, item) : "none";
    }
    return m;
  }

  function numericLevel(n, item) {
    const { warning, critical } = item;
    if (warning == null && critical == null) return "none";
    const below = item.direction === "below";
    const hit = (limit) => limit != null && (below ? n <= limit : n >= limit);
    if (hit(critical)) return "critical";
    if (hit(warning)) return "warning";
    return "ok";
  }

  function statusLevel(raw, st, item) {
    const s = String(raw).toLowerCase();
    const ok = (item.ok_states || OK_STATES).map((x) => String(x).toLowerCase());
    const bad = (item.bad_states || BAD_STATES).map((x) => String(x).toLowerCase());
    let level = ok.includes(s) ? "ok" : bad.includes(s) ? "critical" : "warning";
    const flip = item.invert ?? (st.attributes?.device_class && ON_IS_BAD.includes(st.attributes.device_class) && st.entity_id.startsWith("binary_sensor."));
    if (flip && (s === "on" || s === "off")) level = s === "on" ? "critical" : "ok";
    return level;
  }

  const dot = (level) => (level === "none" ? "" : `<span class="dot ${level}" aria-hidden="true"></span>`);

  const STYLE = `
    :host { display: block; }
    ha-card { height: 100%; box-sizing: border-box; }
    .title { padding: 14px 16px 0; font-size: 15px; font-weight: 600; color: var(--primary-text-color); }
    .pad { padding: 16px; }
    .click { cursor: pointer; border-radius: 10px; outline: none; -webkit-tap-highlight-color: transparent; }
    .click:focus-visible { box-shadow: 0 0 0 2px var(--primary-color); }
    .head { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .label { font-size: 13px; line-height: 1.3; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .value { margin-top: 4px; font-size: 30px; font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
      color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .value.gone { color: var(--secondary-text-color); font-weight: 500; }
    .unit { margin-left: 3px; font-size: 15px; font-weight: 500; letter-spacing: 0; color: var(--secondary-text-color); }
    .dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--disabled-color, #9e9e9e); }
    .dot.ok { background: var(--success-color, #43a047); }
    .dot.warning { background: var(--warning-color, #ffa600); }
    .dot.critical { background: var(--error-color, #db4437); }
    .dot.unknown { background: var(--disabled-color, #9e9e9e); }
    .cells { display: flex; flex-wrap: wrap; gap: 18px 12px; padding: 16px; }
    .cells .stat { flex: 1 1 88px; min-width: 0; padding: 0; }
    .lines { padding: 6px 16px 10px; }
    .title + .lines { padding-top: 4px; }
    .line { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; min-height: 24px; }
    .line + .line { border-top: 1px solid var(--divider-color); }
    .line.click { border-radius: 0; }
    .line .left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .line .name { font-size: 14px; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .line .val { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--primary-text-color); white-space: nowrap; }
    .line .val.gone { color: var(--secondary-text-color); font-weight: 500; }
    .line .val .unit { font-size: 13px; }
    .status { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px; }
    .status .left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .status .dot { width: 10px; height: 10px; }
    .status .name { font-size: 15px; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .status .val { font-size: 15px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; }
    .err { padding: 16px; color: var(--error-color); font-size: 14px; }
  `;

  // ------------------------------------------------------------------ base card
  class XBase extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._sig = null;
      this.shadowRoot.addEventListener("click", (e) => this._tap(e));
      this.shadowRoot.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this._tap(e); }
      });
    }

    setConfig(config) {
      if (!config || typeof config !== "object") throw new Error("Invalid configuration");
      this._config = this._validate(config);
      this._sig = null;
      if (this._hass) this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._config) return;
      const sig = lang(hass) + "|" + this._entities().map((e) => `${e}:${hass.states[e]?.last_updated}`).join(",");
      if (sig !== this._sig) { this._sig = sig; this._render(); }
    }

    getCardSize() { return 2; }
    getGridOptions() { return { columns: 6, rows: 2, min_columns: 3, min_rows: 1 }; }

    _tap(e) {
      if (this._config.tap_action === "none") return;
      const target = e.composedPath().find((n) => n.dataset && n.dataset.entity);
      if (!target) return;
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: target.dataset.entity }, bubbles: true, composed: true }));
    }

    _clickable(entity) {
      return this._config.tap_action === "none" ? "" : `class="click" data-entity="${esc(entity)}" role="button" tabindex="0"`;
    }

    _draw(inner) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>${inner}</ha-card>`;
    }

    _error(err) { this._draw(`<div class="err">${esc(err.message)}</div>`); }

    _render() {
      try { this._draw(this._body()); } catch (err) { this._error(err); }
    }
  }

  // ------------------------------------------------------------------ xstats-card
  class XStatsCard extends XBase {
    static getConfigElement() { return document.createElement("xstats-card-editor"); }
    static getStubConfig(_hass, entities) {
      return { type: "custom:xstats-card", entity: (entities || []).find((e) => e.startsWith("sensor.")) || "sensor.example" };
    }
    _validate(c) {
      if (!c.entity) throw new Error("Please define `entity`.");
      return c;
    }
    _entities() { return [this._config.entity]; }
    _body() {
      const m = model(this._hass, this._config);
      return `<div class="pad stat ${this._config.tap_action === "none" ? "" : "click"}" ${this._config.tap_action === "none" ? "" : `data-entity="${esc(m.entity)}" role="button" tabindex="0"`}
        aria-label="${esc(m.name)}: ${esc(m.value)} ${esc(m.unit)}">
        <div class="head"><span class="label">${esc(m.name)}</span>${dot(m.level)}</div>
        <div class="value${m.gone ? " gone" : ""}">${esc(m.value)}${m.unit ? `<span class="unit">${esc(m.unit)}</span>` : ""}</div>
      </div>`;
    }
  }

  // ------------------------------------------------------------------ xstats-row
  class XStatsRow extends XBase {
    static getConfigElement() { return document.createElement("xstats-row-editor"); }
    static getStubConfig(_hass, entities) {
      return { type: "custom:xstats-row", entities: (entities || []).filter((e) => e.startsWith("sensor.")).slice(0, 3) };
    }
    _validate(c) {
      if (!Array.isArray(c.entities) || !c.entities.length) throw new Error("Please define `entities` as a list.");
      return { ...c, entities: c.entities.map(normItem) };
    }
    _entities() { return this._config.entities.map((i) => i.entity); }
    _body() {
      const cells = this._config.entities.map((it) => {
        const m = model(this._hass, it);
        return `<div class="stat ${this._config.tap_action === "none" ? "" : "click"}" ${this._config.tap_action === "none" ? "" : `data-entity="${esc(m.entity)}" role="button" tabindex="0"`}>
          <div class="head"><span class="label">${esc(m.name)}</span>${dot(m.level)}</div>
          <div class="value${m.gone ? " gone" : ""}">${esc(m.value)}${m.unit ? `<span class="unit">${esc(m.unit)}</span>` : ""}</div></div>`;
      });
      return `${this._config.title ? `<div class="title">${esc(this._config.title)}</div>` : ""}<div class="cells">${cells.join("")}</div>`;
    }
    getCardSize() { return this._config?.title ? 3 : 2; }
    getGridOptions() { return { columns: 12, rows: "auto", min_columns: 4 }; }
  }

  // ------------------------------------------------------------------ xstats-list
  class XStatsList extends XBase {
    static getConfigElement() { return document.createElement("xstats-list-editor"); }
    static getStubConfig(_hass, entities) {
      return { type: "custom:xstats-list", entities: (entities || []).filter((e) => e.startsWith("sensor.")).slice(0, 4) };
    }
    _validate(c) {
      if (!Array.isArray(c.entities) || !c.entities.length) throw new Error("Please define `entities` as a list.");
      return { ...c, entities: c.entities.map(normItem) };
    }
    _entities() { return this._config.entities.map((i) => i.entity); }
    _body() {
      const lines = this._config.entities.map((it) => {
        const m = model(this._hass, it);
        return `<div class="line ${this._config.tap_action === "none" ? "" : "click"}" ${this._config.tap_action === "none" ? "" : `data-entity="${esc(m.entity)}" role="button" tabindex="0"`}>
          <span class="left">${dot(m.level)}<span class="name">${esc(m.name)}</span></span>
          <span class="val${m.gone ? " gone" : ""}">${esc(m.value)}${m.unit ? `<span class="unit">${esc(m.unit)}</span>` : ""}</span></div>`;
      });
      return `${this._config.title ? `<div class="title">${esc(this._config.title)}</div>` : ""}<div class="lines">${lines.join("")}</div>`;
    }
    getCardSize() { return this._config.entities.length + (this._config.title ? 1 : 0); }
    getGridOptions() { return { columns: 12, rows: "auto", min_columns: 4 }; }
  }

  // ------------------------------------------------------------------ xstats-status
  class XStatsStatus extends XBase {
    static getConfigElement() { return document.createElement("xstats-status-editor"); }
    static getStubConfig(_hass, entities) {
      return { type: "custom:xstats-status", entity: (entities || []).find((e) => e.startsWith("binary_sensor.")) || "binary_sensor.example" };
    }
    _validate(c) {
      if (!c.entity) throw new Error("Please define `entity`.");
      return { ...c, status: true };
    }
    _entities() { return [this._config.entity]; }
    _body() {
      const m = model(this._hass, this._config);
      const level = m.level === "none" ? "unknown" : m.level;
      return `<div class="status ${this._config.tap_action === "none" ? "" : "click"}" ${this._config.tap_action === "none" ? "" : `data-entity="${esc(m.entity)}" role="button" tabindex="0"`}>
        <span class="left">${dot(level)}<span class="name">${esc(m.name)}</span></span>
        <span class="val">${esc(m.value)}</span></div>`;
    }
    getGridOptions() { return { columns: 6, rows: 1, min_columns: 3, min_rows: 1 }; }
    getCardSize() { return 1; }
  }

  // ------------------------------------------------------------------ editors (ha-form)
  const L = {
    en: { entity: "Entity", entities: "Entities", name: "Name", title: "Title", unit: "Unit (overrides)", decimals: "Decimals",
      warning: "Warning at", critical: "Critical at", direction: "Dot turns colored when value is", above: "above the limit", below: "below the limit",
      invert: "Invert (on = problem)", tap_action: "Tap action", more_info: "Show details", none: "Nothing" },
    de: { entity: "Entität", entities: "Entitäten", name: "Name", title: "Titel", unit: "Einheit (überschreibt)", decimals: "Nachkommastellen",
      warning: "Warnung ab", critical: "Kritisch ab", direction: "Punkt wird farbig, wenn der Wert", above: "über dem Grenzwert liegt", below: "unter dem Grenzwert liegt",
      invert: "Umkehren (an = Problem)", tap_action: "Tippen", more_info: "Details anzeigen", none: "Nichts" },
  };

  const tapField = (t) => ({ name: "tap_action", selector: { select: { mode: "dropdown", options: [{ value: "more-info", label: t.more_info }, { value: "none", label: t.none }] } } });
  const SCHEMAS = {
    card: (t) => [
      { name: "entity", required: true, selector: { entity: {} } },
      { name: "name", selector: { text: {} } },
      { type: "grid", name: "", schema: [{ name: "unit", selector: { text: {} } }, { name: "decimals", selector: { number: { min: 0, max: 5, mode: "box" } } }] },
      { type: "grid", name: "", schema: [{ name: "warning", selector: { number: { mode: "box", step: "any" } } }, { name: "critical", selector: { number: { mode: "box", step: "any" } } }] },
      { name: "direction", selector: { select: { mode: "dropdown", options: [{ value: "above", label: t.above }, { value: "below", label: t.below }] } } },
      tapField(t),
    ],
    list: (t) => [{ name: "title", selector: { text: {} } }, { name: "entities", required: true, selector: { entity: { multiple: true } } }, tapField(t)],
    status: (t) => [
      { name: "entity", required: true, selector: { entity: {} } },
      { name: "name", selector: { text: {} } },
      { name: "invert", selector: { boolean: {} } },
      tapField(t),
    ],
  };

  class XEditor extends HTMLElement {
    constructor(kind) { super(); this._kind = kind; }
    setConfig(config) { this._config = config; this._update(); }
    set hass(hass) { this._hass = hass; this._update(); }
    _update() {
      if (!this._config || !this._hass) return;
      const t = isDe(this._hass) ? L.de : L.en;
      if (!this._form) {
        this._form = document.createElement("ha-form");
        this._form.addEventListener("value-changed", (e) => {
          const config = { ...e.detail.value };
          for (const k of Object.keys(config)) if (config[k] === "" || config[k] === undefined || config[k] === null) delete config[k];
          if (config.tap_action === "more-info") delete config.tap_action;
          if (config.direction === "above") delete config.direction;
          this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
        });
        this.appendChild(this._form);
      }
      const entities = Array.isArray(this._config.entities) ? this._config.entities.map((i) => (typeof i === "string" ? i : i.entity)) : undefined;
      this._form.hass = this._hass;
      this._form.schema = SCHEMAS[this._kind](t);
      this._form.data = { direction: "above", tap_action: "more-info", ...this._config, ...(entities ? { entities } : {}) };
      this._form.computeLabel = (s) => t[s.name] || s.name;
    }
  }
  customElements.define("xstats-card-editor", class extends XEditor { constructor() { super("card"); } });
  customElements.define("xstats-row-editor", class extends XEditor { constructor() { super("list"); } });
  customElements.define("xstats-list-editor", class extends XEditor { constructor() { super("list"); } });
  customElements.define("xstats-status-editor", class extends XEditor { constructor() { super("status"); } });

  // ------------------------------------------------------------------ register
  customElements.define("xstats-card", XStatsCard);
  customElements.define("xstats-row", XStatsRow);
  customElements.define("xstats-list", XStatsList);
  customElements.define("xstats-status", XStatsStatus);

  window.customCards = window.customCards || [];
  const reg = (type, name, description) => {
    if (!window.customCards.some((c) => c.type === type)) {
      window.customCards.push({ type, name, description, preview: true, documentationURL: "https://github.com/xarxfy/xcloudy-stats-cards" });
    }
  };
  reg("xstats-card", "xCloudy Stats – Value", "One value, large and clean, with an optional status dot.");
  reg("xstats-row", "xCloudy Stats – Row", "Several values side by side.");
  reg("xstats-list", "xCloudy Stats – List", "Several values as a clean list.");
  reg("xstats-status", "xCloudy Stats – Status", "A status dot with the name and state.");

  console.info(`%c xCloudy Stats Cards %c ${VERSION} `, "background:#007aff;color:#fff;border-radius:4px 0 0 4px;padding:2px 6px", "background:#e5e5ea;color:#000;border-radius:0 4px 4px 0;padding:2px 6px");
})();
