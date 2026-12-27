export interface MuscleRegion {
  muscleId: string
  shapes: readonly string[]
  femaleShapes?: readonly string[]
  femaleTransform?: string
}

// The outlines share a 132 × 320 view. Extend just past x=66 so the two
// reflected fills meet cleanly even when the SVG lands between pixels.
export const maleSilhouette = `
  M66.6 6 C57 6 52.6 11 52.6 19 L53 24 Q50 23 52 30 Q52.6 33 54.5 33
  Q55 36 56.6 38 L56.5 46 Q56 49 51 51.5 C45 54 41 56 35 57
  C22 58 17.5 68 19.3 82 Q15.5 97 16.1 109 Q16 113 12 120 C8 128 7 138 6.8 146
  L5.6 159 Q5.4 164 3 168 Q1.8 172 2.3 178 L3.9 185 Q4.5 187 5.7 186.5
  L7.5 190 Q9.2 192.5 10.1 190.5 L9.6 188.7 Q11 189.3 11.6 187 L11 175
  Q11.6 172 12 176 L13.5 180 Q15 181.5 15.1 178 C14.8 170 11.7 166 12.2 160
  C15 148 26 133 28 121 L28.5 115 C30 110 35 102 37 94 Q40 104 42 110
  C44 118 46 125 43 132 Q37 142 38 150 Q34 157 35 170 C32 181 35 204 41 219
  Q42.5 225 40.9 233 C39 241 35.8 249 37.5 257 C39.5 268 42.8 281 41.7 293
  Q40.5 296 41 299 C41 302 35 305 34 309 Q33.2 311 36 311
  Q38 312 42 311.8 L46 312.6 Q50 313.3 50.3 310 Q51 307 50 300
  Q48 295 50 281 L55 260 C58 249 54 238 55 230 Q55 224 56 220
  C61 204 63.6 182 66.6 165
`

export const femaleSilhouette = `
  M66.6 6 C58 6 53.4 11.5 53.6 19 L54 24 Q51 23 53 30 Q53.6 33 55.5 33
  Q56 36 58.5 39 L58 46 Q57 50 53 52 Q44 56 39 57 C26 59 22.5 68 24.5 83
  C22 92 21.5 100 21.8 109 Q21.6 113 18 120 C14 128 13.4 138 13.2 146
  L12 159 Q11.8 164 9.5 168 Q8 172 8.8 178 L10.4 184 Q11 186 12.1 185.5
  L13.8 189.2 Q15.3 191 16 189.5 L15.8 187.8 Q17 188.2 17.4 186.4 L17 174
  Q17.6 171 18 175 L19.6 179 Q21 180.5 21.1 177 Q21.1 174 19.1 167
  Q18 163 18.1 160 C21 148 31 133 32.5 121 L33 115 C34 110 39 102 40.7 94
  Q47 115 46.6 123 Q46 129 39 137 C34 144 32 155 32.8 165
  C30 183 34 205 40.5 219 Q42 225 40.9 233 C39 241 35.8 249 37.5 257
  C39.5 268 42.8 281 41.7 293 Q40.5 296 41 299 C41 302 35 305 34.5 309
  Q34 311 36 311 Q38 312 42 311.8 L46 312.6 Q50 313.3 50.3 310
  Q51 307 50 300 Q48 295 50 281 L55 260 C58 249 54 238 55 230
  Q55 224 56 220 C62 203 63.8 183 66.6 165
`

export const neck: MuscleRegion = {
  muscleId: 'neck',
  shapes: [
    'M57 38 C58 42 63 43 65 58 Q61 59 55 54 Q58 49 57 38Z',
    'M75 38 C74 42 69 43 67 58 Q71 59 77 54 Q74 49 75 38Z',
  ],
  femaleTransform: 'translate(13.2 0) scale(.8 1)',
}

export const femaleArm = 'translate(7 0) scale(.91 1)'
export const femaleTorso = 'translate(8.6 0) scale(.87 1)'

// Each muscle head has its own shading and fascicles. Related heads stay
// grouped under a single accessible control on each side of the figure.
export const anatomy = {
  front: {
    regions: [
      {
        muscleId: 'shoulders',
        femaleTransform: femaleArm,
        shapes: [
          'M21 86 C22 73 24 61 34 59 Q40 58 40 61 Q35 66 33.5 75 C32 82 26 82 21 86Z',
          'M20 84 Q17 66 28 61 C23 67 22 77 20 84Z',
        ],
      },
      {
        muscleId: 'chest',
        shapes: [
          'M33 79 C38 71 37 61 47 60 Q52 59 61 61 Q66 62 65.4 71 L65.5 84 Q65 92 55 92 C46 92 42 89 38 84Z',
        ],
        femaleShapes: [
          'M38 79 Q40 66 45 61 Q56 59 62 64 Q65 66 65.4 78 C67 95 58 98 49 95 Q42 92 40 83Z',
        ],
      },
      {
        muscleId: 'biceps',
        femaleTransform: femaleArm,
        shapes: [
          'M26 84 Q31 83 35 81 C38 91 31 105 25 114 C22 108 20 100 26 84Z',
          'M25 85 Q19 99 23 114 C15 112 16 95 20 87Z',
        ],
      },
      {
        muscleId: 'forearms',
        femaleTransform: femaleArm,
        shapes: [
          'M17 112 C21 118 17.5 134 10 160 L6 160 C9 141 6 131 17 112Z',
          'M24 115 Q31 114 24 131 Q19 141 11 159 Q18 134 19.5 121Z',
        ],
      },
      {
        muscleId: 'abdominals',
        shapes: [
          'M38 86 Q43 91 54.5 96 C55.5 118 54 137 62 150 C50 141 44 137 45 125 Q44 107 38 86Z',
          'M56.5 94 Q65 91 65.4 95 L65.4 102 Q64 105 56 105 Q54 101 56.5 94Z',
          'M56 106 Q62 104 65.4 105 L65.4 113 Q65 116 56.5 116 Q55 113 56 106Z',
          'M56.5 117 Q64 115 65.4 117 L65.4 125 Q64 128 57.5 128 Q56 122 56.5 117Z',
          'M57.5 129 Q63 127 65.4 128 Q66 141 65.4 154 Q59 148 57.5 129Z',
        ],
        femaleShapes: [
          'M41 92 Q50 98 56 98 C57 117 54 134 62 150 C49 141 46 135 47 123 Q47 113 41 92Z',
          'M57 98 Q62 95 65.4 97 L65.4 105 Q63 108 57.5 108 Q56 103 57 98Z',
          'M57.5 109 Q64 106 65.4 108 L65.4 116 Q63 118 57.5 118 Q56 114 57.5 109Z',
          'M57.5 119 Q63 117 65.4 118 L65.4 127 Q63 129 58 129 Q57 124 57.5 119Z',
          'M58 130 Q63 128 65.4 129 Q66 144 65.4 154 Q59 146 58 130Z',
        ],
      },
      {
        muscleId: 'abductors',
        shapes: [
          'M44 132 Q49 144 46 151 C42 157 39 162 36 171 Q36 148 44 132Z',
        ],
        femaleShapes: [
          'M45 131 Q48 141 44 151 C39 157 37 163 33.5 171 Q31 147 45 131Z',
        ],
      },
      {
        muscleId: 'adductors',
        shapes: ['M49 145 Q58 149 65.5 164 C63 179 63 191 59.5 204 C56 179 55 163 49 145Z'],
        femaleShapes: ['M48 144 Q57 148 65.5 164 C63 179 63 191 59.5 204 Q57.5 170 48 144Z'],
      },
      {
        muscleId: 'quadriceps',
        shapes: [
          'M48 149 C38 168 42 191 48 218 C52 197 58 172 48 149Z',
          'M42 163 C30 176 34.5 208 44 219 Q46 221 46 219 C42 199 38 183 42 160Z',
          'M55 174 C60 199 58 219 51 223 Q48 219 51 204Z',
        ],
        femaleShapes: [
          'M46 149 C35 168 41 193 48 218 C52 195 59 172 46 149Z',
          'M39.5 163 C28 177 34 209 44 219 Q47 222 45 216 Q36 188 39.5 160Z',
          'M55 174 C60 199 58 219 51 223 Q48 219 51 204Z',
        ],
      },
      {
        muscleId: 'calves',
        shapes: [
          'M42 229 Q46 235 45.5 253 Q44 274 46 296 Q41 278 38 255 Q38 246 42 229Z',
          'M53 234 Q58 249 53 265 Q51 252 53 234Z',
        ],
      },
    ],
  },
  back: {
    regions: [
      {
        muscleId: 'shoulders',
        femaleTransform: femaleArm,
        shapes: [
          'M28 61 C35 56 39 64 36 74 Q33 84 21 86 Q21 71 28 61Z',
          'M20 82 Q17 69 26 63 Q21 70 20 82Z',
        ],
      },
      {
        muscleId: 'traps',
        femaleTransform: femaleTorso,
        shapes: [
          'M57.5 36 Q62 33 65 35 Q66 66 65 103 C58 84 42 75 38 67 Q36 61 34 58 C52 55 60 52 57.5 36Z',
        ],
      },
      {
        muscleId: 'middle-back',
        femaleTransform: femaleTorso,
        shapes: [
          'M38 70 C45 79 57 86 62 100 Q43 96 34.5 79Z',
        ],
      },
      {
        muscleId: 'lats',
        femaleTransform: femaleTorso,
        shapes: [
          'M36 83 Q43 96 58 100 C54 108 52 121 45 132 C47 114 38 104 36 83Z',
        ],
      },
      {
        muscleId: 'lower-back',
        femaleTransform: femaleTorso,
        shapes: [
          'M59 100 Q64 101 65 106 Q66 132 65 146 Q59 138 46 133 C54 119 56 106 59 100Z',
        ],
      },
      {
        muscleId: 'triceps',
        femaleTransform: femaleArm,
        shapes: [
          'M26 86 Q30 85 34 80 C39 91 31 104 24 114 Q21 108 26 86Z',
          'M20 87 L25 86 Q21 105 19 112 Q14 103 20 87Z',
        ],
      },
      {
        muscleId: 'forearms',
        femaleTransform: femaleArm,
        shapes: [
          'M16.5 112 Q24 119 9 159 L6 159 Q8 130 16.5 112Z',
          'M22 117 Q26 115 27 115 Q27 125 24 131 L11 159 Q19 133 22 117Z',
        ],
      },
      {
        muscleId: 'glutes',
        shapes: [
          'M44 134 C51 137 65 138 65 151 L65 160 C64 168 45 165 40 157 Q36 149 44 134Z',
        ],
        femaleShapes: [
          'M44 132 Q63 139 65 149 L65 160 C64 169 44 166 37 159 C32 151 37 141 44 132Z',
        ],
      },
      {
        muscleId: 'hamstrings',
        shapes: [
          'M40 158 C36 170 41 199 45 225 C49 206 53 183 48 164Z',
          'M49.5 165 Q59 168 64 166 C63 181 56 207 53 225 Q49 204 51 192 Q52 176 49.5 165Z',
          'M39 157 Q30 184 43 216 Q37 184 39 157Z',
        ],
        femaleShapes: [
          'M37 161 C31 170 41 199 45 225 C49 206 53 183 47 165Z',
          'M49 165 Q59 168 64 166 C63 181 56 207 53 225 Q49 204 51 192 Q52 176 49 165Z',
          'M35 162 Q28 184 41.5 214 Q34.5 186 35 162Z',
        ],
      },
      {
        muscleId: 'calves',
        shapes: [
          'M53 228 C58 252 49 266 47 281 Q45.5 249 47.5 241Z',
          'M42.5 229 Q47.5 236 45 279 C41 259 35 252 42.5 229Z',
        ],
      },
    ],
  },
} as const satisfies Record<string, { regions: readonly MuscleRegion[] }>

type Curve = [number, number, number, number, number, number, number, number]

// Interpolate the two bounding Bézier curves of each muscle bundle once.
// All lines for one region share a path, avoiding individual DOM nodes.
function fibers(count: number, start: Curve, end: Curve) {
  let lines = ''
  for (let line = 0; line < count; line++) {
    const points = start.map((n, i) => Math.round((n + (end[i]! - n) * line / (count - 1)) * 10) / 10)
    lines += `M${points[0]} ${points[1]}C${points.slice(2).join(' ')}`
  }
  return lines
}

const forearm = fibers(8, [16, 111, 7, 134, 9, 137, 7, 159], [27, 116, 25, 129, 17, 146, 11, 160])
const deltoid = fibers(10, [29, 58, 21, 63, 19, 74, 20, 86], [41, 58, 34, 67, 37, 76, 24, 85])

export const fascicles: Record<'front' | 'back', Record<string, string>> = {
  front: {
    neck: fibers(4, [57, 39, 59, 44, 58, 50, 57, 55], [59, 42, 62, 46, 63, 51, 64, 58])
      + fibers(4, [75, 39, 73, 44, 74, 50, 75, 55], [73, 42, 70, 46, 69, 51, 68, 58]),
    shoulders: deltoid,
    chest: fibers(14, [34, 78, 45, 58, 53, 60, 65, 64], [34, 81, 45, 91, 55, 96, 66, 89]),
    biceps: fibers(9, [22, 85, 17, 95, 17, 110, 20, 113], [35, 80, 36, 90, 32, 102, 26, 114]),
    forearms: forearm,
    abdominals: fibers(8, [38, 89, 45, 100, 49, 100, 55, 105], [43, 124, 48, 139, 55, 143, 63, 149])
      + fibers(6, [57, 93, 56, 109, 58, 137, 64, 154], [65, 92, 64, 113, 64, 137, 65, 154]),
    abductors: fibers(6, [43, 132, 40, 145, 35, 156, 34, 174], [47, 136, 49, 147, 41, 160, 36, 174]),
    adductors: fibers(6, [49, 144, 55, 159, 58, 184, 59, 204], [65, 159, 64, 173, 62, 189, 59, 204]),
    quadriceps: fibers(7, [47, 146, 30, 164, 33, 208, 44, 219], [48, 150, 36, 163, 43, 206, 47, 220])
      + fibers(7, [46, 150, 41, 169, 44, 194, 48, 221], [50, 151, 56, 174, 53, 193, 48, 221])
      + fibers(5, [54, 175, 55, 187, 51, 205, 51, 222], [55, 176, 59, 196, 58, 211, 51, 222]),
    calves: fibers(6, [42, 229, 35, 252, 43, 265, 45, 294], [43, 229, 47, 252, 43, 266, 46, 294]),
  },
  back: {
    shoulders: deltoid,
    traps: fibers(10, [65, 37, 57, 59, 42, 52, 35, 59], [65, 102, 60, 77, 45, 74, 37, 65]),
    'middle-back': fibers(9, [38, 69, 49, 80, 54, 81, 64, 99], [34, 78, 39, 91, 48, 97, 63, 101]),
    lats: fibers(10, [36, 84, 39, 92, 48, 99, 59, 101], [35, 84, 40, 103, 44, 116, 45, 133]),
    'lower-back': fibers(10, [59, 101, 54, 114, 54, 120, 46, 134], [65, 101, 64, 112, 63, 132, 65, 145]),
    triceps: fibers(10, [21, 85, 17, 91, 16, 107, 19, 114], [35, 81, 36, 95, 30, 106, 24, 115]),
    forearms: forearm,
    glutes: fibers(12, [42, 132, 40, 149, 36, 157, 38, 159], [65, 142, 63, 154, 57, 159, 45, 165]),
    hamstrings: fibers(10, [37, 155, 29, 175, 38, 206, 44, 224], [48, 162, 54, 172, 49, 199, 45, 223])
      + fibers(9, [49, 164, 52, 182, 48, 205, 53, 225], [65, 164, 62, 187, 57, 202, 53, 225]),
    calves: fibers(6, [42, 229, 33, 250, 42, 261, 45, 279], [43, 229, 49, 243, 44, 260, 45, 279])
      + fibers(7, [53, 228, 45, 244, 47, 250, 47, 281], [53, 228, 61, 250, 51, 264, 47, 281]),
  },
}
