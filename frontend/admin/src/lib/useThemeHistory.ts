import { useCallback, useEffect, useReducer } from 'react'
import type { RestaurantTheme } from './theme'

const MAX_HISTORY = 20

interface State {
  past: RestaurantTheme[]
  present: RestaurantTheme
  future: RestaurantTheme[]
}

type Action =
  | { type: 'set'; payload: RestaurantTheme }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; payload: RestaurantTheme }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'set': {
      // Aynan bir xil obyekt bo'lsa, hech narsa qilmaymiz
      if (JSON.stringify(state.present) === JSON.stringify(action.payload)) {
        return state
      }
      const newPast = [...state.past, state.present].slice(-MAX_HISTORY)
      return {
        past: newPast,
        present: action.payload,
        future: [], // har yangi o'zgartirish redo'ni tozalaydi
      }
    }
    case 'undo': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      }
    }
    case 'redo': {
      if (state.future.length === 0) return state
      const next = state.future[0]
      return {
        past: [...state.past, state.present],
        present: next,
        future: state.future.slice(1),
      }
    }
    case 'reset': {
      return { past: [], present: action.payload, future: [] }
    }
    default:
      return state
  }
}

export function useThemeHistory(initial: RestaurantTheme) {
  const [state, dispatch] = useReducer(reducer, {
    past: [],
    present: initial,
    future: [],
  } as State)

  const set = useCallback((next: RestaurantTheme) => {
    dispatch({ type: 'set', payload: next })
  }, [])

  const patch = useCallback((delta: Partial<RestaurantTheme>) => {
    dispatch({ type: 'set', payload: { ...state.present, ...delta } })
  }, [state.present])

  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [])
  const reset = useCallback((to: RestaurantTheme) => {
    dispatch({ type: 'reset', payload: to })
  }, [])

  // Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) dispatch({ type: 'redo' })
        else dispatch({ type: 'undo' })
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault()
        dispatch({ type: 'redo' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return {
    theme: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    set,
    patch,
    undo,
    redo,
    reset,
  }
}
