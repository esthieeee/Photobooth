import { useEffect, useState } from 'react'
import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import App from '../App'
import { Navigate, useLocation } from 'react-router-dom'

function signInError(cause: unknown) {
    if (cause instanceof FirebaseError) {
        switch (cause.code) {
            case 'auth/configuration-not-found':
                return 'Firebase Authentication is not set up yet. Open your Firebase project, select Authentication → Get started, then enable Google under Sign-in method.'
            case 'auth/popup-closed-by-user':
                return 'Sign-in was cancelled. Click Sign in with Google to try again.'
            case 'auth/popup-blocked':
                return 'Your browser blocked the sign-in window. Allow popups for this site and try again.'
            case 'auth/operation-not-allowed':
                return 'Google sign-in needs to be enabled in Firebase Authentication.'
            case 'auth/unauthorized-domain':
                return 'Add this site’s domain to the authorized domains in Firebase Authentication settings.'
            case 'auth/network-request-failed':
                return 'Could not connect. Check your internet connection and try again.'
        }
        return `Sign-in did not finish (${cause.code}). Please try again.`
    }
    return 'Sign-in did not finish. Please try again.'
}

function AuthGate() {
    const location = useLocation()
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        return onAuthStateChanged(auth, currentUser => {
            setUser(currentUser)
            setLoading(false)
        }, () => {
            setUser(null)
            setError('Could not check your sign-in. Please reload the page.')
            setLoading(false)
        })
    }, [])

    async function handleSignIn() {
        setError('')
        setBusy(true)
        try {
            await signInWithPopup(auth, googleProvider)
        } catch (cause) {
            setError(signInError(cause))
        } finally {
            setBusy(false)
        }
    }

    async function handleSignOut() {
        setError('')
        setBusy(true)
        try {
            await signOut(auth)
        } catch {
            setError('Could not sign out. Please try again.')
        } finally {
            setBusy(false)
        }
    }

    if (loading) return <p role="status">Checking your sign-in…</p>

    if (!user) {
        if (location.pathname !== '/login') return <Navigate to="/login" replace />
        return (
            <main>
                <h1>Welcome to My Photobooth</h1>
                <p>Sign in to start taking pictures.</p>
                <button type="button" onClick={handleSignIn} disabled={busy}>
                    {busy ? 'Signing in…' : 'Sign in with Google'}
                </button>
                {error && <p role="alert">{error}</p>}
            </main>
        )
    }

    if (location.pathname === '/login') return <Navigate to="/camera" replace />

    return (
        <>
            <header>
                <p>Signed in as {user.displayName || user.email || 'Photobooth user'}</p>
                <button type="button" onClick={handleSignOut} disabled={busy}>
                    {busy ? 'Signing out…' : 'Sign out'}
                </button>
                {error && <p role="alert">{error}</p>}
            </header>
            <App key={user.uid} />
        </>
    )
}

export default AuthGate
