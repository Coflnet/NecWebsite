# Guide writing style

Write each page in `src/content/guides` for a Hypixel SkyBlock player deciding what to do next.
A reader should be able to tell within fifteen seconds whether the guide applies to them.

## What the page owes the reader

**Lead with the answer.** Use the lede and first paragraph to state what the method is, roughly
what it pays, and what it costs to start. For an update, lead with what the reader should do first.

**State the entry requirements.** Put required levels, unlocks, starting capital, and minimum
session length on the first screen. A player with 30M should quickly see if a method needs 300M.

**Show one worked example with real figures.** Name the item and include the order size, buy and
sell prices, and resulting margin. Show proceeds after fees and state the tax rate you used.

**Say when it stops working.** Close with the changes that would invalidate the advice, such as
a nerf, a shift in supply, or a competing method. Give readers something they can check later.

**Link to live figures where they help.** Put the SkyCofl price link beside the decision it
helps the reader make.

## Numbers, sources and honesty

- Follow [the repository sourcing rules](../AGENTS.md). Use only the current Hypixel SkyBlock
  Wiki (`hypixelskyblock.minecraft.wiki`) or directly relevant YouTube videos for editorial
  facts and citations. Never use or cite Fandom. Use existing site content for
  internal links and style examples. Verify any facts you reuse against the allowed sources.
- If the allowed sources are missing, stale, or contradictory, stop and ask the user to verify
  the information directly before drawing a conclusion.
- Check the relevant footage or read the transcript with `yttranscript get <id>`. Cite the
  passage or timestamp that supports the claim. If a claim relies on auto-generated captions,
  say so in `sourceNote` and verify item names and numbers against an allowed source.
- Describe provenance neutrally in published copy. Leave out the prompt, request, and drafting
  process.
- Date each price, rate, or drop chance where it appears, even when the guide has a
  `dateModified` field. Use the date of the observation or verification.
- Use SkyCofl market data only for prices. Run `skyprice now <item>` for a timestamped buy, sell, and
  spread check, `skyprice trend <item> --window month` for the month's movement and percentage
  change, and `skyprice recipe <item>` for ingredient costs and craft margin. Keep the timestamp
  with each snapshot. Link the first mention of a priced item to its
  `https://sky.coflnet.com/item/<TAG>` page so readers can check current prices. Keep those links
  and other market tools separate from editorial citations.

## Voice

- Use second person and present tense. Write "You place a buy order at 4.2M."
- Use plain words. Skip hype such as "insane", "broken", "cracked", "goldmine", and "secret".
  Skip exclamation marks.
- Keep paragraphs to three sentences or fewer. Use headings that answer questions a reader would
  ask or search for.
- Cut filler transitions such as "Let's dive in", "Without further ado", and "In conclusion".
- British or American spelling is fine. Match the page you are cross-linking from.

## Structure

Use this order for a money-making or method guide. Omit a section only if it does not apply.

1. **Lede.** State the method, what it pays, and the entry requirements.
2. **What you need.** List the unlocks, levels, capital, and minimum session length.
3. **How it works.** Explain the mechanic in enough detail for a reader to follow the steps on
   the page.
4. **A worked example.** Use named items and real figures.
5. **Where it goes wrong.** Explain the risks and the mistakes that eat the margin.
6. **When it stops working.** Explain what would invalidate the advice and what to watch.
7. **Related reading.** Use the `related` frontmatter list.

For update, patch, and trend pages, replace sections 2–4 with "what changed", "what it means for
prices", and "what to do next". Keep sections 5–7 in the same order.

## SEO

**Give each guide its own primary keyword.** Read the titles and descriptions of the existing
guides before writing. If a page already covers the query, choose a more specific keyword or
update that page.

- Use the primary keyword naturally in `title`, `description`, the H1, and the first paragraph.
  Once in each is enough.
- Write `description` as a 140–160-character sentence that tells the reader what they will get.
- Use more specific search phrases in headings where they match the reader's questions.
- Use lowercase, hyphenated slugs. Name the subject and include a date only when the page is
  about a patch or a month.
- State the primary keyword and the existing pages you checked in the pull request description.

## Frontmatter

Set `title`, `description`, `lede`, `kicker`, `datePublished`, and `dateModified`. Reuse an
existing `kicker` category where it fits. Fill in `tools`, `bestFor`, `sourceNote`, and `related`
so the aside gives readers relevant tools, audience guidance, provenance, and next reads.
The layout builds SEO metadata from frontmatter. Use the MDX body for the guide itself.

Every new guide needs a `featuredImage` with `src`, `alt`, `width`, and `height`. Point `src`
to the WebP master under `/static/guides/` and use the file's actual dimensions. Follow the
[feature image style guide](FEATURE_IMAGE_STYLE_GUIDE.md) and use `generate-post-images`,
`ask-images`, and `npm run image:feature` to prepare the master.

Run `npm run build` to verify the image. The build checks that the master exists under
`public/static/guides` and that the frontmatter dimensions match it. Only remove entries from
`scripts/legacy-guides-without-featured-image.mjs` as existing guides gain images or are removed.
