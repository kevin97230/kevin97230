import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Thread } from '../components/Thread'
import { Page } from '../components/ui'

export default function Ecoute() {
  const { t, session } = useAuth()
  return (
    <Page title={t('ecoute.title')}>
      <div className="rounded-3xl bg-eau-100/60 p-4 text-sm leading-relaxed dark:bg-nuit-800">
        <p>{t('ecoute.notice')}</p>
        <Link to="/crise" className="mt-2 inline-block font-medium text-rose-700 underline dark:text-rose-300">{t('ecoute.crisis')} →</Link>
      </div>
      {session && <Thread memberId={session.user.id} asGuide={false} emptyText={t('ecoute.empty')} />}
    </Page>
  )
}
