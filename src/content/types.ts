export type Dog = 'm' | 'f'
export type CharacterId = 'huber' | 'brandl' | 'jana' | 'murat'
/** `tu` es la voz modelo: la que dice lo que dirías tú. */
export type Speaker = CharacterId | 'tu'
export type Lang = 'es' | 'it' | 'en'
export type Line = { who: Speaker; de: string; es: string }
export type Bridge = { lang: Lang; text: string }
export type Phrase = { id: string; de: string; es: string; bridge?: Bridge; tip?: string; dog?: Dog }
export type Build = { id: string; prompt: string; accept: string[] }
export type Reply = { intent: string; accept: string[]; next: string; dog?: Dog; joke?: string }
export type TalkNode = Line & { replies: Reply[] }
export type Conversation = { id: string; title: string; place: string; starts: string[]; nodes: Record<string, TalkNode> }
export type Scene = { intro: string; lines: Line[]; question: string; options: string[]; answer: number }
export type Mission = { id: string; title: string; goal: string; scene: Scene; phrases: Phrase[]; builds: Build[]; talk: Conversation }
export type Joke = { id: string; who: CharacterId; setup: string; punch: string; es: string; why: string }
export type ZoneId = 'parque' | 'escalera' | 'oficina'
export type Zone = { id: ZoneId; name: string; intro: string; people: CharacterId[]; missions: Mission[]; final: Conversation; jokes: Joke[]; challenges: string[] }
