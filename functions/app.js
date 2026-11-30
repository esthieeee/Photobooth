import express from 'express'

const fail = (status, message) => Object.assign(new Error(message), { status })

function titleFrom(body) {
    const title = body?.title
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
        throw fail(400, 'Enter a title between 1 and 100 characters.')
    }
    return title.trim()
}

function designFrom(body) {
    const { frameColor, stickers } = body || {}
    const frames = ['white', 'black', '#86182e', 'gingham', 'polkadot', 'denim']
    const emojis = ['🎀', '⭐', '🤍', '🍒', '🌸', '🦋']
    if (!frames.includes(frameColor) || !Array.isArray(stickers) || stickers.length > 100) {
        throw fail(400, 'Choose a valid frame and no more than 100 stickers.')
    }
    const cleanStickers = stickers.map((sticker, index) => {
        if (!sticker || !emojis.includes(sticker.emoji)
            || !Number.isFinite(sticker.x) || !Number.isFinite(sticker.y)
            || sticker.x < 0 || sticker.x > 100 || sticker.y < 0 || sticker.y > 100) {
            throw fail(400, 'Invalid sticker or sticker position.')
        }
        return { id: index, emoji: sticker.emoji, x: sticker.x, y: sticker.y }
    })
    return { frameColor, stickers: cleanStickers }
}
export function createApi({ verifyToken, repository }) {
    const app = express()
    app.disable('x-powered-by')
    app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
    app.use('/api', async (req, res, next) => {
        const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '')
        if (!match) return res.status(401).json({ error: 'Please sign in.' })
        try {
            const user = await verifyToken(match[1])
            req.uid = user.uid
            next()
        } catch {
            res.status(401).json({ error: 'Your sign-in expired. Please sign in again.' })
        }
    })
    app.use(express.json({ limit: '32kb' }))
    app.param('id', (req, _res, next, id) => {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return next(fail(400, 'Invalid photostrip ID.'))
        next()
    })

    app.get('/api/photostrips', async (req, res) => {
        // UID always comes from the verified token, never from the request body.
        res.set('Cache-Control', 'private, no-store')
        res.json({ photostrips: await repository.list(req.uid) })
    })
    app.post('/api/photostrips', async (req, res) => {
        const title = titleFrom(req.body)
        const design = designFrom(req.body)
        const strip = await repository.create(req.uid, title, design)
        res.status(201).json(strip)
    })
    app.put('/api/photostrips/:id', async (req, res) => {
        const strip = await repository.rename(req.uid, req.params.id, titleFrom(req.body))
        if (!strip) throw fail(404, 'Photostrip not found.')
        res.json(strip)
    })
    app.delete('/api/photostrips/:id', async (req, res) => {
        if (!await repository.remove(req.uid, req.params.id)) throw fail(404, 'Photostrip not found.')
        res.status(204).end()
    })
    app.use((_req, res) => res.status(404).json({ error: 'API route not found.' }))
    app.use((error, _req, res, _next) => {
        const status = error.status || 503
        if (status >= 500) console.error('API failure:', error.code || error.message)
        res.status(status).json({ error: status >= 500
            ? 'Firebase is unavailable. Check the server credentials, Firestore database setup.'
            : status === 413 ? 'The design is too large. Use fewer stickers.'
            : error.type === 'entity.parse.failed' ? 'Invalid JSON request.' : error.message })
    })
    return app
}
