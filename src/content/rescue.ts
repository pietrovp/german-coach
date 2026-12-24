import { expand } from './dsl'
/** Frases de rescate: valen en cualquier turno y el personaje repite despacio. */
export const RESCUE = [
  'Können Sie das bitte langsamer sagen?', 'Kannst du das (bitte )langsamer sagen?', 'Langsamer, bitte!',
  'Können Sie das (bitte )wiederholen?', 'Kannst du das (bitte )wiederholen?', 'Noch einmal, bitte!', 'Wie bitte?',
].flatMap(expand)
export const MISHEARD = { de: 'Wie bitte?', es: '¿Cómo dice?' }
