/**
 * check-pdf.ts — verifica o PDF gerado (dist/guia.pdf).
 * Uso: pnpm pdf:check   (depois de pnpm pdf)
 *
 * Confere: arquivo existe, é um PDF íntegro (cabeçalho %PDF e %%EOF),
 * tem tamanho plausível e exatamente 28 páginas (as do índice do livro).
 */
import { existsSync, readFileSync, statSync } from 'node:fs'

const OUTPUT_PATH = process.env['PDF_OUTPUT'] ?? 'dist/guia.pdf'
const MIN_BYTES   = 20_000

const errors: string[] = []
const fail = (m: string) => errors.push(m)

if (!existsSync(OUTPUT_PATH)) {
  console.error(`[pdf:check] ${OUTPUT_PATH} não existe. Rode "pnpm pdf" antes.`)
  process.exit(1)
}

const buf  = readFileSync(OUTPUT_PATH)
const size = statSync(OUTPUT_PATH).size
const text = buf.toString('latin1')

if (!text.startsWith('%PDF-'))            fail('Cabeçalho %PDF- ausente: arquivo não é um PDF.')
if (!text.trimEnd().endsWith('%%EOF'))    fail('Marcador %%EOF ausente: PDF truncado.')
if (size < MIN_BYTES)                     fail(`PDF muito pequeno (${size} bytes < ${MIN_BYTES}).`)

const pages    = (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length
const expected = 28 // livro em pdf-livro/ (capa, índice, 3 aberturas e o conteúdo)
if (pages !== expected)   fail(`PDF tem ${pages} páginas, esperado ${expected} (o índice em pdf-livro/ depende disso).`)

console.log(`[pdf:check] ${OUTPUT_PATH}: ${(size / 1024).toFixed(0)} KB, ${pages} páginas (esperado ${expected}).`)

if (errors.length) {
  for (const e of errors) console.error(`[pdf:check] ✗ ${e}`)
  process.exit(1)
}
console.log('[pdf:check] ✓ OK')
