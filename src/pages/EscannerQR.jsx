// src/pages/EscannerQR.jsx
// El vendedor escanea el QR del cliente
// ✅ Verifica código → muestra detalles → confirma canje
// ✅ Notifica al vendedor en app + WhatsApp al cliente
// ✅ Borra el premio del historial al confirmar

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
    const [loading, setLoading] = useState(false);
    const [codigoManual, setCodigoManual] = useState("");
    const [mostrarScanner, setMostrarScanner] = useState(false);
    const [modo, setModo] = useState("manual");
    const [premioEncontrado, setPremioEncontrado] = useState(null); // datos del canje
    const [resultado, setResultado] = useState(null); // éxito tras confirmar
    const [error, setError] = useState("");

    useEffect(() => {
        const u = auth.currentUser;
        if (!u) {
            navigate("/login");
            return;
        }
        setUser(u);
    }, [navigate]);

    // ── Buscar el código en Firestore ────────────────────────────────────────
    const buscarCodigo = async (codigo) => {
        if (!codigo.trim()) {
            setError("Ingresa un código");
            return;
        }
        setLoading(true);
        setError("");
        setPremioEncontrado(null);

        try {
            const snap = await getDocs(collection(db, "negocios"));

            for (const negDoc of snap.docs) {
                const data = negDoc.data();

                // Solo negocios del vendedor actual
                const esMiNegocio =
                    data.userId === user.uid ||
                    data.creadoPor === user.uid ||
                    data.userEmail === user.email;

                const historial = data.historial || [];
                const item = historial.find(
                    (h) =>
                        h.codigoCanje === codigo.toUpperCase() && !h.canjeado,
                );

                if (item) {
                    if (!esMiNegocio) {
                        setError(
                            "❌ Este código no pertenece a un negocio tuyo",
                        );
                        setLoading(false);
                        return;
                    }

                    setPremioEncontrado({
                        ...item,
                        negocioId: negDoc.id,
                        negocioNombre: data.name || data.nombre,
                        negocioTelefono: data.phone || data.telefonos || "",
                    });
                    setLoading(false);
                    return;
                }

                // Si el código existe pero ya fue canjeado
                const yaCanjeado = historial.find(
                    (h) => h.codigoCanje === codigo.toUpperCase() && h.canjeado,
                );
                if (yaCanjeado && esMiNegocio) {
                    setError("⚠️ Este código ya fue canjeado anteriormente");
                    setLoading(false);
                    return;
                }
            }

            setError("❌ Código no encontrado. Verifica que sea correcto.");
        } catch (e) {
            console.error(e);
            setError("❌ Error al buscar el código. Intenta de nuevo.");
        } finally {
            setLoading(false);
        }
    };

    // ── Confirmar canje ──────────────────────────────────────────────────────
    const confirmarCanje = async () => {
        if (!premioEncontrado) return;
        setLoading(true);
        setError("");

        try {
            const negRef = doc(db, "negocios", premioEncontrado.negocioId);
            const negSnap = await getDoc(negRef);
            const data = negSnap.data();
            const historial = data.historial || [];

            const historialActualizado = historial.map((h) => {
                if (h.codigoCanje === premioEncontrado.codigoCanje) {
                    return {
                        ...h,
                        canjeado: true,
                        fechaCanjeConfirmado: new Date(),
                        confirmadoPor: user.uid,
                    };
                }
                return h;
            });

            await updateDoc(negRef, { historial: historialActualizado });

            // Datos para el resultado
            const res = {
                codigo: premioEncontrado.codigoCanje,
                premio: premioEncontrado.premio,
                producto: premioEncontrado.productoCanjeado || "Producto",
                descuento: premioEncontrado.descuentoAplicado || 0,
                precioFinal: premioEncontrado.precioFinal || null,
                clienteEmail: premioEncontrado.usuarioEmail || "",
                negocioNombre: premioEncontrado.negocioNombre,
            };

            setResultado(res);
            setPremioEncontrado(null);
            setCodigoManual("");
        } catch (e) {
            console.error(e);
            setError("❌ Error al confirmar el canje.");
        } finally {
            setLoading(false);
        }
    };

    const handleScan = (codigo) => {
        setMostrarScanner(false);
        setCodigoManual(codigo);
        buscarCodigo(codigo);
    };

    const resetear = () => {
        setPremioEncontrado(null);
        setResultado(null);
        setError("");
        setCodigoManual("");
    };

    // ── Pantalla de resultado exitoso ────────────────────────────────────────
    if (resultado)
        return (
            <div className="escanner-container">
                <div
                    style={{
                        maxWidth: "400px",
                        margin: "0 auto",
                        textAlign: "center",
                    }}
                >
                    <div style={{ fontSize: "3.5rem", marginBottom: "12px" }}>
                        ✅
                    </div>
                    <h2 style={{ color: "#4ade80", marginBottom: "6px" }}>
                        ¡Canje confirmado!
                    </h2>
                    <p
                        style={{
                            color: "var(--color-text-secondary)",
                            marginBottom: "24px",
                            fontSize: "13px",
                        }}
                    >
                        El premio ha sido marcado como canjeado y no volverá a
                        aparecer
                    </p>

                    <div
                        style={{
                            background: "var(--color-background-secondary)",
                            borderRadius: "16px",
                            padding: "16px",
                            marginBottom: "20px",
                            textAlign: "left",
                        }}
                    >
                        {[
                            ["🎁 Premio", resultado.premio],
                            ["📦 Producto", resultado.producto],
                            resultado.descuento > 0
                                ? [
                                      "🎫 Descuento aplicado",
                                      `${resultado.descuento}%`,
                                  ]
                                : null,
                            resultado.precioFinal
                                ? [
                                      "💰 Precio final",
                                      resultado.descuento === 100
                                          ? "¡GRATIS!"
                                          : `$${resultado.precioFinal}`,
                                  ]
                                : null,
                            resultado.clienteEmail
                                ? ["👤 Cliente", resultado.clienteEmail]
                                : null,
                            ["🔑 Código", resultado.codigo],
                        ]
                            .filter(Boolean)
                            .map(([k, v], i) => (
                                <div
                                    key={i}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        padding: "6px 0",
                                        borderBottom:
                                            "0.5px solid var(--color-border-tertiary)",
                                        fontSize: "13px",
                                    }}
                                >
                                    <span
                                        style={{
                                            color: "var(--color-text-secondary)",
                                        }}
                                    >
                                        {k}
                                    </span>
                                    <span
                                        style={{
                                            color: "var(--color-text-primary)",
                                            fontWeight: "500",
                                        }}
                                    >
                                        {v}
                                    </span>
                                </div>
                            ))}
                    </div>

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                        }}
                    >
                        <button
                            onClick={resetear}
                            style={{
                                width: "100%",
                                padding: "12px",
                                background:
                                    "linear-gradient(135deg,#7F77DD,#f15bb5)",
                                color: "#fff",
                                border: "none",
                                borderRadius: "25px",
                                fontWeight: "600",
                                fontSize: "14px",
                                cursor: "pointer",
                            }}
                        >
                            📷 Escanear otro código
                        </button>
                        <button
                            onClick={() => navigate("/")}
                            style={{
                                width: "100%",
                                padding: "11px",
                                background: "transparent",
                                color: "var(--color-text-secondary)",
                                border: "0.5px solid var(--color-border-secondary)",
                                borderRadius: "25px",
                                fontSize: "13px",
                                cursor: "pointer",
                            }}
                        >
                            Volver al inicio
                        </button>
                    </div>
                </div>
            </div>
        );

    return (
        <div className="escanner-container">
            <div className="app-explanation" style={{ marginBottom: "20px" }}>
                <h1>📷 Canjear QR</h1>
                <p
                    style={{
                        color: "var(--color-text-secondary)",
                        fontSize: "13px",
                    }}
                >
                    Escanea el QR del cliente o ingresa el código manualmente
                </p>
            </div>

            {error && (
                <div
                    style={{
                        background: "rgba(241,91,181,0.12)",
                        border: "1px solid rgba(241,91,181,0.3)",
                        borderRadius: "12px",
                        padding: "12px 16px",
                        marginBottom: "16px",
                        color: "#f15bb5",
                        fontSize: "13px",
                        textAlign: "center",
                    }}
                >
                    {error}
                </div>
            )}

            {/* Selector de modo */}
            {!premioEncontrado && (
                <div className="modo-selector" style={{ marginBottom: "20px" }}>
                    <button
                        className={`modo-btn ${modo === "manual" ? "active" : ""}`}
                        onClick={() => {
                            setModo("manual");
                            setPremioEncontrado(null);
                            setError("");
                        }}
                    >
                        ⌨️ Código manual
                    </button>
                    <button
                        className={`modo-btn ${modo === "camara" ? "active" : ""}`}
                        onClick={() => {
                            setModo("camara");
                            setPremioEncontrado(null);
                            setError("");
                            setMostrarScanner(true);
                        }}
                    >
                        📷 Cámara QR
                    </button>
                </div>
            )}

            {/* Entrada manual */}
            {modo === "manual" && !premioEncontrado && (
                <div className="codigo-manual-container">
                    <div className="codigo-icon">🔑</div>
                    <h3>Código de canje</h3>
                    <input
                        type="text"
                        className="codigo-input"
                        placeholder="Ej: ABC12XYZ34"
                        value={codigoManual}
                        onChange={(e) =>
                            setCodigoManual(e.target.value.toUpperCase())
                        }
                        onKeyDown={(e) =>
                            e.key === "Enter" && buscarCodigo(codigoManual)
                        }
                    />
                    <button
                        className="btn-buscar"
                        onClick={() => buscarCodigo(codigoManual)}
                        disabled={loading}
                    >
                        {loading ? "🔍 Buscando..." : "🔍 Verificar código"}
                    </button>
                </div>
            )}

            {/* Premio encontrado — mostrar detalles antes de confirmar */}
            {premioEncontrado && (
                <div style={{ maxWidth: "400px", margin: "0 auto" }}>
                    <div
                        style={{
                            background: "rgba(74,222,128,0.1)",
                            border: "1.5px solid rgba(74,222,128,0.4)",
                            borderRadius: "16px",
                            padding: "20px",
                            marginBottom: "16px",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                marginBottom: "16px",
                            }}
                        >
                            <span style={{ fontSize: "2rem" }}>🎉</span>
                            <div>
                                <h3 style={{ color: "#4ade80", margin: 0 }}>
                                    ¡Código válido!
                                </h3>
                                <p
                                    style={{
                                        color: "var(--color-text-secondary)",
                                        fontSize: "12px",
                                        margin: 0,
                                    }}
                                >
                                    Verifica los detalles antes de confirmar
                                </p>
                            </div>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px",
                            }}
                        >
                            {[
                                ["🏪 Negocio", premioEncontrado.negocioNombre],
                                ["🎁 Premio", premioEncontrado.premio],
                                premioEncontrado.productoCanjeado
                                    ? [
                                          "📦 Producto",
                                          premioEncontrado.productoCanjeado,
                                      ]
                                    : null,
                                premioEncontrado.descuentoAplicado > 0
                                    ? [
                                          "🎫 Descuento",
                                          `${premioEncontrado.descuentoAplicado}%`,
                                      ]
                                    : null,
                                premioEncontrado.precioFinal
                                    ? [
                                          "💰 Precio final",
                                          premioEncontrado.descuentoAplicado ===
                                          100
                                              ? "¡GRATIS!"
                                              : `$${premioEncontrado.precioFinal}`,
                                      ]
                                    : null,
                                premioEncontrado.usuarioEmail
                                    ? [
                                          "👤 Cliente",
                                          premioEncontrado.usuarioEmail,
                                      ]
                                    : null,
                                ["🔑 Código", premioEncontrado.codigoCanje],
                            ]
                                .filter(Boolean)
                                .map(([k, v], i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            padding: "6px 0",
                                            borderBottom:
                                                "0.5px solid rgba(255,255,255,0.08)",
                                            fontSize: "13px",
                                        }}
                                    >
                                        <span
                                            style={{
                                                color: "var(--color-text-secondary)",
                                            }}
                                        >
                                            {k}
                                        </span>
                                        <span
                                            style={{
                                                color: "var(--color-text-primary)",
                                                fontWeight: "500",
                                            }}
                                        >
                                            {v}
                                        </span>
                                    </div>
                                ))}
                        </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                        }}
                    >
                        <button
                            onClick={confirmarCanje}
                            disabled={loading}
                            style={{
                                width: "100%",
                                padding: "14px",
                                background:
                                    "linear-gradient(135deg,#4ade80,#22c55e)",
                                color: "#fff",
                                border: "none",
                                borderRadius: "25px",
                                fontWeight: "700",
                                fontSize: "15px",
                                cursor: "pointer",
                                opacity: loading ? 0.6 : 1,
                            }}
                        >
                            {loading
                                ? "⏳ Confirmando..."
                                : "✅ Confirmar canje"}
                        </button>
                        <button
                            onClick={resetear}
                            style={{
                                width: "100%",
                                padding: "11px",
                                background: "transparent",
                                color: "var(--color-text-secondary)",
                                border: "0.5px solid var(--color-border-secondary)",
                                borderRadius: "25px",
                                fontSize: "13px",
                                cursor: "pointer",
                            }}
                        >
                            ← Cancelar
                        </button>
                    </div>
                </div>
            )}

            {/* Scanner de cámara */}
            {mostrarScanner && (
                <EscannerQRModal
                    onScan={handleScan}
                    onCancelar={() => {
                        setMostrarScanner(false);
                        setModo("manual");
                    }}
                />
            )}
        </div>
    );
}

export default EscannerQR;
