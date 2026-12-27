import { femaleArm, femaleTorso } from './muscleMapAnatomy'
import styles from './MuscleFigures.module.css'

interface LayerProps {
  female: boolean
  front: boolean
}

export function SurfaceDetails({ female, front }: LayerProps) {
  return (
    <g aria-hidden="true" className={styles.details}>
      <g transform={female ? 'translate(6.6 0) scale(.9 1)' : undefined}>
        {front ? (
          <>
            <path className={styles.plane} d="M65 8 C57 7 54 12 54 22 Q58 19 62 20 Q60 13 65 8Z M54.5 27 Q58 29 62 28 L57.5 31Z M64.5 24 L63 31.5 L66 32Z" />
            <path className={styles.shade} d="M54.5 23 Q56 20 63 23 L62.5 26 Q57 29 54.5 23Z M55 29 Q58 32 61 31 L60 36 L63 40 Q57 39 55 29Z" />
            <path d="M54.5 23 Q57 20 62.7 23 Q64.6 24 65 27 L63.6 31.5 L66 32.5 M56.5 25 Q59 23.8 62 25 Q59 26 56.5 25 M61.3 35.5 Q64 34.6 66 35 M63 36.7 Q65 37.1 66 37 M54 31 L57 37 Q61 43 66 43" />
          </>
        ) : (
          <path d="M54 29 Q58 36 66 34 M56 16 Q54 25 57 29" />
        )}
        <path d="M52 25 Q54 26 53.4 30 M55 17 Q56 10 62 9" />
      </g>
      <path transform={female ? femaleTorso : undefined} d={front
        ? 'M36 58 C43 55 55 59 64 60 M38 89 Q43 96 49 96 M39 95 Q44 102 51 103 M41 102 Q45 107 52 108 M43 109 Q47 115 52 115 M45 136 Q54 149 65 155'
        : 'M62 45 Q61 56 51 61 M40 67 Q56 75 62 89 M46 133 Q53 125 57 110 M55 139 Q65 134 65 111'}
      />
      <path transform={female ? femaleArm : undefined} d="M20 103 Q22 114 24 118 M17 111 Q19 116 18 125 M19 125 C18 139 11 151 10 165 M10 142 Q8 153 8 163" />
      <path transform={female ? 'translate(6 -1)' : undefined} d="M6 164 Q4 170 4.5 176 L6 186 M8 164 Q6 171 6 176 L8 189 M10 165 Q8 169 8.5 176 L9.8 188 M11 174 Q10 170 12 169 M4 178 L9 179 M6 183 L10 184" />
      <path d={front
        ? 'M44 209 Q49 224 54 209 M43 221 Q47 218 52 222 Q52 228 48 230 Q44 229 43 223 M45 230 Q48 234 47 248 Q47.5 283 44 295 M50 231 Q52 255 48 278 M41 298 Q46 293 50 298 M45 296 L37 308 M46 299 L40 309 M48 298 L45 309 M37 308 L36 311 M40 308 L39 312 M43 308 L42 312 M46 308 L45 312'
        : 'M42 209 Q44 222 48 230 Q51 219 56 208 M44 226 Q48 223 53 226 M43 265 Q45 281 44 296 M51 266 Q48 278 48 295 M42 299 Q48 294 50 301 M37 307 L44 305'}
      />
    </g>
  )
}

// Each long bone is drawn as a continuous shaft with flared ends. The arm
// and rib cage follow the same transforms as their overlying muscle groups.
export function SkeletalLayer({ female, front }: LayerProps) {
  return (
    <g aria-hidden="true" className={styles.skeleton}>
      <g transform={female ? 'translate(6.6 0) scale(.9 1)' : undefined}>
        <path className={styles.skull} d="M66 8 C56 8 52 16 55 25 L56 31 Q59 36 66 35" />
        {front && (
          <path fillRule="evenodd" d="M66 19 Q58 16 55 22 L56 28 L60 30 L62 35 L66 35 L66 27 L63 31 L66 32 M56.5 24 C57 20 63 21 63 24 Q62 28 58 27Z M56 28 L59 37 Q62 41 66 41 L66 39 L61 38Z" />
        )}
      </g>
      <g transform={female ? femaleTorso : undefined}>
        <path className={styles.ribs} d={front
          ? 'M65 62 C55 58 49 59 48 66 Q50 70 65 69 M65 62 Q39 61 45 74 Q49 78 65 75 M65 65 C46 62 38 73 44 79 Q49 85 65 81 M65 69 C45 64 35 80 44 86 Q51 91 65 86 M65 74 C44 69 34 87 45 92 Q51 98 65 91 M65 80 C46 74 36 93 46 99 Q54 103 65 95 M65 86 C45 80 37 99 48 105 Q54 107 65 98 M65 92 Q40 91 48 110 Q53 116 64 100 M65 98 Q43 101 50 116 Q53 119 58 116'
          : 'M65 59 Q49 57 48 68 M65 62 Q44 61 44 75 M65 67 Q41 65 42 81 M65 72 Q37 69 41 88 M65 77 Q36 75 42 94 M65 83 Q38 80 43 100 M65 89 Q40 86 45 106 M65 95 Q43 92 47 111 M65 101 Q47 99 49 116 M65 107 Q54 106 53 118'}
        />
        <path d={front
          ? 'M64 60 Q58 61 50 58 Q42 56 34 61 L34 63 Q44 59 49 61 Q59 64 64 63Z'
          : 'M34 64 Q46 59 55 65 Q57 77 51 91 Q43 79 35 73Z M35 65 Q40 65 54 73 L53 75 Q41 70 35 69Z'}
        />
      </g>
      <g transform={female ? femaleArm : undefined}>
        <path d="M26 69 C25 62 35 62 35 68 Q35 71 32 72 Q29 81 25 103 Q25 108 26.5 111 Q25 115 22 113 Q17 114 18 110 Q22 104 24 88 L27 73Z" />
        <path d="M18 114 Q21 112 21 116 Q14 137 10 155 L10 160 L7 160 Q11 138 18 114Z M23 115 Q26 113 26 117 Q24 120 20 132 L12 160 L10.8 160 Q16 140 22 120Z" />
      </g>
      <path className={styles.digits} transform={female ? 'translate(6 -1)' : undefined} d="M7 162 L4 173 L5.5 184 M8 162 L6 175 L8 189 M9 162 L8 175 L10 187 M10 162 L10 175 L11 184 M11 162 L13 174 L14 178" />
      <path fillRule="evenodd" d={female
        ? 'M66 143 Q58 143 51 135 Q41 130 39 143 L48 151 Q51 152 50 157 Q52 162 66 164Z M55 153 C58 149 63 152 63 161 Q53 159 55 153Z'
        : 'M66 142 Q56 140 51 135 Q44 131 42 143 L49 150 Q52 152 51 157 Q54 162 66 164Z M56 154 C57 149 63 151 63 161 Q54 159 56 154Z'}
      />
      <path d="M45 152 Q46 150 49 152 L52 153 C54 147 61 152 57 155 Q55 157 52 156 Q48 157 48 168 L49.5 211 Q50 215 53 218 Q55 223 49 222 Q42 224 43 220 Q46 215 46 210 L44 164 Q42 156 45 152Z" />
      <path d="M43 227 Q48 225 53 227 Q55 230 51 235 Q46 253 47.5 287 L49 295 L44.5 295 Q46 249 45 238Z M42 232 Q44 230 44 234 Q42 258 44 292 L43 295 Q41 259 42 232Z" />
      {front && <path d="M44.5 222 Q47 220 51.5 222 Q52 227 48 229 Q44 227 44.5 222Z" />}
      <path className={styles.digits} d="M46 296 L42 301 L36 309 M46 296 L43 302 L39 310 M46 296 L45 302 L42 310 M47 296 L46 302 L45 310 M48 296 L48 302 L48 311" />
    </g>
  )
}

const vertebrae = Array.from({ length: 24 }, (_, index) => {
  const y = 40 + index * 3.15 + index * index * .05
  const width = 2 + index * .08
  return `M${66 - width} ${y}q${width} 1 ${2 * width} 0l-.3 ${width}q-${width} 1 -${2 * width - .6} 0Z`
}).join('')

export function VertebralColumn({ front }: Pick<LayerProps, 'front'>) {
  return (
    <g aria-hidden="true" className={styles.skeleton}>
      <path opacity={front ? '.5' : '1'} d={vertebrae} />
      <path d="M62 139 Q66 137 70 139 L66 156Z" />
      {front && <path d="M63 62 L69 62 Q68 64 67 71 L67 92 L66 98 L65 92 L65 71Z" />}
    </g>
  )
}
