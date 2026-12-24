// Dibuja los iconos PNG a partir del SVG. Uso: node tools/icons.cjs
const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
;(async () => {
  const b = await chromium.launch()
  for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } })
    await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw}</style>${readFileSync('public/icons/icon.svg', 'utf8')}`)
    await p.screenshot({ path: `public/icons/${name}.png` })
  }
  await b.close()
})()
