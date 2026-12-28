/** A photo this dark or blurred is worth a second look. Tune with real page photos. */
const DARK = 70;
const BLURRED = 12;

/** Judges grey pixel values: average brightness, and how sharply neighbours differ. */
export function looksUnclear(grey: Uint8ClampedArray | number[], width: number): boolean {
  let sum = 0;
  for (const g of grey) sum += g;
  if (sum / grey.length < DARK) return true;
  let edges = 0, squares = 0, n = 0;
  for (let i = width; i < grey.length - width; i++) {
    const x = i % width;
    if (x === 0 || x === width - 1) continue;
    const edge = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width];
    edges += edge; squares += edge * edge; n++;
  }
  return n > 0 && squares / n - (edges / n) ** 2 < BLURRED;
}

/** Only a gentle warning: the parent may still use the photo. */
export async function photoLooksUnclear(photo: File): Promise<boolean> {
  const bitmap = await createImageBitmap(photo).catch(() => null);
  if (!bitmap) return false;
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const grey = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  return looksUnclear(grey, canvas.width);
}
