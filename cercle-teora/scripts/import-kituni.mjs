// Prépare l'import des cours Ki-Tuni dans la base Tulu-Sonmèy.
//
//   node scripts/import-kituni.mjs <dossier connaissances du dépôt ki-ntuni> <dossier de sortie>
//
// Lit  <connaissances>/cours-texte/*.md  (texte page par page : « --- page N --- »)
// et   <connaissances>/config/correspondances.json,
// puis écrit un fichier SQL par cours dans <dossier de sortie> (à exécuter dans
// l'ordre, avec un rôle qui contourne la RLS : SQL Editor ou API de gestion).
// L'import est rejouable : chaque cours est remplacé, pas dupliqué.
//
// ⚠️ Ne jamais écrire la sortie dans ce dépôt : il est public, les cours sont privés.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'

const [src, out] = process.argv.slice(2)
if (!src || !out) {
  console.error('Usage : node scripts/import-kituni.mjs <connaissances> <dossier de sortie>')
  process.exit(1)
}
const repoRoot = resolve(new URL('..', import.meta.url).pathname, '..')
if (resolve(out).startsWith(repoRoot + '/')) {
  console.error('⛔ Le dossier de sortie est dans le dépôt public : choisis un dossier ailleurs.')
  process.exit(1)
}

// Noms d'origine des fichiers (connaissances/CLAUDE.md du dépôt ki-ntuni)
const ORIGIN = {
  '01': 'Introduction au Ki-Tuni.pdf',
  '02': 'Introduction aux 12 Mvila Kongo.pdf',
  '03': 'Les bases de l’analyse des Mvila.pdf',
  '04': 'Les Mpina-Nza.pdf',
  '05': 'Mpina-Nza dia Tuni.pdf',
  '06': 'Le Ki-Tuni et le Sceau Isfétique.pdf',
  '07': 'kongolo Ki-Tuni et Luzingu.pdf',
  '08': 'les-zina-dia-ba-mbazi.pdf',
  '09': 'COMMENT DECOUVRIR SON IDENTITE VERITABLE.pdf',
  '10': 'Dossier Ki-ntuni.pdf',
}

// Titres affichés (avec accents)
const TITLE = {
  '03': 'Les bases de l’analyse des Mvila',
  '06': 'Le Ki-Tuni et le Sceau isfétique',
  '09': 'Comment découvrir son identité véritable',
}

/** Littéral SQL sûr : $tag$…$tag$ avec un tag absent du texte */
function lit(text) {
  let tag
  do { tag = 'k' + randomBytes(6).toString('hex') } while (text.includes(`$${tag}$`))
  return `$${tag}$${text}$${tag}$`
}

/** Une page n'a d'intérêt que si elle contient de vrais mots */
const useful = (t) => (t.match(/\p{L}{3,}/gu) ?? []).length >= 3

const dir = join(src, 'cours-texte')
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))
mkdirSync(out, { recursive: true })

let total = 0
files.forEach((file, i) => {
  const md = readFileSync(join(dir, file), 'utf8')
  const base = file.replace(/\.md$/, '')
  const pdf = base + '.pdf'
  const numbered = base.match(/^(\d{2}) - (.+)$/)
  const scannedMatch = base.match(/^cours (\d+)$/)
  const title = numbered ? TITLE[numbered[1]] ?? numbered[2] : scannedMatch ? `Cours ${Number(scannedMatch[1])} (diapositives)` : base
  const origin = numbered ? ORIGIN[numbered[1]] ?? pdf : scannedMatch ? `cours ${Number(scannedMatch[1])}.pdf` : pdf
  const scanned = Boolean(scannedMatch)

  const parts = md.split(/^--- page (\d+) ---$/m)
  const pages = []
  for (let j = 1; j < parts.length; j += 2) {
    const page = Number(parts[j])
    const content = parts[j + 1].replace(/\s+$/g, '').replace(/^\n+/, '')
    if (content && useful(content)) pages.push({ page, content })
  }
  const pageCount = Math.max(0, ...pages.map((p) => p.page), parts.length > 1 ? Number(parts[parts.length - 2]) : 0)

  const course = `insert into public.kituni_courses (file_name, title, origin_title, scanned, page_count, position)
  values (${lit(pdf)}, ${lit(title)}, ${lit(origin)}, ${scanned}, ${pageCount}, ${i + 1})`
  const sql = ['begin;', `delete from public.kituni_courses where file_name = ${lit(pdf)};`]
  if (pages.length) {
    sql.push(`with c as (${course} returning id)\ninsert into public.kituni_pages (course_id, page, content) values`,
      pages.map((p) => `  ((select id from c), ${p.page}, ${lit(p.content)})`).join(',\n') + ';')
  } else {
    sql.push(course + ';')
  }
  sql.push('commit;')
  const name = `${String(i + 1).padStart(2, '0')}-cours.sql`
  writeFileSync(join(out, name), sql.join('\n') + '\n')
  total += pages.length
  console.log(`${name}  ${title} : ${pages.length} page(s)${scanned ? ' (OCR)' : ''}`)
})

// Correspondances vérifiées
const corr = JSON.parse(readFileSync(join(src, 'config', 'correspondances.json'), 'utf8'))
const rows = Object.entries(corr).map(([k, v]) => `  (${lit(k)}, ${lit(JSON.stringify(v))}::jsonb)`)
writeFileSync(join(out, '99-correspondances.sql'),
  `insert into public.kituni_reference (key, data) values\n${rows.join(',\n')}\n` +
  `on conflict (key) do update set data = excluded.data, imported_at = now();\n`)
console.log(`99-correspondances.sql  ${rows.length} entrée(s)`)
console.log(`Total : ${files.length} cours, ${total} pages.`)
