import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'

/** Scrive in dist/sw.js un identificatore di questa build: senza, il file sarebbe identico a ogni rilascio e il browser non vedrebbe l'aggiornamento. */
const stampServiceWorker = (): Plugin => ({
  name: 'stamp-service-worker',
  apply: 'build',
  closeBundle() {
    const file = 'dist/sw.js'
    if (!existsSync(file)) return
    const build = (process.env.GITHUB_SHA ?? '').slice(0, 7) || Date.now().toString(36)
    writeFileSync(file, readFileSync(file, 'utf8').replace('__BUILD__', build))
  },
})

/** GitHub Pages serve 404.html per gli indirizzi sconosciuti: con una copia di index.html l'app si apre comunque. */
const copyIndexTo404 = (): Plugin => ({
  name: 'copy-index-to-404',
  apply: 'build',
  closeBundle() {
    if (existsSync('dist/index.html')) copyFileSync('dist/index.html', 'dist/404.html')
  },
})

// base relativa: funziona su GitHub Pages (/nome-repo/) e in locale senza configurazione.
export default defineConfig({
  base: './',
  plugins: [react(), stampServiceWorker(), copyIndexTo404()],
  test: { environment: 'node' },
})
