import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { resources } from '../data/resources';
await mkdir('public/media', { recursive: true });
for (const item of resources.filter((r) => r.type === 'article' && r.url)) {
  try {
    const page = await fetch(item.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; WrappedPreview/1.0)' } });
    const html = await page.text();
    const image = html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i)?.[1];
    if (!image) { console.log(`No Open Graph image: ${item.title}`); continue; }
    const response = await fetch(new URL(image, item.url));
    if (!response.ok) throw new Error(`image status ${response.status}`);
    await sharp(Buffer.from(await response.arrayBuffer())).resize(960, 540, { fit: 'cover' }).webp({ quality: 78 }).toFile(`public/media/${item.id}.webp`);
    console.log(`Saved ${item.id}.webp`);
  } catch (error) { console.log(`Fallback card: ${item.title} (${(error as Error).message})`); }
}
