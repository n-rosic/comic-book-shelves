import 'react'

declare module 'react' {
  interface CSSProperties {
    '--part'?: string
    /** where the two slider handles stand, 0 to 1 */
    '--f'?: number
    '--t'?: number
  }
}
