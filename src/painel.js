import { OBR, NS, DIRS, padrao, lerConfig } from "./comum.js";
const $ = id => document.getElementById(id);
const el = (tag, props) => Object.assign(document.createElement(tag), props);
let cfg;
const sujo = () => $("salvar").classList.add("sujo");
function campo(obj, chave, props, conv = v => v) {
  const i = el(props.type ? "input" : "select", {});
  if (props.options) props.options.forEach(([v,t]) => i.add(new Option(t, v)));
  else Object.assign(i, props);
  if (props.type === "checkbox") { i.checked = obj[chave]; i.onchange = () => { obj[chave] = i.checked; sujo(); }; }
  else { i.value = obj[chave]; i.oninput = () => { obj[chave] = conv(i.value); sujo(); }; }
  return i;
}
function desenhar() {
  $("nomes").replaceChildren(...cfg.groups.map((_,i) => campo(cfg.groups, i, { type: "text" })));
  $("nomes").onchange = desenhar;
  $("tam").replaceChildren(campo(cfg, "size", { type: "number", min: 8, max: 96 }, Number));
  $("opa").replaceChildren(campo(cfg, "opacity", { type: "number", min: 0, max: 1, step: 0.05 }, Number));
  $("clique").replaceChildren(campo(cfg, "soAoClicar", { type: "checkbox" }));
  $("linhas").replaceChildren(...cfg.marks.map((m,i) => {
    const d = el("div", { className: "linha", title: "Botão direito para remover" });
    d.append(campo(m, "active", { type: "checkbox" }), campo(m, "name", { type: "text", placeholder: "Nome" }),
      campo(m, "group", { options: cfg.groups.map((g,n) => [n,g]) }, Number),
      campo(m, "dir", { options: Object.entries(DIRS) }), campo(m, "color", { type: "color" }));
    d.oncontextmenu = e => { e.preventDefault(); cfg.marks.splice(i,1); sujo(); desenhar(); };
    return d;
  }));
}
async function salvar() {
  try {
    await OBR.room.setMetadata({ [NS+"/config"]: cfg });
    $("salvar").classList.remove("sujo"); OBR.notification.show("Marcas salvas", "SUCCESS");
  } catch { OBR.notification.show("Não salvou: a sala atingiu o limite de dados. Remova algumas marcas.", "ERROR"); }
}
function importar(texto) {
  try {
    const n = JSON.parse(texto);
    if (!Array.isArray(n.marks) || n.groups?.length !== 3) throw 0;
    cfg = { ...padrao(), ...n }; desenhar(); sujo();
  } catch { OBR.notification.show("Arquivo inválido", "ERROR"); }
}
OBR.onReady(async () => {
  if (await OBR.player.getRole() !== "GM") { document.body.textContent = "O mestre configura as marcas. Para usar: botão direito no token → Marcar."; return; }
  cfg = lerConfig(await OBR.room.getMetadata()); desenhar();
  $("salvar").onclick = salvar;
  $("add").onclick = () => { cfg.marks.push({ id: crypto.randomUUID().slice(0,8), name: "", color: "#ffffff", group: 0, dir: "top", active: true }); desenhar(); sujo(); };
  $("ordenar").onclick = () => { cfg.marks.sort((a,b) => a.name.localeCompare(b.name)); desenhar(); sujo(); };
  let confirma = false;
  $("reset").onclick = () => {
    if (!confirma) { confirma = true; $("reset").textContent = "Confirmar?"; return; }
    confirma = false; $("reset").textContent = "Resetar"; cfg = padrao(); desenhar(); sujo();
  };
  $("exportar").onclick = () => {
    const t = JSON.stringify(cfg, null, 1);
    $("json").hidden = false; $("json").value = t; $("json").select();
    el("a", { href: URL.createObjectURL(new Blob([t], { type: "application/json" })), download: "marcas.json" }).click();
  };
  $("arquivo").onchange = async e => { const f = e.target.files[0]; if (f) importar(await f.text()); e.target.value = ""; };
  $("importar").onclick = () => $("arquivo").click();
});
