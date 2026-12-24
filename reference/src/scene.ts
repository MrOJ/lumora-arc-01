import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { lampModel } from './model'
import { type State } from './config'

export function studio(canvas: HTMLCanvasElement, state: State, manual: () => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.01
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.08, 160)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minPolarAngle = 0.025
  controls.maxPolarAngle = Math.PI * 0.494
  controls.minDistance = 2.25
  controls.maxDistance = 19
  controls.autoRotateSpeed = 1.15
  controls.rotateSpeed = 0.68
  const lamp = lampModel()
  scene.add(lamp.body)
  // A custom set of studio softboxes forms a local reflection map.
  const boxes = new T.Scene()
  boxes.background = new T.Color(0.34, 0.31, 0.28)
  for (const [x, y, z, w, h, intensity] of [
    [-5, 4, 3, 3, 8, 3],
    [4, 3, 1, 2, 7, 2],
    [1, 4, -4, 6, 4, 4],
    [-3, 1, -5, 2, 5, 0.04],
    [0, 6, 0, 5, 3, 2],
  ]) {
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(intensity, intensity, intensity) }),
    )
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    boxes.add(panel)
  }
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(boxes, 0.03, 0.1, 30, { size: 128 }).texture
  pmrem.dispose()
  for (const obj of boxes.children as T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[]) {
    obj.geometry.dispose()
    obj.material.dispose()
  }
  const key = new T.DirectionalLight(0xfff1e2, 1.9)
  key.position.set(-4, 8, 4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 24 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.008
  key.shadow.bias = -0.00038
  const rim = new T.DirectionalLight(0xfff3dc, 1.35)
  rim.position.set(4, 4, -3)
  const fill = new T.HemisphereLight(0xfff9f2, 0xc9ac98, 0.76)
  scene.add(key, rim, fill)
  const deskMat = new T.MeshStandardMaterial({ roughness: 0.91 })
  const desk = new T.Mesh(new T.PlaneGeometry(120, 120), deskMat)
  desk.rotation.x = -Math.PI / 2
  desk.receiveShadow = true
  scene.add(desk)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 256
  const pen = shadowCanvas.getContext('2d')!
  const gradient = pen.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [v, c] of [
    [0, 0.8],
    [0.52, 0.66],
    [0.61, 0.32],
    [0.76, 0.09],
    [1, 0],
  ])
    gradient.addColorStop(v, 'rgba(38,20,10,' + c + ')')
  pen.fillStyle = gradient
  pen.fillRect(0, 0, 256, 256)
  const contact = new T.Mesh(
    new T.PlaneGeometry(2.9, 2.9),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  contact.rotation.x = -Math.PI / 2
  contact.position.set(-0.36, 0.003, 0)
  scene.add(contact)
  function apply() {
    lamp.update(state)
    const night = state.night
    key.intensity = night ? 0.23 : 1.25
    rim.intensity = night ? 0.88 : 1.1
    fill.intensity = night ? 0.18 : 0.63
    scene.environmentIntensity = night ? 0.28 : 0.77
    deskMat.color.set(night ? 0x645f60 : 0xbcb4a9)
    scene.background = new T.Color(night ? 0x1b1c24 : 0xece9e4)
    scene.fog = new T.Fog(scene.background, 10.9, 20)
    renderer.shadowMap.needsUpdate = true
    controls.autoRotate = state.spinning
    dirty = true
  }
  let dirty = true
  let view = 'front'
  let width = 1,
    height = 1
  function setView(id: string) {
    view = id
    controls.autoRotate = state.spinning
    const distance = Math.max(width < 600 ? 11.55 : 10.6, 7.5 / camera.aspect)
    const center = new T.Vector3(-0.36, 1.81, 0)
    const vector = new T.Vector3(3.6, 2.55, 10)
    if (id === 'side') vector.set(10, 1.8, 1.2)
    if (id === 'top') {
      vector.set(0, 10, 0.32)
      center.y = 1
    }
    if (id === 'detail') {
      lamp.head.getWorldPosition(center)
      center.y -= 0.57
      vector.set(3, -2, 7)
    }
    controls.target.copy(center)
    controls.maxPolarAngle = id === 'detail' ? 1.93 : Math.PI * 0.494
    controls.maxDistance = id === 'detail' ? 6.6 : 19
    const dist =
      id === 'detail'
        ? Math.max(4.4, 4.2 / camera.aspect)
        : id === 'top'
          ? Math.max(7.2, 5.4 / camera.aspect)
          : distance
    camera.position.copy(center).addScaledVector(vector.normalize(), dist)
    controls.update()
    dirty = true
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.75, Math.sqrt(1600000 / (width * height))),
    )
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (view && !state.spinning) setView(view)
    dirty = true
  }
  new ResizeObserver(resize).observe(canvas)
  controls.addEventListener('change', () => (dirty = true))
  controls.addEventListener('start', () => {
    view = ''
    controls.autoRotate = false
    manual()
  })
  let previous = performance.now()
  const frames: number[] = []
  function render(now: number) {
    if (controls.autoRotate) controls.update(Math.min(0.05, (now - previous) / 1000))
    previous = now
    if (dirty) {
      renderer.render(scene, camera)
      frames.push(now)
      if (frames.length > 240) frames.shift()
      dirty = false
    }
    requestAnimationFrame(render)
  }
  apply()
  resize()
  requestAnimationFrame(render)
  return {
    apply,
    setView,
    report: () => ({
      view,
      eye: camera.position.toArray(),
      target: controls.target.toArray(),
      spot: lamp.spot.toArray(),
      intensity: lamp.light.intensity,
      triangles: renderer.info.render.triangles,
      frames: [...frames],
      webgl: renderer.getContext().getParameter(renderer.getContext().VERSION),
    }),
  }
}
