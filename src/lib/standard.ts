/**
 * Standard.site lexicon publishing support (read side).
 *
 * Standard.site is a community-maintained set of AT Protocol lexicons for
 * long-form publishing (`site.standard.publication`, `site.standard.document`,
 * …). The write side — the PDS sync that turns Markdown posts into records —
 * lives in the dedicated blog-posts repository (`forge.l3x.in/alex/blog`).
 *
 * This module is what remains here: the committed sidecar
 * (`src/data/standard.json`) that stores the AT-URIs returned by the sync so
 * the build (which has no PDS write credentials) can emit the domain-
 * verification endpoint and the per-article `<link>` tags.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { siteConfig } from "../config"

// ---- Sidecar types ----

export interface RecordRef {
  /** Full AT URI of the record, e.g. `at://did:plc:…/site.standard.document/<rkey>` */
  uri: string
  /** Content ID (CID) of the record, used for strong references. */
  cid: string
  /**
   * SHA-256 of the record's source at the last sync, used to skip no-op
   * re-syncs. Absent on records written before change-tracking was introduced.
   */
  hash?: string
}

export interface StandardSidecar {
  /** The single publication record for this site, once created. */
  publication: RecordRef | null
  /** Document records keyed by blog post slug. */
  documents: Record<string, RecordRef>
}

// ---- Sidecar persistence ----

/** Absolute path to the committed standard.json sidecar. */
function sidecarPath(): string {
  return join(process.cwd(), siteConfig.standard.sidecarPath)
}

/**
 * Reads the committed sidecar. Degrades to an empty sidecar if the file is
 * missing or unparseable so the build never breaks before adoption.
 */
export function readStandardSidecar(): StandardSidecar {
  try {
    const raw = readFileSync(sidecarPath(), "utf-8")
    const data = JSON.parse(raw) as Partial<StandardSidecar>
    return {
      publication: data.publication ?? null,
      documents: data.documents ?? {},
    }
  } catch {
    return { publication: null, documents: {} }
  }
}

// ---- Build-time readers (used by the endpoint + BlogLayout) ----

/** The publication record's AT URI, or `null` if not yet created. */
export function getPublicationUri(): string | null {
  return readStandardSidecar().publication?.uri ?? null
}

/** The document record AT URI for a given post slug, or `null`. */
export function getDocumentUri(slug: string): string | null {
  return readStandardSidecar().documents[slug]?.uri ?? null
}
