import { ImageResponse } from 'next/og'

// Pixel "hp" matching hi / he home-screen icon style (clay on warm cream).
const GLYPH = [
  '#      ',
  '#      ',
  '### ###',
  '# # # #',
  '# # ###',
  '# # #  ',
  '    #  ',
]

export function renderAppIcon(px: number) {
  const cols = GLYPH[0].length
  const rows = GLYPH.length
  const cell = px * 0.072
  const w = cols * cell
  const h = rows * cell
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f9f9f7',
        }}
      >
        <svg width={w} height={h} viewBox={`0 0 ${cols} ${rows}`} xmlns="http://www.w3.org/2000/svg">
          {GLYPH.flatMap((line, r) =>
            [...line].map((ch, c) =>
              ch === '#' ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#cb7c5e" /> : null
            )
          )}
        </svg>
      </div>
    ),
    { width: px, height: px },
  )
}
