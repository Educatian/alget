// One flow per feature file in ../features/. Each flow drives the real UI and
// asserts the end state a learner would see. Keys are the `drive <feature>` names.

const SECTION = '/book/inst-design/01/01'

async function openSection(page, base, route = SECTION) {
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /Mark as Complete|Section Completed/ }).first().waitFor()
}

export default {
    async 'course-chooser'({ page, base, shot, check }) {
        await page.goto(`${base}/`, { waitUntil: 'networkidle' })
        check('landing renders title', /Generative Intelligent Textbook/i.test(await page.locator('body').innerText()))
        await shot('landing')
        await page.goto(`${base}/learn`, { waitUntil: 'networkidle' })
        const select = page.locator('form select').first()
        check('pathway unlock form shown on /learn', await select.isVisible())
        await shot('learn-locked')
    },

    async reader({ page, base, shot, check }) {
        await openSection(page, base)
        const body = await page.locator('body').innerText()
        check('section narrative rendered', !/Section Not Found|Failed to load/i.test(body) && body.length > 2000, `${body.length} chars`)
        await shot('section-open')

        await page.getByRole('button', { name: 'Mark as Complete' }).first().click()
        await page.getByRole('button', { name: 'Section Completed' }).first().waitFor()
        const streak = await page.evaluate(() => window.localStorage.getItem('alget_completion_streak'))
        check('completion recorded in streak store', /"count":\s*1/.test(streak || ''), streak || 'missing')
        check('completion toast shown', await page.getByText(/Section complete/).first().isVisible().catch(() => false))
        await shot('marked-complete')

        const next = page.getByRole('button', { name: /^Next section:/ }).first()
        const nextLabel = await next.getAttribute('aria-label')
        await next.click()
        await page.waitForURL((url) => url.pathname !== SECTION)
        check('next-section navigation', new URL(page.url()).pathname !== SECTION, `${nextLabel} -> ${new URL(page.url()).pathname}`)
        await shot('next-section')
    },

    async 'global-search'({ page, base, shot, check }) {
        await openSection(page, base)
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
        const dialog = page.getByRole('dialog', { name: 'Search ALGET' })
        await dialog.waitFor()
        check('Ctrl/Cmd+K opens search dialog', await dialog.isVisible())
        await page.getByRole('textbox', { name: 'Search query' }).fill('rubric')
        const results = page.getByRole('option')
        await results.first().waitFor()
        const count = await results.count()
        check('query returns ranked results', count > 0, `${count} results for "rubric"`)
        await shot('search-results')
        const before = new URL(page.url()).pathname
        await page.keyboard.press('Enter')
        await page.waitForURL((url) => url.pathname !== before)
        check('Enter navigates to top result', /^\/book\//.test(new URL(page.url()).pathname), new URL(page.url()).pathname)
        await shot('search-navigated')
    },

    async 'support-rail'({ page, base, shot, check }) {
        await openSection(page, base)
        const toggle = page.getByRole('button', { name: /Open support rail|Close support rail/ }).first()
        if ((await toggle.getAttribute('aria-label')) === 'Open support rail') await toggle.click()
        const rail = page.locator('aside[aria-hidden="false"]')
        await rail.getByRole('button', { name: 'Explain', exact: true }).waitFor({ timeout: 15_000 })
        for (const tab of ['Explain', 'Reframe', 'Practice', 'Ask']) {
            check(`rail tab "${tab}" present`, await rail.getByRole('button', { name: tab, exact: true }).isVisible())
        }
        await shot('rail-open')
        await rail.getByRole('button', { name: 'Ask', exact: true }).click()
        const ask = rail.getByPlaceholder(/Type your question/)
        check('Ask tab shows tutor launcher input', await ask.isVisible())
        await shot('rail-ask')
    },

    async 'brain-network'({ page, base, shot, check }) {
        await openSection(page, base)
        await page.getByRole('button', { name: 'Open chapter brain network' }).first().click()
        const graph = page.getByRole('img', { name: /Concept knowledge graph/ }).or(page.locator('svg[aria-label^="Concept knowledge graph"]')).first()
        await graph.waitFor({ timeout: 20_000 })
        const nodes = graph.locator('[role="button"][aria-label]')
        const nodeCount = await nodes.count()
        check('brain network graph rendered with concept nodes', nodeCount > 0, `${nodeCount} nodes, first: ${nodeCount ? await nodes.first().getAttribute('aria-label') : 'none'}`)
        await shot('brain-network')
    },

    async dashboard({ page, base, shot, check }) {
        await page.addInitScript(() => {
            const d = new Date()
            const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            window.localStorage.setItem('alget_completion_streak', JSON.stringify({ lastDay: day, count: 3 }))
        })
        await page.goto(`${base}/dashboard`, { waitUntil: 'networkidle' })
        const body = await page.locator('body').innerText()
        check("Today's focus card", /Today's focus/i.test(body))
        check('streak chip reads local streak', /3-day streak/i.test(body))
        check('concept panels render', /Weakest concepts/i.test(body) && /Strong concepts/i.test(body))
        await shot('dashboard')
    },
}
