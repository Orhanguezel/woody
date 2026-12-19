# Woody OG photographic masters — 2026-09-26

Generated with the built-in imagegen tool using the official
`uploads/brand/woody-and-friends-logo.png` as the logo reference.
These are AI-generated conceptual photographs, not photographs of actual pupils,
staff, premises or representations of the exact contents of a product bundle.

Delivery: opaque RGB PNG, 1200 × 630, resized from generated originals with Sharp.
Language-neutral logo-only artwork; localized titles/descriptions remain in HTML.
Routing and admin template selection: `src/lib/og/woody-og-artwork.ts`.

## Prompt set

Shared direction: Premium natural editorial photography. Wide 1.905:1 landscape.
Airy ivory/light-blue educational interiors, real daylight, wood grain and fabric
detail. Natural hands and faces, candid engaged interaction. Supplied official
Woody and Friends logo in upper left, exact wording, white lettering, blue outline,
original proportions, generous margins. No other text, headline, URL, badge,
watermark, fabricated branded packaging or certification. Opaque full-bleed
rectangular photograph, no transparent canvas, fading edges or vector text cards.

- `classroom-v2.png`: A kind female teacher and three preschool children around a
  low wooden table, joyfully matching simple animal picture cards. A few wooden
  blocks and a picture book. Subjects mainly center/right, safe social-preview margins.
- `home-learning-v2.png`: Mother and five-year-old child at an oak table sharing an
  illustrated animal storybook and arranging picture cards. Affectionate candid
  learning-through-play moment in a sunlit ivory living room with blue accents.
- `digital-v2.png`: Teacher and two preschool children jointly using a landscape
  tablet with a colorful animal story illustration. Matching picture book/cards
  connect digital and physical learning. No made-up app text, no isolated screen use.
- `academy-v2.png`: Three adult early-childhood teachers, two women and one man,
  planning together at an oak table in a bright learning studio. Picture card and
  notebook, natural collaborative discussion. No children or certificates.
- `materials-v2.png`: Educational publisher's studio still life: open woodland
  animal storybook, fan of animal picture cards, colored pencils, wooden rainbow,
  unbranded blue notebook. Tactile paper and wood, soft daylight, calm negative space.

Home/digital first outputs had transparent-edge artifacts. Imagegen repair prompt:
Keep composition, people, objects, exact logo and photographic style unchanged.
Fill all transparent/black/rainbow/vignette edges with a natural continuation of
room/table. Completely opaque rectangular RGB photograph, normal photographic
pixels at all four corners, no alpha cutout or fading borders. No added text.

Generated originals remain in the imagegen output directory; rejected drafts are
not deployed. Previous live OG assets and database rows were backed up under
`/var/www/woody/backups/og-photo-20260926/` before replacement. A concurrent general
deployment subsequently removed that backup (observed 15:18 UTC). Do not treat
that directory as a usable rollback. Keep future operational backups outside
the deploy synchronization root; the general deploy script uses `rsync --delete`.
The replacement masters, code and current public SEO/storage rows are backed up
outside that root at `/var/backups/woody-og-20260926/`.

## Refresh workflow

Deploy masters and `/og/[locale]/[pageKey]`, then run the existing backend
`src/scripts/syncWoodyOgAssets.ts` first dry-run and then `--apply`.
It keeps existing asset IDs and paths, skips custom/content-mode images and adds
a content-hash URL query to invalidate old preview caches. Back up files and
`seo_pages`/OG storage rows before replacement. Do not delete unrelated SVGs.
