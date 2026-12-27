import { arms } from './arms'
import { foundations } from './foundations'
import { lower } from './lower'
import { upper } from './upper'
import type { Library } from './motion'

export const library: Library = { ...foundations, ...lower, ...upper, ...arms }
