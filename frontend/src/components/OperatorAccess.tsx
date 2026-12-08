import { useRef, useState, type FormEvent } from 'react'
import { hasOperatorToken, setOperatorToken, type AppMeta } from '../api'
import './operator-access.css'

export function OperatorAccess({ mode }: { mode?: AppMeta['mutation_authentication'] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [hasToken, setHasToken] = useState(hasOperatorToken)
  if (mode !== 'operator_token') return null

  function save(event: FormEvent) {
    event.preventDefault()
    const token = input.current?.value.trim()
    if (!token) return
    setOperatorToken(token)
    setHasToken(true)
    dialog.current?.close()
  }

  return <div className="operator-access">
    <button type="button" className="ghost operator-trigger" aria-label="Operator access" aria-haspopup="dialog"
      title="Operator access" onClick={() => { dialog.current?.showModal(); input.current?.focus() }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
      </svg><span>Operator access</span>
    </button>
    <dialog ref={dialog} className="operator-dialog" aria-labelledby="operator-access-title"
      onClose={() => { if (input.current) input.current.value = '' }}>
      <form onSubmit={save}>
        <h2 id="operator-access-title">Operator access</h2>
        <p>{hasToken ? 'A token is set for this tab. Enter a new token to replace it.' : 'Enter your RepoPulse operator token to run scans and sync the catalog.'} Reloading the page clears it.</p>
        <label htmlFor="operator-token">Operator token</label>
        <input ref={input} id="operator-token" type="password" required pattern={'.*\\S.*'} autoComplete="off" spellCheck={false} />
        <div className="operator-actions">
          {hasToken && <button type="button" className="ghost" onClick={() => {
            setOperatorToken(''); setHasToken(false); dialog.current?.close()
          }}>Clear token</button>}
          <button type="button" className="ghost" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit">Use token</button>
        </div>
      </form>
    </dialog>
  </div>
}
