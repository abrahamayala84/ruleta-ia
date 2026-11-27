// src/pages/Tienda.jsx
// Estilo Mercado Libre: sidebar izquierdo + cards + dropdown + modal descuento + QR

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { db, auth } from "../firebase";
import {
    collection,
    getDocs,
    doc,
    getDoc,
    updateDoc,
} from "firebase/firestore";
import { QRCodeSVG } from "qrcode.react";

const COLORES = {
    pizzeria: "#3a2060",
    comida: "#3a2060",
    ropa: "#1a3a25",
    arte: "#3a1530",
    motos: "#3a2a10",
    autos: "#102040",
    hogar: "#1a3a25",
    electronica: "#102040",
    default: "#2a2a3a",
};
const EMOJIS = {
    pizzeria: "🍕",
    comida: "🍕",
    ropa: "👗",
    arte: "🎨",
    motos: "🏍️",
    autos: "🚗",
    hogar: "🏠",
    electronica: "📱",
    default: "📦",
};
const gc = (c) => COLORES[(c || "").toLowerCase()] || COLORES.default;
const ge = (c) => EMOJIS[(c || "").toLowerCase()] || EMOJIS.default;

const DESCUENTOS = [
    { l: "Sin descuento", v: 0 },
    { l: "10% OFF", v: 10 },
    { l: "15% OFF", v: 15 },
    { l: "20% OFF", v: 20 },
    { l: "25% OFF", v: 25 },
    { l: "30% OFF", v: 30 },
    { l: "50% OFF", v: 50 },
    { l: "Gratis 🎉", v: 100 },
];

// ── Modal elegir descuento ──────────────────────────────────────────────────
function ModalDescuento({ prod, premio, onConfirmar, onCerrar, canjeando }) {
    const [desc, setDesc] = useState(0);
    const precio = prod.precio ? parseFloat(prod.precio) : null;
    const precioFinal = precio ? (precio * (1 - desc / 100)).toFixed(2) : null;

    return (
        <div
            onClick={onCerrar}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,.65)",
                zIndex: 10000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#1e1e2f",
                    border: "1.5px solid #7F77DD",
                    borderRadius: "18px",
                    padding: "22px",
                    maxWidth: "340px",
                    width: "100%",
                }}
            >
                <div
                    style={{
                        fontSize: "16px",
                        fontWeight: "500",
                        color: "#fff",
                        marginBottom: "4px",
                    }}
                >
                    🎫 Canjear premio
                </div>
                <div
                    style={{
                        fontSize: "11px",
                        color: "rgba(255,255,255,.5)",
                        marginBottom: "14px",
                    }}
                >
                    Elige el descuento a aplicar en este producto
                </div>

                {/* Producto */}
                <div
                    style={{
                        background: "rgba(255,255,255,.06)",
                        borderRadius: "10px",
                        padding: "10px 12px",
                        marginBottom: "14px",
                    }}
                >
                    <div
                        style={{
                            fontSize: "13px",
                            fontWeight: "500",
                            color: "#fff",
                            marginBottom: "2px",
                        }}
                    >
                        {prod.nombre}
                    </div>
                    <div
                        style={{
                            fontSize: "10px",
                            color: "rgba(255,255,255,.45)",
                            marginBottom: "6px",
                        }}
                    >
                        🏪 {prod.negocioNombre} · Premio: {premio.premio}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                        }}
                    >
                        {precio && (
                            <span
                                style={{
                                    fontSize: "12px",
                                    color: "rgba(255,255,255,.4)",
                                    textDecoration:
                                        desc > 0 ? "line-through" : "none",
                                }}
                            >
                                ${prod.precio}
                            </span>
                        )}
                        {desc > 0 && precioFinal && (
                            <span
                                style={{
                                    fontSize: "17px",
                                    fontWeight: "500",
                                    color: "#4ade80",
                                }}
                            >
                                {desc === 100 ? "¡GRATIS!" : "$" + precioFinal}
                            </span>
                        )}
                        {desc > 0 && (
                            <span
                                style={{
                                    background: "#EAF3DE",
                                    color: "#2d6a04",
                                    fontSize: "10px",
                                    padding: "2px 8px",
                                    borderRadius: "20px",
                                    fontWeight: "600",
                                }}
                            >
                                -{desc}%
                            </span>
                        )}
                    </div>
                </div>

                {/* Premio */}
                <div
                    style={{
                        background: "rgba(127,119,221,.15)",
                        border: "1px solid rgba(127,119,221,.3)",
                        borderRadius: "10px",
                        padding: "8px 12px",
                        marginBottom: "14px",
                        fontSize: "12px",
                        color: "#9b93f0",
                    }}
                >
                    🎁 Premio activo: <strong>{premio.premio}</strong>
                </div>

                {/* Opciones */}
                <div
                    style={{
                        fontSize: "11px",
                        color: "rgba(255,255,255,.5)",
                        marginBottom: "8px",
                    }}
                >
                    Selecciona el descuento:
                </div>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "7px",
                        marginBottom: "16px",
                    }}
                >
                    {DESCUENTOS.map((op) => (
                        <button
                            key={op.v}
                            onClick={() => setDesc(op.v)}
                            style={{
                                padding: "9px 6px",
                                borderRadius: "10px",
                                border:
                                    desc === op.v
                                        ? "2px solid #7F77DD"
                                        : "1px solid rgba(255,255,255,.12)",
                                background:
                                    desc === op.v
                                        ? "rgba(127,119,221,.2)"
                                        : "transparent",
                                color:
                                    desc === op.v
                                        ? "#9b93f0"
                                        : "rgba(255,255,255,.6)",
                                fontSize: "12px",
                                fontWeight: desc === op.v ? "500" : "400",
                                cursor: "pointer",
                                textAlign: "center",
                            }}
                        >
                            {op.l}
                        </button>
                    ))}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                    <button
                        onClick={onCerrar}
                        style={{
                            flex: 1,
                            padding: "10px",
                            border: "1px solid rgba(255,255,255,.15)",
                            borderRadius: "25px",
                            background: "transparent",
                            color: "rgba(255,255,255,.5)",
                            cursor: "pointer",
                            fontSize: "12px",
                        }}
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={() => onConfirmar(desc)}
                        disabled={canjeando}
                        style={{
                            flex: 2,
                            padding: "10px",
                            border: "none",
                            borderRadius: "25px",
                            background:
                                "linear-gradient(135deg,#7F77DD,#f15bb5)",
                            color: "#fff",
                            cursor: "pointer",
                            fontWeight: "500",
                            fontSize: "13px",
                            opacity: canjeando ? 0.6 : 1,
                        }}
                    >
                        {canjeando ? "⏳ Generando..." : "✅ Confirmar canje"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Modal QR resultado ──────────────────────────────────────────────────────
function ModalQR({ datos, onCerrar }) {
    const {
        codigo,
        nombreProducto,
        negocioNombre,
        negocioTelefono,
        descuento,
        precioFinal,
        premioUsado,
    } = datos;

    const whatsapp = () => {
        const tel = (negocioTelefono || "").replace(/\D/g, "");
        if (!tel) return;
        const txt = `Hola, vengo a canjear mi premio en *${negocioNombre}*.\n\n🎁 Premio: ${premioUsado}\n📦 Producto: ${nombreProducto}\n${descuento > 0 ? `🎫 Descuento: ${descuento}%\n💰 Precio final: ${descuento === 100 ? "¡GRATIS!" : "$" + precioFinal}\n` : ""}\n🔑 Código: *${codigo}*\n\nPor favor escanea mi QR al llegar.`;
        window.open(
            `https://wa.me/52${tel}?text=${encodeURIComponent(txt)}`,
            "_blank",
        );
    };

    return (
        <div
            onClick={onCerrar}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,.75)",
                zIndex: 10000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#1e1e2f",
                    border: "1.5px solid #4ade80",
                    borderRadius: "20px",
                    padding: "24px",
                    maxWidth: "340px",
                    width: "100%",
                    textAlign: "center",
                }}
            >
                <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>
                    🎉
                </div>
                <h2
                    style={{
                        color: "#4ade80",
                        marginBottom: "4px",
                        fontSize: "1.2rem",
                    }}
                >
                    ¡Premio canjeado!
                </h2>
                <p
                    style={{
                        fontSize: "12px",
                        color: "rgba(255,255,255,.5)",
                        marginBottom: "18px",
                    }}
                >
                    Muestra este QR en{" "}
                    <strong style={{ color: "#fff" }}>{negocioNombre}</strong>
                </p>

                {/* QR */}
                <div
                    style={{
                        background: "white",
                        padding: "14px",
                        borderRadius: "14px",
                        display: "inline-block",
                        marginBottom: "14px",
                    }}
                >
                    <QRCodeSVG value={codigo} size={150} />
                </div>

                {/* Código */}
                <div
                    style={{
                        fontFamily: "monospace",
                        fontSize: "1.5rem",
                        fontWeight: "700",
                        letterSpacing: "4px",
                        color: "#7F77DD",
                        background: "rgba(127,119,221,.1)",
                        borderRadius: "12px",
                        padding: "10px",
                        marginBottom: "14px",
                    }}
                >
                    {codigo}
                </div>

                {/* Detalles */}
                <div
                    style={{
                        textAlign: "left",
                        background: "rgba(255,255,255,.05)",
                        borderRadius: "12px",
                        padding: "12px",
                        marginBottom: "18px",
                    }}
                >
                    {[
                        ["📦 Producto", nombreProducto],
                        ["🏪 Negocio", negocioNombre],
                        ["🎁 Premio", premioUsado],
                        descuento > 0
                            ? ["🎫 Descuento", `${descuento}%`]
                            : null,
                        descuento > 0 && precioFinal
                            ? [
                                  "💰 Precio final",
                                  descuento === 100
                                      ? "¡GRATIS!"
                                      : "$" + precioFinal,
                              ]
                            : null,
                    ]
                        .filter(Boolean)
                        .map(([k, v], i) => (
                            <div
                                key={i}
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    padding: "5px 0",
                                    borderBottom:
                                        "1px solid rgba(255,255,255,.06)",
                                    fontSize: "12px",
                                }}
                            >
                                <span style={{ color: "rgba(255,255,255,.5)" }}>
                                    {k}
                                </span>
                                <span
                                    style={{ color: "#fff", fontWeight: "500" }}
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
                        gap: "8px",
                    }}
                >
                    {negocioTelefono && (
                        <button
                            onClick={whatsapp}
                            style={{
                                width: "100%",
                                padding: "11px",
                                background: "#25D366",
                                color: "#fff",
                                border: "none",
                                borderRadius: "25px",
                                fontSize: "13px",
                                fontWeight: "600",
                                cursor: "pointer",
                            }}
                        >
                            💬 Avisar al negocio por WhatsApp
                        </button>
                    )}
                    <button
                        onClick={onCerrar}
                        style={{
                            width: "100%",
                            padding: "10px",
                            border: "1px solid rgba(255,255,255,.15)",
                            borderRadius: "25px",
                            background: "transparent",
                            color: "rgba(255,255,255,.5)",
                            cursor: "pointer",
                            fontSize: "13px",
                        }}
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Card de producto ────────────────────────────────────────────────────────
function ProductCard({ prod, premiosPendientes, onCanjeExitoso }) {
    const [dropOpen, setDropOpen] = useState(false);
    const [modalDesc, setModalDesc] = useState(null); // { prod, premio }
    const [modalQR, setModalQR] = useState(null);
    const [canjeando, setCanjeando] = useState(false);
    const dropRef = useRef(null);

    const sinStock = prod.stock !== undefined && prod.stock <= 0;
    const premiosNeg = premiosPendientes.filter(
        (p) => p.negocioId === prod.negocioId,
    );
    const canjeable = premiosNeg.length > 0 && !sinStock;
    const cat = (prod.negocioCategoria || "").toLowerCase();

    useEffect(() => {
        const h = (e) => {
            if (dropRef.current && !dropRef.current.contains(e.target))
                setDropOpen(false);
        };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    const confirmarCanje = async (descuento) => {
        if (!modalDesc) return;
        setCanjeando(true);
        try {
            const { prod: p, premio } = modalDesc;
            const negRef = doc(db, "negocios", p.negocioId);
            const negSnap = await getDoc(negRef);
            const data = negSnap.data();
            const historial = data.historial || [];

            const codigo = (
                Math.random().toString(36).substring(2, 8) +
                Math.random().toString(36).substring(2, 6)
            ).toUpperCase();
            const precioFinal = p.precio
                ? (parseFloat(p.precio) * (1 - descuento / 100)).toFixed(2)
                : null;

            const histActualizado = historial.map((h) => {
                const tsH = h.timestamp?.toDate
                    ? h.timestamp.toDate().getTime()
                    : new Date(h.timestamp || 0).getTime();
                const tsP = premio.timestamp?.toDate
                    ? premio.timestamp.toDate().getTime()
                    : new Date(premio.timestamp || 0).getTime();
                if (tsH === tsP && h.usuarioId === premio.usuarioId)
                    return {
                        ...h,
                        canjeado: true,
                        codigoCanje: codigo,
                        fechaCanje: new Date(),
                        productoCanjeado: p.nombre,
                        descuentoAplicado: descuento,
                        precioFinal,
                    };
                return h;
            });
            await updateDoc(negRef, { historial: histActualizado });

            setModalDesc(null);
            setModalQR({
                codigo,
                nombreProducto: p.nombre,
                negocioNombre: p.negocioNombre,
                negocioTelefono:
                    p.negocioTelefono || data.phone || data.telefonos || "",
                descuento,
                precioFinal,
                premioUsado: premio.premio,
            });
            if (onCanjeExitoso) onCanjeExitoso(premio);
        } catch (e) {
            console.error(e);
            alert("Error al canjear");
        } finally {
            setCanjeando(false);
        }
    };

    const pedir = () => {
        const tel = (prod.negocioTelefono || "").replace(/\D/g, "");
        if (!tel) return;
        window.open(
            `https://wa.me/52${tel}?text=${encodeURIComponent(`Hola, vi el producto *${prod.nombre}* en Ruleta App. ¿Está disponible?`)}`,
            "_blank",
        );
    };

    return (
        <>
            {modalDesc && (
                <ModalDescuento
                    prod={modalDesc.prod}
                    premio={modalDesc.premio}
                    onConfirmar={confirmarCanje}
                    onCerrar={() => setModalDesc(null)}
                    canjeando={canjeando}
                />
            )}
            {modalQR && (
                <ModalQR datos={modalQR} onCerrar={() => setModalQR(null)} />
            )}

            <div
                style={{
                    background: "var(--color-background-primary)",
                    border: canjeable
                        ? "1.5px solid #7F77DD"
                        : "0.5px solid var(--color-border-tertiary)",
                    borderRadius: "var(--border-radius-lg)",
                    overflow: "visible",
                    opacity: sinStock ? 0.6 : 1,
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                {/* Imagen */}
                <div
                    style={{
                        height: "120px",
                        background: gc(cat),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "2.2rem",
                        position: "relative",
                        borderRadius:
                            "var(--border-radius-lg) var(--border-radius-lg) 0 0",
                        overflow: "hidden",
                    }}
                >
                    {prod.imagenURL ? (
                        <img
                            src={prod.imagenURL}
                            alt={prod.nombre}
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                            }}
                            onError={(e) => (e.target.style.display = "none")}
                        />
                    ) : (
                        <span>{ge(cat)}</span>
                    )}
                    {canjeable && (
                        <span
                            style={{
                                position: "absolute",
                                top: 5,
                                left: 5,
                                background: "#EEEDFE",
                                color: "#534AB7",
                                fontSize: "9px",
                                padding: "2px 7px",
                                borderRadius: "20px",
                                fontWeight: "500",
                            }}
                        >
                            🎁 {premiosNeg.length} premio(s)
                        </span>
                    )}
                    {!canjeable && prod.popular && (
                        <span
                            style={{
                                position: "absolute",
                                top: 5,
                                left: 5,
                                background: "#FBEAF0",
                                color: "#72243E",
                                fontSize: "9px",
                                padding: "2px 7px",
                                borderRadius: "20px",
                                fontWeight: "500",
                            }}
                        >
                            ⭐ Popular
                        </span>
                    )}
                    {prod.descuento > 0 && (
                        <span
                            style={{
                                position: "absolute",
                                top: 5,
                                right: 5,
                                background: "#EAF3DE",
                                color: "#2d6a04",
                                fontSize: "9px",
                                padding: "2px 7px",
                                borderRadius: "20px",
                                fontWeight: "600",
                            }}
                        >
                            -{prod.descuento}%
                        </span>
                    )}
                    {sinStock && (
                        <span
                            style={{
                                position: "absolute",
                                top: 5,
                                right: 5,
                                background: "rgba(0,0,0,.65)",
                                color: "#fff",
                                fontSize: "9px",
                                padding: "2px 7px",
                                borderRadius: "20px",
                            }}
                        >
                            Sin stock
                        </span>
                    )}
                </div>

                {/* Body */}
                <div
                    style={{
                        padding: "8px 10px",
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            marginBottom: "2px",
                        }}
                    >
                        {prod.negocioLogo && (
                            <img
                                src={prod.negocioLogo}
                                alt=""
                                style={{
                                    width: "13px",
                                    height: "13px",
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                }}
                                onError={(e) =>
                                    (e.target.style.display = "none")
                                }
                            />
                        )}
                        <span
                            style={{
                                fontSize: "10px",
                                color: "var(--color-text-secondary)",
                            }}
                        >
                            {prod.negocioNombre} · {prod.negocioCategoria}
                        </span>
                    </div>
                    {prod.rating && (
                        <div
                            style={{
                                fontSize: "9px",
                                color: "#BA7517",
                                marginBottom: "2px",
                            }}
                        >
                            {"★".repeat(Math.round(prod.rating))}
                            {"☆".repeat(5 - Math.round(prod.rating))}{" "}
                            {prod.rating}
                        </div>
                    )}
                    <div
                        style={{
                            fontSize: "12px",
                            fontWeight: "500",
                            color: "var(--color-text-primary)",
                            marginBottom: "2px",
                            lineHeight: "1.3",
                        }}
                    >
                        {prod.nombre}
                    </div>
                    {prod.descripcion && (
                        <div
                            style={{
                                fontSize: "10px",
                                color: "var(--color-text-secondary)",
                                marginBottom: "6px",
                                lineHeight: "1.3",
                                flex: 1,
                            }}
                        >
                            {prod.descripcion.length > 55
                                ? prod.descripcion.substring(0, 53) + "..."
                                : prod.descripcion}
                        </div>
                    )}

                    {/* Precio */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginBottom: canjeable ? "6px" : "0",
                        }}
                    >
                        <div>
                            {prod.precioOriginal && prod.descuento > 0 && (
                                <span
                                    style={{
                                        fontSize: "10px",
                                        color: "var(--color-text-secondary)",
                                        textDecoration: "line-through",
                                        marginRight: "3px",
                                    }}
                                >
                                    ${prod.precioOriginal}
                                </span>
                            )}
                            {prod.precio && (
                                <span
                                    style={{
                                        fontSize: "13px",
                                        fontWeight: "500",
                                        color: "var(--color-text-primary)",
                                    }}
                                >
                                    ${prod.precio}
                                </span>
                            )}
                        </div>
                        {!canjeable && (
                            <button
                                onClick={pedir}
                                style={{
                                    background: "#25D366",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "20px",
                                    padding: "4px 10px",
                                    fontSize: "10px",
                                    cursor: "pointer",
                                    fontWeight: "500",
                                }}
                            >
                                💬 Pedir
                            </button>
                        )}
                    </div>

                    {/* Dropdown canje */}
                    {canjeable && (
                        <div ref={dropRef} style={{ position: "relative" }}>
                            <button
                                onClick={() => setDropOpen(!dropOpen)}
                                style={{
                                    width: "100%",
                                    background: "#7F77DD",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "var(--border-radius-md)",
                                    padding: "6px 10px",
                                    fontSize: "11px",
                                    cursor: "pointer",
                                    fontWeight: "500",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                }}
                            >
                                <span>🎫 Canjear con premio</span>
                                <span
                                    style={{
                                        fontSize: "9px",
                                        transform: dropOpen
                                            ? "rotate(180deg)"
                                            : "rotate(0)",
                                        transition: "transform .2s",
                                        display: "inline-block",
                                    }}
                                >
                                    ▼
                                </span>
                            </button>

                            {dropOpen && (
                                <div
                                    style={{
                                        position: "absolute",
                                        bottom: "calc(100% + 6px)",
                                        left: 0,
                                        right: 0,
                                        background: "#1e1e2f",
                                        border: "1.5px solid #7F77DD",
                                        borderRadius: "12px",
                                        boxShadow: "0 8px 32px rgba(0,0,0,.7)",
                                        zIndex: 9999,
                                        overflow: "hidden",
                                        minWidth: "160px",
                                    }}
                                >
                                    <div
                                        style={{
                                            padding: "8px 12px",
                                            borderBottom:
                                                "1px solid rgba(255,255,255,.1)",
                                            fontSize: "10px",
                                            color: "rgba(255,255,255,.55)",
                                            background: "rgba(127,119,221,.2)",
                                            fontWeight: "500",
                                        }}
                                    >
                                        🎫 Elige el premio:
                                    </div>
                                    {premiosNeg.map((premio, i) => (
                                        <div
                                            key={i}
                                            onClick={() => {
                                                setDropOpen(false);
                                                setModalDesc({ prod, premio });
                                            }}
                                            style={{
                                                padding: "10px 12px",
                                                cursor: "pointer",
                                                borderBottom:
                                                    i < premiosNeg.length - 1
                                                        ? "1px solid rgba(255,255,255,.07)"
                                                        : "none",
                                                transition: "background .15s",
                                            }}
                                            onMouseEnter={(e) =>
                                                (e.currentTarget.style.background =
                                                    "rgba(127,119,221,.25)")
                                            }
                                            onMouseLeave={(e) =>
                                                (e.currentTarget.style.background =
                                                    "transparent")
                                            }
                                        >
                                            <div
                                                style={{
                                                    fontSize: "12px",
                                                    fontWeight: "500",
                                                    color: "#fff",
                                                }}
                                            >
                                                🎁 {premio.premio}
                                            </div>
                                            <div
                                                style={{
                                                    fontSize: "9px",
                                                    color: "rgba(255,255,255,.4)",
                                                    marginTop: "2px",
                                                }}
                                            >
                                                Toca para elegir descuento →
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

// ── Sidebar ─────────────────────────────────────────────────────────────────
function Sidebar({
    productos,
    negocios,
    categoriaActiva,
    setCategoriaActiva,
    negocioFiltro,
    setNegocioFiltro,
    precioMin,
    setPrecioMin,
    precioMax,
    setPrecioMax,
    soloStock,
    setSoloStock,
    soloDescuento,
    setSoloDescuento,
    soloCanjeables,
    setSoloCanjeables,
    limpiar,
    setSidebarOpen,
}) {
    const categorias = [
        ...new Set(productos.map((p) => p.negocioCategoria).filter(Boolean)),
    ];
    return (
        <div style={{ paddingTop: "12px" }}>
            <div
                style={{
                    fontSize: "11px",
                    fontWeight: "500",
                    color: "var(--color-text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: ".7px",
                    padding: "0 14px 8px",
                }}
            >
                Categorías
            </div>
            {[
                { key: "todas", label: "Todas", n: productos.length },
                ...categorias.map((c) => ({
                    key: c.toLowerCase(),
                    label: c,
                    n: productos.filter(
                        (p) =>
                            (p.negocioCategoria || "").toLowerCase() ===
                            c.toLowerCase(),
                    ).length,
                })),
            ].map(({ key, label, n }) => (
                <div
                    key={key}
                    onClick={() => {
                        setCategoriaActiva(key);
                        if (setSidebarOpen) setSidebarOpen(false);
                    }}
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "7px 14px",
                        cursor: "pointer",
                        fontSize: "12px",
                        color:
                            categoriaActiva === key
                                ? "#534AB7"
                                : "var(--color-text-secondary)",
                        background:
                            categoriaActiva === key
                                ? "var(--color-background-secondary)"
                                : "transparent",
                        fontWeight: categoriaActiva === key ? "500" : "400",
                        borderLeft: `2px solid ${categoriaActiva === key ? "#7F77DD" : "transparent"}`,
                    }}
                >
                    <span>{label}</span>
                    <span
                        style={{
                            fontSize: "10px",
                            background:
                                categoriaActiva === key
                                    ? "#EEEDFE"
                                    : "var(--color-background-secondary)",
                            color:
                                categoriaActiva === key
                                    ? "#534AB7"
                                    : "var(--color-text-secondary)",
                            padding: "1px 7px",
                            borderRadius: "20px",
                        }}
                    >
                        {n}
                    </span>
                </div>
            ))}

            <div
                style={{
                    height: "0.5px",
                    background: "var(--color-border-tertiary)",
                    margin: "8px 14px",
                }}
            />

            <div style={{ padding: "0 14px 10px" }}>
                <div
                    style={{
                        fontSize: "11px",
                        fontWeight: "500",
                        color: "var(--color-text-secondary)",
                        textTransform: "uppercase",
                        letterSpacing: ".7px",
                        marginBottom: "7px",
                    }}
                >
                    Precio
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                    {[
                        ["Mín $", precioMin, setPrecioMin],
                        ["Máx $", precioMax, setPrecioMax],
                    ].map(([ph, val, set], i) => (
                        <input
                            key={i}
                            type="number"
                            placeholder={ph}
                            value={val}
                            onChange={(e) => set(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "5px 7px",
                                border: "0.5px solid var(--color-border-tertiary)",
                                borderRadius: "var(--border-radius-md)",
                                background: "var(--color-background-secondary)",
                                fontSize: "11px",
                                color: "var(--color-text-primary)",
                            }}
                        />
                    ))}
                </div>
            </div>

            <div
                style={{
                    height: "0.5px",
                    background: "var(--color-border-tertiary)",
                    margin: "0 14px 8px",
                }}
            />

            <div
                style={{
                    fontSize: "11px",
                    fontWeight: "500",
                    color: "var(--color-text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: ".7px",
                    padding: "0 14px 7px",
                }}
            >
                Negocio
            </div>
            {[{ id: "", nombre: "Todos" }, ...negocios].map((n) => (
                <div
                    key={n.id}
                    onClick={() => {
                        setNegocioFiltro(n.id);
                        if (setSidebarOpen) setSidebarOpen(false);
                    }}
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "7px 14px",
                        cursor: "pointer",
                        fontSize: "12px",
                        color:
                            negocioFiltro === n.id
                                ? "#534AB7"
                                : "var(--color-text-secondary)",
                        background:
                            negocioFiltro === n.id
                                ? "var(--color-background-secondary)"
                                : "transparent",
                        borderLeft: `2px solid ${negocioFiltro === n.id ? "#7F77DD" : "transparent"}`,
                    }}
                >
                    <span>{n.nombre}</span>
                    {n.id && (
                        <span
                            style={{
                                fontSize: "10px",
                                background: "var(--color-background-secondary)",
                                color: "var(--color-text-secondary)",
                                padding: "1px 6px",
                                borderRadius: "20px",
                            }}
                        >
                            {
                                productos.filter((p) => p.negocioId === n.id)
                                    .length
                            }
                        </span>
                    )}
                </div>
            ))}

            <div
                style={{
                    height: "0.5px",
                    background: "var(--color-border-tertiary)",
                    margin: "8px 14px",
                }}
            />

            <div
                style={{
                    padding: "0 14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                }}
            >
                {[
                    [soloStock, setSoloStock, "Solo con stock"],
                    [soloDescuento, setSoloDescuento, "Con descuento"],
                    [
                        soloCanjeables,
                        setSoloCanjeables,
                        "🎁 Canjeables con premio",
                    ],
                ].map(([val, set, label], i) => (
                    <label
                        key={i}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "12px",
                            color:
                                i === 2
                                    ? "#7F77DD"
                                    : val
                                      ? "var(--color-text-primary)"
                                      : "var(--color-text-secondary)",
                            cursor: "pointer",
                            fontWeight: i === 2 ? "500" : "400",
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={val}
                            onChange={(e) => set(e.target.checked)}
                            style={{ accentColor: "#7F77DD" }}
                        />{" "}
                        {label}
                    </label>
                ))}
            </div>

            <div style={{ padding: "14px" }}>
                <button
                    onClick={limpiar}
                    style={{
                        width: "100%",
                        padding: "7px",
                        border: "0.5px solid var(--color-border-secondary)",
                        borderRadius: "var(--border-radius-md)",
                        background: "transparent",
                        color: "var(--color-text-secondary)",
                        fontSize: "12px",
                        cursor: "pointer",
                    }}
                >
                    Limpiar filtros
                </button>
            </div>
        </div>
    );
}

// ── Página ──────────────────────────────────────────────────────────────────
function Tienda() {
    const [searchParams] = useSearchParams();
    const [productos, setProductos] = useState([]);
    const [negocios, setNegocios] = useState([]);
    const [premiosPendientes, setPremiosPendientes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [categoriaActiva, setCategoriaActiva] = useState("todas");
    const [negocioFiltro, setNegocioFiltro] = useState(
        searchParams.get("negocio") || "",
    );
    const [precioMin, setPrecioMin] = useState("");
    const [precioMax, setPrecioMax] = useState("");
    const [soloStock, setSoloStock] = useState(false);
    const [soloDescuento, setSoloDescuento] = useState(false);
    const [soloCanjeables, setSoloCanjeables] = useState(
        searchParams.get("canjeables") === "1",
    );
    const [orden, setOrden] = useState("relevancia");
    const [vista, setVista] = useState("grid");

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const user = auth.currentUser;
                const snap = await getDocs(collection(db, "negocios"));
                const prods = [],
                    negs = [],
                    pendientes = [];
                for (const d of snap.docs) {
                    const data = d.data();
                    const nn = data.name || data.nombre || "Sin nombre";
                    const nc = data.category || data.genero || "General";
                    const nt = data.phone || data.telefonos || "";
                    negs.push({ id: d.id, nombre: nn });
                    if (user)
                        (data.historial || [])
                            .filter(
                                (h) => h.usuarioId === user.uid && !h.canjeado,
                            )
                            .forEach((h) =>
                                pendientes.push({
                                    ...h,
                                    negocioId: d.id,
                                    negocioNombre: nn,
                                }),
                            );
                    (data.productos || []).forEach((p) =>
                        prods.push({
                            ...p,
                            negocioId: d.id,
                            negocioNombre: nn,
                            negocioLogo: data.logoURL || null,
                            negocioCategoria: nc,
                            negocioTelefono: nt,
                        }),
                    );
                }
                setProductos(prods);
                setNegocios(negs);
                setPremiosPendientes(pendientes);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const negociosConPremio = new Set(
        premiosPendientes.map((p) => p.negocioId),
    );
    const limpiar = () => {
        setSearchTerm("");
        setCategoriaActiva("todas");
        setNegocioFiltro("");
        setPrecioMin("");
        setPrecioMax("");
        setSoloStock(false);
        setSoloDescuento(false);
        setSoloCanjeables(false);
    };

    let filtrados = productos.filter((p) => {
        const mS =
            searchTerm === "" ||
            p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.negocioNombre?.toLowerCase().includes(searchTerm.toLowerCase());
        const mC =
            categoriaActiva === "todas" ||
            (p.negocioCategoria || "").toLowerCase() === categoriaActiva;
        const mN = negocioFiltro === "" || p.negocioId === negocioFiltro;
        const mPn =
            precioMin === "" || parseFloat(p.precio) >= parseFloat(precioMin);
        const mPx =
            precioMax === "" || parseFloat(p.precio) <= parseFloat(precioMax);
        const mSt = !soloStock || p.stock === undefined || p.stock > 0;
        const mD = !soloDescuento || p.descuento > 0;
        const mCj = !soloCanjeables || negociosConPremio.has(p.negocioId);
        return mS && mC && mN && mPn && mPx && mSt && mD && mCj;
    });

    if (orden === "precio-asc")
        filtrados = [...filtrados].sort(
            (a, b) => parseFloat(a.precio || 0) - parseFloat(b.precio || 0),
        );
    if (orden === "precio-desc")
        filtrados = [...filtrados].sort(
            (a, b) => parseFloat(b.precio || 0) - parseFloat(a.precio || 0),
        );
    if (orden === "rating")
        filtrados = [...filtrados].sort(
            (a, b) => (b.rating || 0) - (a.rating || 0),
        );

    const sidebarProps = {
        productos,
        negocios,
        categoriaActiva,
        setCategoriaActiva,
        negocioFiltro,
        setNegocioFiltro,
        precioMin,
        setPrecioMin,
        precioMax,
        setPrecioMax,
        soloStock,
        setSoloStock,
        soloDescuento,
        setSoloDescuento,
        soloCanjeables,
        setSoloCanjeables,
        limpiar,
    };

    if (loading)
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🔄 Cargando tienda...</h3>
                </div>
            </div>
        );

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                minHeight: "calc(100vh - 70px)",
                background: "var(--color-background-tertiary)",
            }}
        >
            {/* Topbar */}
            <div
                style={{
                    padding: "10px 14px",
                    borderBottom: "0.5px solid var(--color-border-tertiary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    background: "var(--color-background-primary)",
                    flexWrap: "wrap",
                }}
            >
                <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "7px 11px",
                        border: "0.5px solid var(--color-border-tertiary)",
                        borderRadius: "var(--border-radius-md)",
                        background: sidebarOpen
                            ? "var(--color-background-secondary)"
                            : "transparent",
                        color: "var(--color-text-primary)",
                        fontSize: "12px",
                        cursor: "pointer",
                    }}
                >
                    <i
                        className="ti ti-adjustments-horizontal"
                        aria-hidden="true"
                    ></i>{" "}
                    Filtros {sidebarOpen ? "▲" : "▼"}
                </button>
                <div
                    style={{ flex: 1, minWidth: "140px", position: "relative" }}
                >
                    <i
                        className="ti ti-search"
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            left: "9px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            color: "var(--color-text-secondary)",
                            fontSize: "14px",
                        }}
                    ></i>
                    <input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar productos o negocios..."
                        style={{
                            width: "100%",
                            padding: "7px 10px 7px 30px",
                            border: "0.5px solid var(--color-border-tertiary)",
                            borderRadius: "var(--border-radius-md)",
                            background: "var(--color-background-secondary)",
                            fontSize: "13px",
                            color: "var(--color-text-primary)",
                        }}
                    />
                </div>
                <select
                    value={orden}
                    onChange={(e) => setOrden(e.target.value)}
                    style={{
                        padding: "7px 8px",
                        border: "0.5px solid var(--color-border-tertiary)",
                        borderRadius: "var(--border-radius-md)",
                        background: "var(--color-background-secondary)",
                        fontSize: "12px",
                        color: "var(--color-text-primary)",
                    }}
                >
                    <option value="relevancia">Relevancia</option>
                    <option value="precio-asc">Precio ↑</option>
                    <option value="precio-desc">Precio ↓</option>
                    <option value="rating">Mejor calificados</option>
                </select>
                <div style={{ display: "flex", gap: "3px" }}>
                    {[
                        ["grid", "ti-layout-grid"],
                        ["lista", "ti-list"],
                    ].map(([v, ico]) => (
                        <button
                            key={v}
                            onClick={() => setVista(v)}
                            aria-label={v}
                            style={{
                                width: "32px",
                                height: "32px",
                                border: "0.5px solid var(--color-border-tertiary)",
                                borderRadius: "var(--border-radius-md)",
                                background:
                                    vista === v
                                        ? "var(--color-background-secondary)"
                                        : "transparent",
                                cursor: "pointer",
                                color: "var(--color-text-primary)",
                                fontSize: "14px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <i className={`ti ${ico}`} aria-hidden="true"></i>
                        </button>
                    ))}
                </div>
            </div>

            {/* Filtros móvil colapsados */}
            {sidebarOpen && (
                <div
                    style={{
                        background: "var(--color-background-primary)",
                        borderBottom:
                            "0.5px solid var(--color-border-tertiary)",
                    }}
                >
                    <Sidebar
                        {...sidebarProps}
                        setSidebarOpen={setSidebarOpen}
                    />
                </div>
            )}

            <div style={{ display: "flex", flex: 1 }}>
                {/* Sidebar desktop */}
                <div
                    className="sidebar-desktop"
                    style={{
                        width: "200px",
                        minWidth: "200px",
                        borderRight: "0.5px solid var(--color-border-tertiary)",
                        background: "var(--color-background-primary)",
                        overflowY: "auto",
                        display: "none",
                    }}
                >
                    <Sidebar {...sidebarProps} />
                </div>

                {/* Contenido */}
                <div
                    style={{ flex: 1, padding: "12px 14px", overflowY: "auto" }}
                >
                    {/* Banner premios */}
                    {premiosPendientes.length > 0 && !soloCanjeables && (
                        <div
                            onClick={() => setSoloCanjeables(true)}
                            style={{
                                background: "#EEEDFE",
                                border: "0.5px solid #AFA9EC",
                                borderRadius: "var(--border-radius-lg)",
                                padding: "10px 12px",
                                marginBottom: "12px",
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                cursor: "pointer",
                                flexWrap: "wrap",
                            }}
                        >
                            <span style={{ fontSize: "1.3rem" }}>🎁</span>
                            <div style={{ flex: 1, minWidth: "100px" }}>
                                <div
                                    style={{
                                        fontSize: "12px",
                                        color: "#534AB7",
                                        fontWeight: "500",
                                    }}
                                >
                                    Tienes {premiosPendientes.length} premio(s)
                                    para canjear
                                </div>
                                <div
                                    style={{
                                        fontSize: "10px",
                                        color: "#7F77DD",
                                    }}
                                >
                                    Los productos con borde morado son
                                    canjeables — toca aquí para verlos
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Breadcrumb */}
                    <div
                        style={{
                            fontSize: "11px",
                            color: "var(--color-text-secondary)",
                            marginBottom: "10px",
                        }}
                    >
                        🛒 Tienda
                        {categoriaActiva !== "todas" && (
                            <>
                                {" "}
                                ›{" "}
                                <span
                                    style={{
                                        color: "var(--color-text-primary)",
                                    }}
                                >
                                    {categoriaActiva}
                                </span>
                            </>
                        )}
                        {negocioFiltro && (
                            <>
                                {" "}
                                ›{" "}
                                <span
                                    style={{
                                        color: "var(--color-text-primary)",
                                    }}
                                >
                                    {
                                        negocios.find(
                                            (n) => n.id === negocioFiltro,
                                        )?.nombre
                                    }
                                </span>
                            </>
                        )}
                        <span style={{ marginLeft: "8px" }}>
                            ({filtrados.length} producto(s))
                        </span>
                    </div>

                    {filtrados.length === 0 ? (
                        <div
                            className="form-container"
                            style={{ textAlign: "center" }}
                        >
                            <div
                                style={{
                                    fontSize: "3rem",
                                    marginBottom: "12px",
                                }}
                            >
                                📭
                            </div>
                            <h3>Sin productos con estos filtros</h3>
                            <button
                                className="btn-primary"
                                style={{ marginTop: "14px" }}
                                onClick={limpiar}
                            >
                                Limpiar filtros
                            </button>
                        </div>
                    ) : (
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns:
                                    vista === "grid"
                                        ? "repeat(auto-fill, minmax(150px, 1fr))"
                                        : "1fr",
                                gap: "10px",
                            }}
                        >
                            {filtrados.map((prod, i) => (
                                <ProductCard
                                    key={i}
                                    prod={prod}
                                    premiosPendientes={premiosPendientes}
                                    onCanjeExitoso={(p) =>
                                        setPremiosPendientes((prev) =>
                                            prev.filter((x) => x !== p),
                                        )
                                    }
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @media(min-width:768px){.sidebar-desktop{display:block!important;}}
                @media(max-width:767px){.sidebar-desktop{display:none!important;}}
            `}</style>
        </div>
    );
}

export default Tienda;
