import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import {
    doc,
    getDoc,
    updateDoc,
    collection,
    getDocs,
} from "firebase/firestore";
import EscannerQRModal from "../components/EscannerQRModal";

function EscannerQR() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [mensaje, setMensaje] = useState("");
    const [premioEncontrado, setPremioEncontrado] = useState(null);
    const [loading, setLoading] = useState(false);
    const [codigoManual, setCodigoManual] = useState("");
    const [mostrarScanner, setMostrarScanner] = useState(false);
    const [modo, setModo] = useState("manual");

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (!currentUser) {
            navigate("/login");
            return;
        }
        setUser(currentUser);
    }, [navigate]);

    const buscarPremio = async (codigoQR) => {
        setLoading(true);
        setMensaje("");
        try {
            const negociosRef = collection(db, "negocios");
            const querySnapshot = await getDocs(negociosRef);

            for (const negocioDoc of querySnapshot.docs) {
                const negocioData = negocioDoc.data();
                const historial = negocioData.historial || [];

                const premio = historial.find(
                    (item) => item.codigoCanje === codigoQR && !item.canjeado,
                );

                if (premio) {
                    if (
                        negocioData.userId !== user.uid &&
                        negocioData.creadoPor !== user.uid
                    ) {
                        setMensaje(
                            "❌ Este código no pertenece a un negocio tuyo",
                        );
                        setLoading(false);
                        return;
                    }

                    setPremioEncontrado({
                        ...premio,
                        negocioId: negocioDoc.id,
                        negocioNombre: negocioData.name || negocioData.nombre,
                    });
                    setMensaje("");
                    return;
                }
            }
            setMensaje("❌ Código no válido o premio ya canjeado");
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al buscar el código");
        } finally {
            setLoading(false);
        }
    };

    const handleScan = (codigo) => {
        setMostrarScanner(false);
        buscarPremio(codigo);
    };

    const confirmarCanje = async () => {
        if (!premioEncontrado) return;

        setLoading(true);
        try {
            const negocioRef = doc(db, "negocios", premioEncontrado.negocioId);
            const negocioSnap = await getDoc(negocioRef);
            const negocioData = negocioSnap.data();
            const historial = negocioData.historial || [];

            const historialActualizado = historial.map((item) => {
                if (
                    item.codigoCanje === premioEncontrado.codigoCanje &&
                    !item.canjeado
                ) {
                    return {
                        ...item,
                        canjeado: true,
                        fechaCanjeNegocio: new Date(),
                    };
                }
                return item;
            });

            await updateDoc(negocioRef, { historial: historialActualizado });
            setMensaje(
                `✅ ¡Premio canjeado con éxito! 🎁 ${premioEncontrado.premio}`,
            );

            setTimeout(() => {
                setPremioEncontrado(null);
                setMensaje("");
                setCodigoManual("");
            }, 4000);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al canjear el premio");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="escanner-container">
            <div className="app-explanation">
                <h1>🎫 Canjear Premio</h1>
                <p>Ingresa el código o escanea el QR del cliente</p>
            </div>

            {mensaje && <div className="mensaje-flotante">{mensaje}</div>}

            <div className="modo-selector">
                <button
                    className={`modo-btn ${modo === "manual" ? "active" : ""}`}
                    onClick={() => {
                        setModo("manual");
                        setPremioEncontrado(null);
                    }}
                >
                    ⌨️ Ingresar Código
                </button>
                <button
                    className={`modo-btn ${modo === "camara" ? "active" : ""}`}
                    onClick={() => {
                        setModo("camara");
                        setPremioEncontrado(null);
                        setMostrarScanner(true);
                    }}
                >
                    📷 Escanear QR
                </button>
            </div>

            {modo === "manual" && !premioEncontrado && (
                <div className="codigo-manual-container">
                    <div className="codigo-icon">🔑</div>
                    <h3>Código de canje</h3>
                    <input
                        type="text"
                        className="codigo-input"
                        placeholder="Ej: ABC123XYZ"
                        value={codigoManual}
                        onChange={(e) =>
                            setCodigoManual(e.target.value.toUpperCase())
                        }
                    />
                    <button
                        className="btn-buscar"
                        onClick={() => buscarPremio(codigoManual)}
                        disabled={loading}
                    >
                        {loading ? "🔍 Buscando..." : "🔍 Verificar"}
                    </button>
                </div>
            )}

            {premioEncontrado && (
                <div className="premio-escaneado-card">
                    <h2>🎉 ¡Premio válido!</h2>
                    <div className="premio-info-escaneado">
                        <p>
                            <strong>🏪 Negocio:</strong>{" "}
                            {premioEncontrado.negocioNombre}
                        </p>
                        <p>
                            <strong>🎁 Premio:</strong>{" "}
                            {premioEncontrado.premio}
                        </p>
                        <p>
                            <strong>👤 Cliente:</strong>{" "}
                            {premioEncontrado.usuarioEmail}
                        </p>
                        <p>
                            <strong>🔑 Código:</strong>{" "}
                            {premioEncontrado.codigoCanje}
                        </p>
                    </div>
                    <button
                        className="btn-confirmar"
                        onClick={confirmarCanje}
                        disabled={loading}
                    >
                        ✅ Confirmar Canje
                    </button>
                </div>
            )}

            {mostrarScanner && (
                <EscannerQRModal
                    onScan={handleScan}
                    onCancelar={() => setMostrarScanner(false)}
                />
            )}
        </div>
    );
}

export default EscannerQR;
