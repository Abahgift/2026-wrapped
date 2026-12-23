# 2026 wrapped

A single-route Next.js resource journal. The data is local in `data/resources.ts`; counts are derived from that file.

## Run and build

```sh
npm install
npm run dev
npm run build
npm start
```

## Edit resources

Add or update a `Resource` in `data/resources.ts`. Use `type: 'article'` or `type: 'video'`; video entries should have a YouTube `youtubeId`. Leave missing links or notes as empty strings. The UI labels empty links and notes as “to come.” Keep personal notes in the author's own words. Counts update automatically.

Article previews use a typographic card by default. Run `npm run thumbs` when you want to fetch public Open Graph preview images for linked articles. The script saves resized WebP previews under `public/media/`; blocked pages and missing images remain on the typographic fallback. For later use of those images, set an item's `thumb` path and wire it into the preview component.

## Intro video

The intro bubble currently plays a placeholder video from `public/media/intro.mp4`. Replace that file with the final H.264 video when ready (and optionally add a WebM fallback, poster image, or `.vtt` captions in `public/media/` and wire them into the `<video>` element in `app/page.tsx`).

## Deploy

Deploy as a standard Next.js app on a Node host (for example, Vercel) using `npm run build` and `npm start`. A static export can be enabled in `next.config.ts` if hosting on a static file server is preferred.

## Design notes

The frame’s 16:9 image was a stock placeholder, so this implementation uses YouTube thumbnails for videos and typographic cards for article previews. The mobile detail is a bottom sheet; the frame only showed a desktop article state. Aileron Regular, SemiBold and Bold are self-hosted from the supplied CC0 font folder. The title uses the Figma Lora family name with a Georgia fallback until Lora is available locally. Resource totals and content remain in progress and are labeled accordingly.
