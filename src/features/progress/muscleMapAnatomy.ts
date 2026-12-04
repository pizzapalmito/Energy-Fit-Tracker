export interface MuscleRegion {
  muscleId: string
  shape: string
  contours: string
}

// Both poses share a 132 × 320 coordinate space. Each half is drawn from
// the left edge to the midline at x=66, then reflected as the pose requires.
export const maleSilhouette = `
  M66 6 C55 6 49 13 49 24 L50 31 Q49 29 48 31 Q48 37 53 39
  Q55 45 58 47 L57 53 C53 58 42 58 33 63 C23 64 19 71 17 83
  L14 105 Q12 114 13 122 Q9 132 9 144 L8 159 Q5 165 5 175
  L6 184 Q7 187 9 184 L10 173 L11 186 Q12 189 14 186 L15 173
  Q18 174 19 168 L19 159 Q24 147 27 132 Q28 126 26 120 Q30 112 33 96
  Q35 109 37 121 C40 132 37 143 34 155 C30 170 32 189 36 204
  Q38 215 40 222 C38 232 36 246 40 259 L45 289 Q44 299 39 305
  Q35 310 40 312 L55 312 Q59 311 59 307 L56 290 L58 261
  C61 244 58 233 58 222 Q60 212 61 204 L66 177
`

export const femaleSilhouette = `
  M66 6 C56 6 50 14 50 24 L51 31 Q50 29 49 31 Q49 36 54 39
  Q56 45 59 47 L58 53 C54 59 48 61 40 65 C30 65 25 72 23 83
  L21 105 Q19 115 20 122 Q16 132 15 145 L15 159 Q12 165 12 174
  L13 182 Q14 185 16 182 L17 172 L18 184 Q20 186 21 183 L22 171
  Q24 172 25 168 L25 158 Q30 147 32 133 Q33 126 32 120 Q36 112 38 98
  Q39 111 41 122 C44 135 37 143 33 153 C28 165 29 185 33 200
  Q36 215 39 222 C37 235 36 246 40 259 L45 289 Q44 300 39 306
  Q36 310 41 312 L55 312 Q59 311 59 307 L56 290 L58 261
  C61 244 58 233 58 222 Q60 209 62 199 L66 177
`

export const neck: MuscleRegion = {
  muscleId: 'neck',
  shape: 'M57 50 Q61 55 66 57 Q71 55 75 50 Q76 57 84 60 Q74 59 66 65 Q58 59 48 60 Q56 57 57 50Z',
  contours: 'M58 54 Q62 59 66 61 Q70 59 74 54',
}

export const anatomy = {
  front: {
    // Jawline, clavicle, pelvis, knee, shin and hand landmarks.
    landmarks: 'M52 35 Q58 48 66 48 M57 64 Q50 60 43 63 M52 147 Q60 153 66 164 M44 217 Q48 212 53 218 Q55 225 50 228 Q45 230 43 224 M49 232 Q46 251 50 272 L52 296 M43 306 Q49 302 54 306',
    hand: 'M9 164 Q13 168 12 173',
    regions: [
      {
        muscleId: 'shoulders',
        shape: 'M36 66 Q24 65 20 78 Q18 86 19 89 Q24 85 30 90 C33 82 40 77 43 69 Q40 66 36 66Z',
        contours: 'M24 81 Q29 71 37 70 M27 84 Q32 75 38 73',
      },
      {
        muscleId: 'chest',
        shape: 'M62 67 Q55 62 44 67 Q42 76 33 87 C41 94 51 97 63 91 Q65 77 62 67Z',
        contours: 'M61 71 Q52 69 45 75 M61 78 Q50 76 39 86 M60 86 Q51 89 42 87',
      },
      {
        muscleId: 'biceps',
        shape: 'M28 90 Q22 86 18 95 Q14 106 16 120 Q18 125 23 119 Q31 103 28 90Z',
        contours: 'M22 93 Q18 106 19 117 M25 95 Q23 109 21 114',
      },
      {
        muscleId: 'forearms',
        shape: 'M16 123 Q11 129 11 140 L10 157 Q13 161 17 157 Q25 138 24 127 Q22 120 16 123Z',
        contours: 'M16 128 Q13 142 13 154 M21 127 Q20 137 16 148',
      },
      {
        muscleId: 'abdominals',
        shape: 'M63 96 Q56 99 51 96 Q48 102 49 110 Q42 106 36 99 Q36 110 40 122 Q43 133 39 144 Q47 141 51 137 C52 145 57 153 64 157 Q66 140 64 126 Q66 119 64 112 Q66 105 63 96Z',
        contours: 'M51 98 Q48 107 51 115 Q49 123 52 130 L52 138 M52 108 Q58 106 64 108 M52 119 Q58 117 64 119 M53 130 Q58 128 64 130 M39 109 Q42 116 47 118 M41 119 Q43 126 48 127 M42 136 Q46 134 49 130',
      },
      {
        muscleId: 'abductors',
        shape: 'M39 148 Q43 145 48 147 C45 155 44 164 38 174 Q34 174 34 168 Q35 155 39 148Z',
        contours: 'M45 150 Q42 158 39 167',
      },
      {
        muscleId: 'adductors',
        shape: 'M53 151 Q59 155 64 165 C63 177 61 187 58 197 Q57 183 51 172 Q48 163 53 151Z',
        contours: 'M55 156 Q55 171 61 182',
      },
      {
        muscleId: 'quadriceps',
        shape: 'M48 158 C47 167 49 175 53 184 Q60 197 55 213 Q52 221 49 212 Q43 217 41 212 C34 199 32 182 36 176 Q43 175 48 158Z',
        contours: 'M47 170 C42 183 43 196 48 208 M38 181 Q37 193 43 206 M50 185 Q54 194 52 205',
      },
      {
        muscleId: 'calves',
        shape: 'M42 229 Q48 230 47 239 C43 255 49 271 47 281 Q41 272 39 257 Q36 241 42 229Z',
        contours: 'M42 235 Q39 248 43 260',
      },
    ],
  },
  back: {
    // Occiput, spinal groove, elbow, popliteal space and Achilles tendons.
    landmarks: 'M53 39 Q60 46 66 46 M43 224 Q49 218 55 225 M49 264 Q53 276 51 298 Q47 297 43 305',
    hand: 'M9 166 Q15 169 13 178',
    regions: [
      {
        muscleId: 'shoulders',
        shape: 'M35 66 Q24 66 20 79 Q18 84 19 88 Q24 86 29 92 C35 91 40 86 42 80 Q35 75 35 66Z',
        contours: 'M24 85 Q29 78 36 76 M29 88 Q34 84 39 80',
      },
      {
        muscleId: 'traps',
        shape: 'M61 49 Q62 55 65 57 L65 112 Q61 92 55 83 Q43 77 37 66 C51 63 58 58 61 49Z',
        contours: 'M61 58 Q56 66 44 68 M63 65 Q57 73 49 74 M62 75 Q59 78 55 78 M64 84 L62 90',
      },
      {
        muscleId: 'middle-back',
        shape: 'M41 82 Q46 83 53 85 Q59 92 61 102 Q55 102 52 107 C45 102 41 93 38 88Z',
        contours: 'M43 86 Q49 95 57 97 M46 96 Q50 101 53 102',
      },
      {
        muscleId: 'lats',
        shape: 'M36 91 Q40 102 51 110 Q56 105 61 105 Q62 114 64 119 Q56 120 51 131 L44 136 Q42 119 36 110 Q34 102 36 91Z',
        contours: 'M39 102 Q43 117 48 126 M44 108 Q47 114 53 120 M51 113 Q55 111 59 111',
      },
      {
        muscleId: 'lower-back',
        shape: 'M64 122 L65 146 Q59 146 55 151 Q51 146 44 145 Q54 138 57 127 Q60 123 64 122Z',
        contours: 'M61 129 Q59 139 53 146 M63 135 Q63 142 60 145',
      },
      {
        muscleId: 'triceps',
        shape: 'M25 90 Q19 88 17 94 Q15 106 15 117 Q17 121 21 118 Q28 112 31 97 Q29 93 25 90Z',
        contours: 'M23 94 Q18 101 18 112 M25 95 Q27 102 22 111',
      },
      {
        muscleId: 'forearms',
        shape: 'M15 124 Q11 130 11 140 L10 156 Q12 160 16 156 C19 146 24 137 24 128 Q25 122 21 122 Q17 126 15 124Z',
        contours: 'M16 128 Q13 142 13 152 M21 128 Q19 140 16 147',
      },
      {
        muscleId: 'glutes',
        shape: 'M42 148 Q49 148 55 153 Q61 148 64 149 L64 165 C61 177 48 181 39 175 Q32 170 36 159 Q38 152 42 148Z',
        contours: 'M43 153 Q42 160 37 164 M61 156 Q51 157 42 167 M61 162 Q52 169 43 172',
      },
      {
        muscleId: 'hamstrings',
        shape: 'M37 177 Q46 182 54 178 Q60 176 63 173 Q61 190 58 203 Q57 212 53 219 Q49 213 44 217 C38 207 33 190 37 177Z',
        contours: 'M48 182 Q45 193 49 204 L53 214 M39 183 Q39 201 45 212 M57 183 Q56 197 52 204',
      },
      {
        muscleId: 'calves',
        shape: 'M42 227 Q46 227 49 233 Q53 227 57 229 C61 244 57 260 53 267 Q51 271 50 275 Q47 267 44 262 C38 251 37 239 42 227Z',
        contours: 'M49 235 Q47 249 50 264 M44 232 Q41 240 44 251 M54 234 Q56 246 52 256',
      },
    ],
  },
} as const satisfies Record<string, { landmarks: string; hand: string; regions: readonly MuscleRegion[] }>

const femaleArms = { transform: 'translate(7 0) scale(.95 1)' }
const femaleUpperBack = { transform: 'translate(8 0) scale(.88 1)' }

// Coordinate adjustments keep the shoulder and arm closer to the spine and
// preserve the fuller hip, rounded front chest and distinct back contours.
export const femaleRegions: Partial<Record<string, Partial<MuscleRegion> & { transform?: string }>> = {
  biceps: femaleArms,
  triceps: femaleArms,
  forearms: femaleArms,
  'middle-back': femaleUpperBack,
  traps: femaleUpperBack,
  lats: femaleUpperBack,
  shoulders: {
    transform: 'translate(9 1) scale(.87 .95)',
  },
  chest: {
    shape: 'M62 68 Q55 65 49 68 Q46 75 41 81 C35 91 43 100 52 101 Q61 101 64 94 Q66 79 62 68Z',
    contours: 'M61 72 Q53 71 48 78 M61 80 Q52 78 44 87 M60 94 Q52 98 44 93',
  },
  abdominals: {
    shape: 'M63 99 Q57 104 51 101 Q50 105 51 112 Q44 109 39 101 Q39 113 42 123 Q46 136 39 145 Q47 142 52 138 C53 147 58 154 64 158 Q66 143 64 130 Q66 121 64 114 Q66 106 63 99Z',
    contours: 'M52 103 Q50 109 52 116 Q50 123 53 131 L53 140 M53 111 Q59 109 64 111 M53 121 Q59 119 64 121 M54 132 Q59 130 64 132 M42 113 Q45 119 49 120 M44 124 Q47 130 50 130 M43 137 Q47 135 50 132',
  },
  abductors: {
    shape: 'M38 148 Q43 144 48 147 C43 157 43 166 35 175 Q31 174 32 167 Q33 155 38 148Z',
    contours: 'M44 150 Q39 159 36 168',
  },
  quadriceps: {
    shape: 'M48 158 C46 168 48 175 53 184 Q60 197 55 213 Q52 221 49 212 Q43 217 40 212 C33 201 29 184 33 177 Q42 175 48 158Z',
    contours: 'M46 172 C41 184 42 197 48 208 M35 182 Q35 194 42 207 M50 185 Q54 194 52 205',
  },
  glutes: {
    shape: 'M40 148 Q47 147 55 153 Q61 148 64 149 L64 164 C61 179 47 183 37 178 Q29 174 33 161 Q36 152 40 148Z',
    contours: 'M41 153 Q39 162 34 167 M61 156 Q50 158 40 169 M61 162 Q50 172 40 175',
  },
  hamstrings: {
    shape: 'M34 180 Q43 184 54 178 Q60 176 63 173 Q61 190 58 203 Q57 212 53 219 Q49 213 43 217 C37 208 31 191 34 180Z',
    contours: 'M47 183 Q44 193 49 204 L53 214 M36 185 Q37 201 44 212 M57 183 Q56 197 52 204',
  },
}
