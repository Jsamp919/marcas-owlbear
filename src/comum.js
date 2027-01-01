import OBR, { buildPath, buildText, Command } from "@owlbear-rodeo/sdk";
export { OBR };
export const NS = "io.github.jsamp919.marcas";
export const DIRS = { top: "Cima", bottom: "Baixo", left: "Esquerda", right: "Direita" };
const base = [["Caído","#ffd166",0],["Agarrado","#ffd166",0],["Envenenado","#7ae582",0],["Atordoado","#ffd166",0],["Cego","#cccccc",0],["Surdo","#cccccc",0],["Amedrontado","#c79bff",0],["Enfeitiçado","#ff8fc7",0],["Paralisado","#ffd166",0],["Inconsciente","#ff6b6b",0],["Contido","#ffd166",0],["Invisível","#8ecae6",1],["Abençoado","#fff3b0",1],["Concentrando","#8ecae6",2]];
export const padrao = () => ({ groups: ["Condições","Bônus","Outros"], size: 24, opacity: 0.85,
  marks: base.map(([name,color,group],i) => ({ id: "p"+i, name, color, group, dir: "top", active: true })) });
export const lerConfig = md => md[NS+"/config"] || padrao();
export const nossa = it => it.metadata[NS+"/mark"];
const FONTE = "Roboto, sans-serif";

function medir(texto, tam) {
  const c = document.createElement("canvas").getContext("2d");
  c.font = `600 ${tam}px ${FONTE}`;
  return c.measureText(texto).width;
}
function caixa(w, h) {
  const r = h * 0.25, M = Command.MOVE, L = Command.LINE, Q = Command.QUAD;
  return [[M,r,0],[L,w-r,0],[Q,w,0,w,r],[L,w,h-r],[Q,w,h,w-r,h],[L,r,h],[Q,0,h,0,h-r],[L,0,r],[Q,0,0,r,0],[Command.CLOSE]];
}
function criar(token, mark, cfg, dpi, ordem) {
  const fonte = cfg.size * dpi / 150, h = Math.round(fonte * 1.4), w = Math.ceil(medir(mark.name, fonte) + fonte);
  const meta = parte => ({ [NS+"/mark"]: { id: mark.id, parte, dir: mark.dir, ordem, w, h } });
  const comum = b => b.attachedTo(token.id).layer("ATTACHMENT").locked(true).disableHit(true)
    .visible(token.visible).disableAttachmentBehavior(["ROTATION","SCALE"]).position(token.position);
  const fundo = comum(buildPath().commands(caixa(w,h)).fillColor("#111111").fillOpacity(cfg.opacity)
    .strokeOpacity(0).strokeWidth(0)).metadata(meta("fundo")).name("Marca: "+mark.name).build();
  const texto = comum(buildText().textType("PLAIN").plainText(mark.name).width(w).height(h).padding(0)
    .fontFamily(FONTE).fontSize(fonte).fontWeight(600).lineHeight(1).textAlign("CENTER").textAlignVertical("MIDDLE")
    .fillColor(mark.color).fillOpacity(1).strokeOpacity(0).strokeWidth(0)).metadata(meta("texto")).name(mark.name).build();
  texto.zIndex = fundo.zIndex + 1;
  if (cfg.soAoClicar) {
    fundo.metadata[NS+"/mark"].op = cfg.opacity; fundo.style.fillOpacity = 0;
    texto.metadata[NS+"/mark"].op = 1; texto.text.style.fillOpacity = 0;
  }
  return [fundo, texto];
}
// Reorganiza as marcas de um token, fechando os buracos
async function arrumar(tokenId, dpi) {
  const itens = await OBR.scene.items.getItems(i => i.attachedTo === tokenId && !!nossa(i));
  if (!itens.length) return;
  const b = await OBR.scene.items.getItemBounds([tokenId]);
  const gap = dpi * 0.03, pos = {};
  for (const dir of Object.keys(DIRS)) {
    const grupos = new Map();
    itens.filter(i => nossa(i).dir === dir).sort((a,c) => nossa(a).ordem - nossa(c).ordem)
      .forEach(i => grupos.set(nossa(i).id, nossa(i)));
    const lista = [...grupos.values()];
    const total = lista.reduce((s,m) => s + m.h + gap, -gap);
    let y = dir === "top" ? b.min.y : dir === "bottom" ? b.max.y + dpi * 0.2 : b.center.y - total / 2;
    for (const m of lista) {
      if (dir === "top") y -= m.h + gap;
      const x = dir === "left" ? b.min.x - m.w - gap : dir === "right" ? b.max.x + gap : b.center.x - m.w / 2;
      pos[m.id] = { x, y };
      if (dir !== "top") y += m.h + gap;
    }
  }
  await OBR.scene.items.updateItems(itens.map(i => i.id), ds => ds.forEach(d => { d.position = pos[nossa(d).id]; }));
}
// Remove TODAS as peças da marca (fundo e texto), por isso nada fica preso
export async function alternar(ids, mark, cfg) {
  const tokens = await OBR.scene.items.getItems(ids);
  const dpi = await OBR.scene.grid.getDpi();
  const achadas = await OBR.scene.items.getItems(i => ids.includes(i.attachedTo) && nossa(i)?.id === mark.id);
  const com = new Set(achadas.map(i => i.attachedTo));
  if (tokens.every(t => com.has(t.id))) await OBR.scene.items.deleteItems(achadas.map(i => i.id));
  else await OBR.scene.items.addItems(tokens.filter(t => !com.has(t.id)).flatMap(t => criar(t, mark, cfg, dpi, Date.now())));
  for (const t of tokens) await arrumar(t.id, dpi);
}
export async function limpar(ids) {
  const itens = await OBR.scene.items.getItems(i => ids.includes(i.attachedTo) && !!nossa(i));
  if (itens.length) await OBR.scene.items.deleteItems(itens.map(i => i.id));
}
