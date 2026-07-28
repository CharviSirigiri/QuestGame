import { useEffect, useRef } from 'react'

// Adds .is-visible to an element the first time it scrolls into view.
// Pairs with the .reveal CSS class (opacity:0 -> reveal-up animation).
export function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-visible')
          observer.unobserve(el)
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return ref
}
