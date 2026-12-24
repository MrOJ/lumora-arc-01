import dimensions from '../../inputs/dimensions.json'
import palette from '../../inputs/color-palette.json'
import materials from '../../inputs/materials.json'
import presets from '../../inputs/lighting.json'
export { dimensions, palette, materials, presets }
export const radians = (degree: number) => (degree * Math.PI) / 180
export type State = ReturnType<typeof initial>
export const initial = () => ({
  finish: 0,
  paint: 0,
  on: true,
  night: false,
  spinning: false,
  kelvin: presets[1].kelvin,
  brightness: presets[1].brightness,
  lower: dimensions.angles.lower[2],
  upper: dimensions.angles.upper[2],
  head: dimensions.angles.head[2],
})
export function pose({ lower, upper, head }: State) {
  const elbowX = -0.75 - dimensions.lower * 0.01 * Math.sin(radians(lower))
  const elbowY = dimensions.pivotHeight * 0.01 + dimensions.lower * 0.01 * Math.cos(radians(lower))
  const x = elbowX + dimensions.upper * 0.01 * Math.sin(radians(upper))
  const y = elbowY + dimensions.upper * 0.01 * Math.cos(radians(upper))
  return { elbowX, elbowY, x, y, spot: x + y * Math.tan(radians(head)) }
}
export function setPreset(state: State, index: number) {
  const { brightness, kelvin } = presets[index]
  Object.assign(state, { brightness, kelvin, on: true })
}
