import { OBR, lerConfig, nossa, alternar, limpar } from "./comum.js";
const $ = id => document.getElementById(id);
const el = (tag, txt, cls) => Object.assign(document.createElement(tag), { textContent: txt || "", className: cls || "" });
let cfg, grupo = 0, ocupado = false, gm = false;
async function desenhar() {
  const ids = await OBR.player.getSelection() || [];
  const itens = await OBR.scene.items.getItems();
  const doToken = itens.filter(i => ids.includes(i.attachedTo));
  $("marcas").replaceChildren(...cfg.marks.filter(m => m.active && m.group === grupo && m.name.trim()).map(m => {
    const b = el("button", m.name); b.style.color = m.color;
    const n = ids.filter(id => doToken.some(i => i.attachedTo === id && nossa(i)?.id === m.id)).length;
    if (n) b.className = n === ids.length ? "on" : "parcial";
    b.onclick = () => agir(() => alternar(ids, m, cfg));
    return b;
  }));
  $("grupos").replaceChildren(...cfg.groups.map((g,i) => {
    const b = el("button", g, i === grupo ? "sel" : ""); b.onclick = () => { grupo = i; desenhar(); }; return b;
  }));
  $("limpar").onclick = () => agir(() => limpar(ids));
  // Textos soltos deixados por outras extensões (só o mestre)
  const presos = gm ? doToken.filter(i => (i.type === "TEXT" || i.type === "LABEL") && !nossa(i)) : [];
  $("presos").replaceChildren(...(presos.length ? [el("small", "Textos presos de outras extensões (clique para apagar):")] : []),
    ...presos.map(i => {
      const rico = (i.text.richText || []).map(p => (p.children || []).map(c => c.text || "").join("")).join(" ");
      const b = el("button", "✕ " + (i.text.plainText || rico || i.name));
      b.onclick = () => agir(() => OBR.scene.items.deleteItems([i.id]));
      return b;
    }));
}
async function agir(f) {
  if (ocupado) return; ocupado = true;
  try { await f(); } catch (e) { OBR.notification.show("Marcas: " + (e?.error?.message || e.message || "falhou"), "ERROR"); }
  ocupado = false; desenhar();
}
OBR.onReady(async () => {
  gm = await OBR.player.getRole() === "GM";
  cfg = lerConfig(await OBR.room.getMetadata());
  OBR.room.onMetadataChange(md => { cfg = lerConfig(md); desenhar(); });
  OBR.scene.items.onChange(() => desenhar());
  desenhar();
});
