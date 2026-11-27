import { useState } from 'react'
import Camera from './components/Camera'
import Decorations from './components/Decorations'
import './App.css'

function App() {
    const [photos, setPhotos] = useState<string[]>([])
    const isDecorating = photos.length === 3

    function finishCapture(capturedPhotos: string[]) {
        setPhotos(capturedPhotos)
        window.scrollTo(0, 0)
    }

    function retakePhotos() {
        setPhotos([])
        window.scrollTo(0, 0)
    }

    return (
        <main>
            <h1>My Photobooth</h1>
            <p role="status">
                {isDecorating ? 'Step 2 of 2: Decorate your photos' : 'Step 1 of 2: Take your photos'}
            </p>
            {!isDecorating ? (
                <Camera onCapture={finishCapture} />
            ) : (
                <>
                    <button type="button" onClick={retakePhotos}>
                        Retake Photos
                    </button>
                    <p>Retaking starts a new strip and clears your current photos and decorations.</p>
                    <Decorations photos={photos} />
                <section className="photo-downloads" aria-label="Save your photos">
                    <h2>Save Your Photos</h2>
                    <p>Download your original photos here. These files do not include frames or stickers.</p>
                    <div className="photo-download-list">
                        {photos.map((photo, index) => (
                            <figure key={index}>
                                <img src={photo} alt={`Captured photo ${index + 1}`} />
                                <figcaption>
                                    <a href={photo} download={`photobooth-${index + 1}.png`}>
                                        Save Photo {index + 1}
                                    </a>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>
                </>
            )}
        </main>
    )
}

export default App
