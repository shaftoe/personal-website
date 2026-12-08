/**
 * Clone the blog-posts repository and expose its posts as `./posts`.
 *
 * Blog posts live in the dedicated public Forgejo repository
 * `forge.l3x.in/alex/blog-posts` and are no longer vendored in this repo. At
 * build time this script:
 *
 * 1. removes any stale `posts/` and `.blog-posts/` directories,
 * 2. shallow-clones the blog repo into `.blog-posts`,
 * 3. moves the repo's `posts/` directory up to `./posts` — the flat layout
 *    expected by the Astro content loader (`src/content.config.ts`) and the
 *    blog-redirects integration (`src/integrations/blog-redirects.ts`),
 * 4. cleans up the clone.
 *
 * Usage:
 *   pnpm run clone:posts
 *
 * Consumed by the Netlify build command (see netlify.toml) and by CI; handy
 * locally to get the posts for `astro dev` / `pnpm run build`.
 */
import { execFileSync } from "node:child_process"
import { existsSync, renameSync, rmSync } from "node:fs"
import { join } from "node:path"

const BLOG_REPO_URL = "https://forge.l3x.in/alex/blog-posts.git"
const CLONE_DIR = ".blog-posts"
const POSTS_DIR = "posts"

function fail(message: string): never {
  console.error(`clone-blog-posts: ${message}`)
  process.exit(1)
}

function git(args: string[]): void {
  try {
    execFileSync("git", args, { stdio: "inherit" })
  } catch {
    fail(`git ${args[0]} failed`)
  }
}

// Clean slate: a stale posts/ directory (or a half-finished clone) must never
// leak into the build.
rmSync(POSTS_DIR, { recursive: true, force: true })
rmSync(CLONE_DIR, { recursive: true, force: true })

git(["clone", "--depth", "1", BLOG_REPO_URL, CLONE_DIR])

const clonedPosts = join(CLONE_DIR, "posts")
if (!existsSync(clonedPosts)) {
  fail(`no posts/ directory found in ${BLOG_REPO_URL} — wrong repository?`)
}
renameSync(clonedPosts, POSTS_DIR)
rmSync(CLONE_DIR, { recursive: true, force: true })

console.log(`clone-blog-posts: posts ready in ./${POSTS_DIR}`)
