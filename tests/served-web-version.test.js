import assert from "node:assert/strict";
import { test } from "node:test";
import { parseServedWebVersion } from "../src/lib/served-web-version.js";

const sha = "a".repeat(40);

test("aceita o SHA web completo e coerente do marcador HML", () => {
  assert.equal(parseServedWebVersion({ environment: "hml", sha, webSha: sha }), sha);
});

test("não apresenta outro ambiente, marcador incompleto ou versões divergentes", () => {
  for (const marker of [
    null,
    { environment: "production", sha, webSha: sha },
    { environment: "hml", sha },
    { environment: "hml", sha: "a", webSha: "a" },
    { environment: "hml", sha, webSha: "b".repeat(40) },
  ]) {
    assert.equal(parseServedWebVersion(marker), null);
  }
});
