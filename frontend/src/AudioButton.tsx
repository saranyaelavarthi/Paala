import { useRef, useState } from 'react'
import { useLang } from './lib/i18n'

// A large play/pause button for the Hindi voice note. The real <audio> element is hidden.
// If the phone cannot play it, the normal audio bar is shown instead.
export default function AudioButton({ src }: { src: string }) {
  const { t } = useLang()
  const ref = useRef<HTMLAudioElement>(null)
  const [dur, setDur] = useState<number | null>(null)
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  if (failed) return <audio controls className="w-full" src={src} aria-label={t('listen')}>{t('listen')}</audio>

  const readDuration = () => {
    const d = ref.current?.duration
    setDur(d && Number.isFinite(d) ? Math.max(1, Math.round(d)) : null)
  }
  const toggle = () => {
    const a = ref.current
    if (!a) return
    if (a.paused) a.play().catch(() => setFailed(true))
    else a.pause()
  }
  const label = t(playing ? 'pauseVoice' : 'playVoice').replace(/\s*\(\{n\}s\)/, dur ? ` (${dur}s)` : '')
  const pct = dur ? Math.min(100, (pos / dur) * 100) : 0

  return (
    <>
      <audio
        ref={ref} src={src} preload="metadata" hidden
        onLoadedMetadata={readDuration} onDurationChange={readDuration}
        onTimeUpdate={() => setPos(ref.current?.currentTime ?? 0)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setPos(0) }}
        onError={() => setFailed(true)}
      />
      <button type="button" aria-pressed={playing} onClick={toggle} className="btn relative block overflow-hidden bg-green-700 text-center text-white">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-white/25" style={{ width: `${pct}%` }} />
        <span className="relative">{label}</span>
      </button>
    </>
  )
}
