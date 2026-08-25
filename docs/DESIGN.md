# Design language

## Direction

Desiderium should resemble a remembered place coming back into focus. Its interface is photographic, typographic, and quiet. The signature gesture is continuity: a restrained field of sparks gathers around the name, then the light and colour of a personal image inherit the same frame.

The visual risk is asymmetry. Primary text and controls occupy the calmer edge of the current photograph rather than defaulting to a centred panel. Their position may remain structurally consistent, but their treatment is derived from the image.

## Foundation tokens

These are fallbacks and transition colours, not a permanent palette laid over every memory:

- **Night** `#08090A` — opening field and dark fallback
- **Bone** `#F2EFE7` — warm light foreground
- **Ink** `#17191A` — dark foreground on luminous images
- **Mist** `#A9AFAC` — quiet secondary text
- **Ember** `#C88C62` — rare focus and spark warmth
- **Veil** `#101312` — scrim source, always used translucently

Runtime image analysis replaces foreground, surface, border, and veil opacity with values suited to each photograph.

## Typography

The wordmark and focused poetry use a restrained old-style serif stack (`Iowan Old Style`, `Palatino Linotype`, `Book Antiqua`, Georgia, serif). Interface actions use the native humanist sans stack (`Aptos`, `Segoe UI`, sans-serif). Urdu prefers an installed Nastaliq face (`Noto Nastaliq Urdu`, `Jameel Noori Nastaleeq`) with legible serif fallbacks.

No proprietary font file is committed. If a redistributable typeface is added later, its license must be recorded. Large type is used to create stillness, not marketing spectacle; captions and actions remain small but never below a comfortable reading size.

## Composition and spacing

Spacing follows a compact set of fluid steps derived with `clamp()`, from close text relationships to broad edge breathing room. Full-height scenes use safe-area-aware padding. Controls align to visual edges and avoid card containers.

```text
┌────────────────────────────────────────────────────────┐
│ Desiderium                                quiet actions │
│                                                        │
│                                                        │
│      photograph remains uninterrupted                 │
│                                                        │
│                                               date /   │
│                                        another memory  │
└────────────────────────────────────────────────────────┘
```

Poetry is one continuous vertical reel, not a list of cards. Each viewport is a reading measure with one poem in focus and the neighbouring work only faintly implied by movement.

## Background imagery and adaptive contrast

Images use `object-fit: cover` and remain full-bleed. Desiderium samples only the portion visible after the centred cover crop, then estimates colour, luminance, and variation globally and in each corner. Text and controls choose light or dark treatment from their local region. Corner veils strengthen only as far as needed for difficult pixels; they must remain localized rather than becoming a uniform black wash. Sampling failures use a conservative dark fallback.

The scrim may use a directional gradient toward the text-bearing edge. It must not become a uniform black wash. A subtle ambient surface colour can appear behind loading media or at image edges during transitions.

## Controls and navigation

Navigation uses a few plain icon-and-label actions placed at the frame edge: change memory, add photographs, enter or leave poetry, and open the secondary photograph library. Controls are translucent only where translucency helps the photograph remain present. They have precise borders, restrained radius, no excessive pills, and a clear keyboard focus ring.

The library is a quiet stewardship ledger, not a gallery or alternate home screen. It uses a dark editorial surface, small crops, filenames, useful dates and dimensions, and one deliberate removal path. Albums, filters, metrics, and bulk controls do not belong in this surface.

Icons need accessible names. Labels may become visually compact at rest but cannot rely on hover for comprehension on touch devices.

## Motion

One orchestrated opening carries most of the expressive motion:

1. black holds briefly;
2. a small number of warm, slow sparks emerge;
3. `Desiderium` resolves from the field;
4. the current environment lifts through the same darkness.

Memory changes use opacity and a slight scale settle, never a dramatic slide. Poetry navigation uses scroll snapping with eased focus changes. Micro-interactions stay under roughly 250 ms; the authored opening lasts about 2.35 seconds while the local library loads behind it, with no stock loading state or network wait.

With `prefers-reduced-motion: reduce`, particles are omitted, the name rests briefly on black before an immediate reveal, memory transitions settle without animation, and smooth scrolling is disabled.

## Empty, loading, and error states

An empty library remains a full environment: darkness, fine grain, a short invitation, and one action to add photographs. It is not a bordered card. Loading preserves the previous image or ambient colour to avoid a white flash. Errors say what failed and what can be done next; corrupt imports are reported without preventing other selected images from arriving.

## Accessibility

- All actions are reachable and visible by keyboard.
- Focus treatment remains legible on both light and dark photographs.
- Adaptive colours have conservative contrast fallbacks.
- Poetry keeps readable line length and generous leading.
- Urdu is marked with `lang="ur"` and right-to-left direction.
- Status and import results are announced without stealing focus.
- Touch targets remain at least 44 by 44 CSS pixels.
- The experience remains understandable when motion and transparency are reduced.

## Self-review questions

Before shipping a visual change, remove any element that does not help a person enter memory, move to another memory, add photographs, or reach poetry. If a screen could accept generic product copy and still look correct, it is not specific enough to Desiderium.
