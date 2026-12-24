import type { CharacterId } from '../content/types'

/** Retratos sencillos: cada persona se reconoce por un par de rasgos. */
export function Face({ who, big = false }: { who: CharacterId; big?: boolean }) {
  return (
    <svg className={`face ${big ? 'big' : ''}`} viewBox="0 0 100 100" aria-hidden>
      {who === 'huber' && <>
        <rect width="100" height="100" rx="14" fill="#8FB6A1" />
        <path d="M14 100c2-20 16-27 36-27s34 7 36 27z" fill="#5A3E6B" />
        <circle cx="50" cy="48" r="23" fill="#F0C7A6" />
        <path d="M27 46c0-16 10-23 23-23s23 7 23 23c-6-6-10-10-23-10s-17 4-23 10z" fill="#D9DDE3" />
        <path d="M20 30c10-5 50-5 60 0l-9-3c-2-13-9-17-21-17s-19 4-21 17z" fill="#2F5D47" />
        <path d="M29 24h42v5H29z" fill="#F2B632" /><path d="m70 24 9-15 1 13z" fill="#FBFCFD" />
        <circle cx="42" cy="49" r="2.500" /><circle cx="58" cy="49" r="2.500" />
        <path d="M41 58q9 8 18 0" stroke="#7A2F2A" strokeWidth="2.500" fill="none" strokeLinecap="round" />
      </>}
      {who === 'brandl' && <>
        <rect width="100" height="100" rx="14" fill="#F2B632" />
        <path d="M12 100c2-20 18-27 38-27s36 7 38 27z" fill="#4A5A3A" /><path d="m40 73 10 12 10-12z" fill="#FBFCFD" />
        <circle cx="50" cy="46" r="24" fill="#EDBE9B" />
        <path d="M26 44c-2-6 1-12 4-14 0 6-1 9-4 14zm48 0c2-6-1-12-4-14 0 6 1 9 4 14z" fill="#8C8F96" />
        <circle cx="41" cy="45" r="7.500" fill="none" stroke="#16243D" strokeWidth="2.500" /><circle cx="59" cy="45" r="7.500" fill="none" stroke="#16243D" strokeWidth="2.500" /><path d="M48.500 45h3" stroke="#16243D" strokeWidth="2.500" />
        <circle cx="41" cy="46" r="2" /><circle cx="59" cy="46" r="2" />
        <path d="M50 56c-4-3-11-2-17 4 6 2 13 1 17-1 4 2 11 3 17 1-6-6-13-7-17-4z" fill="#8C8F96" />
      </>}
      {who === 'jana' && <>
        <rect width="100" height="100" rx="14" fill="#D98CA3" />
        <path d="M23 78c-4-46 6-62 27-62s31 16 27 62z" fill="#8E3B2E" />
        <path d="M16 100c2-18 16-25 34-25s32 7 34 25z" fill="#1F4E9E" />
        <path d="M43 66h14v12H43z" fill="#E6B592" /><circle cx="50" cy="49" r="21" fill="#F3CDB0" />
        <path d="M29 47c2-16 12-21 21-21s19 5 21 21c-9-2-15-6-18-13-3 7-12 12-24 13z" fill="#8E3B2E" />
        <circle cx="42" cy="51" r="2.500" /><circle cx="58" cy="51" r="2.500" />
        <path d="M42 59q8 7 16 0z" fill="#7A2F2A" />
      </>}
      {who === 'murat' && <>
        <rect width="100" height="100" rx="14" fill="#9DB9DE" />
        <path d="M12 100c2-20 18-27 38-27s36 7 38 27z" fill="#E2703F" />
        <circle cx="50" cy="47" r="23" fill="#CF9A72" />
        <path d="M27 48c0 20 9 27 23 27s23-7 23-27c-3 6-6 9-9 9-4-3-24-3-28 0-3 0-6-3-9-9z" fill="#2B2320" />
        <path d="M27 42c-1-14 8-22 23-22s24 8 23 22c-6-6-14-8-23-8s-17 2-23 8z" fill="#2B2320" />
        <circle cx="42" cy="47" r="2.500" /><circle cx="58" cy="47" r="2.500" />
        <path d="M42 61q8 6 16 0" stroke="#FBFCFD" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>}
    </svg>
  )
}
