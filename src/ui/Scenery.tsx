import type { ZoneId } from '../content/types'

/** El dibujo de cada zona. La niebla se pone encima y se va al avanzar. */
export function Scenery({ zone, fog }: { zone: ZoneId; fog: number }) {
  return (
    <div className="scenery" aria-hidden>
      <svg viewBox="0 0 390 210" preserveAspectRatio="xMidYMax slice">
        {zone === 'parque' && <Park />}
        {zone === 'escalera' && <Stairs />}
        {zone === 'oficina' && <Office />}
      </svg>
      <div className="fog" style={{ opacity: fog }}><i /><i /><i /><i /><i /></div>
    </div>
  )
}

const Dog = ({ x, y, s, fill, long = 0 }: { x: number; y: number; s: number; fill: string; long?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <rect x="0" y="12" width={34 + long} height="14" rx="7" />
    <path d={`M${28 + long} 16V4l5-5 3 5h10l4 5-4 4h-8l-2 8z`} />
    <path d="M3 16C-4 12-6 4-3-2l3 1c-1 5 1 8 6 11z" />
    <path d={`M4 22h5v14H4zm8 0h5v14h-5zM${20 + long} 22h5v14h-5zm8 0h5v14h-5z`} />
  </g>
)

function Park() {
  return (
    <>
      <rect width="390" height="210" fill="#BFD8EA" />
      <path d="M250 96V46c0-7 5-12 11-12s11 5 11 12v50zm34 0V46c0-7 5-12 11-12s11 5 11 12v50z" fill="#C9694A" />
      <path d="M249 46c0-10 5-17 12-17s12 7 12 17zm34 0c0-10 5-17 12-17s12 7 12 17z" fill="#5E9C8C" />
      <path d="M0 100c60-22 130-18 200-8s140 6 190-6v124H0z" fill="#8DBB8A" />
      <path d="M0 138c90-24 180 4 260 2s100-14 130-18v88H0z" fill="#6FA673" />
      <path d="M150 210c8-34 60-44 90-54s40-22 24-34l12-2c22 14 14 32-14 46s-50 22-46 44z" fill="#E8DDBE" />
      <path d="M50 128h9v40h-9zm292-14h8v34h-8z" fill="#7A5038" />
      <circle cx="54" cy="96" r="38" fill="#3F7F5C" /><circle cx="30" cy="112" r="24" fill="#4C8F69" /><circle cx="78" cy="114" r="22" fill="#357050" />
      <circle cx="346" cy="88" r="30" fill="#3F7F5C" /><circle cx="366" cy="102" r="20" fill="#4C8F69" />
      <Dog x={268} y={150} s={1.25} fill="#2B2320" />
      <Dog x={112} y={160} s={0.8} fill="#8A4B2C" long={16} />
    </>
  )
}

function Stairs() {
  return (
    <>
      <rect width="390" height="210" fill="#EFC46B" />
      <path d="M0 0h390v14H0z" fill="#D9A63F" />
      <rect x="150" y="40" width="72" height="96" rx="36" fill="#BFD8EA" /><path d="M184 40h4v96h-4zM150 86h72v4h-72z" fill="#FBFCFD" />
      <path d="M390 210H92v-22h42v-20h42v-20h42v-20h42v-20h42V88h42V68h46z" fill="#B9674A" />
      <path d="M92 188h42v5H92zm42-20h42v5h-42zm42-20h42v5h-42zm42-20h42v5h-42zm42-20h42v5h-42zm42-20h42v5h-42zm42-20h46v5h-46z" fill="#E7DCC8" />
      <path d="M112 188v-46M196 148v-46M280 108V62M364 68V24" stroke="#16243D" strokeWidth="4" />
      <path d="M108 142 368 20" stroke="#16243D" strokeWidth="6" strokeLinecap="round" />
      <rect x="22" y="70" width="58" height="140" fill="#2F5D47" /><path d="M30 80h42v48H30zm0 58h42v62H30z" fill="#3C7359" /><circle cx="72" cy="134" r="3.500" fill="#F2B632" />
      <path d="M30 210h44v-6H30z" fill="#8A4B2C" />
      <Dog x={236} y={82} s={0.75} fill="#FBFCFD" />
    </>
  )
}

function Office() {
  return (
    <>
      <rect width="390" height="210" fill="#D5DEEA" />
      <rect x="24" y="22" width="342" height="104" fill="#8FB3DB" />
      <path d="M24 104c40-20 60-34 82-34s34 16 52 14 42-34 66-34 42 30 64 32 50-10 78-4v48H24z" fill="#6E93BF" />
      <path d="M90 126V84h36v42zm44 0V70h28v56zm126 0V78h44v48z" fill="#4A6C98" />
      <path d="M136 22h5v104h-5zm112 0h5v104h-5zM24 22h342v5H24z" fill="#FBFCFD" />
      <rect x="0" y="164" width="390" height="46" fill="#A8774F" /><rect x="0" y="164" width="390" height="7" fill="#C08D62" />
      <path d="M96 100h84v52H96z" fill="#16243D" /><path d="M101 105h74v42h-74z" fill="#F4F8FC" /><path d="M130 152h16v12h-16z" fill="#16243D" />
      <path d="M108 114h40v4h-40zm0 10h54v4h-54zm0 10h30v4h-30z" fill="#1F4E9E" />
      <path d="M222 132h30v32h-30z" fill="#E2703F" /><path d="M252 138h6a8 8 0 0 1 0 18h-6v-5h5a3 3 0 0 0 0-8h-5z" fill="#E2703F" />
      <path d="M230 122c0-6 6-6 6-12m6 12c0-6 6-6 6-12" stroke="#FBFCFD" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M288 164c0-10 8-16 18-16s18 6 18 16zm32 0c0-10 8-16 18-16s18 6 18 16z" fill="#D9A050" />
    </>
  )
}
