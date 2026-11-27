import { useEffect, useRef, useState } from 'react'

function Camera({ onCapture }: { onCapture: (photos: string[]) => void }) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const captureRun = useRef(0)
    const capturing = useRef(false)
    const [isMirrored, setIsMirrored] = useState(false)
    const [isReady, setIsReady] = useState(false)
    const [isCapturing, setIsCapturing] = useState(false)
    const [status, setStatus] = useState('Waiting for the camera…')
    const [error, setError] = useState('')

    useEffect(() => {
        let stream: MediaStream | null = null
        let cancelled = false

        async function startCamera() {
            try {
                const cameraStream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: false,
                })
                if (cancelled) {
                    cameraStream.getTracks().forEach(track => track.stop())
                    return
                }
                stream = cameraStream
                if (videoRef.current) {
                    videoRef.current.srcObject = cameraStream
                    await videoRef.current.play()
                }
            } catch {
                if (!cancelled) {
                    setError('Could not start the camera. Allow camera access in your browser, then reload the page.')
                }
            }
        }

        void startCamera()
        return () => {
            cancelled = true
            captureRun.current += 1
            stream?.getTracks().forEach(track => track.stop())
        }
    }, [])

    function capturePhoto() {
        const video = videoRef.current
        if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
            throw new Error('The camera is not ready. Wait for the live preview and try again.')
        }
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Could not create the photo. Please try again.')
        if (isMirrored) {
            context.translate(canvas.width, 0)
            context.scale(-1, 1)
        }
        context.drawImage(video, 0, 0)
        return canvas.toDataURL('image/png')
    }

    async function takeThreePhotos() {
        if (!isReady || capturing.current) return
        capturing.current = true
        const run = ++captureRun.current
        setIsCapturing(true)
        setError('')
        const photos: string[] = []
        try {
            for (let shot = 1; shot <= 3; shot += 1) {
                for (let seconds = 3; seconds > 0; seconds -= 1) {
                    setStatus(`Photo ${shot} of 3 in ${seconds}…`)
                    await new Promise(resolve => window.setTimeout(resolve, 1000))
                    if (captureRun.current !== run) return
                }
                photos.push(capturePhoto())
            }
            onCapture(photos)
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Could not take photos. Please try again.')
            setStatus('Capture stopped. You can try again.')
        } finally {
            if (captureRun.current === run) {
                capturing.current = false
                setIsCapturing(false)
            }
        }
    }

    return (
        <div className="camera-container">
            <video
                ref={videoRef}
                className="camera-preview"
                style={{ transform: isMirrored ? 'scaleX(-1)' : 'none' }}
                autoPlay
                playsInline
                muted
                onCanPlay={() => {
                    setIsReady(true)
                    if (!capturing.current) setStatus('Ready to take 3 photos.')
                }}
            />
            <button type="button" disabled={isCapturing}
                onClick={() => setIsMirrored(previous => !previous)}>
                Flip preview
            </button>
            <button type="button" disabled={!isReady || isCapturing}
                onClick={() => void takeThreePhotos()}>
                {isCapturing ? 'Taking photos…' : 'Take 3 Photos'}
            </button>
            <p role="status">{status}</p>
            {error && <p role="alert">{error}</p>}
        </div>
    )
}

export default Camera
