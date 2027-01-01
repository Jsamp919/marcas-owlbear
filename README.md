# Marcas (extensão para Owlbear Rodeo)

Rótulos de condições nos tokens, inspirada na Marked! (Battle-System). Código próprio.

## Publicar
1. Crie um repositório público chamado `marcas-owlbear`.
2. Em "Add file > Upload files", envie o conteúdo desta pasta (não a pasta em si).
3. Settings > Pages > Deploy from a branch > `main` / `(root)`.
4. No Owlbear: https://jsamp919.github.io/marcas-owlbear/manifest.json

## Código-fonte
`src/` contém o fonte. Para recompilar: `npm i @owlbear-rodeo/sdk@3.1.0 esbuild@0.24.0` e
`npx esbuild src/painel.js src/menu.js src/background.js --bundle --minify --outdir=.`
