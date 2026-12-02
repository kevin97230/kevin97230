import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Thread } from '../../components/Thread'
import { Page } from '../../components/ui'

export default function GuideEcouteFil() {
  const { memberId } = useParams()
  const [name, setName] = useState('')
  useEffect(() => {
    supabase.from('profiles').select('display_name,email').eq('id', memberId!).single()
      .then(({ data }) => setName(data?.display_name || data?.email || ''))
  }, [memberId])
  return (
    <Page back="/guide/ecoute" title={name} eyebrow="Fil d’écoute privé">
      <Thread memberId={memberId!} asGuide emptyText="Aucun message encore. Tu peux écrire en premier." />
    </Page>
  )
}
