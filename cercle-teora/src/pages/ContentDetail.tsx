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

  useEffect(() => {
    supabase.from('contents').select(CONTENT_SELECT).eq('id', id!).maybeSingle().then(({ data }) => setC(data as Content | null))
  }, [id])

  if (c === undefined) return <Spinner />
  if (!c) return <Page back="/bibliotheque"><Empty>Ce contenu n’est pas disponible.</Empty></Page>

  return (
    <Page back="/bibliotheque" eyebrow={`${t(`kind.${c.kind}`)}${c.theme ? ' · ' + c.theme.name : ''}`} title={c.title}>
      {c.audio_id && (
        <div>
          <AudioPlayer audioId={c.audio_id} title={c.title} duration={c.audio?.duration_seconds} />
          <p className="mt-2 text-center text-xs opacity-60">{t('player.streaming')}</p>
        </div>
      )}
      {c.body && <p className={c.kind === 'poesie' ? 'poem' : 'whitespace-pre-line leading-relaxed'}>{c.body}</p>}
    </Page>
  )
}
