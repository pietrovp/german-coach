/** Recorre la app construida como lo haría una persona con un iPhone. Uso: npm run build && npm run e2e */
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
let pw
try { pw = require('playwright') } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright') }
const { chromium, devices } = pw
const MODEL_URL = readFileSync('src/speech/modelStore.ts', 'utf8').match(/https:[^'"`]+onnx/)[0]
const MODEL = process.env.MODEL ?? 'node_modules/.cache/zipa.onnx'
if (!existsSync(MODEL)) {
  mkdirSync('node_modules/.cache', { recursive: true })
  execFileSync('curl', ['-sSfL', '-o', MODEL, MODEL_URL])
}
const PORT = 4300 + (process.pid % 500)
const BASE = process.env.BASE ?? '/'
const HOME = `http://localhost:${PORT}${BASE}`
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: ['pipe', 'ignore', 'inherit'], detached: true })
server.on('exit', () => {
  console.error('El servidor de prueba no arranca')
  process.exit(1)
})
for (let i = 0; i < 50; i++) {
  if (await fetch(HOME).then((r) => r.ok, () => false)) break
  await new Promise((r) => setTimeout(r, 200))
}
const phone = { ...devices['iPhone 15 Pro'], defaultBrowserType: undefined, deviceScaleFactor: 1 }

/** Micrófono de mentira: cada vez que se abre, dice la frase puesta en window.__say. */
const fakeMic = () => {
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext()
    await ctx.resume()
    const out = ctx.createMediaStreamDestination()
    if (window.__say) {
      const src = ctx.createBufferSource()
      src.buffer = await ctx.decodeAudioData(await (await fetch(window.__say)).arrayBuffer())
      src.connect(out)
      // Como una persona: habla cuando la app dice que escucha.
      const wait = setInterval(() => {
        if (!document.querySelector('.micbtn.grabando')) return
        clearInterval(wait)
        src.start(ctx.currentTime + 0.3)
      }, 30)
    }
    return out.stream
  }
}
const progress = (extra) => JSON.stringify({ app: 'barrio', version: 1, progress: {
  dog: 'm', steps: {}, talks: [], trust: { huber: 0, brandl: 0, jana: 0, murat: 0 }, cards: {}, reviewed: { day: 0, count: 0 }, turns: {}, jokes: [],
  challenge: { day: 0, index: 0, done: false }, diary: [], saved: [], unlockAll: false, earMode: false, ...extra } })

async function open(browser, { start, model = true, mic = true, sw = 'block', hash = '' } = {}) {
  const context = await browser.newContext({ ...phone, serviceWorkers: sw })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await context.route('https://huggingface.co/**', (r) => (model ? r.fulfill({ path: MODEL, headers: { 'access-control-allow-origin': '*' } }) : r.abort()))
  if (mic === true) await page.addInitScript(fakeMic)
  if (mic === 'denegado') await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError') } })
  if (start) await page.addInitScript((s) => { if (!localStorage.barrio) localStorage.barrio = s }, progress(start))
  await page.goto(HOME + hash)
  return page
}
const button = (page, name, exact = false) => page.getByRole('button', { name, exact })
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.barrio).progress)
/** Identificador de audio, igual que en src/content/audio.ts. */
const audio = (who, de) => {
  let h = 0x811c9dc5
  for (const c of de) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0
  return `${BASE}audio/${who}-${h.toString(36)}.mp3`
}
const say = (page, de) => page.evaluate((u) => { window.__say = u }, de && audio('tu', de))

const tests = {
  async 'primera vez: instalar, perro, descarga, micrófono y mapa'(b) {
    const p = await open(b)
    await button(p, 'Seguir en el navegador').click()
    await button(p, /Hembra/).click()
    await button(p, 'Seguir', true).click()
    await button(p, 'Descargar el oído').click()
    await p.getByText('Oído listo.').waitFor()
    await button(p, 'Seguir', true).click()
    await button(p, 'Permitir el micrófono').click()
    await p.getByText('El micrófono funciona.').waitFor()
    await button(p, 'Entrar al barrio').click()
    await p.getByRole('heading', { name: 'El parque' }).waitFor()
    assert.equal((await saved(p)).dog, 'f')
    assert.equal(await button(p, /¿Macho o hembra\?/).isDisabled(), true)
    return p
  },
  async 'misión entera hablando, con recarga a mitad'(b) {
    const p = await open(b, { start: {}, hash: '#/m/parque-1' })
    await button(p, 'Escuchar la escena').click()
    const scene = p.locator('.choice')
    for (let i = 0; i < 3 && !(await p.getByText('Eso es.').isVisible()); i++) await scene.nth(i).click()
    await button(p, 'Ver las frases').click()
    for (let i = 0; i < 9; i++) await button(p, 'Siguiente').click()
    await button(p, 'Ahora, dilas tú').click()
    await p.reload()
    await p.getByText('Frase 1 de 10').waitFor()
    for (let i = 1; i <= 10; i++) {
      await p.getByText(`Frase ${i} de 10`).waitFor()
      await say(p, await p.locator('.phrase .big').innerText())
      await button(p, 'Toca y repite').click()
      await p.locator('.words').waitFor()
      await button(p, /^Seguir/).click()
    }
    await p.getByText(/Reto 1 de/).waitFor()
    const s = await saved(p)
    assert.equal(s.steps['parque-1'], 3)
    assert.equal(Object.keys(s.cards).length, 10)
    return p
  },
  async 'conversación hablando hasta el final'(b) {
    const p = await open(b, { start: { steps: { 'parque-1': 4 } }, hash: '#/m/parque-1' })
    for (let turn = 0; turn < 12; turn++) {
      if (await p.getByText('Conversación superada').isVisible()) break
      const first = p.locator('.intents li').first()
      await first.getByRole('button').click()
      await first.getByRole('button').click()
      const de = await first.locator('.hint').innerText()
      const before = await p.locator('.intents').innerText()
      await say(p, de)
      await button(p, 'Toca y dilo en alemán').click()
      await p.waitForFunction((t) => document.querySelector('.intents')?.innerText !== t, before)
    }
    await p.getByText('Conversación superada').waitFor()
    const s = await saved(p)
    assert.deepEqual(s.talks, ['t-parque-1'])
    await button(p, 'Volver al barrio').last().click()
    assert.equal(await p.locator('.door').nth(1).isDisabled(), false)
    return p
  },
  async 'frase inesperada: ayuda; silencio: no cuenta; rescate: repite'(b) {
    const p = await open(b, { start: { unlockAll: true }, hash: '#/f/oficina' })
    await say(p, null)
    await button(p, 'Toca y dilo en alemán').click()
    await p.waitForTimeout(600)
    await button(p, /Te escucho/).click()
    await p.getByText('No te he oído bien').waitFor()
    const talk = (de) => say(p, de).then(() => button(p, 'Toca y dilo en alemán').click())
    await p.evaluate(() => { window.__say = null })
    await say(p, 'Schönes Wetter heute.')
    await button(p, 'Toca y dilo en alemán').click()
    await p.getByText('No he entendido esa frase').waitFor()
    await talk('Schönes Wetter heute.')
    await p.getByText('Aquí tienes una forma de decirlo').waitFor()
    await button(p, 'Quería decir otra cosa').click()
    await p.getByLabel('Escribe lo que querías decir').fill('¿Dónde está el café?')
    await button(p, 'Guardar frase').click()
    assert.equal((await saved(p)).saved[0].text, '¿Dónde está el café?')
    const shown = await p.locator('.intents').innerText()
    await talk('Können Sie das bitte wiederholen?')
    await p.getByText('Te lo repite más despacio').waitFor()
    assert.equal(await p.locator('.intents').innerText(), shown)
    return p
  },
  async 'sin hablar: se responde tocando y vuelve como encargo'(b) {
    const p = await open(b, { start: { steps: { 'parque-1': 4 } }, mic: 'denegado', hash: '#/m/parque-1' })
    await button(p, 'Toca y dilo en alemán').click()
    await p.getByText('El micrófono está bloqueado').waitFor()
    await button(p, 'Ahora no puedo hablar').click()
    while (await button(p, 'Responder así').count()) await button(p, 'Responder así').first().click()
    await p.getByText('Conversación superada').waitFor()
    await p.clock.install({ time: Date.now() + 86400000 })
    await p.goto(HOME)
    await p.reload()
    await button(p, /encargos? para hoy/).click()
    await p.getByText(/Encargo 1 de/).waitFor()
    return p
  },
  async 'sin modelo: modo de oído'(b) {
    const p = await open(b, { start: { steps: { 'parque-1': 2 } }, model: false, hash: '#/m/parque-1' })
    await say(p, 'Guten Morgen!')
    await button(p, 'Toca y repite').click()
    await button(p, 'Usar el modo de oído').click()
    await button(p, 'Toca y repite').click()
    await button(p, 'Parecida').click()
    await p.getByText('Frase 2 de 10').waitFor()
    // En plena conversación también tiene que poder pasarse a responder tocando.
    const q = await open(b, { start: { steps: { 'parque-1': 4 } }, model: false, hash: '#/m/parque-1' })
    await say(q, 'Guten Morgen!')
    await button(q, 'Toca y dilo en alemán').click()
    await button(q, 'Usar el modo de oído').click()
    await button(q, 'Responder así').first().click()
    return p
  },
  async 'chiste, construir con piezas y copia de seguridad'(b) {
    const p = await open(b, { start: { unlockAll: true, steps: { 'oficina-1': 3 } }, hash: '#/chistes/escalera' })
    await p.locator('.jokes button').first().click()
    await button(p, 'Aprender a contarlo').click()
    for (let i = 0; i < 2; i++) {
      await say(p, await p.locator('.phrase .big').innerText())
      await button(p, 'Toca y repite').click()
      await button(p, /^Seguir/).click()
    }
    await p.locator('.jokes').waitFor()
    await p.goto(`${HOME}#/m/oficina-1`)
    await button(p, 'Construirla con piezas').click()
    await p.locator('.pool .piece').first().click()
    assert.equal(await p.locator('.tray .piece').count(), 1)
    await p.goto(`${HOME}#/ajustes`)
    const wait = p.waitForEvent('download')
    await p.evaluate(() => { navigator.canShare = undefined })
    await button(p, 'Guardar copia').click()
    const file = await (await wait).path()
    p.on('dialog', (d) => d.accept())
    await p.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"otra"}') })
    await p.getByText('Tu avance sigue como estaba').waitFor()
    await p.locator('input[type=file]').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: readFileSync(file) })
    await p.getByText('Copia recuperada').waitFor()
    return p
  },
  async 'sin conexión: abre, suena y entiende'(b) {
    const p = await open(b, { start: { steps: { 'parque-1': 2 } }, sw: 'allow', hash: '#/ajustes' })
    await button(p, 'Preparar ahora').click()
    await p.getByText('Todas las voces están guardadas').waitFor({ timeout: 60000 })
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => 0))
    await p.getByText('Listo.', { exact: true }).waitFor()
    await p.context().unroute('https://huggingface.co/**')
    await p.context().setOffline(true)
    await p.goto(`${HOME}#/m/parque-1`)
    await p.reload()
    await say(p, 'Guten Morgen!')
    await button(p, 'Toca y repite').click()
    // Terminar tocando no pierde lo dicho.
    await p.waitForTimeout(2100)
    await button(p, /Te escucho/).click()
    await p.locator('.word.clara').first().waitFor()
    return p
  },
}

const only = process.argv[2]
const names = Object.keys(tests).filter((n) => !only || n.includes(only))
let failed = 0
const queue = Array.from({ length: Number(process.env.REPEAT ?? 1) }, () => names).flat()
const run = async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  for (let n = queue.shift(); n; n = queue.shift()) {
    const t = Date.now()
    try {
      const page = await tests[n](browser)
      assert.deepEqual(page.errors, [])
      console.log(`bien  ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)`)
    } catch (e) {
      failed++
      console.log(`MAL   ${n}\n${String(e.stack).split('\n').slice(0, 12).join('\n')}`)
      console.log(await browser.contexts().at(-1)?.pages()[0]?.locator('main').innerText().catch(() => ''))
      const last = browser.contexts().at(-1)?.pages()[0]
      if (process.env.SHOTS) await last?.screenshot({ path: `${process.env.SHOTS}/${n.slice(0, 12).replace(/\W/g, '_')}.png`, fullPage: true }).catch(() => {})
    }
    for (const c of browser.contexts()) await c.close()
  }
  await browser.close()
}
await Promise.all([run(), run(), run()])
server.removeAllListeners('exit')
process.kill(-server.pid)
console.log(failed ? `${failed} de ${names.length} han fallado` : `${names.length} de ${names.length} bien`)
process.exit(failed ? 1 : 0)
