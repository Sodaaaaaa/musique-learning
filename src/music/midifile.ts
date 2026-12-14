// Écriture d'un fichier MIDI standard (format 0) à partir d'un enregistrement.
export interface RecEvent {
  t: number // secondes depuis le début
  on: boolean
  midi: number
  vel: number // 0..1
}

const vlq = (n: number) => {
  const bytes = [n & 0x7f]
  while ((n >>= 7)) bytes.unshift((n & 0x7f) | 0x80)
  return bytes
}

export function toMidiFile(events: RecEvent[], pedal: { t: number; down: boolean }[] = []): Uint8Array {
  const TPQ = 480
  const BPM = 120
  const ticks = (t: number) => Math.round((t * BPM * TPQ) / 60)
  type E = { tick: number; data: number[] }
  const evs: E[] = [
    ...events.map((e) => ({ tick: ticks(e.t), data: [e.on ? 0x90 : 0x80, e.midi, e.on ? Math.max(1, Math.round(e.vel * 127)) : 64] })),
    ...pedal.map((p) => ({ tick: ticks(p.t), data: [0xb0, 64, p.down ? 127 : 0] })),
  ].sort((a, b) => a.tick - b.tick)
  const track: number[] = [0, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20] // tempo 120
  let last = 0
  for (const e of evs) {
    track.push(...vlq(e.tick - last), ...e.data)
    last = e.tick
  }
  track.push(0, 0xff, 0x2f, 0)
  const len = track.length
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, TPQ >> 8, TPQ & 0xff]
  const trk = [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff]
  return new Uint8Array([...head, ...trk, ...track])
}
