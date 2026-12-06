import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { CONTENT_SELECT, type Content } from '../lib/types'
import { AudioPlayer } from '../components/AudioPlayer'
import { Empty, Page, Spinner } from '../components/ui'

export default function ContentDetail() {
  const { id } = useParams()
  const { t } = useAuth()
  const [c, setC] = useState<Content | null | undefined>(undefined)
  const [valide, setValide] = useState('')

  useEffect(() => {
    supabase.from('contents').select(CONTENT_SELECT).eq('id', id!).maybeSingle().then(({ data }) => setC(data as Content | null))
  }, [id])

  // Une méditation du parcours écoutée jusqu'au bout depuis la Bibliothèque valide aussi le jour
  const fin = c?.parcours_etape ? () => {
    supabase.rpc('parcours_valider', { p_content_id: c.id }).then(({ data }) => {
      const r = data as { valide?: boolean; faits?: number } | null
      if (r?.valide) setValide(`✓ Méditation du jour validée dans le parcours (jour ${r.faits} sur 7).`)
    }, () => undefined)
  } : undefined

  if (c === undefined) return <Spinner />
  if (!c) return <Page back="/bibliotheque"><Empty>Ce contenu n’est pas disponible.</Empty></Page>

  return (
    <Page back="/bibliotheque" eyebrow={`${t(`kind.${c.kind}`)}${c.theme ? ' · ' + c.theme.name : ''}`} title={c.title}>
      {c.audio_id && (
        <div>
          <AudioPlayer audioId={c.audio_id} title={c.title} duration={c.audio?.duration_seconds} onEnded={fin} />
          {valide && <p className="mt-3 rounded-2xl bg-eau-50 px-4 py-3 text-sm text-eau-800 dark:bg-nuit-800 dark:text-eau-100">{valide}</p>}
          <p className="mt-2 text-center text-xs opacity-60">{t('player.streaming')}</p>
        </div>
      )}
      {c.body && <p className={c.kind === 'poesie' ? 'poem' : 'whitespace-pre-line leading-relaxed'}>{c.body}</p>}
    </Page>
  )
}
