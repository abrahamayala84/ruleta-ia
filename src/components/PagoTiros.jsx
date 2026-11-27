import React, { useState } from "react";
import { auth, db } from "../firebase";
import { doc, setDoc, increment, arrayUnion } from "firebase/firestore";

function PagoTiros({ cantidad, precio, ahorro, onSuccess, onClose }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [metodoPago, setMetodoPago] = useState("");
    const [codigoOXXO, setCodigoOXXO] = useState(null);

    // URL de la función de Firebase (ajústala si cambias el nombre)
    const FUNCTION_URL =
        "https://us-central1-aaaaa-d6657.cloudfunctions.net/createPaymentPreference";

    // ============================================
    // 1. Modo Prueba (simula pago exitoso)
    // ============================================
    const handlePagoSimulado = async () => {
        setLoading(true);
        setError("");

        try {
            const user = auth.currentUser;
            if (!user) {
                setError("Debes iniciar sesión");
                setLoading(false);
                return;
            }

            // Simular proceso de pago (2 segundos)
            await new Promise((resolve) => setTimeout(resolve, 2000));

            // Agregar tiros directamente en Firestore
            const userRef = doc(db, "users", user.uid);

            // setDoc + merge: funciona aunque el documento aún no exista
            // increment: suma atómica, sin leer antes
            await setDoc(
                userRef,
                {
                    tiros: increment(cantidad),
                    historialCompras: arrayUnion({
                        cantidad: cantidad,
                        precio: precio,
                        metodoPago: "Modo Prueba",
                        fecha: new Date(),
                        status: "completed",
                    }),
                },
                { merge: true },
            );

            setLoading(false);
            if (onSuccess) onSuccess();
        } catch (err) {
            console.error("Error en modo prueba:", err);
            setError("Error al procesar el pago de prueba");
            setLoading(false);
        }
    };

    // ============================================
    // 2. Pago real con Mercado Pago (tarjeta)
    // ============================================
    const handlePagoMercadoPago = async () => {
        setLoading(true);
        setError("");

        try {
            const user = auth.currentUser;
            if (!user) {
                setError("Debes iniciar sesión");
                return;
            }

            const response = await fetch(FUNCTION_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    cantidad: cantidad,
                    precio: precio,
                    descripcion: `${cantidad} tiros para Ruleta App - Ahorro: $${ahorro} MXN`,
                    userId: user.uid,
                    metodo: "mercadopago",
                }),
            });

            const data = await response.json();

            if (response.ok && data.initPoint) {
                // Redirigir a Mercado Pago
                window.location.href = data.initPoint;
            } else {
                console.error("Error en respuesta:", data);
                setError(
                    data.error || "Error al iniciar el pago con Mercado Pago",
                );
            }
        } catch (err) {
            console.error("Error de red:", err);
            setError("Error de conexión. Intenta con el modo prueba.");
        } finally {
            setLoading(false);
        }
    };

    // ============================================
    // 3. Generar pago OXXO (obtener código de referencia)
    // ============================================
    const handlePagoOXXO = async () => {
        setLoading(true);
        setError("");

        try {
            const user = auth.currentUser;
            if (!user) {
                setError("Debes iniciar sesión");
                return;
            }

            const response = await fetch(FUNCTION_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    cantidad: cantidad,
                    precio: precio,
                    descripcion: `${cantidad} tiros para Ruleta App - Pago OXXO`,
                    userId: user.uid,
                    metodo: "oxxo",
                }),
            });

            const data = await response.json();

            if (response.ok && data.preferenceId) {
                setCodigoOXXO({
                    codigo: data.preferenceId,
                    initPoint: data.initPoint,
                    cantidad: cantidad,
                    precio: precio,
                });
            } else {
                setError(data.error || "Error al generar el pago OXXO");
            }
        } catch (err) {
            console.error("Error:", err);
            setError("Error de conexión. Intenta con el modo prueba.");
        } finally {
            setLoading(false);
        }
    };

    // ============================================
    // 4. Confirmar pago OXXO (simulado)
    // ============================================
    const confirmarPagoOXXO = async () => {
        setLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                setError("Debes iniciar sesión");
                setLoading(false);
                return;
            }
            const userRef = doc(db, "users", user.uid);

            await setDoc(
                userRef,
                {
                    tiros: increment(cantidad),
                    historialCompras: arrayUnion({
                        cantidad: cantidad,
                        precio: precio,
                        metodoPago: "OXXO",
                        fecha: new Date(),
                        status: "completed",
                        codigoReferencia: codigoOXXO?.codigo || null,
                    }),
                },
                { merge: true },
            );

            setCodigoOXXO(null);
            setLoading(false);
            if (onSuccess) onSuccess();
        } catch (err) {
            console.error("Error:", err);
            setError("Error al confirmar el pago");
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-pago" onClick={(e) => e.stopPropagation()}>
                <div className="modal-pago-header">
                    <h2>💳 Completar Pago</h2>
                    <button className="close-btn" onClick={onClose}>
                        ×
                    </button>
                </div>

                {!codigoOXXO ? (
                    <>
                        <div className="resumen-pago">
                            <h3>📋 Resumen de compra</h3>
                            <div className="resumen-item">
                                <span>{cantidad} Tiros para Ruleta</span>
                                <span>${(precio + ahorro).toFixed(2)} MXN</span>
                            </div>
                            <div className="resumen-item descuento">
                                <span>🎯 Descuento por volumen</span>
                                <span>-${ahorro.toFixed(2)} MXN</span>
                            </div>
                            <div className="resumen-item total">
                                <strong>Total a pagar</strong>
                                <strong>${precio.toFixed(2)} MXN</strong>
                            </div>
                        </div>

                        <div className="metodos-pago">
                            <h3>🎯 Elige tu método de pago</h3>

                            <div
                                className="metodo-item"
                                onClick={() => setMetodoPago("mercadopago")}
                            >
                                <div className="metodo-radio">
                                    <input
                                        type="radio"
                                        name="metodo"
                                        checked={metodoPago === "mercadopago"}
                                        readOnly
                                    />
                                </div>
                                <div className="metodo-icono">💳</div>
                                <div className="metodo-info">
                                    <h4>Mercado Pago</h4>
                                    <p>Paga con tarjeta de crédito/débito</p>
                                </div>
                            </div>

                            <div
                                className="metodo-item"
                                onClick={() => setMetodoPago("oxxo")}
                            >
                                <div className="metodo-radio">
                                    <input
                                        type="radio"
                                        name="metodo"
                                        checked={metodoPago === "oxxo"}
                                        readOnly
                                    />
                                </div>
                                <div className="metodo-icono">🏪</div>
                                <div className="metodo-info">
                                    <h4>Pago en OXXO</h4>
                                    <p>
                                        Recibe un código para pagar en cualquier
                                        OXXO
                                    </p>
                                </div>
                            </div>

                            <div
                                className="metodo-item"
                                onClick={() => setMetodoPago("simulado")}
                            >
                                <div className="metodo-radio">
                                    <input
                                        type="radio"
                                        name="metodo"
                                        checked={metodoPago === "simulado"}
                                        readOnly
                                    />
                                </div>
                                <div className="metodo-icono">🔧</div>
                                <div className="metodo-info">
                                    <h4>Modo Prueba</h4>
                                    <p>Pago simulado (solo para pruebas)</p>
                                </div>
                            </div>
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <div className="modal-pago-actions">
                            {metodoPago === "mercadopago" && (
                                <button
                                    className="btn-pagar-mp"
                                    onClick={handlePagoMercadoPago}
                                    disabled={loading}
                                >
                                    {loading
                                        ? "⏳ Procesando..."
                                        : "💳 Pagar con Mercado Pago"}
                                </button>
                            )}

                            {metodoPago === "oxxo" && (
                                <button
                                    className="btn-pagar-oxxo"
                                    onClick={handlePagoOXXO}
                                    disabled={loading}
                                >
                                    {loading
                                        ? "⏳ Generando código..."
                                        : "🏪 Generar pago OXXO"}
                                </button>
                            )}

                            {metodoPago === "simulado" && (
                                <button
                                    className="btn-pagar-simulado"
                                    onClick={handlePagoSimulado}
                                    disabled={loading}
                                >
                                    {loading
                                        ? "⏳ Procesando..."
                                        : "🔧 Pagar (Modo Prueba)"}
                                </button>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="oxxo-info">
                        <div className="oxxo-icono">🏪</div>
                        <h3>Instrucciones para pagar en OXXO</h3>
                        <ol>
                            <li>1. Ve a cualquier tienda OXXO</li>
                            <li>
                                2. Indica que quieres pagar con Mercado Pago
                            </li>
                            <li>
                                3. Proporciona el siguiente código de
                                referencia:
                            </li>
                        </ol>
                        <div className="codigo-oxxo">{codigoOXXO.codigo}</div>
                        <p className="oxxo-monto">
                            Monto a pagar: ${codigoOXXO.precio} MXN
                        </p>
                        <div className="modal-pago-actions">
                            <button
                                className="btn-verificar"
                                onClick={confirmarPagoOXXO}
                                disabled={loading}
                            >
                                {loading ? "⏳ Verificando..." : "✅ Ya pagué"}
                            </button>
                            <button
                                className="btn-cancelar-oxxo"
                                onClick={() => setCodigoOXXO(null)}
                            >
                                ❌ Cancelar
                            </button>
                        </div>
                    </div>
                )}

                <div className="seguridad-info">
                    <p>🔒 Pago 100% seguro</p>
                    <p>
                        ✅ Aceptamos tarjetas de crédito, débito y efectivo en
                        OXXO
                    </p>
                </div>
            </div>
        </div>
    );
}

export default PagoTiros;
