/*
Creator Sinjuganteng

Desk  : Gktw
Usage : .poster nama|judul|deskripsi (kirim foto / reply foto)
Note  : Gktw
*/

import fs from 'fs'
import path from 'path'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'
import { removeBg } from './removebg.mjs'

const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts')
const FONTS = [
  {
    family: 'PosterTitle',
    file: 'Anton-Regular.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf'
  },
  {
    family: 'PosterText',
    file: 'FiraSans-ExtraBold.ttf',
    url: 'https://raw.githubusercontent.com/google/fonts/2796410152d4f9524b68ed46e69c1b60f8e0f7c3/ofl/firasans/FiraSans-ExtraBold.ttf'
  }
]

async function downloadFont(url, target) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`Gagal download font (HTTP ${res.status})`)
  const data = Buffer.from(await res.arrayBuffer())
  if (data.length < 10000 || data.readUInt32BE(0) !== 0x00010000) throw new Error('File font dari GitHub tidak valid')
  await fs.promises.writeFile(`${target}.tmp`, data)
  await fs.promises.rename(`${target}.tmp`, target)
}

let fontsReady = null

function ensureFonts() {
  fontsReady ||= (async () => {
    await fs.promises.mkdir(FONT_DIR, { recursive: true })
    for (const { family, file, url } of FONTS) {
      const target = path.join(FONT_DIR, file)
      if (!fs.existsSync(target)) await downloadFont(url, target)
      GlobalFonts.registerFromPath(target, family)
    }
  })().catch((err) => {
    fontsReady = null
    throw err
  })
  return fontsReady
}

const TITLE_FONT = '400 200px PosterTitle, Anton, Impact, "Arial Black", sans-serif'
const TEXT_FAMILY = 'PosterText, "Fira Sans", Montserrat, Arial, sans-serif'

const DEFAULT_NAME = 'Martin Edward'
const DEFAULT_TITLE = 'Fashion'
const DEFAULT_DESC =
  'Gaya bukan soal harga, tapi cara kamu bawanya. Dari thrift sampai runway, semua jadi panggung. Satu tatapan, satu sikap, semua mata ke sini.'
const MAX_NAME = 30
const MAX_TITLE = 16
const MAX_DESC = 220

const REF_W = 736
const REF_H = 1041
const OUT_W = 1080
const K = OUT_W / REF_W
const OUT_H = Math.round(REF_H * K)

const RED = 'rgb(254,0,0)'
const YELLOW = 'rgb(223,219,0)'
const BLACK = 'rgb(17,17,17)'
const LIGHT = 'rgb(232,221,0)'
const DARK_RGB = [17, 17, 17]
const LIGHT_RGB = [232, 221, 0]

const TITLE = { x: 26, w: 684, h: 196, tops: [13, 245, 478], maxStretch: 1.45 }
const PERSON = { top: 142, bottom: 968 }
const BLOCK = { x: 24, w: 272, bottom: 946 }
const SKIN_LIMIT = 0.05
const PLACEMENTS = [
  { shift: 0, zoom: 1 },
  { shift: 0.1, zoom: 1 },
  { shift: 0.18, zoom: 0.9 },
  { shift: 0.25, zoom: 0.8 }
]
const NAME = { bottom: 818, h: 68, w: 260, shadow: 3 }
const DESC = { top: 854, size: 12.6, minSize: 10 }
const BAR_TOP = 968

function clamp(v, a = 0, b = 1) {
  return v < a ? a : v > b ? b : v
}

function smooth(t) {
  const v = clamp(t)
  return v * v * (3 - 2 * v)
}

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h)
  const out = new Float32Array(w * h)
  const d = r * 2 + 1
  for (let y = 0; y < h; y++) {
    const row = y * w
    let acc = 0
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))]
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]
    }
  }
  return out
}

function blur(src, w, h, r, passes) {
  let cur = src
  for (let i = 0; i < passes; i++) cur = boxBlur(cur, w, h, r)
  return cur
}

function findBounds(data, cw, ch) {
  const cols = new Uint32Array(cw)
  const rows = new Uint32Array(ch)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 40) {
        cols[x]++
        rows[y]++
      }
    }
  }
  const tx = Math.max(2, ch * 0.004)
  const ty = Math.max(2, cw * 0.004)
  let minX = 0
  let maxX = cw - 1
  let minY = 0
  let maxY = ch - 1
  while (minX < cw && cols[minX] <= tx) minX++
  while (maxX > minX && cols[maxX] <= tx) maxX--
  while (minY < ch && rows[minY] <= ty) minY++
  while (maxY > minY && rows[maxY] <= ty) maxY--
  if (minX >= maxX || minY >= maxY) throw new Error('Orang di foto tidak terdeteksi')
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

function findHeadX(data, cw, box) {
  const end = box.y + Math.round(Math.min(box.h, box.w) * 0.4)
  let sum = 0
  let n = 0
  for (let y = box.y; y < end; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      if (data[(y * cw + x) * 4 + 3] > 128) {
        sum += x - box.x
        n++
      }
    }
  }
  return n ? sum / n : box.w / 2
}

function placePerson(cut, box, headX, { shift, zoom }) {
  const sh = Math.min(box.h, Math.round(box.w * 1.15))
  const top = PERSON.top * K
  const bottom = PERSON.bottom * K

  let scale = (bottom - top) / sh
  if (box.w * scale > OUT_W * 1.3) scale = (OUT_W * 1.3) / box.w
  scale *= zoom
  const dw = box.w * scale
  const dh = sh * scale
  const dx = clamp(OUT_W / 2 - headX * scale, Math.min(0, OUT_W - dw), Math.max(0, OUT_W - dw)) + shift * OUT_W

  const layer = createCanvas(OUT_W, OUT_H)
  const ctx = layer.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(cut, box.x, box.y, box.w, sh, dx, bottom - dh, dw, dh)

  const fadeX = shift > 0 && box.x <= 1 && dx > 0 ? dx : null
  return { layer, fadeX }
}

function fadeEdge(canvas, x) {
  const ctx = canvas.getContext('2d')
  const fade = ctx.createLinearGradient(x, 0, x + 70 * K, 0)
  fade.addColorStop(0, 'rgba(0,0,0,1)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, x + 70 * K, OUT_H)
  ctx.globalCompositeOperation = 'source-over'
}

function skinRatio(layer) {
  const x = Math.round((BLOCK.x - 6) * K)
  const y = Math.round((NAME.bottom - NAME.h) * K)
  const w = Math.round((BLOCK.w + 6) * K)
  const h = Math.round(BLOCK.bottom * K) - y
  const px = layer.getContext('2d').getImageData(x, y, w, h).data
  let skin = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue
    const r = px[i]
    const g = px[i + 1]
    const b = px[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b
    if (lum > 60 && cb > 85 && cb < 135 && cr > 135 && cr < 180) skin++
  }
  return skin / (w * h)
}

function shadePerson(layer) {
  const W = OUT_W
  const H = OUT_H
  const total = W * H
  const ctx = layer.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data

  const alpha = new Float32Array(total)
  const gray = new Float32Array(total)
  for (let i = 0; i < total; i++) {
    const o = i * 4
    alpha[i] = px[o + 3] / 255
    gray[i] = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]
  }
  const soft = blur(alpha, W, H, 1, 2)
  for (let i = 0; i < total; i++) alpha[i] = clamp((soft[i] - 0.12) / 0.76)

  const hist = new Uint32Array(256)
  let count = 0
  for (let i = 0; i < total; i++) {
    if (alpha[i] > 0.9) {
      hist[Math.round(gray[i])]++
      count++
    }
  }
  let lo = 0
  let hi = 255
  for (let i = 0, sum = 0; i < 256; i++) {
    sum += hist[i]
    if (sum >= count * 0.02) {
      lo = i
      break
    }
  }
  for (let i = 255, sum = 0; i >= 0; i--) {
    sum += hist[i]
    if (sum >= count * 0.02) {
      hi = i
      break
    }
  }
  if (hi - lo < 40) {
    lo = 0
    hi = 255
  }

  const local = blur(gray, W, H, 4, 2)
  const period = W * 0.0062
  const c = Math.SQRT1_2
  const tau = Math.PI * 2

  for (let i = 0; i < total; i++) {
    const o = i * 4
    if (alpha[i] <= 0.003) {
      px[o + 3] = 0
      continue
    }
    const x = i % W
    const y = (i / W) | 0
    const detail = gray[i] + (gray[i] - local[i]) * 0.8
    let l = clamp((detail - lo) / (hi - lo))
    l = l * 0.4 + smooth(l) * 0.6
    const u = ((x + y) * c) / period
    const v = ((y - x) * c) / period
    const t = 0.5 + 0.25 * (Math.cos(tau * u) + Math.cos(tau * v))
    const dot = clamp((l - t) * 4 + 0.5)
    const m = clamp(dot * 0.7 + l * 0.3)
    for (let n = 0; n < 3; n++) px[o + n] = DARK_RGB[n] + (LIGHT_RGB[n] - DARK_RGB[n]) * m
    px[o + 3] = alpha[i] * 255
  }
  ctx.putImageData(img, 0, 0)

  const halo = createCanvas(W, H)
  const hctx = halo.getContext('2d')
  const shadow = hctx.createImageData(W, H)
  const wide = blur(alpha, W, H, 9, 3)
  for (let i = 0; i < total; i++) shadow.data[i * 4 + 3] = clamp(wide[i] * 1.3) * 100
  hctx.putImageData(shadow, 0, 0)
  return halo
}

function glyphBox(ctx, text) {
  const cap = ctx.measureText('H').actualBoundingBoxAscent
  const m = ctx.measureText(text)
  const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  if (!cap || !width) throw new Error('Font tidak terbaca, hapus folder assets/fonts lalu coba lagi')
  return { cap, width, left: m.actualBoundingBoxLeft }
}

function pickTextColors(ctx) {
  const x = Math.round(BLOCK.x * K)
  const y = Math.round((NAME.bottom - NAME.h) * K)
  const w = Math.round(BLOCK.w * K)
  const h = Math.round(BLOCK.bottom * K) - y
  const px = ctx.getImageData(x, y, w, h).data
  let light = 0
  for (let i = 0; i < px.length; i += 4) {
    if (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] > 135) light++
  }
  return light / (w * h) > 0.4 ? { fill: BLACK, edge: LIGHT } : { fill: YELLOW, edge: BLACK }
}

function drawBox(ctx, text, box, x, bottom, width, height, edge) {
  ctx.save()
  ctx.translate(x, bottom)
  ctx.scale(width / box.width, height / box.cap)
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = (5 * box.cap) / height
    ctx.lineJoin = 'round'
    ctx.strokeText(text, box.left, 0)
  }
  ctx.fillText(text, box.left, 0)
  ctx.restore()
}

function drawTitle(ctx, title) {
  ctx.font = TITLE_FONT
  ctx.fillStyle = YELLOW
  let text = title
  let box = glyphBox(ctx, text)
  const stretch = () => TITLE.w / ((box.width * TITLE.h) / box.cap)
  while (stretch() > TITLE.maxStretch) {
    text += ` ${title}`
    box = glyphBox(ctx, text)
  }
  for (const top of TITLE.tops) drawBox(ctx, text, box, TITLE.x, top + TITLE.h, TITLE.w, TITLE.h)
}

function drawName(ctx, fullName) {
  const words = fullName.split(' ')
  const name = words[0].length >= 4 ? words[0] : words.slice(0, 2).join(' ')

  ctx.font = TITLE_FONT
  const box = glyphBox(ctx, name)
  let height = NAME.h
  let width = (box.width * height) / box.cap
  if (width > NAME.w) {
    const squeeze = Math.max(0.65, NAME.w / width)
    height *= Math.min(1, NAME.w / (width * squeeze))
    width = NAME.w
  }

  ctx.fillStyle = BLACK
  for (let i = NAME.shadow; i >= 1; i--) {
    drawBox(ctx, name, box, BLOCK.x + i, NAME.bottom + i, width, height)
  }
  ctx.fillStyle = YELLOW
  drawBox(ctx, name, box, BLOCK.x, NAME.bottom, width, height)
}

function wrapText(ctx, text, maxWidth) {
  const lines = []
  let line = ''
  for (let word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    while (ctx.measureText(word).width > maxWidth) {
      let cut = word.length - 1
      while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > maxWidth) cut--
      lines.push(word.slice(0, cut))
      word = word.slice(cut)
    }
    line = word
  }
  if (line) lines.push(line)
  return lines
}

function drawDesc(ctx, text, colors) {
  ctx.fillStyle = colors.fill
  ctx.strokeStyle = colors.edge
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  let size = DESC.size
  let lines
  let lineHeight
  let cap
  let maxLines
  for (;;) {
    ctx.font = `800 ${size}px ${TEXT_FAMILY}`
    cap = ctx.measureText('H').actualBoundingBoxAscent
    lineHeight = size * 1.32
    maxLines = Math.floor((BLOCK.bottom - DESC.top - cap) / lineHeight) + 1
    lines = wrapText(ctx, text, BLOCK.w)
    if (lines.length <= maxLines || size <= DESC.minSize) break
    size -= 0.4
  }
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    let last = lines[maxLines - 1]
    while (last && ctx.measureText(`${last}...`).width > BLOCK.w) last = last.slice(0, -1)
    lines[maxLines - 1] = `${last}...`
  }
  lines.forEach((line, i) => {
    const y = DESC.top + cap + i * lineHeight
    ctx.strokeText(line, BLOCK.x, y)
    ctx.fillText(line, BLOCK.x, y)
  })
}

function drawBarcode(ctx) {
  const digits = '3546895018784'
  const widths = [1, 1, 1]
  for (const d of digits) widths.push(1 + (d % 3), 1, 1 + (d % 2), 1 + ((d >> 2) % 2))
  widths.push(1, 1, 1, 1)
  const unit = 106 / widths.reduce((a, b) => a + b, 0)

  ctx.fillStyle = BLACK
  let x = 11
  widths.forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(x, 981, w * unit, 37)
    x += w * unit
  })

  ctx.font = '8px Arial, sans-serif'
  ctx.textAlign = 'center'
  for (let i = 0; i < digits.length; i++) ctx.fillText(digits[i], 13 + i * 8.5, 1029)
  ctx.textAlign = 'left'
}

function drawStar(ctx, cx, cy, r) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.4 : r
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius)
  }
  ctx.closePath()
  ctx.fillStyle = BLACK
  ctx.fill()
}

function drawBar(ctx, fullName) {
  ctx.fillStyle = YELLOW
  ctx.fillRect(0, BAR_TOP, REF_W, REF_H - BAR_TOP + 1)
  drawBarcode(ctx)
  drawStar(ctx, 141, 1008, 14)
  drawStar(ctx, 710, 1008, 14)

  const room = 522
  ctx.fillStyle = BLACK
  ctx.font = `800 100px ${TEXT_FAMILY}`
  const size = (16.5 / ctx.measureText('H').actualBoundingBoxAscent) * 100
  ctx.font = `800 ${size}px ${TEXT_FAMILY}`

  const words = fullName.split(' ')
  const list = words.slice()
  while (ctx.measureText([...list, words[list.length % words.length]].join(' ')).width <= room) {
    list.push(words[list.length % words.length])
  }
  const text = list.join(' ')
  const measured = ctx.measureText(text).width
  const sx = Math.min(1.18, room / measured)

  ctx.save()
  ctx.translate(425.5 - (measured * sx) / 2, 1016.5)
  ctx.scale(sx, 1)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

async function makePoster(media, name = DEFAULT_NAME, title = DEFAULT_TITLE, desc = DEFAULT_DESC) {
  await ensureFonts()
  const cut = await loadImage(await removeBg(media))
  const probe = createCanvas(cut.width, cut.height)
  const pctx = probe.getContext('2d')
  pctx.drawImage(cut, 0, 0)
  const data = pctx.getImageData(0, 0, cut.width, cut.height).data
  const box = findBounds(data, cut.width, cut.height)
  const headX = findHeadX(data, cut.width, box)

  let person
  for (const placement of PLACEMENTS) {
    person = placePerson(cut, box, headX, placement)
    if (skinRatio(person.layer) <= SKIN_LIMIT) break
  }
  const { layer, fadeX } = person
  const halo = shadePerson(layer)
  if (fadeX !== null) {
    fadeEdge(layer, fadeX)
    fadeEdge(halo, fadeX)
  }

  const canvas = createCanvas(OUT_W, OUT_H)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = RED
  ctx.fillRect(0, 0, OUT_W, OUT_H)

  ctx.save()
  ctx.scale(K, K)
  drawTitle(ctx, title.toUpperCase())
  ctx.restore()

  ctx.drawImage(halo, 0, 0)
  ctx.drawImage(layer, 0, 0)

  const colors = pickTextColors(ctx)
  ctx.save()
  ctx.scale(K, K)
  drawName(ctx, name.toUpperCase())
  drawDesc(ctx, desc.toUpperCase(), colors)
  drawBar(ctx, name.toUpperCase())
  ctx.restore()

  return canvas.toBuffer('image/jpeg', 95)
}

function cleanText(value = '') {
  return value
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
}

function getInput(m, text, usedPrefix, command) {
  if (typeof text === 'string') return text.trim()
  const raw = String(m.text || m.body || '').trim()
  const head = `${usedPrefix}${command}`.toLowerCase()
  return raw.toLowerCase().startsWith(head) ? raw.slice(head.length).trim() : raw
}

function parseInput(input) {
  const [name, title, ...desc] = input.split('|')
  return {
    name: cleanText(name) || DEFAULT_NAME,
    title: cleanText(title) || DEFAULT_TITLE,
    desc: cleanText(desc.join(' ')) || DEFAULT_DESC
  }
}

export { makePoster }
