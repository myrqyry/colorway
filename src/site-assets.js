// Vite rewrites CSS URLs at build time, but runtime URLs need the base too.
// Node callers and normal root deployments retain the original URL contract.
export function siteAsset(path,base=import.meta.env?.BASE_URL || '/') {
  return base + path.replace(/^\//,'');
}
