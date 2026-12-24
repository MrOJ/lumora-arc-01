import * as T from 'three'
import { dimensions as d, palette, materials, radians, type State } from './config'

export function lampModel() {
  const body = new T.Group()
  const painted = new T.MeshStandardMaterial()
  const shade = new T.MeshStandardMaterial({ side: T.DoubleSide })
  const bronze = new T.MeshStandardMaterial({ color: 0xd6ae73, roughness: 0.31, metalness: 0.87 })
  const steel = new T.MeshStandardMaterial({ color: 0x6b665f, roughness: 0.32, metalness: 0.83 })
  const rubber = new T.MeshStandardMaterial({ color: 0x242222, roughness: 0.83 })
  const liner = new T.MeshStandardMaterial({ color: 0xfff3df, roughness: 0.52, side: T.DoubleSide })
  const diffuser = new T.MeshStandardMaterial({ color: 0xe8e1d3, roughness: 0.55 })
  const led = new T.MeshBasicMaterial()
  const stripes = new Uint8Array(256 * 256 * 4)
  for (let y = 0; y < 256; y++) {
    const value = 215 + Math.round(Math.sin(y * 73) * 30)
    for (let x = 0; x < 256; x++) stripes.set([value, value, value, 255], (y * 256 + x) * 4)
  }
  const brush = new T.DataTexture(stripes, 256, 256)
  brush.wrapS = brush.wrapT = T.RepeatWrapping
  brush.repeat.set(1, 2)
  brush.minFilter = T.LinearMipmapLinearFilter
  brush.magFilter = T.LinearFilter
  brush.generateMipmaps = true
  brush.needsUpdate = true

  function mesh(parent: T.Object3D, geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(geo, material)
    part.position.set(x, y, z)
    part.castShadow = true
    part.receiveShadow = true
    parent.add(part)
    return part
  }
  function cylinder(
    parent: T.Object3D,
    r: number,
    h: number,
    m: T.Material,
    x: number,
    y: number,
    z = 0,
    n = 48,
  ) {
    return mesh(parent, new T.CylinderGeometry(r, r, h, n), m, x, y, z)
  }
  function ring(parent: T.Object3D, r: number, wire: number, m: T.Material, y: number) {
    const torus = mesh(parent, new T.TorusGeometry(r, wire, 8, 64), m, 0, y)
    torus.rotation.x = Math.PI / 2
    return torus
  }
  function turned(parent: T.Object3D, points: number[][], m: T.Material) {
    return mesh(
      parent,
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        96,
      ),
      m,
    )
  }
  function pivot(parent: T.Object3D, x: number, y: number) {
    const joint = new T.Group()
    parent.add(joint)
    joint.position.set(x, y, 0)
    const radius = d.hingeDiameter * 0.005
    cylinder(joint, radius, 0.32, painted, 0, 0).rotation.x = Math.PI / 2
    for (const side of [-1, 1]) {
      cylinder(joint, 0.128, 0.016, rubber, 0, 0, 0.161 * side).rotation.x = Math.PI / 2
      cylinder(joint, 0.112, 0.022, bronze, 0, 0, 0.176 * side).rotation.x = Math.PI / 2
      cylinder(joint, 0.057, 0.009, steel, 0, 0, 0.19 * side).rotation.x = Math.PI / 2
      const slot = mesh(joint, new T.BoxGeometry(0.067, 0.012, 0.004), rubber, 0, 0, 0.196 * side)
      slot.rotation.z = 0.6
    }
    return joint
  }
  const foot = new T.Group()
  body.add(foot)
  foot.position.x = -0.36
  const R = d.baseDiameter * 0.005
  const B = d.baseHeight * 0.01
  cylinder(foot, R - 0.045, 0.039, rubber, 0, 0.021, 0, 96)
  turned(
    foot,
    [
      [0, 0.039],
      [R - 0.03, 0.039],
      [R, 0.057],
      [R, 0.13],
      [R - 0.006, 0.152],
      [R - 0.02, 0.174],
      [R - 0.047, 0.192],
      [R - 0.09, B],
      [0, B],
    ],
    painted,
  )
  ring(foot, R - 0.003, 0.006, bronze, 0.07)
  cylinder(foot, 0.184, 0.055, steel, -0.39, 0.222)
  cylinder(foot, 0.129, 0.24, painted, -0.39, 0.348)
  cylinder(foot, 0.133, 0.024, bronze, -0.39, 0.285)
  cylinder(foot, 0.126, 0.022, rubber, 0.45, 0.206, 0.22)
  cylinder(foot, 0.11, 0.027, bronze, 0.45, 0.219, 0.22)
  cylinder(foot, 0.021, 0.008, led, 0.45, 0.236, 0.22, 24)
  if (typeof document !== 'undefined') {
    const label = document.createElement('canvas')
    label.width = 512
    label.height = 96
    const pen = label.getContext('2d')!
    pen.font = 'bold 58px sans-serif'
    pen.textAlign = 'center'
    pen.fillStyle = '#f5e3be'
    pen.fillText('L U M O R A', 256, 68)
    const logo = new T.CanvasTexture(label)
    logo.colorSpace = T.SRGBColorSpace
    const mark = mesh(
      foot,
      new T.PlaneGeometry(0.57, 0.106),
      new T.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false }),
      0,
      B + 0.002,
      0.613,
    )
    mark.rotation.x = -Math.PI / 2
    mark.castShadow = false
  }
  const cable = new T.CatmullRomCurve3(
    [
      [-0.96, 0.11, -0.25],
      [-1.43, 0.027, -0.38],
      [-2.19, 0.025, -0.45],
      [-2.9, 0.025, 0.24],
      [-4.12, 0.025, 0.18],
      [-6.5, 0.025, -1.05],
      [-12, 0.025, -1.23],
    ].map((p) => new T.Vector3(...p)),
  )
  mesh(body, new T.TubeGeometry(cable, 100, 0.024, 10, false), rubber)
  function arm(parent: T.Group, len: number, side: number) {
    cylinder(parent, 0.083, len - 0.13, painted, 0, len / 2, 0, 32)
    for (const h of [0.19, len - 0.19]) {
      cylinder(parent, 0.092, 0.072, steel, 0, h)
      cylinder(parent, 0.094, 0.013, bronze, 0, h + 0.022)
    }
    cylinder(parent, 0.023, len - 0.54, steel, side * 0.189, len / 2, 0, 20)
    for (const h of [0.27, len - 0.27]) {
      const link = cylinder(parent, 0.039, 0.18, painted, side * 0.099, h)
      link.rotation.z = Math.PI / 2
      cylinder(parent, 0.032, 0.081, bronze, side * 0.19, h)
    }
  }
  const lower = pivot(body, -0.75, d.pivotHeight * 0.01)
  arm(lower, d.lower * 0.01, 1)
  const upper = pivot(lower, 0, d.lower * 0.01)
  arm(upper, d.upper * 0.01, -1)
  const head = pivot(upper, 0, d.upper * 0.01)
  cylinder(head, 0.099, 0.195, painted, 0, -0.201)
  cylinder(head, 0.128, 0.049, bronze, 0, -0.262)
  const top = -0.28
  const bottom = top - d.shadeHeight * 0.01
  const rim = d.shadeDiameter * 0.005
  const curve = [
    [rim, bottom],
    [rim, bottom + 0.072],
    [0.79, -0.952],
    [0.769, -0.786],
    [0.719, -0.654],
    [0.643, -0.54],
    [0.54, -0.438],
    [0.409, -0.357],
    [0.27, -0.309],
    [0.174, top],
    [0, top],
  ]
  turned(head, curve, shade)
  ring(head, rim - 0.009, 0.014, painted, bottom)
  ring(head, rim - 0.013, 0.012, diffuser, bottom - 0.012).castShadow = false
  ring(head, rim - 0.002, 0.005, bronze, bottom + 0.062)
  turned(
    head,
    [
      [rim - 0.019, bottom],
      [rim - 0.033, bottom + 0.07],
      [0.703, bottom + 0.145],
      [0.655, bottom + 0.16],
    ],
    liner,
  ).castShadow = false
  cylinder(head, 0.685, 0.027, diffuser, 0, bottom + 0.136, 0, 80).castShadow = false
  const light = new T.SpotLight(0xffdfaa, 0, 18, 0.49, 0.79, 2)
  head.add(light, light.target)
  light.position.set(0, bottom + 0.08, 0)
  light.target.position.set(0, bottom - 1, 0)
  const spot = new T.Vector3()
  function update(state: State) {
    lower.rotation.z = radians(state.lower)
    upper.rotation.z = -radians(state.upper + state.lower)
    head.rotation.z = radians(state.head + state.upper)
    const finish = materials[state.finish]
    for (const mat of [painted, shade]) {
      mat.color.set(palette[state.paint].color)
      mat.roughness = finish.roughness
      mat.metalness = finish.metalness
    }
    const brushed = state.finish === 1 ? brush : null
    if (shade.roughnessMap !== brushed) {
      shade.roughnessMap = brushed
      shade.bumpMap = brushed
      shade.bumpScale = 0.00095
      shade.needsUpdate = true
    }
    const fraction = (state.kelvin - 2700) / 3800
    const hue = new T.Color('#ffaf54').lerp(new T.Color('#e3f0ff'), fraction)
    const power = state.on ? state.brightness / 100 : 0
    light.color.copy(hue)
    light.intensity = power * 123
    diffuser.emissive.copy(hue)
    diffuser.emissiveIntensity = power * 3.6
    liner.emissive.copy(hue)
    liner.emissiveIntensity = power * 1.25
    led.color.set(power ? 0xffe4a0 : 0x514739)
    body.updateMatrixWorld()
    const origin = light.getWorldPosition(new T.Vector3())
    const direction = light.target.getWorldPosition(new T.Vector3()).sub(origin).normalize()
    spot.copy(origin).addScaledVector(direction, -origin.y / direction.y)
  }
  return { body, head, light, spot, update }
}
