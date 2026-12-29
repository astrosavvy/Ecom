import { useLayoutEffect } from 'react'

export default function useGuideLayout(main, screen) {
  useLayoutEffect(() => {
    const root = main.current
    if (!root) return undefined
    const conversation = root.querySelector('.guide-conversation')
    const content = root.querySelector('.guide-chat-content')
    let frame
    function measure() {
      const viewportHeight = window.visualViewport?.height || window.innerHeight
      const page = root.closest('.guide-page')
      page.style.setProperty('--guide-viewport-height', `${viewportHeight}px`)
      if (window.matchMedia('(min-width: 960px)').matches) {
        root.style.removeProperty('--guide-stage-height')
        return
      }
      // On mobile (< 960px), keep the top 60% of the viewport for the Aster hero stage
      // so interactive buttons always start cleanly after 60%.
      if (!conversation) {
        root.style.removeProperty('--guide-stage-height')
        return
      }
      const nav = root.querySelector('.guide-page__top')
      const pageStyle = getComputedStyle(page)
      const topPad = parseFloat(pageStyle.paddingTop) || 0
      const navHeight = nav ? nav.offsetHeight : 0
      const heroTarget = Math.max(260, Math.round(viewportHeight * 0.60 - topPad - navHeight))
      root.style.setProperty('--guide-stage-height', `${heroTarget}px`)
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) }
    const observer = new ResizeObserver(schedule)
    ;[root, content].filter(Boolean).forEach(element => observer.observe(element))
    window.visualViewport?.addEventListener('resize', schedule)
    measure()
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.visualViewport?.removeEventListener('resize', schedule) }
  }, [main, screen])
}
