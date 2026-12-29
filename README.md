# भक्ति धारा — Engine

Hindi devotional static website and Gemini automation. Pair this repository with `bhakti-content` in the same parent directory.

## Local preview

Requires Node.js 20 or newer. No package installation is needed.

```sh
cp .env.example .env
npm test
npm run build
npm run serve
```

Open http://127.0.0.1:4173 . Put `GEMINI_API_KEY` in the ignored .env when ready. Run `npm run pipeline` to generate and rebuild. A missing key skips generation. Check the configured models and their free-tier eligibility in Google AI Studio. Keep billing disabled for a strict zero-cost setup.

## Automation

The workflow runs daily at 06:00 IST and supports manual dispatch. Set repository Actions secrets `GEMINI_API_KEY` and `CONTENT_SSH_KEY`. Store the private SSH key in CONTENT_SSH_KEY and register its public key as a write-enabled deploy key on the content repository. Optional variable `GEMINI_MODELS` is a comma-separated list of distinct eligible model IDs. Never commit credentials. The default target is 10 articles per IST day, with a maximum of 50 API attempts per run. Quota failures or insufficient evidence can reduce output.

The workflow checks out content, tests, generates, builds and pushes the static site into the content repository's `site/` directory. Connect that repository to Cloudflare Pages with build command `exit 0` and output directory `site`. Set custom domain `bhakti.bharatdn.com` in Pages and configure DNS through the domain's provider. The workflow needs both GitHub repositories to exist remotely before it can run.

## Library editions

The content repository's `books.json` records the source, license, rights evidence and local text file for each edition. The build excludes editions without this metadata. The `format` field selects `plain-text`, `verse-groups`, `mahabharata-sections` or `numbered-sections`. The original Gutenberg formats remain supported when no format is specified.

Use a new slug for a different edition. Keep the order of published sections stable because chapter URLs are permanent. The library uses bounded bundles served by the Pages worker. Search includes book titles and authors. The library directory supports language and type filters.

For `page-groups`, persist `pageGroupIds` in the book metadata. Its keys are the zero-based groups `floor((scanPage - 1) / 10)` and its values are permanent chapter IDs. When importing a new group, assign the next unused ID even if the scan page precedes existing groups. Never renumber existing IDs. The build rejects missing or duplicate IDs.

Review the source edition and rights for the target jurisdiction before marking an edition verified. Source links and metadata record the decision and do not independently establish permission. Exclude modern commentary and translations without authorization.

## Safety and limits

Only enabled sources with allowProcessing are fetched. PIB is the initial RSS source; third-party material requires separate permission. The writer and reviewer receive untrusted source text and must return structured JSON. Evidence and basic structure are checked. AI review is fallible, so inspect output periodically and disable the workflow if needed. Unknown rights and unsupported claims must be held. No public comments or accounts.

Gemini model availability, pricing and quotas can change. Keys in the same Google project share quota. The client caps attempts and never switches to a paid provider. It cannot enforce Google billing settings. GitHub scheduled jobs can be delayed or disabled after inactivity. Cloudflare free plans have deployment limits.

The website includes article search, categories, book reading and downloads, video embeds, sitemap and RSS. Panchang calculations and automatic Facebook posting are not configured. Calendar pages currently show festival articles; local dates require a verified source. Add licensed books and approved videos in the content repository. See its README for schemas.

## Video and calendar configuration

Set the optional Actions variable YOUTUBE_CHANNEL_IDS to comma-separated channel IDs. The daily workflow syncs public YouTube feeds. Local runs can set it in .env. Add verified calendar entries to events.json with date (YYYY-MM-DD), title, sourceUrl (HTTPS), and verified: true. No unverified festival dates are generated.

## Calendar feed and book sources

For automatic all-day calendar updates, set CALENDAR_ICS_URL and CALENDAR_FEED_VERIFIED=true in Actions variables only after verifying the feed rights and regional dates. The importer supports all-day events and retains the previous calendar on failure. It does not calculate local Panchang or muhurat.

The generator can use verified public domain book chapters as source material when news feeds lack usable text. Rights evidence is required in books.json. This produces original Hindi study articles with links to the source edition. The tests include a mocked end-to-end Gemini run.

## Hybrid hosting

Cloudflare Pages serves recent article HTML for the current and previous calendar years. Older articles and book chapters are served by the Pages advanced-mode worker from bounded JSON bundles. URLs remain stable as articles move into the archive. The worker uses Pages Functions request and CPU quotas. Static assets bypass it.

Generated articles are stored in monthly content shards. A push to the engine rebuilds the content site, and content edits trigger the content repository build workflow. Connect bhakti-content to Cloudflare Pages with output directory site and no build command. The Cloudflare Git integration deploys site changes.
