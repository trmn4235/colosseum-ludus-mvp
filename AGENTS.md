# Project instructions

## Version delivery — standing user authorization (2026-12-09)

The user instructed: “Bu v ile başlayan güncellemelerin hepsini; github, supabase, cloudflare’in hepsinde her seferinde yap.” Treat this as ongoing authorization to deliver each requested V release across the existing Colosseum GitHub repository, Supabase project and Cloudflare account. Do not request the same routine publication permission again.

For every V release, inspect all three services, apply the changes that belong to each, and verify the resulting state: GitHub code/PR/merge/Pages through the existing test gate; Supabase required migrations/functions/configuration; Cloudflare required assets/hosting/cache/backup updates. Keep the release version and delivered revision consistent. Record an unchanged component as checked/no change required; do not invent database or infrastructure mutations merely to claim an update. Distinguish preparation branches from verified live releases and report any real delivery blocker accurately. This also authorizes pushing the pending helmet-fit preparation branch and its test/source evidence.

## NPC conversation layout — user-approved and fixed

Before creating or changing any character conversation screen, read `docs/npc-dialogue-design.md`, especially the final V157 approval and locked measurements. Reuse the approved measurements in `circus-dialogue-v152.css` and shared theme `npc-dialogue-v153.css`.

The user explicitly requires the same dialogue sizes and positions in every character conversation. Change character art and conversation text, not typography, panel size, screen position, spacing or palette. Never invent a new layout or zoom the approved scene again. Background fills the entire viewport without an inset modal. Landscape: question left, three compact answer rows right at the bottom. Preserve the documented portrait adaptation consistently. Any requested visual redesign must first be previewed and approved by the user.

## User-facing version summaries — saved preference

The user wants completed work reported in Turkish using exactly this structure:

V163;
- Completed change.
- Completed change.

Replace V163 with the relevant version. Keep the bullets short and concrete, describing what was actually done. Do not add introductory or closing prose, technical reports, attachment links, or PDF research reports unless explicitly requested. If a material limitation needs to be stated, include it as a concise bullet in the same format. The user explicitly requested that this reporting preference be saved and followed in future work.

## Arena Sisi — approved reusable visual theme

The user approved option 2 (sand mist) on 2026-12-05 and named it **Arena Sisi**. Before applying this theme to another requested page, read `docs/arena-sisi-design.md` and compare `docs/design/arena-sisi-approved.webp`. Reuse `arena-sisi-theme-v317.css` color, typography, sizes, transitions and button tokens. Page content and appropriate layout may change; the approved visual language remains consistent. Opt in per page; do not restyle unrelated pages or override the separately locked NPC dialogue geometry. The 1.5-second review + 6-second gold auto-continuation belongs only to verified weekly victory results.

Arena Sisi roster continuity (V318): after winning stage N, the left shows that exact defeated enemy roster and the right shows N+1 waiting. After beating N+1, the former right roster appears defeated on the left with identical identity/order/count. Never use a fixed champion for all left scenes or show victorious opponents defeated after a loss.
