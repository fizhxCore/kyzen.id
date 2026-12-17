/*
Creator Sinjuganteng

Desk  : Gktw
Usage : .quote4 kata kata
Note  : Gktw
*/

import fs from 'fs'
import path from 'path'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'

const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts')
const FONTS = [
  {
    family: 'NewsHead',
    candidates: [
      {
        file: 'FiraSans-ExtraBold.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/2796410152d4f9524b68ed46e69c1b60f8e0f7c3/ofl/firasans/FiraSans-ExtraBold.ttf'
      },
      {
        file: 'FiraSans-ExtraBold.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/firasans/FiraSans-ExtraBold.ttf'
      }
    ]
  },
  {
    family: 'NewsBody',
    candidates: [
      {
        file: 'PT_Serif-Web-Regular.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/ptserif/PT_Serif-Web-Regular.ttf'
      },
      {
        file: 'Tinos-Regular.ttf',
        url: 'https://raw.githubusercontent.com/google/fonts/main/apache/tinos/Tinos-Regular.ttf'
      }
    ]
  }
]

function validFont(data) {
  if (data.length < 10000) return false
  const tag = data.readUInt32BE(0)
  return tag === 0x00010000 || tag === 0x4f54544f || tag === 0x74727565
}

async function fetchFont(url, target) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = Buffer.from(await res.arrayBuffer())
  if (!validFont(data)) throw new Error('File font tidak valid')
  await fs.promises.writeFile(`${target}.tmp`, data)
  await fs.promises.rename(`${target}.tmp`, target)
}

let fontsReady = null

function ensureFonts() {
  fontsReady ||= (async () => {
    await fs.promises.mkdir(FONT_DIR, { recursive: true })
    let complete = true
    for (const { family, candidates } of FONTS) {
      let loaded = false
      for (const { file, url } of candidates) {
        const target = path.join(FONT_DIR, file)
        try {
          if (!fs.existsSync(target)) await fetchFont(url, target)
          GlobalFonts.registerFromPath(target, family)
          loaded = true
          break
        } catch {
          continue
        }
      }
      if (!loaded) complete = false
    }
    if (!complete) fontsReady = null
  })()
  return fontsReady
}

const headFont = (size) => `800 ${size}px NewsHead, "Fira Sans", "Arial Black", Arial, sans-serif`
const bodyFont = (size) => `400 ${size}px NewsBody, "PT Serif", Georgia, "Times New Roman", serif`

const W = 1080
const H = 1620
const ANGLE = (55 * Math.PI) / 180
const ANCHOR = { x: 560, y: 690 }
const SPAN = 1250
const COL = { w: 600, gap: 36 }
const HALF = COL.w + COL.gap / 2
const HEAD = {
  width: HALF * 2,
  max: 132,
  min: 56,
  lines: 4,
  steps: [
    [2, 88],
    [3, 72],
    [4, 56]
  ],
  lead: 1.18,
  gapTop: 64,
  gapBottom: 72
}
const BODY = { size: 42, lead: 56, indent: 52 }
const MAX_TEXT = 120

const PAPER = [170, 176, 165]
const INK = [36, 40, 36]

const VOWELS = 'aiueo'
const DIGRAPHS = ['ng', 'ny', 'sy', 'kh']
const SMALL_WORDS = new Set(['di', 'ke', 'dari', 'dan', 'yang', 'untuk', 'pada', 'dengan', 'atau', 'oleh', 'dalam'])

const FILLER = [
  'Kepala Dinas Pendidikan setempat mengatakan, pembangunan ruang kelas baru di sejumlah sekolah dasar akan dimulai bulan depan. Menurut dia, anggaran sudah disetujui dan proses lelang tinggal menunggu penetapan pemenang. Warga berharap pembangunan selesai sebelum tahun ajaran berikutnya dimulai supaya anak-anak tidak lagi belajar bergantian.',
  'Harga cabai rawit di pasar tradisional naik dalam sepekan terakhir. Sejumlah pedagang menyebut pasokan dari petani berkurang karena hujan yang turun hampir setiap hari. "Biasanya kami menjual sepuluh kilogram sehari, sekarang paling banyak lima kilogram," kata seorang pedagang yang sudah berjualan lebih dari dua puluh tahun.',
  'Pemerintah desa bersama warga menggelar kerja bakti membersihkan saluran air di sepanjang jalan utama. Kegiatan itu dilakukan untuk mencegah genangan saat musim hujan tiba. Ketua RW setempat menyebut kerja bakti akan dilakukan rutin setiap dua pekan sekali agar lingkungan tetap bersih dan nyaman.',
  'Puluhan anak muda mengikuti pelatihan usaha kecil yang digelar di balai desa. Mereka belajar mencatat keuangan, mengemas produk, dan memasarkan dagangan lewat media sosial. Salah satu peserta mengaku mendapat banyak ilmu baru dan berniat membuka usaha makanan ringan bersama teman-temannya.',
  'Jembatan penghubung dua dusun yang rusak sejak awal tahun akhirnya mulai diperbaiki. Pekerja terlihat memasang tiang penyangga baru dan mengganti papan yang lapuk. Selama perbaikan berlangsung, warga diminta menggunakan jalur alternatif yang jaraknya sekitar tiga kilometer dari jalur biasa.',
  'Pos pelayanan terpadu di kelurahan itu kembali membuka pemeriksaan kesehatan gratis bagi lansia. Petugas memeriksa tekanan darah, kadar gula, dan berat badan, lalu memberikan penyuluhan tentang pola makan sehat. Kegiatan tersebut selalu ramai karena warga merasa terbantu dan tidak perlu pergi jauh ke puskesmas.',
  'Panitia festival budaya menyiapkan berbagai pertunjukan, mulai dari tari tradisional, musik daerah, hingga pameran kerajinan tangan. Acara akan berlangsung selama tiga hari di lapangan kota. Pengunjung juga bisa mencicipi makanan khas yang dijajakan oleh puluhan pelaku usaha kecil dari berbagai kecamatan.',
  'Petani di kawasan lereng mulai memasuki masa panen padi setelah hampir empat bulan menunggu. Hasil panen tahun ini disebut lebih baik dibandingkan tahun lalu karena air irigasi mengalir lancar. Meski begitu, mereka masih mengeluhkan harga gabah yang dinilai belum sebanding dengan biaya perawatan.',
  'Perpustakaan daerah menambah koleksi buku anak dan novel remaja setelah menerima sumbangan dari sejumlah donatur. Kepala perpustakaan berharap jumlah pengunjung meningkat, terutama pada akhir pekan. Ruang baca juga dibuat lebih luas dan dilengkapi sambungan internet gratis untuk pelajar.',
  'Pertandingan sepak bola antarkampung berlangsung meriah dan dihadiri ratusan penonton. Tim tuan rumah unggul lebih dulu lewat tendangan bebas di babak pertama, sebelum tim tamu menyamakan kedudukan pada menit-menit akhir. Wasit memimpin laga dengan tegas sehingga pertandingan berjalan tertib hingga selesai.',
  'Warga di empat desa sempat mengalami pemadaman listrik selama hampir enam jam akibat gangguan pada jaringan. Petugas yang turun ke lapangan menemukan kabel putus tertimpa dahan pohon. Aliran listrik kembali normal menjelang tengah malam, dan pihak penyedia layanan menyampaikan permohonan maaf.',
  'Terminal bus antarkota mulai ramai menjelang libur akhir tahun. Petugas menambah armada cadangan dan membuka loket tambahan agar penumpang tidak terlalu lama mengantre. Calon penumpang diimbau membeli tiket lebih awal dan memastikan barang bawaan tidak tertinggal di dalam bus.',
  'Komunitas pecinta lingkungan menanam seribu bibit pohon di bantaran sungai pada akhir pekan. Para relawan datang dari berbagai kalangan, mulai dari pelajar, karyawan, hingga ibu rumah tangga. Mereka berharap pepohonan itu kelak mampu menahan longsor sekaligus membuat udara di sekitar sungai lebih sejuk.',
  'Seorang guru honorer di sebuah desa terpencil rela menempuh perjalanan dua jam setiap hari demi mengajar. Ia mengaku senang melihat murid-muridnya bersemangat belajar walaupun fasilitas sekolah serba terbatas. Warga setempat menyebut kehadirannya sebagai salah satu alasan anak-anak betah bersekolah.'
]

function clamp(v, a = 0, b = 1) {
  return v < a ? a : v > b ? b : v
}

function smooth(t) {
  const v = clamp(t)
  return v * v * (3 - 2 * v)
}

function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(list, rand) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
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

function noiseField(w, h, cell, rand) {
  const gw = Math.ceil(w / cell) + 2
  const gh = Math.ceil(h / cell) + 2
  const grid = new Float32Array(gw * gh)
  for (let i = 0; i < grid.length; i++) grid[i] = rand()
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const fy = y / cell
    const y0 = Math.floor(fy)
    const ty = smooth(fy - y0)
    for (let x = 0; x < w; x++) {
      const fx = x / cell
      const x0 = Math.floor(fx)
      const tx = smooth(fx - x0)
      const a = grid[y0 * gw + x0]
      const b = grid[y0 * gw + x0 + 1]
      const c = grid[(y0 + 1) * gw + x0]
      const d = grid[(y0 + 1) * gw + x0 + 1]
      const top = a + (b - a) * tx
      const bottom = c + (d - c) * tx
      out[y * w + x] = top + (bottom - top) * ty
    }
  }
  return out
}

function breakPoints(word) {
  const m = word.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/)
  if (!m) return []
  const lead = m[1].length
  const core = m[2].toLowerCase()
  if (core.length < 6) return []
  const points = []
  for (let i = 2; i <= core.length - 3; i++) {
    const a = core[i - 1]
    const b = core[i]
    const c = core[i + 1]
    const aV = VOWELS.includes(a)
    const bV = VOWELS.includes(b)
    const cV = VOWELS.includes(c)
    if (aV && !bV && cV) points.push(lead + i)
    else if (aV && !bV && DIGRAPHS.includes(b + c) && VOWELS.includes(core[i + 2])) points.push(lead + i)
    else if (!aV && !bV && cV && !DIGRAPHS.includes(a + b)) points.push(lead + i)
  }
  return points
}

function layoutParagraph(ctx, text, width, indent) {
  const space = ctx.measureText(' ').width
  const queue = text.split(' ').filter(Boolean)
  const lines = []
  let cur = []
  let used = 0
  let limit = width - indent
  let streak = 0

  const close = (justify) => {
    lines.push({ words: cur, justify, indent: lines.length ? 0 : indent })
    cur = []
    used = 0
    limit = width
  }

  while (queue.length) {
    const word = queue.shift()
    const w = ctx.measureText(word).width
    const need = cur.length ? used + space + w : w
    if (need <= limit) {
      cur.push({ t: word, w })
      used = need
      continue
    }
    if (!cur.length) {
      let cut = word.length - 1
      while (cut > 1 && ctx.measureText(`${word.slice(0, cut)}-`).width > limit) cut--
      const head = `${word.slice(0, cut)}-`
      cur.push({ t: head, w: ctx.measureText(head).width })
      queue.unshift(word.slice(cut))
      close(false)
      continue
    }
    let split = false
    if (streak < 2) {
      const points = breakPoints(word)
      for (let k = points.length - 1; k >= 0; k--) {
        const head = `${word.slice(0, points[k])}-`
        const hw = ctx.measureText(head).width
        if (used + space + hw <= limit) {
          cur.push({ t: head, w: hw })
          queue.unshift(word.slice(points[k]))
          split = true
          break
        }
      }
    }
    streak = split ? streak + 1 : 0
    close(true)
    if (!split) queue.unshift(word)
  }
  if (cur.length) close(false)
  return lines
}

function layoutStream(ctx, rand) {
  const order = [...shuffled(FILLER, rand), ...shuffled(FILLER, rand)]
  const lines = []
  for (const text of order) {
    for (const line of layoutParagraph(ctx, text, COL.w, BODY.indent)) lines.push(line)
  }
  return lines
}

function drawLine(ctx, line, x, y, space) {
  const room = COL.w - line.indent
  const total = line.words.reduce((sum, word) => sum + word.w, 0)
  const gaps = line.words.length - 1
  let gap = space
  if (line.justify && gaps > 0) {
    const fit = (room - total) / gaps
    if (fit >= space * 0.6 && fit <= space * 2.6) gap = fit
  }
  let cx = x + line.indent
  for (const word of line.words) {
    ctx.fillText(word.t, cx, y)
    cx += word.w + gap
  }
}

function wrapHeadline(ctx, text, maxWidth) {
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

function fitHeadline(ctx, text) {
  for (const [maxLines, floor] of HEAD.steps) {
    for (let size = HEAD.max; size >= floor; size -= 2) {
      ctx.font = headFont(size)
      const lines = wrapHeadline(ctx, text, HEAD.width)
      if (lines.length <= maxLines) return { size, lines }
    }
  }
  ctx.font = headFont(HEAD.min)
  return { size: HEAD.min, lines: wrapHeadline(ctx, text, HEAD.width).slice(0, HEAD.lines) }
}

function drawPage(ctx, title, rand) {
  ctx.fillStyle = '#000000'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  const fit = fitHeadline(ctx, title)
  ctx.font = headFont(fit.size)
  const cap = ctx.measureText('H').actualBoundingBoxAscent
  const lead = fit.size * HEAD.lead
  const height = cap + (fit.lines.length - 1) * lead + fit.size * 0.26
  const top = -height / 2
  fit.lines.forEach((line, i) => ctx.fillText(line, -HALF, top + cap + i * lead))

  ctx.font = bodyFont(BODY.size)
  const space = ctx.measureText(' ').width
  const ascent = BODY.size * 0.76
  const descent = BODY.size * 0.26
  const lines = layoutStream(ctx, rand)
  let cursor = Math.floor(rand() * 12)

  const fill = (x, from, to) => {
    for (let y = from + ascent; y + descent <= to; y += BODY.lead) {
      drawLine(ctx, lines[cursor % lines.length], x, y, space)
      cursor++
    }
  }

  const above = top - HEAD.gapTop
  const below = top + height + HEAD.gapBottom
  fill(-HALF - COL.gap - COL.w, -SPAN, SPAN)
  fill(-HALF, -SPAN, above)
  fill(COL.gap / 2, -SPAN, above)
  fill(-HALF, below, SPAN)
  fill(COL.gap / 2, below, SPAN)
  fill(HALF + COL.gap, -SPAN, SPAN)
}

function renderPaper(layer, seed) {
  const total = W * H
  const rand = mulberry32(seed ^ 0x5bd1e995)
  const raw = layer.getContext('2d').getImageData(0, 0, W, H).data
  const alpha = new Float32Array(total)
  for (let i = 0; i < total; i++) alpha[i] = raw[i * 4 + 3] / 255

  const sharp = blur(alpha, W, H, 1, 1)
  const soft = blur(alpha, W, H, 2, 2)
  const cloud = noiseField(W, H, 300, rand)
  const patch = noiseField(W, H, 90, rand)
  const fiber = noiseField(W, H, 26, rand)
  const speck = noiseField(W, H, 6, rand)
  const warp = noiseField(W, H, 170, rand)

  const creases = [
    { x: W * (0.45 + rand() * 0.25), y: H * (0.08 + rand() * 0.1), a: (26 + rand() * 16) * (Math.PI / 180), s: 1 },
    { x: W * (0.15 + rand() * 0.25), y: H * (0.68 + rand() * 0.14), a: -(10 + rand() * 14) * (Math.PI / 180), s: 0.6 }
  ]
  for (const c of creases) {
    c.nx = -Math.sin(c.a)
    c.ny = Math.cos(c.a)
  }

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, H)
  const px = img.data
  const cx = W / 2
  const cy = H * 0.47

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      const o = i * 4

      const tone =
        1 +
        (cloud[i] - 0.5) * 0.14 +
        (patch[i] - 0.5) * 0.1 +
        (fiber[i] - 0.5) * 0.08 +
        (speck[i] - 0.5) * 0.05

      const focus = smooth((Math.hypot(x - ANCHOR.x, (y - ANCHOR.y) * 0.9) - 430) / 560)
      let k = sharp[i] + (soft[i] - sharp[i]) * focus
      k = clamp(k * 1.06, 0, 0.96) * (0.9 + 0.1 * speck[i] + 0.05 * (fiber[i] - 0.5))

      const r = Math.hypot((x - cx) / cx, (y - cy) / (H / 2)) / 1.4142
      let light = (1 - 0.8 * smooth((r - 0.28) / 0.72)) * (1.04 + 0.1 * (x / W - 0.5) - 0.08 * (y / H - 0.5))

      let crease = 0
      for (let j = 0; j < creases.length; j++) {
        const c = creases[j]
        const d = (x - c.x) * c.nx + (y - c.y) * c.ny + (warp[i] - 0.5) * 90
        if (d > 220 || d < -220) continue
        crease +=
          c.s *
          (0.17 * Math.exp(-((d / 2) ** 2)) -
            0.13 * Math.exp(-(((d - 8) / 13) ** 2)) +
            0.05 * Math.exp(-((d / 80) ** 2)))
      }
      light *= 1 + crease

      const grain = (rand() - 0.5) * 14
      for (let n = 0; n < 3; n++) {
        const base = PAPER[n] * tone
        px[o + n] = (base + (INK[n] - base) * k) * light + grain
      }
      px[o + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  return canvas.toBuffer('image/jpeg', 92)
}

function headline(text) {
  if (text !== text.toLowerCase() && text !== text.toUpperCase()) return text
  return text
    .toLowerCase()
    .split(' ')
    .map((word, i) => (i > 0 && SMALL_WORDS.has(word) ? word : word.replace(/[a-z]/, (c) => c.toUpperCase())))
    .join(' ')
}

async function makeQuote(quote) {
  await ensureFonts()
  const seed = hashSeed(quote)
  const rand = mulberry32(seed)
  const layer = createCanvas(W, H)
  const ctx = layer.getContext('2d')
  ctx.translate(ANCHOR.x, ANCHOR.y)
  ctx.rotate(ANGLE)
  drawPage(ctx, headline(quote), rand)
  return renderPaper(layer, seed)
}

function cleanText(value = '') {
  return value
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getInput(m, text, usedPrefix, command) {
  if (typeof text === 'string') return text.trim()
  const raw = String(m.text || m.body || '').trim()
  const head = `${usedPrefix}${command}`.toLowerCase()
  return raw.toLowerCase().startsWith(head) ? raw.slice(head.length).trim() : raw
}

export { makeQuote }
