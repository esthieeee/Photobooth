import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'

const firebaseConfig = {
    apiKey: 'AIzaSyB8x4yPM0OSp9KuKpFTw95-1ieA2YcBQ6Q',
    authDomain: 'my-photobooth-1a2c7.firebaseapp.com',
    projectId: 'my-photobooth-1a2c7',
    messagingSenderId: '20646615099',
    appId: '1:20646615099:web:dd9252a9822d8abf05241e',
    measurementId: 'G-6F64QW6FLZ',
}

const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true'
const app = initializeApp(useEmulators ? {
    ...firebaseConfig,
    projectId: 'demo-photobooth',
    apiKey: 'demo-key',
} : firebaseConfig)

export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
}
