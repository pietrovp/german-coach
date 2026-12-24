export const MODEL_URL =
  'https://huggingface.co/anyspeech/zipa-small-crctc-500k/resolve/dfe87c97662606fa6db90ad06f627d4363314744/model.int8.onnx'
export const MODEL_BYTES = 70677672
const CACHE = 'modelo-de-sonidos'

type Store = Pick<Cache, 'delete'> & {
  match(u: string): Promise<Response | undefined>
  put(u: string, r: Response): Promise<void>
}
type Deps = { fetch: (u: string) => Promise<Response>; cache: Store | null }

async function defaults(): Promise<Deps> {
  return {
    fetch: (u) => fetch(u),
    cache: typeof caches === 'undefined' ? null : await caches.open(CACHE).catch(() => null),
  }
}

export async function modelIsStored(): Promise<boolean> {
  try {
    return !!(await (await caches.open(CACHE)).match(MODEL_URL))
  } catch {
    return false
  }
}

/** Devuelve el modelo, de la copia guardada o descargándolo. Nunca guarda un archivo a medias. */
export async function loadModel(onProgress: (part: number) => void, deps?: Deps): Promise<Uint8Array> {
  const { fetch, cache } = deps ?? (await defaults())
  const stored = await cache?.match(MODEL_URL).catch(() => undefined)
  if (stored) {
    const bytes = new Uint8Array(await stored.arrayBuffer())
    if (bytes.byteLength === MODEL_BYTES) {
      onProgress(1)
      return bytes
    }
    await cache!.delete(MODEL_URL)
  }
  const res = await fetch(MODEL_URL)
  if (!res.ok || !res.body) throw new Error(`No se pudo descargar el modelo (${res.status})`)
  const bytes = new Uint8Array(MODEL_BYTES)
  const reader = res.body.getReader()
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (got + value.length > MODEL_BYTES) throw new Error('La descarga del modelo no es la esperada')
    bytes.set(value, got)
    got += value.length
    onProgress(got / MODEL_BYTES)
  }
  if (got !== MODEL_BYTES) throw new Error('Descarga incompleta del modelo')
  await cache?.put(MODEL_URL, new Response(bytes)).catch(() => {})
  return bytes
}
