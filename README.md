# Syren Glow Up

A feminine energy archetype and look-matching system. Static site, no build step, hosted free on GitHub Pages.

**Live:** https://platinum00001.github.io/syren-glow-up/

> **DRAFT v0.1 (2026-12-08).** No existing Syren Glow Up definitions were found, so every archetype name, description, keyword and look below is an original first draft for James to edit.

## The hierarchy

```
                 Universal Adaptive (The Alchemist)  <- integrated blend
                               |
   +-------------+-------------+-------------+-------------+
Relational   Autonomous    Expressive   Inner Wisdom   Leadership     <- 5 categories
(The Muse)  (The Wild One) (The Siren)   (The Sage)    (The Queen)     (representative archetype)
   |             |             |             |             |
 4 patterns   3 patterns    3 patterns    3 patterns    3 patterns    <- 16 granular patterns
```

| Category | Representative archetype | Patterns |
|---|---|---|
| **Relational** | The Muse | The Nurturer, The Confidante, The Romantic, The Harmonizer |
| **Autonomous** | The Wild One | The Wanderer, The Free Spirit, The Maverick |
| **Expressive** | The Siren | The Artist, The Performer, The Storyteller |
| **Inner Wisdom** | The Sage | The Mystic, The Healer, The Scholar |
| **Leadership** | The Queen | The Visionary, The Guardian, The Strategist |
| **Universal Adaptive** | The Alchemist | Integrated blend of all five |

Every pattern has: a description, energy keywords, a look (colors, silhouettes, textures) and three scores from 0 to 100:
- **Agency**: drive, independence, taking charge
- **Communion**: connection, care, belonging
- **Expression**: how outward her energy shows (performing and making vs. quiet and inward)

## Quiz scoring (`quiz.js`)

13 questions: 11 Likert items (1 = strongly disagree to 5 = strongly agree) plus 2 style picks.

1. Each Likert item feeds one axis (`axis` in archetypes.json). Items with `"reverse": true` count as 6 minus the answer. Each axis score = the average, mapped to 0-100.
2. The site measures the distance from your (agency, communion, expression) point to each of the 16 patterns.
3. Each style pick (palette, outfit) lowers the distance for patterns in that category by `quiz.styleBonus` (default 10).
4. The closest pattern wins. **Universal Adaptive** wins instead when your three axis scores sit within `quiz.universalBand` (default 12) of each other **and** your two style picks are different categories.
5. The last result is saved in the browser's localStorage (`syrenGlowUp.lastResult`). Nothing is sent to a server.

## How to edit

- **Content:** everything lives in `archetypes.json`. Change names, descriptions, keywords, looks, colors, the 0-100 scores, quiz questions and style options there. The pages pick it up automatically.
- **Page layout and SEO text:** edit `build.py`, then run `python3 build.py` to regenerate `index.html`, `quiz.html`, `archetypes.html` and `gallery.html`.
- **Styling:** `styles.css` (indigo and gold, Cormorant Garamond display font, Jost body font).
- **Scoring rules:** `score()` in `quiz.js`.
- **Social preview image:** `og-image.png` (source: `tools/og.html`; screenshots via `tools/shoot.py`).
- To remove the draft banner, delete the `draft-bar` line in `build.py` and rebuild.

## Adding Supabase later (not set up yet)

The site is fully static for now. When quiz results should be saved per user:

1. In the existing Supabase project **james-sites**, create a schema `syren_glow_up` and add it to *Settings > API > Exposed schemas*.
2. Create a table:
   ```sql
   create schema if not exists syren_glow_up;
   create table syren_glow_up.quiz_results (
     id uuid primary key default gen_random_uuid(),
     user_id uuid references auth.users(id),
     agency int, communion int, expression int,
     styles text[], result_pattern text, is_universal boolean,
     answers jsonb, created_at timestamptz default now()
   );
   alter table syren_glow_up.quiz_results enable row level security;
   create policy "own rows" on syren_glow_up.quiz_results
     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
   grant usage on schema syren_glow_up to anon, authenticated;
   grant select, insert on syren_glow_up.quiz_results to authenticated;
   ```
3. Add supabase-js from a CDN, sign users in (email, Google, Facebook) and insert a row in the quiz submit handler next to the localStorage save. Only the public anon key goes in the page.

## Note
A self-discovery and style tool, not a psychological assessment.
