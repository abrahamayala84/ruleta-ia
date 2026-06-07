import React, { useRef, useState } from "react";
import Webcam from "react-webcam";

function CamaraProducto({ onFotoTomada, onCancelar }) {
    const webcamRef = useRef(null);
    const [imagenPreview, setImagenPreview] = useState(null);

    const tomarFoto = () => {
        const imageSrc = webcamRef.current.getScreenshot();
        if (imageSrc) {
            // Convertir base64 a blob/file
            fetch(imageSrc)
                .then((res) => res.blob())
                .then((blob) => {
                    const file = new File([blob], `foto_${Date.now()}.jpg`, {
                        type: "image/jpeg",
                    });
                    onFotoTomada(file, imageSrc);
                });
        }
    };

    return (
        <div className="camara-modal">
            <div className="camara-container">
                <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        facingMode: "environment",
                    }}
                    className="webcam-video"
                />
                <div className="camara-botones">
                    <button className="btn-tomar" onClick={tomarFoto}>
                        📸 Tomar foto
                    </button>
                    <button className="btn-cerrar" onClick={onCancelar}>
                        ❌ Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CamaraProducto;
