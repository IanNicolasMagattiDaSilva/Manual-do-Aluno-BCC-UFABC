/**
 * check-pdf.ts — verifica o PDF gerado (dist/guia.pdf).
 * Uso: pnpm pdf:check   (depois de pnpm pdf)
 *
 * Confere: arquivo íntegro (%PDF / %%EOF), tamanho plausível e, principalmente,
 * que os números de página do índice (escritos à mão em pdf-livro/manual.html)
 * batem com a página onde cada parte e cada seção realmente cai no PDF.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'

const OUTPUT_PATH = process.env['PDF_OUTPUT'] ?? 'dist/guia.pdf'
const BOOK_PATH   = 'pdf-livro/manual.html'
const MIN_BYTES   = 20_000

const errors: string[] = []
const fail = (m: string) => errors.push(m)

if (!existsSync(OUTPUT_PATH)) {
  console.error(`[pdf:check] ${OUTPUT_PATH} não existe. Rode "pnpm pdf" antes.`)
  process.exit(1)
}

const buf  = readFileSync(OUTPUT_PATH)
const size = statSync(OUTPUT_PATH).size
const head = buf.subarray(0, 8).toString('latin1')
const tail = buf.subarray(Math.max(0, buf.length - 1024)).toString('latin1')

if (!head.startsWith('%PDF-'))         fail('Cabeçalho %PDF- ausente: arquivo não é um PDF.')
if (!tail.trimEnd().endsWith('%%EOF')) fail('Marcador %%EOF ausente: PDF truncado.')
if (size < MIN_BYTES)                  fail(`PDF muito pequeno (${size} bytes < ${MIN_BYTES}).`)

/** minúsculas, sem acento e só letras/dígitos: casa texto do PDF com o do HTML. */
const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

interface TocEntry { kind: 'parte' | 'secao'; id: string; title: string; part: string; page: number }

/** Lê do HTML as partes e seções do índice, com o número de página declarado. */
function readToc(html: string): TocEntry[] {
  const toc = html.slice(html.indexOf('<section class="toc"'), html.indexOf('</section>', html.indexOf('<section class="toc"')))
  const out: TocEntry[] = []
  const re = /<span class="n"[^>]*>PARTE (\d)<\/span><b>([^<]*)<\/b><span class="pg">(\d+)<\/span>|<li><a href="#s(\d)-[^"]*"><span class="sn">([\d.]+)<\/span><span class="st">([^<]*)<\/span><span class="dots"><\/span><span class="pg">(\d+)<\/span>/g
  for (const m of toc.matchAll(re)) {
    const decode = (s: string) => s.replace(/&amp;/g, '&')
    if (m[1]) out.push({ kind: 'parte', id: m[1], title: decode(m[2]!), part: m[1], page: Number(m[3]) })
    else      out.push({ kind: 'secao', id: m[5]!, title: decode(m[6]!), part: m[4]!, page: Number(m[7]) })
  }
  return out
}

/** Texto de uma página: itens normalizados (um item = um trecho do PDF) e o texto todo colado. */
interface PageText { items: Set<string>; joined: string }

async function pageTexts(): Promise<PageText[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise
  const texts: PageText[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent()
    const items = content.items.map((it) => norm('str' in it ? it.str : ''))
    texts.push({ items: new Set(items), joined: items.join('') })
  }
  return texts
}

const texts = await pageTexts()
const toc   = readToc(readFileSync(BOOK_PATH, 'utf8'))
if (toc.length === 0) fail(`Nenhuma entrada de índice encontrada em ${BOOK_PATH}.`)

const tocPage = texts.findIndex((t) => t.items.has('indice')) + 1 || 2
let cursor = tocPage + 1
const parts = [...new Set(toc.map((e) => e.part))].sort() // o índice lista 1, 3, 2 (colunas)

for (const p of parts) {
  const secs = toc.filter((e) => e.kind === 'secao' && e.part === p)
  const parte = toc.find((e) => e.kind === 'parte' && e.part === p)
  // A abertura é a primeira página que lista os títulos de todas as seções da parte.
    const opener = texts.findIndex((t, i) => i + 1 >= cursor && secs.every((s) => t.joined.includes(norm(s.title)))) + 1
  if (!opener) { fail(`Parte ${p}: abertura não encontrada no PDF (faltam: ${secs.filter((s) => !texts.some((t) => t.joined.includes(norm(s.title)))).map((s) => s.title).join('; ')}).`); continue }
  if (parte && parte.page !== opener) fail(`Parte ${p}: índice diz p.${parte.page}, mas a abertura está na p.${opener}.`)
  cursor = opener + 1
  for (const s of secs) {
    // O título (h2) e o selo com o número são itens separados na mesma página.
    const found = texts.findIndex((t, i) => i + 1 >= cursor && t.items.has(norm(s.id)) && t.items.has(norm(s.title))) + 1
    if (!found) { fail(`Seção ${s.id} "${s.title}": não encontrada no PDF.`); continue }
    if (s.page !== found) fail(`Seção ${s.id} "${s.title}": índice diz p.${s.page}, mas cai na p.${found}.`)
    cursor = found
  }
}

console.log(`[pdf:check] ${OUTPUT_PATH}: ${(size / 1024).toFixed(0)} KB, ${texts.length} páginas, ${toc.length} entradas de índice conferidas.`)

if (errors.length) {
  for (const e of errors) console.error(`[pdf:check] ✗ ${e}`)
  process.exit(1)
}
console.log('[pdf:check] ✓ OK')
