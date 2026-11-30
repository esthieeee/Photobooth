import { useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import Camera from './components/Camera'
import Decorations from './components/Decorations'
import Gallery from './components/Gallery'
import './App.css'

function App() {
    const [photos, setPhotos] = useState<string[]>([])
    const navigate = useNavigate()

    function finishCapture(capturedPhotos: string[]) {
        setPhotos(capturedPhotos)
        navigate('/decorate')
        window.scrollTo(0, 0)
    }

    function retakePhotos() {
        setPhotos([])
        navigate('/camera')
        window.scrollTo(0, 0)
    }

    return (
        <main>
            <nav className="page-nav" aria-label="Photobooth pages">
                <NavLink to="/camera">Take Photos</NavLink>
                {photos.length === 3 && <NavLink to="/decorate">Decorate</NavLink>}
                <NavLink to="/gallery">My Designs</NavLink>
            </nav>
            <Routes>
                <Route path="/camera" element={<>
                    <h1>My Photobooth</h1>
                    <p>Step 1: Take your photos⋆ ˚｡⋆୨୧˚</p>
                    <Camera onCapture={finishCapture} />
                </>} />
                <Route path="/decorate" element={photos.length === 3 ? <>
                    <h1>Decorate Your Photos</h1>
                    <p>Step 2: Decorate your photos!</p>
                    <button type="button" onClick={retakePhotos}>Retake Photos</button>
                    <p>Download your finished strip to keep your photos. You can save the frame and stickers separately as a design. Unsaved decorations reset when you leave.</p>
                    <Decorations photos={photos} />
                    <section className="photo-downloads" aria-label="Download original photos">
                        <h2>Download Original Photos</h2>
                        <p>These individual files do not include frames or stickers.</p>
                        <div className="photo-download-list">
                            {photos.map((photo, index) => <figure key={index}>
                                <img src={photo} alt={`Captured photo ${index + 1}`} />
                                <figcaption><a href={photo} download={`photobooth-${index + 1}.png`}>Download Photo {index + 1}</a></figcaption>
                            </figure>)}
                        </div>
                        <Link to="/gallery">View saved designs</Link>
                    </section>
                </> : <Navigate to="/camera" replace />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="*" element={<Navigate to="/camera" replace />} />
            </Routes>
        </main>
    )
}

export default App
