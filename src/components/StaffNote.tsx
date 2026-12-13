// Affiche une seule note sur une portée (exercices de lecture).
import { useEffect, useRef } from 'react'
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay'
import { singleNoteXml } from '../music/musicxml'
import { splitClef } from '../music/notes'

export function StaffNote({ note, state }: { note: string; state?: 'good' | 'bad' | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const osmd = useRef<OpenSheetMusicDisplay | null>(null)

  useEffect(() => {
    if (!osmd.current) {
      osmd.current = new OpenSheetMusicDisplay(ref.current!, {
        autoResize: false,
        backend: 'svg',
        drawTitle: false,
        drawPartNames: false,
        drawMeasureNumbers: false,
        drawingParameters: 'compacttight',
      })
    }
    // Gravure plus petite dans les vignettes étroites (illustrations des leçons sur téléphone).
    const w = ref.current?.clientWidth ?? 240
    osmd.current.Zoom = w < 130 ? 1.05 : w < 180 ? 1.4 : 1.8
    const [pitch, clef] = splitClef(note)
    let cancelled = false
    osmd.current.load(singleNoteXml(pitch, clef)).then(() => {
      if (!cancelled) osmd.current!.render()
    })
    return () => {
      cancelled = true
    }
  }, [note])

  return <div className={`staff-note ${state ?? ''}`} ref={ref} />
}
