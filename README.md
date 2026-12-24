# Barrio

App para aprender el alemán del día a día (el parque, la escalera, la oficina) apoyándose en el español, el italiano y el inglés. Escuchas, hablas en voz alta y la app te dice qué palabras se han entendido y qué sonidos corregir. Todo ocurre en el móvil: sin cuentas, sin servidor y sin coste. Tu voz no sale del teléfono.

## Usarla en el iPhone

1. Abre la dirección de la app en Safari.
2. Compartir, «Añadir a pantalla de inicio».
3. Ábrela desde el icono y descarga el oído (71 MB, una sola vez).

El micrófono necesita una dirección `https://`. En Ajustes hay una prueba de voz con 10 frases que mide si tu móvil responde a tiempo.

## Desarrollo

```bash
npm install
npm run dev        # abre la app en local
npm test           # reconocimiento, repaso, progreso y contenido
npm run build      # comprueba tipos y construye en dist/
npm run e2e        # recorre la app construida con un micrófono simulado
```

`npm run e2e` necesita Playwright con Chromium. La primera vez descarga el modelo; con `MODEL=ruta` usa uno que ya tengas.

## Cambiar las clases

Las clases están en `src/content/zones/`. Tras cambiar una frase alemana hay que rehacer su audio:

```bash
pip install piper-tts    # y ffmpeg instalado
npx tsx tools/export-lines.ts lineas.json
python tools/generate_audio.py lineas.json CARPETA_DE_VOCES
npm test
```

Las voces (`de_DE-*.onnx` y su `.json`) se descargan de [piper-voices](https://huggingface.co/rhasspy/piper-voices). `npm test` avisa si falta un audio, si una conversación se queda sin salida o si dos respuestas se confunden.

## Publicarla en GitHub Pages

`.github/workflows/pages.yml` prueba, construye y publica cada cambio que llega a `main`. Solo hay que activarlo una vez: Settings, Pages, Source: «GitHub Actions». Con el plan gratuito, el repositorio tiene que ser público.

## Límites

- Entiende las respuestas previstas, no cualquier frase.
- Las correcciones se calibraron con voces nativas grabadas y con errores sintéticos, no con estudiantes reales: ver [docs/calibracion.md](docs/calibracion.md).
- Falta que una persona nativa revise el tono y los chistes.

## Créditos

- Modelo de sonidos: [ZIPA small CTC](https://huggingface.co/anyspeech/zipa-small-crctc-500k), CC BY 4.0.
- Voces: [Piper](https://github.com/OHF-Voice/piper1-gpl), con los corpus Thorsten-Voice, Kerstin y M-AILABS.
- Pronunciación: eSpeak NG. Letras: Barlow y Atkinson Hyperlegible Next, licencia OFL.
