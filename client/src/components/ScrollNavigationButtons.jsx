import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

function ScrollNavigationButtons() {
  const [controlsVisible, setControlsVisible] = useState(true)
  const [showScrollUp, setShowScrollUp] = useState(false)
  const [showScrollDown, setShowScrollDown] = useState(false)

  useEffect(() => {
    let hideTimer

    const updatePositions = () => {
      const historyHeader = document.querySelector('.history-section-header')
      const fixedHeader = document.querySelector('.topbar')
      const headerBottom = fixedHeader?.getBoundingClientRect().bottom || 0
      const scrolledPastHeading =
        historyHeader && historyHeader.getBoundingClientRect().bottom <= headerBottom
      const pageBottom = document.documentElement.scrollHeight
      const reachedBottom =
        window.scrollY + window.innerHeight >= pageBottom - 1
      const sectionHasPassed = Boolean(scrolledPastHeading)

      setShowScrollUp(sectionHasPassed)
      setShowScrollDown(sectionHasPassed && !reachedBottom)
    }

    const hideControlsAfterIdle = () => {
      window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(() => setControlsVisible(false), 2000)
    }

    const handleScroll = () => {
      setControlsVisible(true)
      updatePositions()
      hideControlsAfterIdle()
    }

    updatePositions()
    hideControlsAfterIdle()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', updatePositions)
    const bodyResizeObserver = new ResizeObserver(updatePositions)
    bodyResizeObserver.observe(document.body)
    return () => {
      window.clearTimeout(hideTimer)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', updatePositions)
      bodyResizeObserver.disconnect()
    }
  }, [])

  if (!controlsVisible || (!showScrollUp && !showScrollDown)) return null

  return (
    <div className="scroll-controls" role="group" aria-label="Page scroll controls">
      {showScrollUp && (
        <button
          className="scroll-control-button scroll-to-top"
          type="button"
          aria-label="Scroll to top"
          title="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp size={17} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
      {showScrollDown && (
        <button
          className="scroll-control-button scroll-to-bottom"
          type="button"
          aria-label="Scroll to bottom"
          title="Scroll to bottom"
          onClick={() =>
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: 'smooth',
            })
          }
        >
          <ChevronDown size={17} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default ScrollNavigationButtons
