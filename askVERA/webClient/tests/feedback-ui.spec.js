import {test, expect} from '@playwright/test'

/**
 * UI tests for NPS, message ratings and the feedback form.
 *
 * These stub the example server (REST + WebSocket) with Playwright routing, so they run with only the
 * Vite dev server up — no AskVERA credentials needed. They check what the UI shows and the exact
 * request bodies it sends. chat-flow.spec.js covers the same features end to end against a real server.
 */
const SERVER_URL = process.env.VITE_SERVER_URL || 'http://localhost:3001'
const WS_URL = SERVER_URL.replace(/^http/, 'ws')

const SESSION = {sessionId: 'sess-1', userId: 'user-1', petId: 'pet-1'}
const AI_REPLY_ID = 'msg-ai-1'

const sessionPayload = {
    id: SESSION.sessionId,
    chatSessionType: 'channel',
    messages: [
        {
            id: 'msg-user-1',
            isVendorResponse: false,
            isAI: false,
            message: 'My dog has been limping.',
            createdAt: '2027-01-01T10:00:00.000Z',
        },
        {
            id: AI_REPLY_ID,
            isVendorResponse: true,
            isAI: true,
            authorName: 'VERA',
            message: 'Limping can have several causes. Is there any swelling?',
            createdAt: '2027-01-01T10:00:05.000Z',
        },
    ],
}

/** Stub every example-server route the chat uses. Returns the request bodies each route received. */
async function stubServer(page, {existingRatings = [], rateStatus = 201} = {}) {
    const calls = {nps: [], rate: [], feedback: []}
    // The web client (:5173) calls the example server (:3001) cross-origin, so stubs need CORS headers
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    }
    const json = (route, body, status = 200) =>
        route.fulfill({
            status,
            headers: cors,
            contentType: 'application/json',
            body: JSON.stringify(body),
        })

    await page.routeWebSocket(
        (url) => url.href === `${WS_URL}/ws?sessionId=${SESSION.sessionId}`,
        (ws) => {
            ws.send(JSON.stringify({type: 'session.update', session: sessionPayload}))
        },
    )

    await page.route(`${SERVER_URL}/api/**`, async (route) => {
        const req = route.request()
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: cors})
        const path = new URL(req.url()).pathname
        const body = req.postData() ? req.postDataJSON() : null

        if (path === '/api/sessions/start') return json(route, SESSION)
        if (path === `/api/sessions/${SESSION.sessionId}`) return json(route, sessionPayload)
        if (path === `/api/sessions/${SESSION.sessionId}/end`) return json(route, {id: SESSION.sessionId})
        if (path === `/api/sessions/${SESSION.sessionId}/message-ratings`) {
            return json(route, {
                items: existingRatings,
                pagination: {total: existingRatings.length, offset: 0, limit: 20},
            })
        }
        if (path === `/api/sessions/${SESSION.sessionId}/nps`) {
            calls.nps.push(body)
            const category = body.score >= 9 ? 'promoter' : body.score >= 7 ? 'passive' : 'detractor'
            return json(route, {id: 'nps-1', sessionId: SESSION.sessionId, ...body, category}, 201)
        }
        if (path === `/api/sessions/${SESSION.sessionId}/messages/${AI_REPLY_ID}/rate`) {
            calls.rate.push(body)
            if (rateStatus >= 400) return json(route, {error: 'Rating failed'}, rateStatus)
            return json(
                route,
                {
                    id: 'rating-1',
                    messageId: AI_REPLY_ID,
                    sessionId: SESSION.sessionId,
                    ...body,
                },
                201,
            )
        }
        if (path === '/api/feedback') {
            calls.feedback.push(body)
            return json(route, {
                id: 'fb-1',
                ticketNumber: 4821,
                category: body.category,
                message: body.message,
            })
        }
        return json(route, {error: `Unstubbed route ${path}`}, 404)
    })

    return calls
}

async function startChat(page) {
    await page.goto('/')
    await page.fill('#firstName', 'Stub')
    await page.fill('#lastName', 'Tester')
    await page.fill('#email', 'stub@example.com')
    await page.fill('#postalCode', '10001')
    await page.fill('#petName', 'Buddy')
    await page.selectOption('#species', 'Dog')
    await page.fill('#birthDate', '2019-06-15')
    await page.fill('#question', 'My dog has been limping.')
    await page.click('button[type="submit"]')
    await expect(page.locator('.msg-vet .bubble').first()).toContainText('Limping can have several causes')
}

test.describe('NPS, message ratings and feedback (stubbed server)', () => {
    test('AI replies have thumbs up/down; user messages do not', async ({page}) => {
        await stubServer(page)
        await startChat(page)

        await expect(page.locator('.msg-vet .btn-rate')).toHaveCount(2)
        await expect(page.locator('.msg-user .btn-rate')).toHaveCount(0)
    })

    test('rating an AI reply sends { userId, rating } and highlights the thumb', async ({page}) => {
        const calls = await stubServer(page)
        await startChat(page)

        await page.getByRole('button', {name: 'Helpful', exact: true}).click()
        await expect(page.getByRole('button', {name: 'Helpful', exact: true})).toHaveAttribute('aria-pressed', 'true')
        expect(calls.rate).toEqual([{userId: SESSION.userId, rating: 'helpful'}])

        // Changing your mind re-rates the same message
        await page.getByRole('button', {name: 'Not helpful'}).click()
        await expect(page.getByRole('button', {name: 'Not helpful'})).toHaveAttribute('aria-pressed', 'true')
        await expect(page.getByRole('button', {name: 'Helpful', exact: true})).toHaveAttribute('aria-pressed', 'false')
        expect(calls.rate.at(-1)).toEqual({
            userId: SESSION.userId,
            rating: 'unhelpful',
        })
    })

    test('existing ratings load when the chat opens', async ({page}) => {
        await stubServer(page, {
            existingRatings: [{messageId: AI_REPLY_ID, rating: 'unhelpful'}],
        })
        await startChat(page)

        await expect(page.getByRole('button', {name: 'Not helpful'})).toHaveAttribute('aria-pressed', 'true')
    })

    test('a failed rating rolls the highlight back', async ({page}) => {
        const calls = await stubServer(page, {rateStatus: 500})
        await startChat(page)

        await page.getByRole('button', {name: 'Helpful', exact: true}).click()
        await expect.poll(() => calls.rate.length).toBe(1)
        await expect(page.getByRole('button', {name: 'Helpful', exact: true})).toHaveAttribute('aria-pressed', 'false')
    })

    test('NPS appears after End Chat and submits { userId, score, comment }', async ({page}) => {
        const calls = await stubServer(page)
        await startChat(page)

        // Not shown while the chat is active
        await expect(page.locator('.nps-card')).toHaveCount(0)

        await page.click('.btn-end')
        await expect(page.locator('.live-cta-ended')).toBeVisible()
        await expect(page.locator('.nps-card')).toBeVisible()

        const submit = page.locator('.nps-card button[type="submit"]')
        await expect(submit).toBeDisabled()

        await page.getByRole('radio', {name: '9'}).click()
        await page.getByLabel('NPS comment').fill('  Very quick answer  ')
        await submit.click()

        await expect(page.locator('.nps-done')).toContainText('glad VERA helped')
        expect(calls.nps).toEqual([{userId: SESSION.userId, score: 9, comment: 'Very quick answer'}])
    })

    test('feedback from the chat header sends the userId and shows the ticket number', async ({page}) => {
        const calls = await stubServer(page)
        await startChat(page)

        await page.click('.btn-feedback')
        const dialog = page.getByRole('dialog', {name: 'Send feedback'})
        await expect(dialog).toBeVisible()

        await dialog.getByLabel('Category').selectOption('Bug Report')
        await dialog.getByLabel('Message').fill('The image upload button is hard to find.')
        await dialog.getByLabel('Email (optional)').fill('stub@example.com')
        await dialog.getByRole('button', {name: 'Send feedback'}).click()

        await expect(dialog.locator('.feedback-ticket')).toHaveText('Ticket #4821')
        expect(calls.feedback).toEqual([
            {
                category: 'Bug Report',
                message: 'The image upload button is hard to find.',
                userId: SESSION.userId,
                contactEmail: 'stub@example.com',
            },
        ])

        await dialog.getByRole('button', {name: 'Done'}).click()
        await expect(dialog).toHaveCount(0)
    })

    test('feedback from the setup screen works without a session and closes on Escape', async ({page}) => {
        const calls = await stubServer(page)
        await page.goto('/')

        await page.getByRole('button', {name: 'Send feedback'}).click()
        const dialog = page.getByRole('dialog', {name: 'Send feedback'})
        await expect(dialog.getByRole('button', {name: 'Send feedback'})).toBeDisabled()

        await dialog.getByLabel('Message').fill('Love the app!')
        await dialog.getByRole('button', {name: 'Send feedback'}).click()
        await expect(dialog.locator('.feedback-ticket')).toHaveText('Ticket #4821')
        expect(calls.feedback).toEqual([{category: 'General Feedback', message: 'Love the app!'}])

        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)
    })
})
