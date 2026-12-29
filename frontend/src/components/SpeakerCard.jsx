import SkeletonImage from './SkeletonImage'
import SpeakerSocials from './SpeakerSocials'
import { speakerTag } from '../config/speakerGroups'

/** Lime-framed speaker photo with name and role below (design prototype). */
export default function SpeakerCard({ speaker, onClick, className = '', showSocials = false }) {
  const image = speaker.image || speaker.img || ''
  const tag = speakerTag(speaker)
  return (
    <div className={`self-start ${className}`}>
    <button
      type="button"
      onClick={onClick}
      className="group relative block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
      aria-label={`View bio for ${speaker.name}`}
    >
      <div className="relative border-[3px] border-primary-fixed bg-white">
        <span className="absolute -top-[6px] -left-[6px] w-3 h-3 bg-primary-fixed" aria-hidden="true" />
        <span className="absolute -top-[6px] -right-[6px] w-3 h-3 bg-primary-fixed" aria-hidden="true" />
        <span className="absolute -bottom-[6px] -left-[6px] w-3 h-3 bg-primary-fixed" aria-hidden="true" />
        <span className="absolute -bottom-[6px] -right-[6px] w-3 h-3 bg-primary-fixed" aria-hidden="true" />
        <div className="relative overflow-hidden aspect-square w-full">
          <SkeletonImage
            src={image || undefined}
            alt={speaker.name}
            className="w-full h-full"
            imgClassName="object-cover object-top"
            loading="lazy"
          />
        </div>
      </div>
      <div className="pt-4 text-center">
        <h4 className="font-headline text-base md:text-lg font-bold text-primary mb-1 group-hover:text-primary-ink transition-colors duration-300">{speaker.name}</h4>
        <p className="text-sm text-on-surface-variant">{speaker.role}</p>
        {tag && (
          <span className="inline-block mt-2 bg-forest text-primary-fixed px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest">{tag}</span>
        )}
      </div>
    </button>
    {showSocials && <SpeakerSocials speaker={speaker} />}
    </div>
  )
}
