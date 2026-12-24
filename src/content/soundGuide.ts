import type { SoundId } from '../speech/sounds'
export type SoundTip = { name: string; how: string; like: string; example: string }
/** Cómo colocar la boca. Los que no se corrigen también se enseñan. */
export const SOUND_GUIDE: Record<SoundId, SoundTip> = {
  ue: { name: 'ü', how: 'Di «i» y, sin mover la lengua, pon los labios de «u».', like: 'No existe en español, italiano ni inglés.', example: 'Hündin' },
  oe: { name: 'ö', how: 'Di «e» y, sin mover la lengua, redondea los labios de «o».', like: 'No existe en español, italiano ni inglés.', example: 'schön' },
  ich: { name: 'ch suave (ich)', how: 'Pon la lengua como para una «i» y sopla sin voz. El aire roza el paladar, no la garganta.', like: 'Como la h de *huge* en inglés, más larga. Ni «ish» ni «ik».', example: 'ich' },
  ach: { name: 'ch fuerte (ach)', how: 'Es la «j» de «ajo», suave. Sale después de a, o, u.', like: 'La tienes gratis del español. No es la «c» dura del italiano.', example: 'Nacht' },
  h: { name: 'h', how: 'Echa aire como para empañar un cristal. Nunca es muda al empezar la palabra.', like: 'Como en *house*. Ni muda, ni «j».', example: 'Hund' },
  z: { name: 'z', how: 'Siempre «ts», con un golpe de lengua al empezar.', like: 'Como en *pizza* o *grazie*. Nunca como la z ni la s españolas.', example: 'Zeit' },
  w: { name: 'w', how: 'Muerde el labio de abajo con suavidad y ponle voz.', like: 'Es la v de *vino* en italiano y de *very* en inglés. No es una «b».', example: 'Wetter' },
  sch: { name: 'sch, st-, sp-', how: 'Pide silencio: «shhh». Delante de t y p al empezar palabra también suena así.', like: '*Sc* de *scena* en italiano. Y sin «e» delante: *Stadt*, no «estat».', example: 'Straße' },
  er: { name: '-er final', how: 'No pronuncies la r. Acaba en una «a» corta y relajada.', like: 'Como el final de *better* en inglés británico.', example: 'Wetter' },
  eu: { name: 'eu, äu', how: 'Se lee «oi».', like: 'Como *boy* en inglés, no como «Europa».', example: 'heute' },
  s: { name: 's', how: 'Delante de vocal suele vibrar como una abeja. En Múnich muchos la dicen sin vibrar, y vale igual.', like: 'La s de *rosa* en italiano.', example: 'Sie' },
  r: { name: 'r', how: 'En la garganta, como una gárgara suave. La r de punta de lengua también se oye en Baviera, y vale.', like: 'Tu r española se entiende perfectamente.', example: 'Rüde' },
}
