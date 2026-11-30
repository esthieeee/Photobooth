import { onRequest } from 'firebase-functions/v2/https'
import { app } from './firebase.js'

export const api = onRequest({ region: 'us-central1', memory: '512MiB', timeoutSeconds: 60, maxInstances: 5 }, app)
