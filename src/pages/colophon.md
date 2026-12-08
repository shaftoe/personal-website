---
layout: ../layouts/ProseLayout.astro
title: Colophon
description: How this website is built — the tools, technologies, and principles behind it.
keywords: ["colophon", "about this site", "tech stack"]
subtitle: "How this website is built."
---

## Framework & Language

The site is built with [Astro](https://astro.build), a modern static-site generator. Content is authored in [TypeScript](https://www.typescriptlang.org) and [Astro components](https://astro.build). The output is a fully static site — no client-side JavaScript framework, no runtime server. You can find the full source code and CI/CD setup at <https://github.com/shaftoe/personal-website>.

## Styling

Theme forked from [zaggonaut](https://github.com/RATIU5/zaggonaut). All styling uses [Tailwind CSS](https://tailwindcss.com) v4, processed through the [@tailwindcss/vite](https://tailwindcss.com/docs/vite-plugin) plugin. Typography is handled by [@tailwindcss/typography](https://tailwindcss.com/docs/typography-plugin). Icons provided by [@lucide/astro](https://lucide.dev). _Dark mode_ respects the user's system preference and can be toggled manually, the choice is persisted in `localStorage`.

## Fonts

- **IBM Plex Mono** — the primary body font, loaded from [Fontsource](https://fontsource.org) CDN.
- **Press Start 2P** — the display/heading font (pixel art style), loaded from [Fontsource](https://fontsource.org) CDN.
- **Literata Variable** — a variable serif font for reading, also from Fontsource.

## Content

Blog posts live as Markdown files with YAML frontmatter, managed through Astro's [content collections](https://docs.astro.build/en/guides/content-collections/). The [changelog](/changelog) is parsed directly from the project's `CHANGELOG.md` file at build time using [marked](https://github.com/markedjs/marked). All Markdown pages and articles are rendered with Astro's native **Sätteri** processor, extended with a small custom `hast` plugin that appends a shareable anchor link to every heading — so any section of a long page can be deep-linked directly (try hovering a heading on this very page). Each article's reading time is estimated at build time from its prose: code blocks are stripped and the remaining word count is divided at 200 words per minute, so the figure stays in sync with the content automatically.

Mermaid fenced code blocks in articles (e.g. the network diagram in [I like my comforts](/blog/my-travel-setup)) are rendered client-side, GitHub-style, by a small script that loads the [Mermaid](https://mermaid.js.org) library from a CDN only when a diagram is present on the page, and picks a light or dark theme to match the site's color scheme.

## Tooling

- **[pnpm](https://pnpm.io)** — package manager and task runner.
- **[Biome](https://biomejs.dev)** — fast linter and formatter, replacing ESLint + Prettier.
- **[Astro](https://astro.build) · Check** — static type analysis for `.astro` files.
- **[Vitest](https://vitest.dev)** — unit tests and integration tests.
- **[tsx](https://tsx.is)** — TypeScript execution for the build/dev helper scripts.
- **[Nu HTML Validator](https://validator.github.io/validator/)** (vnu-jar) — validates all generated HTML pages against the W3C spec.
- **[Netlify](https://www.netlify.com)** — hosting and continuous deployment.

## Infrastructure

Versioning and deploys are fully automated. Every push to master triggers a [release workflow](https://github.com/shaftoe/personal-website/actions/workflows/release.yml) powered by [semantic-release](https://semantic-release.gitbook.io), which analyzes [conventional commit](https://www.conventionalcommits.org/) messages, bumps `package.json` version, updates `CHANGELOG.md`, and publishes a GitHub Release.

Hosting is [Netlify](https://www.netlify.com): every push to master triggers a Netlify build that clones the blog posts (see the [Standard.site Publishing](#standard.site-publishing-at-protocol-lexicons) section), runs `pnpm run build` and publishes the resulting `dist/` directory to their CDN. On top of push-driven deploys, a [scheduled workflow](https://github.com/shaftoe/personal-website/actions/workflows/scheduled-deploy.yml) pings the Netlify build hook every hour between 09:00 and 22:00 UTC, so the homepage's Bluesky microblog content — pulled from the PDS at build time — stays fresh without manual intervention; content-driven deploys are additionally triggered by the blog-posts repository's Forgejo workflow after a successful PDS sync.

## Analytics

Web analytics are powered by [Umami](https://umami.is), a simple, fast, privacy-focused, open-source alternative to Google Analytics. It gives total control over the data and does not violate the privacy of visitors. The tracking script is built from source and served self-hosted — see the [Privacy Policy](/policy) for details. It is loaded conditionally and skipped on the expenses page when the user is authenticated.

## HTML Validation

Generated HTML is validated against the [W3C Markup Validator](https://validator.github.io/validator/) ([vnu-jar](https://www.npmjs.com/package/vnu-jar)) to ensure standards compliance. Every page produced by the build is checked automatically as part of the test suite. Known framework-level exceptions (Astro module script placement after `</html>`, `astro-island` inline styles, heading hierarchy in blog snippet cards) are suppressed with documented justifications.

## Profile Picture

The homepage avatar is not a static asset — it is fetched at build time from the author's self-hosted [PDS](https://atproto.com/specs/pds) ([`social.l3x.in`](https://social.l3x.in)) and converted to WebP with [Sharp](https://sharp.pixelplumbing.com/). Three PDS-native XRPC calls are made (no dependency on Bluesky's central infrastructure): handle → DID resolution, profile record fetch, and blob download. If the PDS is unreachable or the profile has no avatar, the build fails rather than serving a stale image. A pixelated variant used in the Hero reveal animation is generated from the same source via nearest-neighbour downscale/upscale so the pair always stays in sync.

## Microblog Post Images

Photos and external link-card thumbnails attached to Bluesky posts are processed at build time, straight from the author's self-hosted PDS. Whenever the latest microblog posts are fetched (the homepage's "Latest microblog posts" section, the [/til](/til) page, the [microblog RSS feed](/microblog.xml), or the `pnpm run bluesky` dev helper), every referenced image blob is downloaded PDS-natively via `com.atproto.sync.getBlob`, downscaled to at most 640px wide with [Sharp](https://sharp.pixelplumbing.com/) (EXIF orientation honoured) and re-encoded as WebP. Because blobs are content-addressed by their CID, each derivative gets an immutable, deterministic path — `/images/microblog/<cid>.webp` — which also makes `public/images/microblog/` a cache that can never go stale across builds. The processed images are served by the site itself, so pages never hot-link the PDS at runtime. Like the rest of the ATproto integration this path degrades gracefully: a blob that cannot be fetched or processed is simply dropped, and the post renders text-only rather than breaking the build.

## Microblog Replies

The "Latest microblog posts" section on the homepage (and the [microblog RSS feed](/microblog.xml)) includes the author's replies alongside original posts — the latest three items are merged regardless of type. Reply records carry their parent post's AT URI, from which the parent's bsky.app web URL is derived (bsky.app accepts the author's DID directly in profile URLs, so no extra network call is needed). In the UI, replies show a minimal "↩ reply" cue above the content, linking to the parent post. The `pnpm run bluesky` dev helper prints the parent URL for replies.

## Social Images

Open Graph and Twitter Card images are generated at build time as PNGs using [Sharp](https://sharp.pixelplumbing.com/) (which leverages librsvg for SVG rendering). Each image is a 1200×630 terminal-style banner using the **Press Start 2P** pixel font, with a dark background, traffic-light window chrome, and green accent colors matching the site's theme. Three variants are generated: a default banner for the homepage and general pages, a blog-specific banner, and a 404 page banner. The images are referenced via `og:image` and `twitter:image` meta tags in the `<head>` of every page.

## Performance & SEO

- **Preconnect to font CDN** — A `<link rel="preconnect">` hint for `cdn.jsdelivr.net` eliminates DNS and TCP latency on first font load.
- **Theme color & color-scheme** — `<meta name="theme-color">` and `<meta name="color-scheme">` meta tags eliminate the white flash for dark-mode users and tint the browser chrome to match.
- **Sitemap link in head** — A `<link rel="sitemap">` tag in every page's `<head>` helps crawlers discover the sitemap without parsing `robots.txt`.

## Structured Data (JSON-LD)

The site emits [JSON-LD](https://schema.org/) structured data to help search engines understand its content and enable rich results:

- **`Person` + `WebSite`** on the homepage — a `@graph` block gives search engines a machine-readable identity (name, avatar, job title, social profiles via `sameAs`) and identifies the site root. The Person node is referenced by `@id` throughout, so authorship data is defined once and linked, not duplicated.
- **`BlogPosting`** on every article page — includes headline, description, publish date, keywords, and an `author`/`publisher` back-reference to the homepage Person node. This makes posts eligible for Google rich results.

The schemas are built by `src/lib/jsonld.ts` from `siteConfig` (the same single source of truth used everywhere else) and rendered via a small `JsonLd.astro` component using Astro's `set:html` directive — no third-party dependency required.

## Standard.site Publishing (AT Protocol Lexicons)

This blog is published to the [ATmosphere](https://atproto.com) using the community-maintained [Standard.site](https://standard.site) lexicons for long-form publishing. This extends the existing [ATproto](https://atproto.com) integration (which already powers the microblog via the self-hosted PDS at [`social.l3x.in`](https://social.l3x.in)) to the long-form articles, giving them the same cross-platform discoverability that the microblog posts already enjoy — without changing where the canonical content lives (Markdown in Git).

- **`site.standard.publication`** — a single record on the PDS describing this site as a publication (base URL, name, description, icon). The domain↔record link is verified via a static [`/.well-known/site.standard.publication`](https://a.l3x.in/.well-known/site.standard.publication) endpoint that returns the publication's AT URI as plain text.
- **`site.standard.document`** — one record per blog article (title, description, path, tags, `publishedAt`, full plain-text `textContent`), each linking back to the publication record via its `site` field. Every article page emits a `<link rel="site.standard.document">` tag pointing at its record's AT URI.

The PDS sync itself lives in the dedicated blog-posts repository ([`forge.l3x.in/alex/blog`](https://forge.l3x.in/alex/blog)), which is the source of truth for all articles: Markdown posts and their media live in its `posts/` directory, and its Crystal sync tooling turns every post into a `site.standard.document` record on the PDS while rewriting relative media references to immutable commit-pinned raw URLs. The sync is idempotent (records keep their TID record key across runs) and skips unchanged records, so a run with nothing to change performs no PDS writes. Publishing is end-to-end automated: the content repository's Forgejo Actions workflow validates the posts, syncs them to the PDS, and then triggers a Netlify build for the exact commit that synced successfully — the trigger is the same Crystal codebase's `atproto-sync deploy` command (standard-library `HTTP::Client`, no `curl` in CI), so the site is only ever built from a commit whose PDS sync succeeded.

The website repository doesn't vendor the posts: at build time the posts repository ([`forge.l3x.in/alex/blog-posts`](https://forge.l3x.in/alex/blog-posts)) is cloned via the `clone:posts` script (`scripts/clone-blog-posts.ts`) into `./posts`, where the Astro content loader (`src/content.config.ts`) picks it up. The website build reads the committed AT-URI sidecar (`src/data/standard.json`) — kept up to date by the blog-posts repo's sync — to emit the `/.well-known/site.standard.publication` endpoint and the per-article `<link>` tags, so it needs no PDS write credentials.

## IndieWeb Compatibility

This site tries to follows [IndieWeb](https://indieweb.org) principles and be a good citizen of the independent web:

- **Microformats2** — Blog posts and article snippets are marked up with [microformats2](https://microformats.org/wiki/microformats2) classes (`h-entry`, `h-card`, `p-name`, `e-content`, `p-summary`, `dt-published`, `u-url`, `p-uid`, `p-category`, `p-author`). This makes the content machine-readable and consumable by IndieWeb tools, readers, and search engines.
- **`rel="me"` links** — Profile links to [Bluesky](https://bsky.app/profile/l3x.in), [my Forge](https://forge.l3x.in/alex), [GitHub](https://github.com/shaftoe), my [GPG key](https://gpg.l3x.in/), and my [SSH keys](https://ssh.l3x.in/) include `rel="me"`, enabling [IndieAuth](https://indieauth.com/) identity verification and cross-site identity proof.
- **Identity verification** — The [/keys](/keys) page links to my public GPG and SSH keys, allowing visitors to verify signatures, encrypt messages, and confirm identity out-of-band. The GPG key is also advertised via a `<link rel="pgpkey">` tag in every page's `<head>`, following the [IndieWeb OpenPGP linking convention](https://indieweb.org/OpenPGP#Link_to_your_public_key).
- **RSS feeds** — A full blog feed at [/rss.xml](/rss.xml) and a microblog feed at [/microblog.xml](/microblog.xml) ensure content is syndication-friendly and subscribable from any RSS reader. Both feeds are built with [`@astrojs/rss`](https://docs.astro.build/en/recipes/rss/) and the microblog feed is sourced from the author's self-hosted [ATproto](https://atproto.com) PDS ([`social.l3x.in`](https://social.l3x.in)). Each feed is discovered automatically via a `<link rel="alternate" type="application/rss+xml">` tag in every page's `<head>` and is listed on the [/follow](/follow) page.
- **Blogroll** — The [/blogroll](/blogroll) page follows the tradition of linking to other personal websites and independent blogs.
- **Postroll** — The [/postroll](/postroll) page curates link recommendations, a pattern aligned with the IndieWeb ethos of sharing discovery.
- **TIL** — The [/til](/til) page collects short "Today I Learned" entries from [Bluesky](https://bsky.app/profile/l3x.in) posts tagged `#til`, acting as a microblog-style knowledge log — a form of [personal wiki](https://indieweb.org/personal_wiki) native to the IndieWeb.
- **Canonical URLs** — Every page includes a `<link rel="canonical">` tag for unambiguous permalink identity.
- **Semantic HTML** — Proper use of `<article>`, `<nav>`, `<main>`, `<time>` (with `datetime` attributes), and other semantic elements ensures structural clarity for parsers and assistive technology.
- **Open Graph & Twitter Cards** — Rich `og:*` and `twitter:*` meta tags provide accurate social previews when content is shared.

## Other Bits

- **Sitemap** generated by [@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/). A `301` redirect from [/sitemap](/sitemap) points to the sitemap index XML.
- **Legacy blog redirects** — The blog previously lived on Tumblr and then Jekyll/Firebase where posts used two legacy URL patterns. Old links shared on social media still use those paths. A build-time Astro integration generates a Netlify `_redirects` file with `301` redirects for every published post, covering both patterns: root-slug (Tumblr era, e.g. `/my-article`) and Jekyll date permalinks (e.g. `/2020/06/17/my-article.html`). The integration scans the generated output and reads frontmatter timestamps, so new posts are covered automatically.
- **[/expenses](/expenses)** — a private, password-protected expense tracker backed by a serverless API. Built as a [Svelte](https://svelte.dev) 5 SPA island embedded in the Astro page via `client:load`.
- **[/usage](/usage)** — a live dashboard showing current quota usage and remaining balance for the author's LLM accounts (e.g. Z.ai, DeepSeek), fetched on load from a public serverless API. Built as a [Svelte](https://svelte.dev) 5 island via `client:load`.
