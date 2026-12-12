import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gradeLabel, type HanjaLite } from './types'
import { loadHint, saveHint } from './hints'
import HintText from './HintText'

export default function HanjaCard({ h, onOpen }: { h: HanjaLite; onOpen: () => void }) {
  const [hint, setHint] = useState(() => loadHint(h.h))
  const [editing, setEditing] = useState(false)
  const [shown, setShown] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = inputRef.current
    if (!editing || !el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [editing])

  // 가로는 고정, 글자가 늘어나면 세로로 늘어나게
  const autosize = () => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }
  useLayoutEffect(autosize, [editing])

  // 입력칸은 쓰는 동안 앱이 건드리지 않고(한글 조합이 꼬이지 않게), 다 쓴 뒤 한 번만 읽어 저장
  const commit = () => {
    const el = inputRef.current
    if (!el) return
    const v = el.value.replace(/\n/g, ' ').trim()
    setHint(v)
    saveHint(h.h, v)
    setEditing(false)
  }

  return (
    <div className="card-wrap">
      <div
        className="card"
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      >
        <button
          className={`icon hint-btn ${hint ? 'has' : ''}`}
          aria-label="연상 단어 입력"
          onClick={(e) => {
            e.stopPropagation()
            setEditing((v) => !v)
          }}
        >
          💡
        </button>
        <span className="hz big">{h.h}</span>
        <span className={`eum ${shown ? 'shown' : ''}`}>{shown ? h.e2 ? `${h.e}(${h.e2})` : h.e : '?'}</span>
        <span className="gr">{gradeLabel(h.gr)}</span>
        {hint && !editing && <HintText className="hint-text" text={hint} />}
        <button
          className={`icon eum-btn ${shown ? 'on' : ''}`}
          aria-label={shown ? '음 숨기기' : '음 보기'}
          onClick={(e) => {
            e.stopPropagation()
            setShown((v) => !v)
          }}
        >
          {shown ? '🙈' : '👁'}
        </button>
      </div>
      {editing && (
        <form
          className="hint-pop"
          onSubmit={(e) => {
            e.preventDefault()
            commit()
          }}
        >
          <textarea
            ref={inputRef}
            defaultValue={hint}
            rows={1}
            maxLength={60}
            placeholder="연상 단어"
            onInput={autosize}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                commit()
              }
            }}
            onBlur={commit}
          />
        </form>
      )}
    </div>
  )
}
