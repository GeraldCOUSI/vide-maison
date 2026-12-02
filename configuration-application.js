/*
 * configuration-application.js — page « Configuration » commune aux applications de Gérald
 * ---------------------------------------------------------------------------------------
 * Même composant, recopié à l'identique dans chaque application (méthode de développement du
 * Catalogue, § 6.6). Il affiche, dans une fenêtre, les paramètres de l'application lus dans le
 * fichier standard « parametres-application.json » publié avec elle (une seule source), puis les
 * réglages propres à cet appareil fournis par l'application.
 *
 * Intégration : un bouton  <button type="button" data-configuration>⚙ Configuration</button>
 * (style commun fourni) et, si besoin, une fonction  window.reglagesAppareil = () => [ … ]  qui
 * décrit les réglages propres à cet appareil ; ou un appel direct :
 *   ConfigurationApplication.ouvrir({ reglagesAppareil: () => [ { libelle, valeur, action } ] })
 *     libelle : texte ; valeur : texte (ou HTML si html: true) ;
 *     action  : { texte, onclick } facultative (bouton à côté de la valeur).
 *
 * Script classique, sans dépendance. Ne contient et n'affiche aucun secret.
 */
(function () {
  "use strict";
  // Le fichier de paramètres est à la racine du site : à côté de ce script, ou à l'adresse donnée
  // par l'attribut data-racine (ex. data-racine="../" si le script est rangé dans js/).
  const SCRIPT = document.currentScript;
  const BASE = new URL((SCRIPT && SCRIPT.dataset.racine) || ".", (SCRIPT && SCRIPT.src) || location.href);
  const STOCKAGES = {
    json_onedrive: "Fichiers JSON dans OneDrive",
    json_github: "Fichiers JSON dans le dépôt GitHub",
    dataverse: "Dataverse",
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dateFr = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso.split("-").reverse().join("/") : "");

  const CSS = `
  .cfgapp-bouton{font:inherit;font-size:.9rem;cursor:pointer;border-radius:8px;padding:5px 12px;border:1px solid #2459d6;background:#fff;color:#2459d6;white-space:nowrap}
  .cfgapp-bouton:hover{background:#eef3ff}
  .cfgapp{border:0;border-radius:14px;padding:0;width:min(620px,calc(100vw - 24px));max-height:calc(100vh - 32px);
    font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2330;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.25)}
  .cfgapp::backdrop{background:rgba(0,0,0,.45)}
  .cfgapp .cfg-corps{padding:18px 20px}
  .cfgapp h2{margin:0 0 12px;font-size:1.25rem}
  .cfgapp fieldset{border:2px solid #2459d6;border-radius:10px;margin:0 0 12px;padding:8px 14px 10px}
  .cfgapp legend{color:#2459d6;font-weight:700;padding:0 6px}
  .cfgapp dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:4px 0 0}
  .cfgapp dt{color:#6b7280}
  .cfgapp dd{margin:0;min-width:0;overflow-wrap:anywhere}
  .cfgapp code{font-size:.85em;background:#f1f3f6;border-radius:4px;padding:0 4px;word-break:break-all}
  .cfgapp .muted{color:#6b7280;font-size:.9em}
  .cfgapp button{font:inherit;cursor:pointer;border-radius:8px;padding:5px 12px;border:1px solid #2459d6;background:#fff;color:#2459d6;margin-left:6px}
  .cfgapp .cfg-fermer{background:#2459d6;color:#fff;margin:0}
  .cfgapp .cfg-pied{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px}
  .cfgapp a{color:#2459d6}
  @media (max-width:520px){.cfgapp dl{grid-template-columns:1fr}.cfgapp dt{margin-top:4px}}
  @media (prefers-color-scheme:dark){.cfgapp{background:#1d222b;color:#e6e9ef}.cfgapp code{background:#2e3440}
    .cfgapp button{background:transparent}.cfgapp dt,.cfgapp .muted{color:#9aa3b2}}`;

  // Style injecté dès le chargement (bouton d'accès compris).
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  let dialogue = null;
  function preparer() {
    if (dialogue) return dialogue;
    dialogue = document.createElement("dialog");
    dialogue.className = "cfgapp";
    dialogue.setAttribute("aria-label", "Configuration");
    document.body.appendChild(dialogue);
    dialogue.addEventListener("click", (ev) => {
      if (ev.target === dialogue || ev.target.closest(".cfg-fermer")) dialogue.close();
    });
    return dialogue;
  }

  async function lireParametres() {
    try {
      const r = await fetch(new URL("parametres-application.json", BASE), { cache: "no-store" });
      return r.ok ? await r.json() : null;
    } catch (e) {
      return null;
    }
  }

  const ligne = (l, v) => `<dt>${esc(l)}</dt><dd>${v}</dd>`;

  async function ouvrir(options) {
    options = options || {};
    const d = preparer();
    d.innerHTML = `<div class="cfg-corps"><h2>Configuration</h2><p class="muted">Chargement…</p></div>`;
    if (!d.open) d.showModal();
    const p = (await lireParametres()) || {};
    const st = p.stockage || {};
    const en = p.entra || {};
    const source = options.reglagesAppareil || window.reglagesAppareil;
    let reglages = [];
    try {
      reglages = typeof source === "function" ? source() || [] : [];
    } catch (e) {
      reglages = [];
    }
    const depot = p.depot ? `<a href="https://github.com/${esc(p.depot)}" target="_blank" rel="noopener">${esc(p.depot)}</a>` : "—";
    d.innerHTML = `<div class="cfg-corps">
      <h2>Configuration</h2>
      <fieldset><legend>Application</legend><dl>
        ${ligne("Nom", esc(p.application || document.title))}
        ${ligne("Dépôt GitHub", depot)}
        ${ligne("Version", p.version ? esc(p.version) + (p.dateVersion ? ` <span class="muted">du ${dateFr(p.dateVersion)}</span>` : "") : '<span class="muted">non numérotée</span>')}
      </dl></fieldset>
      <fieldset><legend>Stockage des données</legend><dl>
        ${ligne("Mode", esc(STOCKAGES[st.type] || st.type || "non précisé"))}
        ${st.cheminOneDrive ? ligne("Chemin OneDrive", `<code>${esc(st.cheminOneDrive)}</code>`) : ""}
      </dl></fieldset>
      <fieldset><legend>Entra ID</legend><dl>
        ${en.clientId || en.tenantId
          ? ligne("ID d'application", `<code>${esc(en.clientId || "—")}</code>`) + ligne("ID de l'annuaire", `<code>${esc(en.tenantId || "—")}</code>`)
          : ligne("Authentification", '<span class="muted">aucune (pas d\'inscription Entra dans le code)</span>')}
      </dl></fieldset>
      ${reglages.length
        ? `<fieldset><legend>Réglages de cet appareil</legend><dl>${reglages
            .map((r, i) => ligne(r.libelle, (r.html ? r.valeur : esc(r.valeur)) + (r.action ? ` <button type="button" data-cfg-action="${i}">${esc(r.action.texte)}</button>` : "")))
            .join("")}</dl></fieldset>`
        : ""}
      <div class="cfg-pied">
        <span class="muted">Source : <a href="${esc(new URL("parametres-application.json", BASE).href)}" target="_blank" rel="noopener">parametres-application.json</a>, lu aussi par le Catalogue.</span>
        <button type="button" class="cfg-fermer">Fermer</button>
      </div>
    </div>`;
    d.querySelectorAll("[data-cfg-action]").forEach((b) =>
      b.addEventListener("click", () => {
        d.close();
        reglages[+b.dataset.cfgAction].action.onclick();
      })
    );
  }

  // Tout élément [data-configuration] ouvre la fenêtre (et prend le style commun).
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-configuration]");
    if (!b) return;
    ev.preventDefault();
    ouvrir();
  });
  const styler = () => document.querySelectorAll("[data-configuration]").forEach((b) => b.classList.add("cfgapp-bouton"));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", styler);
  else styler();

  window.ConfigurationApplication = { ouvrir, lireParametres };
})();
