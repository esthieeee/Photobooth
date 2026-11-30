
import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Link } from 'react-router-dom'
import { createPhotostrip } from '../api'
import './Decorations.css'

type Sticker = {
    id: number
    emoji: string
    x: number
    y: number
}

function Decorations({ photos }: { photos: string[] }) {    const [frameColor, setFrameColor] = useState('white')
    const [stickers, setStickers] = useState<Sticker[]>([])
    const stripRef = useRef<HTMLDivElement>(null)
    const exportInProgress = useRef(false)
    const [isDownloading, setIsDownloading] = useState(false)
    const [downloadMessage, setDownloadMessage] = useState('')
    const [title, setTitle] = useState('My Photostrip')
    const [saved, setSaved] = useState(false)

    async function renderStrip() {
        const strip = stripRef.current
        if (!strip) throw new Error('The photostrip is not ready.')
        await document.fonts.ready
        await Promise.all(Array.from(strip.querySelectorAll('img')).map(image => image.decode()))
        return toPng(strip, { pixelRatio: 3, style: { margin: '0', boxShadow: 'none' } })
    }

    async function saveToGallery() {
        if (exportInProgress.current || photos.length !== 3 || !title.trim()) return
        exportInProgress.current = true
        setIsDownloading(true)
        setSaved(false)
        setDownloadMessage('Saving your frame and stickers…')
        try {
            await createPhotostrip(title.trim(), { frameColor, stickers })
            setSaved(true)
            setDownloadMessage('Design saved! Download your photostrip to keep the photos.')
        } catch (cause) {
            setDownloadMessage(cause instanceof Error ? cause.message : 'Could not save the photostrip.')
        } finally {
            exportInProgress.current = false
            setIsDownloading(false)
        }
    }

    async function downloadPhotostrip() {
        const strip = stripRef.current
        if (!strip || photos.length !== 3 || exportInProgress.current) return

        exportInProgress.current = true
        setIsDownloading(true)
        setDownloadMessage('Preparing your photostrip…')

        try {
            const png = await renderStrip()
            const link = document.createElement('a')
            link.href = png
            link.download = `photostrip-${Date.now()}.png`
            document.body.appendChild(link)
            link.click()
            link.remove()
            setDownloadMessage('Your photostrip download has started.')
        } catch {
            setDownloadMessage('Could not download the photostrip. Please try again.')
        } finally {
            exportInProgress.current = false
            setIsDownloading(false)
        }
    }

    function addSticker(emoji: string) {
    setStickers(previous => [
        ...previous,
        {
            id: Date.now(),
            emoji: emoji,
            x: 50,
            y: 50
        }
    ])
}

function moveSticker(id: number, x: number, y: number) {
    setStickers(previous =>
        previous.map(sticker =>
            sticker.id === id
                ? { ...sticker, x: x, y: y }
                : sticker
        )
    )
}

return (
    <div>
        <h2>Decorate Your Photostrip</h2>

            <h3>Choose a Frame</h3>

            <button onClick={() => setFrameColor('white')}>
                Classic White
            </button>

            <button onClick={() => setFrameColor('black')}>
                Vintage Black
            </button>

            <button onClick={() => setFrameColor('#86182e')}>
                Cherry Red
            </button>

           <button onClick={() => setFrameColor('gingham')}>
    Blue Gingham
</button>

<button onClick={() => setFrameColor('polkadot')}>
    Vintage Polka Dot
</button>

<button onClick={() => setFrameColor('denim')}>
    Denim Filmstrip
</button>


<button onClick={() => setFrameColor('denim')}>
    Denim Filmstrip
</button>

<h3>Choose Stickers</h3>

<button onClick={() => addSticker('🎀')}>🎀</button>

<button onClick={() => addSticker('⭐')}>⭐</button>

<button onClick={() => addSticker('🤍')}>🤍</button>

<button onClick={() => addSticker('🍒')}>🍒</button>

<button onClick={() => addSticker('🌸')}>🌸</button>

<button onClick={() => addSticker('🦋')}>🦋</button>

<button onClick={() => setStickers([])}>
    Clear All Stickers
</button>
 
<div
    ref={stripRef}
    className={`photostrip ${
        frameColor === 'gingham'
            ? 'frame-gingham'
            : frameColor === 'polkadot'
                ? 'frame-polkadot'
                : frameColor === 'denim'
                    ? 'frame-denim'
                    : ''
    }`}
    style={{
        backgroundColor:
            frameColor === 'gingham' ||
            frameColor === 'polkadot' ||
            frameColor === 'denim'
                ? 'white'
                : frameColor
    }}
>

                {[0, 1, 2].map(index => (
    <div className="photo-placeholder" key={index}>
        {photos[index] ? (
            <img
                src={photos[index]}
                alt={`Photo ${index + 1}`}
                className="captured-photo"
            />
        ) : (
            `Photo ${index + 1}`
        )}
    </div>
))}

<div className="sticker-area">
    {stickers.map(sticker => (
        <span
            key={sticker.id}
            className="sticker"
            style={{
                left: `${sticker.x}%`,
                top: `${sticker.y}%`
            }}
            onPointerDown={event => {
                event.currentTarget.setPointerCapture(
                    event.pointerId
                )
            }}
            onPointerMove={event => {
                if (event.buttons !== 1) return

                const strip = event.currentTarget.closest(
                    '.photostrip'
                )

                if (!strip) return

                const rect = strip.getBoundingClientRect()

                const x =
                    ((event.clientX - rect.left) / rect.width) * 100

                const y =
                    ((event.clientY - rect.top) / rect.height) * 100

                moveSticker(
                    sticker.id,
                    Math.max(0, Math.min(100, x)),
                    Math.max(0, Math.min(100, y))
                )
            }}
            onDoubleClick={() =>
                setStickers(previous =>
                    previous.filter(s => s.id !== sticker.id)
                )
            }
            title="Drag to move, double-click to remove"
        >
            {sticker.emoji}
        </span>
    ))}
</div>



            </div>
            <button
                type="button"
                onClick={() => void downloadPhotostrip()}
                disabled={photos.length !== 3 || isDownloading}
            >
                {isDownloading ? 'Preparing download…' : 'Download Photostrip'}
            </button>
            <p>Save your title, frame, and sticker positions to your account. Photos are not uploaded; download the PNG to keep them.</p>
            <div className="save-strip-controls">
                <label htmlFor="strip-title">Photostrip title</label>
                <input id="strip-title" value={title} maxLength={100} disabled={isDownloading}
                    onChange={event => setTitle(event.target.value)} />
                <button type="button" disabled={isDownloading || !title.trim() || photos.length !== 3}
                    onClick={() => void saveToGallery()}>Save design to my account</button>
                {saved && <Link to="/gallery">View My Designs</Link>}
            </div>
            <p role="status">{downloadMessage}</p>
        </div>
    )
}

export default Decorations
