import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"

// The sidecar reader resolves its file as `join(cwd, siteConfig.standard.
// sidecarPath)`, so the mock below points sidecarPath at a relative path
// inside a fresh temp directory — keeping tests away from the committed
// src/data/standard.json. vi.mock factories are hoisted, hence everything is
// computed inside the factory itself.
vi.mock("../src/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/config")>()
  const tmpDir = join(tmpdir(), `standard-sidecar-${process.pid}`)
  const tmpRel = relative(process.cwd(), tmpDir)
  return {
    siteConfig: {
      ...actual.siteConfig,
      standard: {
        ...actual.siteConfig.standard,
        sidecarPath: join(tmpRel, "standard.json"),
      },
    },
  }
})

import {
  getDocumentUri,
  getPublicationUri,
  readStandardSidecar,
  type RecordRef,
  type StandardSidecar,
} from "../src/lib/standard"
import { siteConfig } from "../src/config"

const sidecarFile = join(process.cwd(), siteConfig.standard.sidecarPath)
const sampleSidecar: StandardSidecar = {
  publication: {
    uri: "at://did:plc:test/site.standard.publication/rkey1",
    cid: "cid-publication",
    hash: "a".repeat(64),
  },
  documents: {
    "my-post": {
      uri: "at://did:plc:test/site.standard.document/rkey2",
      cid: "cid-document",
      hash: "b".repeat(64),
    },
  },
}

afterEach(() => {
  rmSync(dirname(sidecarFile), { recursive: true, force: true })
})

function writeSidecar(data: StandardSidecar | object): void {
  mkdirSync(dirname(sidecarFile), { recursive: true })
  writeFileSync(sidecarFile, JSON.stringify(data))
}

describe("readStandardSidecar", () => {
  it("returns an empty sidecar when the file is missing", () => {
    rmSync(sidecarFile, { force: true })
    expect(readStandardSidecar()).toEqual({
      publication: null,
      documents: {},
    })
  })

  it("returns an empty sidecar when the file is unparseable", () => {
    writeSidecar({ invalid: true })
    writeFileSync(sidecarFile, "{not json")
    expect(readStandardSidecar()).toEqual({
      publication: null,
      documents: {},
    })
  })

  it("reads back a populated sidecar", () => {
    writeSidecar(sampleSidecar)
    expect(readStandardSidecar()).toEqual(sampleSidecar)
  })

  it("fills in defaults for missing top-level keys", () => {
    writeSidecar({})
    expect(readStandardSidecar()).toEqual({
      publication: null,
      documents: {},
    })
  })
})

describe("getPublicationUri / getDocumentUri", () => {
  it("read the committed sidecar", () => {
    writeSidecar(sampleSidecar)
    expect(getPublicationUri()).toBe(
      (sampleSidecar.publication as RecordRef).uri,
    )
    expect(getDocumentUri("my-post")).toBe(
      sampleSidecar.documents["my-post"]?.uri,
    )
  })

  it("returns null for unknown slugs or unpopulated records", () => {
    rmSync(sidecarFile, { force: true })
    expect(getPublicationUri()).toBeNull()
    expect(getDocumentUri("no-such-post")).toBeNull()
  })
})

describe("sidecar location", () => {
  it("points at standard.json inside the mocked temp directory", () => {
    expect(siteConfig.standard.sidecarPath.endsWith("standard.json")).toBe(
      true,
    )
    expect(siteConfig.standard.sidecarPath).toContain("standard-sidecar-")
    // join(cwd, path) resolves the (possibly `..`-prefixed) relative path
    // back to the mocked temp file.
    expect(join(process.cwd(), siteConfig.standard.sidecarPath)).toBe(
      sidecarFile,
    )
  })
})
