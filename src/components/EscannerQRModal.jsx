import React, { useRef, useEffect } from "react";
import QrScanner from "qr-scanner";

function EscannerQRModal({ onScan, onCancelar }) {
    const videoRef = useRef(null);
    const scannerRef = useRef(null);

    useEffect(() => {
        if (videoRef.current) {
            scannerRef.current = new QrScanner(
                videoRef.current,
                (result) => {
                    scannerRef.current.stop();
                    onScan(result.data);
                },
                {
                    highlightScanRegion: true,
                    highlightCodeOutline: true,
                },
            );
            scannerRef.current.start();
        }

        return () => {
            if (scannerRef.current) {
                scannerRef.current.stop();
                scannerRef.current.destroy();
            }
        };
    }, [onScan]);

    return (
        <div className="camara-modal">
            <div className="camara-container">
                <video ref={videoRef} className="webcam-video" />
                <div className="camara-botones">
                    <button className="btn-cerrar" onClick={onCancelar}>
                        ❌ Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}

export default EscannerQRModal;
