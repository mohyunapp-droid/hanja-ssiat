// 연상 단어는 이 기기 브라우저에만 저장 (나중에 계정 동기화로 옮길 수 있음)
const PREFIX = 'hint:'

export const loadHint = (h: string) => {
  try {
    return localStorage.getItem(PREFIX + h) ?? ''
  } catch {
    return ''
  }
}

export const saveHint = (h: string, v: string) => {
  try {
    if (v) localStorage.setItem(PREFIX + h, v)
    else localStorage.removeItem(PREFIX + h)
  } catch {
    /* 저장 불가 환경은 무시 */
  }
  window.dispatchEvent(new Event(HINTS_CHANGED))
}

export const HINTS_CHANGED = 'hints-changed'

// 힌트에 표시한 글자 종류: (글자) = 괄호 글자, <글자> = 숨은뜻
export type MarkKind = 'paren' | 'hidden'
export const MARK_RE: Record<MarkKind, RegExp> = { paren: /\(([^()]+)\)/g, hidden: /<([^<>]+)>/g }

// 힌트에서 표시한 부분만 모아 가나다순으로: [표시한 글자, 그 힌트를 적은 한자들][]
export const markedWords = (kind: MarkKind): [word: string, chars: string[]][] => {
  const m = new Map<string, Set<string>>()
  for (const h of hintedChars())
    for (const [, raw] of loadHint(h).matchAll(MARK_RE[kind])) {
      const w = raw.trim()
      if (w) m.set(w, (m.get(w) ?? new Set()).add(h))
    }
  return [...m].map(([w, s]) => [w, [...s]] as [string, string[]]).sort((a, b) => a[0].localeCompare(b[0], 'ko'))
}

export const hintedChars = (): Set<string> => {
  const s = new Set<string>()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX) && localStorage.getItem(k)) s.add(k.slice(PREFIX.length))
    }
  } catch {
    /* 저장 불가 환경은 빈 목록 */
  }
  return s
}

// 힌트 백업: 저장된 힌트를 읽기만 해서 파일 하나로 내려받음 (저장된 내용은 바꾸지 않음)
export const exportHints = (): number => {
  const hints: Record<string, string> = {}
  for (const h of [...hintedChars()].sort()) hints[h] = loadHint(h)
  const n = Object.keys(hints).length
  if (!n) return 0
  const d = new Date()
  const p = (x: number) => String(x).padStart(2, '0')
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
  const body = JSON.stringify({ app: 'hanja-ssiat', kind: 'hints', exported: d.toISOString(), count: n, hints }, null, 1)
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `hanja-hints-${stamp}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return n
}
