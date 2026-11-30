import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deletePhotostrip, listPhotostrips, renamePhotostrip } from '../api'
import type { Photostrip } from '../api'
import './Decorations.css'

function SavedStrip({ strip, onUpdate, onDelete }: {
    strip: Photostrip
    onUpdate: (strip: Photostrip) => void
    onDelete: (id: string) => void
}) {
    const [title, setTitle] = useState(strip.title)
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    async function rename() {
        setBusy(true)
        setError('')
        try {
            onUpdate(await renamePhotostrip(strip.id, title))
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Could not rename photostrip.')
        } finally {
            setBusy(false)
        }
    }

    async function remove() {
        if (!window.confirm(`Delete “${strip.title}” design? This cannot be undone.`)) return
        setBusy(true)
        setError('')
        try {
            await deletePhotostrip(strip.id)
            onDelete(strip.id)
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Could not delete photostrip.')
        } finally {
            setBusy(false)
        }
    }

    return (
        <article className="saved-strip">
            <h2>{strip.title}</h2>
            <div className={`photostrip ${['gingham', 'polkadot', 'denim'].includes(strip.frameColor) ? `frame-${strip.frameColor}` : ''}`}
                style={{ backgroundColor: ['white', 'black', '#86182e'].includes(strip.frameColor) ? strip.frameColor : 'white' }}
                aria-label="Saved design preview without photos">
                {[1, 2, 3].map(number => <div className="photo-placeholder" key={number}>Photo {number}</div>)}
                <div className="sticker-area" aria-hidden="true">
                    {strip.stickers.map(sticker => <span key={sticker.id} className="sticker"
                        style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, pointerEvents: 'none' }}>{sticker.emoji}</span>)}
                </div>
            </div>
            <p>Saved {new Date(strip.createdAt).toLocaleDateString()}</p>
            <form onSubmit={event => { event.preventDefault(); void rename() }}>
                <label htmlFor={`title-${strip.id}`}>Photostrip title</label>
                <input id={`title-${strip.id}`} value={title} onChange={event => setTitle(event.target.value)} maxLength={100} required disabled={busy} />
                <button disabled={busy || !title.trim() || title.trim() === strip.title}>Save title</button>
            </form>
            <div className="gallery-actions">
                <button type="button" disabled={busy} onClick={() => void remove()}>Delete</button>
            </div>
            {error && <p role="alert">{error}</p>}
        </article>
    )
}

export default function Gallery() {
    const [strips, setStrips] = useState<Photostrip[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        void listPhotostrips(controller.signal).then(items => {
            if (!controller.signal.aborted) setStrips(items)
        }).catch(cause => {
            if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not load your gallery.')
        }).finally(() => {
            if (!controller.signal.aborted) setLoading(false)
        })
        return () => controller.abort()
    }, [attempt])

    return (
        <section aria-labelledby="gallery-heading">
            <h1 id="gallery-heading">My Designs</h1>
            <p>Your titles, frames, and sticker positions are saved here. Photos stay on your device and are not stored online.</p>
            {loading && <p role="status">Loading your photostrips…</p>}
            {error && <div role="alert"><p>{error}</p><button onClick={() => {
                setLoading(true); setError(''); setAttempt(value => value + 1)
            }}>Try again</button></div>}
            {!loading && !error && strips.length === 0 && <p>No saved designs yet. <Link to="/camera">Take some photos</Link> to start.</p>}
            <div className="gallery-grid">
                {strips.map(strip => <SavedStrip key={strip.id} strip={strip}
                    onUpdate={updated => setStrips(previous => previous.map(item => item.id === updated.id ? updated : item))}
                    onDelete={id => setStrips(previous => previous.filter(item => item.id !== id))} />)}
            </div>
        </section>
    )
}
