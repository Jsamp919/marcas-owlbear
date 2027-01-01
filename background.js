import { OBR, NS } from "./comum.js";
OBR.onReady(() => {
  const url = f => new URL(f, location.href).href;
  OBR.contextMenu.create({
    id: NS + "/menu",
    icons: [{ icon: url("icon.svg"), label: "Marcar", filter: {
      every: [{ key: "layer", value: "CHARACTER", coordinator: "||" }, { key: "layer", value: "MOUNT" }],
      permissions: ["UPDATE"] } }],
    embed: { url: url("menu.html"), height: 320 },
  });
});
