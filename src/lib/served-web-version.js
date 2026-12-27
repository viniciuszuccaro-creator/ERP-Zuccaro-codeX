export function parseServedWebVersion(marker) {
  const sha = marker?.webSha;
  if (marker?.environment !== "hml" || typeof sha !== "string" ||
      !/^[0-9a-f]{40}$/.test(sha) || marker.sha !== sha) {
    return null;
  }
  return sha;
}
