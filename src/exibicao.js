// "Só ao clicar": a marca compartilhada fica transparente e cada pessoa
// vê uma cópia local apenas nos tokens que ela selecionou.
import { OBR, NS, lerConfig, nossa } from "./comum.js";
const COPIA = NS + "/copia";
const estilo = i => i.type === "TEXT" ? i.text.style : i.style;

export function iniciarExibicao() {
  let fila = Promise.resolve();
  const agendar = () => { fila = fila.then(sincronizar).catch(e => console.warn("Marcas", e)); };
  OBR.scene.onReadyChange(agendar);
  OBR.scene.items.onChange(agendar);
  OBR.room.onMetadataChange(agendar);
  OBR.player.onChange(agendar);
  agendar();
}

export async function sincronizar() {
  if (!await OBR.scene.isReady()) return;
  const so = !!lerConfig(await OBR.room.getMetadata()).soAoClicar;
  let marcas = await OBR.scene.items.getItems(i => !!nossa(i));
  // O mestre ajusta a transparência das marcas compartilhadas
  if (await OBR.player.getRole() === "GM") {
    const errados = marcas.filter(i => (estilo(i).fillOpacity === 0) !== so);
    if (errados.length) {
      await OBR.scene.items.updateItems(errados.map(i => i.id), ds => ds.forEach(d => {
        const m = nossa(d), s = estilo(d);
        if (so) { m.op = s.fillOpacity; s.fillOpacity = 0; } else s.fillOpacity = m.op ?? 1;
      }));
      marcas = await OBR.scene.items.getItems(i => !!nossa(i));
    }
  }
  const sel = so ? await OBR.player.getSelection() || [] : [];
  const quero = marcas.filter(i => sel.includes(i.attachedTo)).map(i => {
    const c = structuredClone(i);
    estilo(c).fillOpacity = estilo(c).fillOpacity || (nossa(i).op ?? (i.type === "TEXT" ? 1 : 0.85));
    c.id = "marca-copia-" + i.id;
    c.metadata = { [COPIA]: JSON.stringify([i.position, i.visible, i.attachedTo]) };
    return c;
  });
  const tenho = await OBR.scene.local.getItems(i => COPIA in i.metadata);
  const chave = l => JSON.stringify(l.map(i => i.id.replace("marca-copia-", "") + i.metadata[COPIA]).sort());
  if (chave(tenho) === chave(quero)) return;
  if (tenho.length) await OBR.scene.local.deleteItems(tenho.map(i => i.id));
  if (quero.length) await OBR.scene.local.addItems(quero);
}
