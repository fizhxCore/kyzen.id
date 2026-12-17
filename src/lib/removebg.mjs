import { loadImage } from '@napi-rs/canvas'
export async function removeBg(buf) {
  const img = await loadImage(buf)
  if (img.width * img.height > 4e6) throw new Error('Gambar maksimal 4 megapiksel')
  return buf
}
