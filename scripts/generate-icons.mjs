import sharp from 'sharp'
import { resolve } from 'node:path'

const source = resolve('assets/branding/velocity-e.png')

for (const size of [32, 180, 192, 512]) {
  await sharp(source).resize(size, size).png().toFile(resolve(`public/icons/velocity-${size}.png`))
}

// Keep the lightning tips inside the 80% safe circle of a maskable icon.
await sharp(source)
  .resize(480, 480)
  .extend({ top: 16, bottom: 16, left: 16, right: 16, extendWith: 'copy' })
  .png()
  .toFile(resolve('public/icons/velocity-maskable-512.png'))
