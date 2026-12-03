// React state over browser storage: every change is saved straight away (auto-save).
import { useEffect, useState } from 'react'
import { load, save, askToKeepData } from '@/lib/storage'

export function useStore() {
  const [first] = useState(() => load())
  const [state, setState] = useState(first.state)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => askToKeepData(), [])

  useEffect(() => {
    // Don't write back what was just read: if the saved data was damaged, it stays untouched
    // until something is actually changed.
    if (state === first.state) return
    setSaveFailed(!save(state))
  }, [state, first.state])

  return { state, setState, loadError: first.error, saveFailed }
}
