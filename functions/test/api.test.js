import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from '../app.js'

const records = new Map()
let nextId = 0
const design = { frameColor: 'gingham', stickers: [{ id: 1, emoji: '🎀', x: 25, y: 75 }] }
const app = createApi({
    verifyToken: async token => {
        if (!['alice', 'bob'].includes(token)) throw new Error('Invalid token')
        return { uid: token }
    },
    repository: {
        list: async uid => [...records.values()].filter(item => item.ownerId === uid),
        create: async (uid, title, design) => {
            const item = { id: String(++nextId), ownerId: uid, title, ...design }
            records.set(`${uid}/${item.id}`, item)
            return { id: item.id, ownerId: uid, title, ...design }
        },
        rename: async (uid, id, title) => {
            const item = records.get(`${uid}/${id}`)
            if (!item) return null
            item.title = title
            return { id, title }
        },
        remove: async (uid, id) => records.delete(`${uid}/${id}`),
    },
})
let server, base
before(async () => {
    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve, reject) => {
        server.once('listening', resolve)
        server.once('error', reject)
    })
    base = `http://127.0.0.1:${server.address().port}/api`
})
after(() => new Promise(resolve => server.close(resolve)))
async function request(path, method = 'GET', body, user = 'alice') {
    return fetch(base + path, {
        method,
        headers: { ...(user ? { Authorization: `Bearer ${user}` } : {}), 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    })
}

test('all photostrip routes require a valid sign-in', async () => {
    for (const [path, method] of [['/photostrips','GET'], ['/photostrips','POST'], ['/photostrips/1','PUT'], ['/photostrips/1','DELETE'], ['/photostrips/1/image','GET']]) {
        assert.equal((await request(path, method, undefined, '')).status, 401)
        assert.equal((await request(path, method, undefined, 'fake')).status, 401)
    }
})

test('create, list, rename, and delete with user isolation', async () => {
    const created = await request('/photostrips', 'POST', { title: ' First strip ', ...design, ownerId: 'bob' })
    assert.equal(created.status, 201)
    const item = await created.json()
    assert.equal(item.ownerId, 'alice')
    assert.equal(item.title, 'First strip')
    assert.equal(item.frameColor, 'gingham')
    assert.equal(item.stickers[0].x, 25)
    assert.equal(item.image, undefined)
    assert.ok((await (await request('/photostrips')).json()).photostrips.some(strip => strip.id === item.id))
    assert.deepEqual((await (await request('/photostrips', 'GET', undefined, 'bob')).json()).photostrips, [])
    for (const method of ['PUT', 'DELETE']) {
        assert.equal((await request(`/photostrips/${item.id}`, method, method === 'PUT' ? { title: 'Stolen' } : undefined, 'bob')).status, 404)
    }
    assert.equal((await request(`/photostrips/${item.id}/image`, 'GET', undefined, 'bob')).status, 404)
    assert.equal((await (await request(`/photostrips/${item.id}`, 'PUT', { title: 'Renamed' })).json()).title, 'Renamed')
    assert.equal((await request(`/photostrips/${item.id}`, 'DELETE')).status, 204)
    assert.equal((await request(`/photostrips/${item.id}/image`)).status, 404)
})

test('invalid titles, designs, IDs and malformed JSON are rejected', async () => {
    for (const body of [undefined, {}, { title: '', ...design }, { title: 'x'.repeat(101), ...design }, { title: 'Hi', frameColor: 'invalid', stickers: [] }, { title: 'Hi', ...design, stickers: [{ emoji: '🎀', x: -1, y: 0 }] }, { title: 'Hi', ...design, stickers: Array(101).fill(design.stickers[0]) }]) {
        assert.equal((await request('/photostrips', 'POST', body)).status, 400)
    }
    assert.equal((await request('/photostrips/bad%2Fid', 'DELETE')).status, 400)
    const response = await fetch(base + '/photostrips', { method: 'POST', headers: { Authorization: 'Bearer alice', 'Content-Type': 'application/json' }, body: '{' })
    assert.equal(response.status, 400)
})
