/**
 * generate-pdf.ts — gera o PDF do manual a partir do livro editorial
 * em pdf-livro/ (HTML + CSS exportados do Claude Design, fontes locais).
 *
 * Requer apenas Playwright com Chromium (131+, para as caixas de margem
 * do @page). Não precisa de servidor nem de `pnpm build`.
 *
 * Uso: pnpm pdf   (ou: tsx scripts/generate-pdf.ts)
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const BOOK        = resolve('pdf-livro/manual.html')
const OUTPUT_PATH = process.env['PDF_OUTPUT'] ?? 'dist/guia.pdf'
/** Espelho em public/ para `pnpm dev` servir /guia.pdf. */
const PUBLIC_COPY = 'public/guia.pdf'

async function main() {
  if (!existsSync(BOOK)) throw new Error(`Livro não encontrado: ${BOOK}`)
  console.log(`[pdf] Abrindo ${BOOK} ...`)

  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(`falhou: ${r.url()}`))

    await page.goto(pathToFileURL(BOOK).toString(), { waitUntil: 'load' })
    // Falha se alguma fonte não carregar: o Chromium trocaria por sans-serif em
    // silêncio e a paginação (e o índice) sairia errada.
    const notLoaded = await page.evaluate(async (families) => {
      const bad: string[] = []
      for (const f of families) {
        try {
          const faces = await document.fonts.load(`1em "${f}"`)
          if (faces.length === 0 || faces.some((x) => x.status !== 'loaded')) bad.push(f)
        } catch { bad.push(f) }
      }
      await document.fonts.ready
      return bad
    }, ['Anton', 'Inter', 'JetBrains Mono', 'Latin Modern Math'])
    if (notLoaded.length) throw new Error('Fontes não carregadas: ' + notLoaded.join(', '))
    if (errors.length) throw new Error('Erros no navegador:\n  ' + errors.join('\n  '))

    mkdirSync(dirname(OUTPUT_PATH), { recursive: true })
    await page.pdf({ path: OUTPUT_PATH, preferCSSPageSize: true, printBackground: true })
    console.log(`[pdf] PDF gerado → ${OUTPUT_PATH}`)
  } finally {
    await browser.close()
  }

  if (OUTPUT_PATH !== PUBLIC_COPY) {
    mkdirSync(dirname(PUBLIC_COPY), { recursive: true })
    copyFileSync(OUTPUT_PATH, PUBLIC_COPY)
    console.log(`[pdf] Espelhado em ${PUBLIC_COPY}`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
