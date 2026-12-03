#!/usr/bin/env node
// Stampa le note (Markdown, italiano e inglese) della versione indicata (default: quella di package.json),
// prendendole da src/lib/releases.ts (serve Node 22.18 o successivo). Usato da .github/workflows/release.yml. Uso: node scripts/release-notes.mjs [versione]
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const version = process.argv[2] ?? JSON.parse(readFileSync('package.json', 'utf8')).version
// le novità sono TypeScript «cancellabile» (solo tipi): Node 22.18+ lo legge direttamente, senza compilatore né dipendenze
const mod = await import(pathToFileURL('src/lib/releases.ts').href)
const release = mod.RELEASES.find((r) => r.version === version)
if (!release) { console.error(`Nessuna voce in src/lib/releases.ts per la versione ${version}`); process.exit(1) }
const list = (items) => items.map((x) => `- ${x}`).join('\n')
console.log(`## Novità\n\n${list(release.it)}\n\n## What's new\n\n${list(release.en)}\n\n_Rilasciata il ${release.date}._`)
