import { LEXIQUE_MPINANZA, LEXIQUE_NOEUDS, MVILA, MVILA_KEYS } from '../lib/kituni'
import { Page } from '../components/ui'

/** Lexique kikongo – français : les astres (Mpinanza), les nœuds de la Lune et les 12 Mvila */
export default function Lexique() {
  return (
    <Page back="/ciel" eyebrow="Kikongo · français" title="Lexique du ciel">
      <section className="card">
        <p className="eyebrow mb-1">Les Mpinanza</p>
        <p className="mb-3 text-sm opacity-70">Les astres : le Soleil, la Lune, les planètes et la Terre.</p>
        <ul>
          {LEXIQUE_MPINANZA.map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-b border-eau-50 py-2 last:border-0 dark:border-nuit-800">
              <span className="w-7 shrink-0 text-center text-xl text-or-600 dark:text-or-400" aria-hidden>{m.symbole}{'︎'}</span>
              <span className="font-poesie text-xl">{m.kikongo}</span>
              <span className="ml-auto text-right text-sm">{m.francais}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-70">
          Lukazi, Nepitu et Nengilu sont appelées les Ba-Mpinanza transpersonnelles.
        </p>
      </section>

      <section className="card">
        <p className="eyebrow mb-1">Zita-Ngonda</p>
        <p className="mb-3 text-sm opacity-70">Les nœuds de la Lune.</p>
        <ul>
          {LEXIQUE_NOEUDS.map((n) => (
            <li key={n.id} className="flex items-center gap-3 border-b border-eau-50 py-2 last:border-0 dark:border-nuit-800">
              <span className="w-7 shrink-0 text-center text-xl text-or-600 dark:text-or-400" aria-hidden>{n.symbole}{'︎'}</span>
              <span>
                <span className="block font-poesie text-xl leading-tight">{n.kikongo}</span>
                <span className="block text-xs opacity-65">{n.sens}</span>
              </span>
              <span className="ml-auto text-right text-sm">{n.francais}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <p className="eyebrow mb-1">Les 12 Mvila</p>
        <p className="mb-3 text-sm opacity-70">Les signes du zodiaque, et l’animal de chaque Mvila.</p>
        <ul>
          {MVILA_KEYS.map((k) => (
            <li key={k} className="flex items-center gap-3 border-b border-eau-50 py-2 last:border-0 dark:border-nuit-800">
              <span>
                <span className="block font-poesie text-xl leading-tight">{MVILA[k].luvila}</span>
                <span className="block text-xs opacity-65">{MVILA[k].animal}</span>
              </span>
              <span className="ml-auto text-right">
                <span className="block text-sm">{MVILA[k].signe}</span>
                <span className="block text-xs opacity-65">{MVILA[k].dates}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-70">Les éléments : Tiya, le feu · Nto, la terre · Mpi, l’air · Masa, l’eau.</p>
      </section>

      <p className="text-center text-xs opacity-60">Source : Ki-Tuni</p>
    </Page>
  )
}
