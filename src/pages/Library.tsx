import { useEffect, useState } from 'react'
import { PIECES, pieceById } from '../data/pieces'
import { pieceToMusicXml } from '../music/musicxml'
import { go } from '../router'
import { deleteImportedScore, importScore, loadImportedScore, recordExercise, useStore } from '../store'
import { ScorePlayer } from '../components/ScorePlayer'
import { Stars } from '../components/Stars'

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    // .mxl = MusicXML compressé (zip) : OSMD le lit sous forme de chaîne binaire.
    if (file.name.toLowerCase().endsWith('.mxl')) r.readAsBinaryString(file)
    else r.readAsText(file)
  })
}

const LEVEL_NAMES: Record<number, string> = {
  1: 'premiers pas',
  2: 'position de Do',
  3: 'rythme',
  4: 'toute l’octave',
  5: 'deux mains, nouvelles positions',
  6: 'rythmes avancés, gammes',
  7: 'accompagnements, mineur',
  8: 'répertoire classique',
  9: 'intermédiaire',
  10: 'avancé',
}

export function LibraryPage() {
  const s = useStore()
  const [err, setErr] = useState('')

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const content = await readFile(file)
      const title = file.name.replace(/\.(musicxml|xml|mxl)$/i, '')
      const id = await importScore(title, content)
      go(`/morceau/${id}`)
    } catch (ex) {
      setErr(String(ex))
    }
  }

  return (
    <div className="page">
      <h1>Bibliothèque</h1>
      <h2>Morceaux du parcours</h2>
      {[...new Set(PIECES.map((p) => p.level))].sort((a, b) => a - b).map((lvl) => (
        <section key={lvl}>
          <h3 className="level-title">Niveau {lvl} <span className="muted small">· {LEVEL_NAMES[lvl] ?? ''}</span></h3>
          <div className="grid">
            {PIECES.filter((p) => p.level === lvl).map((p) => (
              <button key={p.id} className="card tile piece" onClick={() => go(`/morceau/${p.id}`)}>
                <h3>{p.title}</h3>
                <p className="muted small">{p.composer}</p>
                {p.description && <p className="small">{p.description}</p>}
                <Stars n={s.pieces[p.id]?.stars ?? 0} />
              </button>
            ))}
          </div>
        </section>
      ))}

      <h2>Mes partitions</h2>
      <p className="muted small">
        Importe un fichier MusicXML (.musicxml, .xml ou .mxl), par exemple exporté depuis MuseScore. Il reste <strong>privé</strong> : enregistré dans ce navigateur et, si tu es connecté, dans ton espace personnel (toi seul y as accès). Rien n’est publié.
      </p>
      <label className="btn">
        ⬆ Importer une partition
        <input type="file" accept=".xml,.musicxml,.mxl" onChange={onImport} hidden />
      </label>
      {err && <p className="error">{err}</p>}
      <div className="grid">
        {s.imported.map((p) => (
          <div key={p.id} className="card tile piece">
            <h3>{p.title}</h3>
            <p className="muted small">Ajoutée le {new Date(p.addedAt).toLocaleDateString('fr-FR')}</p>
            <Stars n={s.pieces[p.id]?.stars ?? 0} />
            <div className="actions">
              <button className="btn primary" onClick={() => go(`/morceau/${p.id}`)}>Jouer</button>
              <button className="btn" onClick={() => confirm(`Supprimer « ${p.title} » ?`) && deleteImportedScore(p.id)}>Supprimer</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PiecePage({ id }: { id: string }) {
  const s = useStore()
  const builtin = pieceById(id)
  const imported = s.imported.find((x) => x.id === id)
  const [xml, setXml] = useState<string | null>(builtin ? pieceToMusicXml(builtin) : null)

  useEffect(() => {
    if (!builtin && imported) loadImportedScore(id).then((c) => setXml(c ?? ''))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!builtin && !imported) return <div className="page"><p>Morceau introuvable.</p></div>
  const title = builtin?.title ?? imported!.title
  const stats = s.pieces[id]

  return (
    <div className="page">
      <p className="crumbs"><a href="#/bibliotheque">← Bibliothèque</a></p>
      <h1>{title}</h1>
      {stats && <p className="muted"><Stars n={stats.stars} /> Meilleur score {Math.round(stats.best * 100)} % · joué {stats.plays} fois</p>}
      {xml === null ? <p className="muted">Chargement…</p> : xml === '' ? <p className="error">Fichier introuvable dans ce navigateur.</p> : (
        <ScorePlayer
          xml={xml}
          tempo={builtin?.tempo}
          initialHands={builtin && !builtin.lh ? 'right' : 'both'}
          onFinish={(r) => recordExercise({ pieceId: id, accuracy: r.accuracy })}
        />
      )}
    </div>
  )
}
