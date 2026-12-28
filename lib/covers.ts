/** Public Cloudflare R2 objects. Keep the exact object names, including punctuation. */
const R2_PUBLIC_BASE = "https://pub-be6c7008526a4b3bb47c243c33ba983c.r2.dev";

const coverUrl = (objectName: string) => `${R2_PUBLIC_BASE}/${encodeURIComponent(objectName)}`;

export const COVER_IMAGES = {
  "essence-of-life": coverUrl("Monsoon Rainwater Wonder-optimized.webp"),
  "amazing-energy": coverUrl("Young Explorer with Solar Power-optimized.webp"),
  "bird-migration": coverUrl("Cranes Over a Golden Wetland-optimized.webp"),
  "our-india": coverUrl("Children Exploring India’s Colorful Map-optimized.webp"),
  "library-lantern": coverUrl("Lantern-Lit Library Storytime-optimized.webp"),
  "song-of-rain": coverUrl("Joyful Rainy Day Paper Boat-optimized.webp"),
  kite: coverUrl("Boys Rescuing a Kite in the Garden-optimized.webp"),
  bird: coverUrl("Boy Watering a Sparrow’s Clay Bowl-optimized.webp"),
  pumpkin: coverUrl("Grandmother and Children Harvest Pumpkin-optimized.webp"),
} as const;
