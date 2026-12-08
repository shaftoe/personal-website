/**
 * Trigger a Netlify build via the build hook.
 *
 * This repo never builds a deployable artifact in CI — Netlify performs the
 * actual build and deploy (see netlify.toml). The scheduled workflow calls
 * this script to ping the Netlify build hook so the site rebuilds even with
 * no code changes: the build pulls fresh microblog content from the PDS at
 * build time.
 *
 * Usage:
 *   NETLIFY_BUILD_HOOK=<url> pnpm run netlify:deploy
 *
 * Exits non-zero when the hook responds with anything other than HTTP 200.
 */
export {}

const hookUrl = process.env.NETLIFY_BUILD_HOOK
if (!hookUrl) {
  console.error("netlify-deploy: NETLIFY_BUILD_HOOK is not set")
  process.exit(1)
}

let res: Response
try {
  res = await fetch(hookUrl, { method: "POST" })
} catch (error) {
  console.error(
    `netlify-deploy: Netlify build hook request failed: ${error instanceof Error ? error.message : error}`,
  )
  process.exit(1)
}
console.log(`Netlify build triggered: HTTP ${res.status}`)
if (res.status !== 200) {
  console.error(
    `netlify-deploy: Netlify build hook returned HTTP ${res.status}`,
  )
  process.exit(1)
}
