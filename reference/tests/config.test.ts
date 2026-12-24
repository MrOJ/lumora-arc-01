import { it, expect } from 'vitest'
import { initial, pose, presets, setPreset, materials, dimensions, palette } from '../src/config'
import { lampModel } from '../src/model'
import { Vector3 } from 'three'

it('presets set both controls and restore power', () => {
  const s = initial()
  for (const [i, p] of presets.entries()) {
    s.on = false
    setPreset(s, i)
    expect(s).toMatchObject({ on: true, kelvin: p.kelvin, brightness: p.brightness })
  }
})
it('reset does not inherit previous changes', () => {
  const state = initial()
  Object.assign(state, { upper: 60, lower: 14, night: true, spinning: true, paint: 3, finish: 2 })
  Object.assign(state, initial())
  expect(state).toEqual(initial())
  expect(state).toMatchObject({ on: true, kelvin: 4000, brightness: 70, head: 18, upper: 68, lower: 27 })
})
it('all four swatches and three surface response pairs are distinct', () => {
  expect(new Set(palette.map((c) => c.color)).size).toEqual(4)
  expect(new Set(materials.map((m) => m.metalness + '/' + m.roughness)).size).toEqual(3)
})
it('actual head transform and spotlight hit match the independent planar solution', () => {
  const lamp = lampModel()
  const s = initial()
  for (const lower of dimensions.angles.lower)
    for (const upper of dimensions.angles.upper)
      for (const head of dimensions.angles.head) {
        Object.assign(s, { lower, upper, head })
        lamp.update(s)
        const target = pose(s)
        const actual = lamp.head.getWorldPosition(new Vector3())
        expect(actual.distanceTo(new Vector3(target.x, target.y, 0))).toBeLessThan(1e-6)
        expect(lamp.spot.x).toBeCloseTo(target.spot, 6)
        expect(lamp.spot.y).toBeCloseTo(0, 6)
        expect(lamp.spot.z).toBeCloseTo(0, 6)
        expect(actual.y).toBeGreaterThan(2.5)
      }
})
it('zero brightness and power off both extinguish projection without losing configuration', () => {
  const lamp = lampModel()
  const s = initial()
  lamp.update(s)
  const value = lamp.light.intensity
  expect(value).toBeGreaterThan(0)
  lamp.update({ ...s, on: false })
  expect(lamp.light.intensity).toBe(0)
  lamp.update({ ...s, brightness: 0 })
  expect(lamp.light.intensity).toBe(0)
  lamp.update(s)
  expect(lamp.light.intensity).toBeCloseTo(value)
})
