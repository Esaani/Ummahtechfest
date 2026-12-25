import { useCallback, useState } from 'react'

export default function SkeletonImage({ src, alt = '', className = '', imgClassName = 'object-cover', ...imgProps }) {
  // Load state is keyed to the src it belongs to, so a new src starts fresh
  // without an effect that could wipe out an onLoad that already fired
  // (cached images load before effects run, which left them invisible).
  const [status, setStatus] = useState({ src: null, state: 'idle' })
  const loaded = status.src === src && status.state === 'loaded'
  const errored = status.src === src && status.state === 'error'

  // Covers an image that finished loading before React attached onLoad.
  const imgRef = useCallback(
    (node) => {
      if (node && node.complete && node.naturalWidth > 0) {
        setStatus((prev) => (prev.src === src && prev.state === 'loaded' ? prev : { src, state: 'loaded' }))
      }
    },
    [src],
  )

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Skeleton — fades out once image loads */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-surface-container-high transition-opacity duration-300 ${
          loaded || errored ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {errored ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-on-surface-variant/70 text-3xl">broken_image</span>
          </div>
        ) : (
          <div className="absolute inset-0 -translate-x-full animate-skeleton-shimmer bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
        )}
      </div>
      {src && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${imgClassName} ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setStatus({ src, state: 'loaded' })}
          onError={() => setStatus({ src, state: 'error' })}
          {...imgProps}
        />
      )}
    </div>
  )
}
