import { auth } from './firebase'

export type Photostrip = {
    id: string
    title: string
    ownerId: string
    frameColor: string
    stickers: { id: number; emoji: string; x: number; y: number }[]
    createdAt: string
    updatedAt: string
}

async function request(path: string, options: RequestInit = {}) {
    const user = auth.currentUser
    if (!user) throw new Error('Please sign in first.')
    const token = await user.getIdToken()
    const headers = new Headers(options.headers)
    headers.set('Authorization', `Bearer ${token}`)
    if (options.body) headers.set('Content-Type', 'application/json')
    let response: Response
    try {
        response = await fetch(`/api${path}`, {
            ...options,
            headers,
            signal: options.signal
                ? AbortSignal.any([options.signal, AbortSignal.timeout(60000)])
                : AbortSignal.timeout(60000),
        })
    } catch (error) {
        if (options.signal?.aborted) throw error
        throw new Error('Could not reach the API. Start the backend server or check your connection.', { cause: error })
    }
    if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error || `The API is unavailable (${response.status}). Check that the backend is running.`)
    }
    return response
}

export async function listPhotostrips(signal?: AbortSignal): Promise<Photostrip[]> {
    const response = await request('/photostrips', { signal })
    if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('The API is not deployed yet. Deploy the Express function as well as Hosting.')
    }
    return (await response.json()).photostrips
}

export async function createPhotostrip(title: string, design: Pick<Photostrip, 'frameColor' | 'stickers'>): Promise<Photostrip> {
    return (await request('/photostrips', {
        method: 'POST', body: JSON.stringify({ title, ...design }),
    })).json()
}

export async function renamePhotostrip(id: string, title: string): Promise<Photostrip> {
    return (await request(`/photostrips/${encodeURIComponent(id)}`, {
        method: 'PUT', body: JSON.stringify({ title }),
    })).json()
}

export async function deletePhotostrip(id: string) {
    await request(`/photostrips/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

