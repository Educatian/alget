#!/usr/bin/env node
// Verification harness for ALGET. Run from the repo root:
//   node .claude/skills/verify-alget/scripts/alget.mjs <launch|doctor|drive <feature>|cleanup>
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, openSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../../..')
const FRONTEND = path.join(REPO, 'frontend')
const STATE_DIR = path.join(REPO, '.verify-alget')
const STATE_FILE = path.join(STATE_DIR, 'pids.json')
const EVIDENCE_ROOT = path.join(STATE_DIR, 'evidence')
const API = 'http://127.0.0.1:8000'
const WEB = process.env.ALGET_VERIFY_BASE || 'http://127.0.0.1:5179'
const isWin = process.platform === 'win32'
// Google Fonts is the only third-party origin the UI loads by design (index.html).
const ALLOWED_HOSTS = ['127.0.0.1:5179', '127.0.0.1:8000', 'localhost:8000', 'fonts.googleapis.com', 'fonts.gstatic.com']

async function probe(url) {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
        return { ok: res.ok, status: res.status, text: await res.text() }
    } catch (error) {
        return { ok: false, status: 0, text: String(error.cause?.code || error.message) }
    }
}

async function waitFor(url, label, timeoutMs = 120_000) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
        if ((await probe(url)).ok) return
        await new Promise((r) => setTimeout(r, 1000))
    }
    throw new Error(`${label} did not answer ${url} within ${timeoutMs / 1000}s (see ${STATE_DIR}/*.log)`)
}

function readState() {
    return existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : null
}

function start(name, command, args, cwd, env) {
    const log = openSync(path.join(STATE_DIR, `${name}.log`), 'w')
    const child = spawn(command, args, {
        cwd,
        env: { ...process.env, ...env },
        detached: true,
        stdio: ['ignore', log, log],
        windowsHide: true,
    })
    child.unref()
    return child.pid
}

async function launch() {
    if (readState()) throw new Error(`state file ${STATE_FILE} exists: run cleanup first`)
    for (const url of [`${API}/`, WEB]) {
        if ((await probe(url)).status !== 0) {
            throw new Error(`${url} is already answering. Something else owns the port; refusing to double-drive it.`)
        }
    }
    mkdirSync(STATE_DIR, { recursive: true })
    if (!existsSync(path.join(FRONTEND, 'node_modules'))) {
        throw new Error('frontend/node_modules missing: run `npm ci` in frontend/ first')
    }
    const api = start('api', 'python', ['-m', 'uvicorn', 'backend.server:app', '--host', '127.0.0.1', '--port', '8000'], REPO, {})
    // Spawn the server binaries directly, not through npm or a shell: a wrapper
    // PID exits on Windows and orphans the real server, so cleanup could not reach it.
    const vite = path.join(FRONTEND, 'node_modules', 'vite', 'bin', 'vite.js')
    const web = start('web', process.execPath, [vite, '--host', '127.0.0.1', '--port', '5179', '--strictPort'], FRONTEND, {
        VITE_E2E_AUTH_BYPASS: 'true',
    })
    writeFileSync(STATE_FILE, JSON.stringify({ api, web, startedAt: new Date().toISOString() }, null, 2))
    await waitFor(`${API}/api/book/inst-design/toc`, 'backend')
    await waitFor(WEB, 'vite')
    console.log(`ready: web ${WEB} (auth bypass, Supabase disabled), api ${API}; pids ${JSON.stringify({ api, web })}`)
}

async function doctor() {
    const state = readState()
    const toc = await probe(`${API}/api/book/inst-design/toc`)
    const index = await probe(`${API}/api/search/index`)
    const web = await probe(WEB)
    let sections = 0
    try { sections = (JSON.parse(index.text).items || JSON.parse(index.text)).length } catch { /* reported below */ }
    const bypass = web.ok ? (await probe(`${WEB}/src/lib/supabase.js`)).text.includes('"VITE_E2E_AUTH_BYPASS": "true"') : false
    const rows = [
        ['launched by this harness', Boolean(state), state ? `pids ${state.api}/${state.web}` : 'no state file'],
        ['api toc', toc.ok, `HTTP ${toc.status}`],
        ['api search index', sections > 0, `${sections} entries`],
        ['web', web.ok, `HTTP ${web.status} ${WEB}`],
        ['auth bypass on (no Supabase)', bypass, bypass ? 'VITE_E2E_AUTH_BYPASS=true in served env' : 'NOT bypassed: real Supabase may be in use'],
    ]
    for (const [name, ok, detail] of rows) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${detail})`)
    if (rows.some(([, ok]) => !ok)) process.exitCode = 1
}

function killTree(pid) {
    try {
        if (isWin) execFileSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' })
        else process.kill(-pid, 'SIGTERM')
        return 'killed'
    } catch {
        return 'already gone'
    }
}

async function cleanup() {
    const state = readState()
    if (!state) {
        console.log('nothing to clean: no state file')
        return
    }
    for (const name of ['api', 'web']) console.log(`${name} pid ${state[name]}: ${killTree(state[name])}`)
    await new Promise((r) => setTimeout(r, 1500))
    const stillUp = []
    for (const url of [`${API}/`, WEB]) if ((await probe(url)).status !== 0) stillUp.push(url)
    if (stillUp.length) {
        console.error(`still answering after kill: ${stillUp.join(', ')}. State file kept; find the owning PID before retrying.`)
        process.exitCode = 1
        return
    }
    rmSync(STATE_FILE)
    for (const log of ['api.log', 'web.log']) rmSync(path.join(STATE_DIR, log), { force: true })
    console.log(`ports 8000 and 5179 free; evidence kept in ${EVIDENCE_ROOT}`)
}

async function drive(feature) {
    const require = createRequire(path.join(FRONTEND, 'package.json'))
    const { chromium } = require('@playwright/test')
    const flows = (await import('./flows.mjs')).default
    const flow = flows[feature]
    if (!flow) throw new Error(`unknown feature "${feature}". Known: ${Object.keys(flows).join(', ')}`)

    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const outDir = path.join(EVIDENCE_ROOT, `${stamp}-${feature}`)
    mkdirSync(outDir, { recursive: true })

    const browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    const offOrigin = new Set()
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
    page.on('request', (r) => {
        const host = new URL(r.url()).host
        if (!ALLOWED_HOSTS.includes(host) && !r.url().startsWith('data:')) offOrigin.add(host)
    })
    await page.addInitScript(() => window.localStorage.setItem('alget_onboarding_completed_v1', 'done'))

    const steps = []
    let shots = 0
    const shot = async (name) => {
        const file = path.join(outDir, `${String(++shots).padStart(2, '0')}-${name}.png`)
        await page.screenshot({ path: file })
        return file
    }
    const check = (name, ok, detail = '') => {
        steps.push({ name, ok, detail })
        console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
    }

    try {
        await flow({ page, base: WEB, shot, check })
    } catch (error) {
        check('flow threw', false, error.message.split('\n')[0])
        await shot('failure').catch(() => {})
    } finally {
        await browser.close()
    }
    check('no off-origin requests (Supabase, prod API)', offOrigin.size === 0, [...offOrigin].join(', ') || 'local only')
    const summary = { feature, base: WEB, steps, browserErrors: errors, offOriginHosts: [...offOrigin] }
    writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(summary, null, 2))
    console.log(`browser errors: ${errors.length}${errors.length ? `\n  ${errors.slice(0, 5).join('\n  ')}` : ''}`)
    console.log(`evidence: ${outDir}`)
    if (steps.some((s) => !s.ok)) process.exitCode = 1
}

const [cmd, arg] = process.argv.slice(2)
const commands = { launch, doctor, cleanup, drive: () => drive(arg) }
if (!commands[cmd]) {
    console.error('usage: alget.mjs <launch|doctor|drive <feature>|cleanup>')
    process.exit(2)
}
commands[cmd]().catch((error) => {
    console.error(`error: ${error.message}`)
    process.exit(1)
})
