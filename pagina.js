(function () {
"use strict";
const $ = i => document.getElementById(i), I = window.IMPOSTAZIONI, ALFA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let l = 0, file = null, elenco = null;      /* elenco: null = in arrivo, false = errore */
const t = k => window.TESTI[k][l];
/* come lic161.c: O=0, I e L=1; il sedicesimo carattere e' di controllo (Luhn mod 32) */
const pulisci = s => s.toUpperCase().replace(/^\s*X50D-NEO\s+/, "").replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-HJKMNP-TV-Z]/g, "").slice(0, 16);
const forma = s => s.replace(/(.{4})(?=.)/g, "$1-");
function valido(s) {
  if (s.length !== 16) return false;
  const v = [...s].map(c => ALFA.indexOf(c)); let n = 0;
  for (let i = 14, f = 2; i >= 0; --i, f = 3 - f) { const a = f * v[i]; n += Math.floor(a / 32) + a % 32; }
  return (32 - n % 32) % 32 === v[15];
}
function leggi(testo) {
  if (testo.length > 4096 || !/^X50D-Neo licenza 1\r?\n/.test(testo) || !/^firma=[0-9a-f]{128}\s*$/mi.test(testo)) return null;
  const c = k => { const m = testo.match(new RegExp("^" + k + "=(.*?)\\r?$", "m")); return m ? m[1] : ""; };
  const a = pulisci(c("apparecchio")), d = c("data"); return valido(a) && /^\d{4}-\d\d-\d\d$/.test(d) ? { codice: a, data: d } : null;
}
function stato() {
  const s = pulisci($("codice").value), ok = valido(s), e = $("esito");
  e.className = "esito" + (ok ? " si" : s.length === 16 ? " no" : "");
  e.textContent = ok ? "✓ " + t("buono") : s.length === 16 ? t("errato") : s.length ? t("manca").replace("%d", 16 - s.length) : t("dove");
  $("codice").setAttribute("aria-invalid", String(s.length === 16 && !ok));
  const aperta = !!(I.ACQUISTO || I.CONTATTO), b = $("compra");
  b.textContent = !aperta ? t("copia") : t("compra") + (I.PREZZO ? " · " + I.PREZZO : "");
  b.setAttribute("role", aperta ? "link" : "button"); b.tabIndex = ok ? 0 : -1;
  $("vendita").textContent = aperta ? t("unica") : t("chiusa") + " " + t("unica");
  if (aperta && ok) { b.href = I.ACQUISTO ? I.ACQUISTO.replace("{codice}", forma(s)) : "mailto:" + I.CONTATTO + "?subject=" + encodeURIComponent(t("posta") + " " + forma(s)); }
  else b.removeAttribute("href");
  b.setAttribute("aria-disabled", String(!ok));
  const r = $("letto"); r.hidden = file === null; if (file === null) return;
  r.className = "letto"; r.replaceChildren();
  const riga = (x, c) => { const p = document.createElement("p"); p.textContent = x; if (c) p.className = c; r.append(p); };
  if (!file) { riga(t("f_no"), "no"); return; }
  riga(forma(file.codice), "cod"); riga(t("f_data") + ": " + new Date(file.data + "T12:00:00").toLocaleDateString(window.LINGUE[l], { day: "numeric", month: "long", year: "numeric" }));
  if (ok) riga(t(file.codice === s ? "f_si" : "f_altro"), file.codice === s ? "si" : "no");
  riga(t("f_nota"));
}
function scheda(v, grande) {
  const d = document.createElement("div"), h = document.createElement("p"), n = document.createElement("p"), a = document.createElement("a"), s = document.createElement("p"), g = window.LINGUE[l];
  h.className = "ver"; h.textContent = v.nome + " · " + new Date(v.data + "T12:00:00").toLocaleDateString(g, { day: "numeric", month: "long", year: "numeric" });
  n.textContent = (v.novita || {})[g] || ""; a.className = "bottone" + (grande ? "" : " chiaro"); a.href = v.pkg.url;
  a.textContent = t("fw_scarica") + " · " + Math.round(v.pkg.byte / 1e6) + " MB"; s.className = "nota sha"; s.textContent = "SHA-256 " + v.pkg.sha256; d.className = "scheda"; d.append(h, n, a, s); return d;
}
function versioni() {
  const q = $("versioni"); q.replaceChildren(); if (elenco === null) return;
  if (!elenco || !elenco.length) { const p = document.createElement("p"); p.textContent = t(elenco ? "fw_vuoto" : "fw_errore"); q.append(p); return; }
  q.append(scheda(elenco[0], true)); if (elenco.length < 2) return;
  const d = document.createElement("details"), s = document.createElement("summary"); s.textContent = t("fw_prima"); d.append(s, ...elenco.slice(1).map(v => scheda(v, false))); q.append(d);
}
/* versioni.json: lo stesso elenco servira' all'aggiornamento dell'X50D via rete. Solo collegamenti al nostro deposito. */
fetch("versioni.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); })
  .then(j => { elenco = j.versioni.filter(v => v.pkg && v.pkg.url.startsWith("https://github.com/Ismirill/")).sort((a, b) => b.numero - a.numero); }).catch(() => { elenco = false; }).then(versioni);
function lingua(n) {
  l = n; document.documentElement.lang = window.LINGUE[l]; document.title = t("titolo");
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = t(e.dataset.t); });
  $("lingua").value = window.LINGUE[l]; $("lingua").setAttribute("aria-label", t("lingua")); stato(); versioni();
}
$("codice").addEventListener("input", e => { const c = e.target, fine = c.selectionStart === c.value.length; if (fine || c.value.length > 19) c.value = forma(pulisci(c.value)); stato(); });
$("codice").addEventListener("blur", e => { e.target.value = forma(pulisci(e.target.value)); });
async function copia() {
  if (I.ACQUISTO || I.CONTATTO || $("compra").getAttribute("aria-disabled") === "true") return;
  try { await navigator.clipboard.writeText($("codice").value); } catch (x) { $("codice").focus(); $("codice").select(); if (!document.execCommand("copy")) return; }
  $("compra").textContent = "✓ " + t("copiato"); setTimeout(stato, 2500);
}
$("compra").addEventListener("click", copia);
$("compra").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { if (!e.target.href) { e.preventDefault(); copia(); } } });
$("file").addEventListener("change", async e => { const f = e.target.files[0]; if (!f) return; file = f.size <= 4096 && leggi(await f.text()) || false; e.target.value = ""; stato(); });
$("lingua").addEventListener("change", e => { const n = window.LINGUE.indexOf(e.target.value); try { localStorage.setItem("lingua", e.target.value); } catch (x) {} lingua(n); });
/* il codice puo' arrivare dopo # (non esce dal browser) */
const h = new URLSearchParams(location.hash.slice(1)); if (h.get("codice")) $("codice").value = forma(pulisci(h.get("codice")));
let p = h.get("lingua"); try { p = p || localStorage.getItem("lingua"); } catch (x) {}
const n = [p, ...(navigator.languages || [])].filter(Boolean).map(x => window.LINGUE.indexOf(x.slice(0, 2).toLowerCase())).find(x => x >= 0);
lingua(n === undefined ? 1 : n);
})();
