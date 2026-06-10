export const normalizePath = (path: string): string => {
  return path.replace(/[\\/]/g, '/')
}

export const joinPath = (...parts: string[]): string => {
  return parts.map(normalizePath).join('/').replace(/\/+/g, '/')
}

export const getBaseName = (path: string): string => {
  const normalized = normalizePath(path)
  return normalized.split('/').pop() || ''
}
