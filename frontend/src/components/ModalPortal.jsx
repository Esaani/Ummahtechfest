import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// Draws a pop-up directly on <body>, above the header and footer, and holds the page still behind it.
export default function ModalPortal({ children }) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
  return createPortal(children, document.body)
}
