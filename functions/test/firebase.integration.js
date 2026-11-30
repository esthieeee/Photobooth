// Run only against the demo Firebase emulators, never against a live project.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { getFirestore } from 'firebase-admin/firestore'

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.GCLOUD_PROJECT !== 'demo-photobooth') {
    throw new Error('Run this test with all Firebase emulators and --project demo-photobooth.')
}
const { app } = await import('../firebase.js')
let server, base, alice, bob
const design = { frameColor: 'gingham', stickers: [{ id: 1, emoji: '🎀', x: 25, y: 75 }] }
async function account() {
    const response = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }),
    })
    assert.equal(response.status, 200)
    return response.json()
}
before(async () => {
    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve, reject) => {
        server.once('listening', resolve)
        server.once('error', reject)
    })
    base = `http://127.0.0.1:${server.address().port}/api/photostrips`
    alice = await account()
    bob = await account()
})
after(() => new Promise(resolve => server.close(resolve)))
async function request(path = '', method = 'GET', body, token = alice.idToken) {
    return fetch(base + path, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
}

test('real Firebase Auth tokens + Firestore complete the CRUD lifecycle', async () => {
    const response = await request('', 'POST', { title: 'Emulator strip', ...design })
    assert.equal(response.status, 201, await response.clone().text())
    const strip = await response.json()
    const doc = getFirestore().doc(`users/${alice.localId}/designs/${strip.id}`)
    assert.equal((await doc.get()).data().title, 'Emulator strip')
    assert.equal((await doc.get()).data().frameColor, 'gingham')
    assert.equal((await doc.get()).data().stickers[0].y, 75)
    assert.equal((await doc.get()).data().image, undefined)
    assert.equal((await doc.get()).data().storagePath, undefined)
    assert.equal((await (await request()).json()).photostrips.length, 1)
    assert.equal((await (await request('', 'GET', undefined, bob.idToken)).json()).photostrips.length, 0)
    assert.equal((await request(`/${strip.id}/image`, 'GET', undefined, bob.idToken)).status, 404)
    assert.equal((await request(`/${strip.id}`, 'PUT', { title: 'Hacked' }, bob.idToken)).status, 404)
    assert.equal((await request(`/${strip.id}`, 'DELETE', undefined, bob.idToken)).status, 404)
    assert.equal((await request('', 'GET', undefined, 'invalid')).status, 401)
    assert.equal((await request(`/${strip.id}`, 'PUT', { title: 'New title' })).status, 200)
    assert.equal((await doc.get()).data().title, 'New title')
    assert.equal((await request(`/${strip.id}`, 'DELETE')).status, 204)
    assert.equal((await doc.get()).exists, false)
})
