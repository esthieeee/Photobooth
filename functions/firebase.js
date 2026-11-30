import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { createApi } from './app.js'

const projectId = process.env.GCLOUD_PROJECT || 'my-photobooth-1a2c7'
const firebase = initializeApp({
    projectId,
})
const db = getFirestore(firebase)
const collection = uid => db.collection('users').doc(uid).collection('designs')
const serialize = snapshot => ({ id: snapshot.id, ...snapshot.data() })

export const repository = {
    async list(uid) {
        const snapshot = await collection(uid).orderBy('createdAt', 'desc').get()
        return snapshot.docs.map(serialize)
    },
    async create(uid, title, design) {
        const doc = collection(uid).doc()
        const now = new Date().toISOString()
        const data = { ownerId: uid, title, ...design, createdAt: now, updatedAt: now }
        await doc.create(data)
        return { id: doc.id, ...data }
    },
    async rename(uid, id, title) {
        const doc = collection(uid).doc(id)
        return db.runTransaction(async transaction => {
            const snapshot = await transaction.get(doc)
            if (!snapshot.exists) return null
            const changes = { title, updatedAt: new Date().toISOString() }
            transaction.update(doc, changes)
            return { ...serialize(snapshot), ...changes }
        })
    },
    async remove(uid, id) {
        const doc = collection(uid).doc(id)
        if (!(await doc.get()).exists) return false
        await doc.delete()
        return true
    },
}

export const app = createApi({
    verifyToken: token => getAuth(firebase).verifyIdToken(token),
    repository,
})
