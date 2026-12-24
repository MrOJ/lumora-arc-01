import css from './style.css?inline'
import { studio } from './scene'
import { initial, materials, palette, presets, setPreset, dimensions } from './config'
const sheet = document.createElement('style')
sheet.textContent = css
document.head.append(sheet)
const el = (id: string) => document.getElementById(id)!
const state = initial()
const icons = {
  night: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6',
  spin: 'M9 9l4-4-4-4M13 5C6 5 1 8 1 12s5 7 11 7 11-3 11-7c0-2-1-3-3-4M12 11v4',
  power: 'M12 2v10M6 5a9 9 0 1 0 12 0',
  reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  relax: 'M4 18h16M6 15a6 6 0 0 1 12 0M12 4v2M3 8l2 2M21 8l-2 2',
  read: 'M12 6C8 4 5 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-3-1-6-1-10 1Zm0 0v14',
  work: 'M3 4h18v13H3zM12 17v4M8 21h8',
  cool: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
  front: 'M4 5h16v15H4zM8 9h8v7H8z',
  side: 'M3 6l12-3 6 4v12l-6 2-12-3zM15 3v18',
  top: 'M2 10l10-6 10 6-10 6zM2 15l10 6 10-6',
  detail: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6',
}
type SymbolName = keyof typeof icons
const icon = (id: SymbolName) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`
function pressed(btn: Element, active: boolean) {
  btn.setAttribute('aria-pressed', String(active))
}
function choose(group: string, index: number) {
  Array.from(el(group).children).forEach((btn, i) => pressed(btn, i === index))
}
function option(group: string, label: string, html: string, action: () => void) {
  const button = document.createElement('button')
  button.setAttribute('aria-label', label)
  button.innerHTML = html
  button.onclick = action
  el(group).appendChild(button)
  return button
}
let engine: ReturnType<typeof studio>
function manual() {
  state.spinning = false
  pressed(el('spin'), false)
  choose('views', -1)
}
const ranges = ['kelvin', 'brightness', 'lower', 'upper', 'head'] as const
type Param = (typeof ranges)[number]
function slider(key: Param, label: string, min: number, max: number, step: number) {
  const wrap = document.createElement('label')
  wrap.className = 'range'
  wrap.innerHTML = `<div class="row">${label}<output id="${key}Val"></output></div>
  <input type="range" id="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}">`
  const input = wrap.querySelector('input')!
  input.oninput = () => {
    state[key] = input.valueAsNumber
    if (key === 'brightness' || key === 'kelvin') state.on = true
    refresh()
    if (engine.report().view === 'detail') engine.setView('detail')
  }
  el(key === 'brightness' || key === 'kelvin' ? 'lightRanges' : 'pose').append(wrap)
}
function refresh() {
  document.body.classList.toggle('night', state.night)
  el('night').innerHTML = icon(state.night ? 'sun' : 'night')
  el('night').setAttribute('aria-label', state.night ? '切换日景' : '切换夜景')
  el('colorName').textContent = palette[state.paint].name
  choose('paints', state.paint)
  choose('materials', state.finish)
  choose(
    'presets',
    presets.findIndex((p) => p.kelvin === state.kelvin && p.brightness === state.brightness),
  )
  pressed(el('power'), state.on)
  pressed(el('spin'), state.spinning)
  for (const key of ranges) {
    const control = el(key) as HTMLInputElement
    control.value = String(state[key])
    const fraction = (state[key] - Number(control.min)) / (Number(control.max) - Number(control.min))
    control.style.setProperty('--position', fraction * 100 + '%')
    const suffix = key === 'kelvin' ? ' K' : key === 'brightness' ? '%' : '°'
    el(key + 'Val').textContent = state[key] + suffix
    control.setAttribute('aria-valuetext', state[key] + suffix)
  }
  engine.apply()
}
function tab(pose: boolean) {
  el('lighting').hidden = pose
  el('pose').hidden = !pose
  pressed(el('poseTab'), pose)
  pressed(el('lightTab'), !pose)
}
function expand(value: boolean) {
  document.body.classList.toggle('expanded', value)
  el('expand').innerHTML = icon(value ? 'shrink' : 'expand')
  el('expand').setAttribute('aria-label', value ? '退出大图' : '进入大图')
}
function init() {
  engine = studio(el('product') as HTMLCanvasElement, state, manual)
  const views: SymbolName[] = ['front', 'side', 'top', 'detail']
  views.forEach((id, i) => {
    const name = ['正面', '侧面', '俯视', '细节'][i]
    option('views', name, icon(id) + name, () => {
      manual()
      engine.setView(id)
      choose('views', i)
    })
  })
  palette.forEach((entry, i) => {
    const button = option('paints', entry.name, '', () => {
      state.paint = i
      refresh()
    })
    button.style.setProperty('--swatch', entry.color)
    button.title = entry.name
  })
  materials.forEach((entry, i) =>
    option('materials', entry.name, entry.name, () => {
      state.finish = i
      refresh()
    }),
  )
  const symbols: SymbolName[] = ['relax', 'read', 'work', 'cool']
  presets.forEach((p, i) =>
    option('presets', p.name, icon(symbols[i]) + p.name, () => {
      setPreset(state, i)
      refresh()
    }),
  )
  slider('kelvin', '色温', 2700, 6500, 100)
  slider('brightness', '亮度', 0, 100, 1)
  const labels = { lower: '下臂倾角', upper: '上臂倾角', head: '灯头倾角' }
  for (const key of ['lower', 'upper', 'head'] as const) {
    const [min, max] = dimensions.angles[key]
    slider(key, labels[key], min, max, 1)
  }
  el('reset').innerHTML = icon('reset') + '恢复默认设置'
  el('power').innerHTML = icon('power')
  el('spin').innerHTML = icon('spin')
  el('power').onclick = () => {
    state.on = !state.on
    refresh()
  }
  el('spin').onclick = () => {
    state.spinning = !state.spinning
    choose('views', -1)
    refresh()
  }
  el('night').onclick = () => {
    state.night = !state.night
    refresh()
  }
  el('expand').onclick = () => expand(!document.body.classList.contains('expanded'))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') expand(false)
  })
  el('lightTab').onclick = () => tab(false)
  el('poseTab').onclick = () => tab(true)
  function reset() {
    Object.assign(state, initial())
    tab(false)
    expand(false)
    refresh()
    engine.setView('front')
    choose('views', 0)
  }
  el('reset').onclick = reset
  reset()
  Object.assign(window, { arcReport: () => ({ ...state, ...engine.report() }) })
}
try {
  init()
} catch (err) {
  el('fallback').hidden = false
  console.error(err)
}
