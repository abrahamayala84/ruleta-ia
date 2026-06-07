import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import {
    collection,
    getDocs,
    updateDoc,
    doc,
    getDoc,
} from "firebase/firestore";
import { QRCodeSVG } from "qrcode.react";

function Canjear() {
    const navigate = useNavigate();
    const [premiosGanados, setPremiosGanados] = useState([]);
    const [productosNegocio, setProductosNegocio] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mensaje, setMensaje] = useState("");
    const [esDueno, setEsDueno] = useState(false);
    const [mostrarProductos, setMostrarProductos] = useState(false);
    const [premioSeleccionado, setPremioSeleccionado] = useState(null);
    const [negocioInfo, setNegocioInfo] = useState(null);

    useEffect(() => {
        const loadData = async () => {
            const user = auth.currentUser;
            if (!user) {
                navigate("/login");
                return;
            }

            try {
                const negociosRef = collection(db, "negocios");
                const querySnapshot = await getDocs(negociosRef);

                const premios = [];
                let tieneNegocios = false;

                for (const negocioDoc of querySnapshot.docs) {
                    const negocioData = negocioDoc.data();
                    const historial = negocioData.historial || [];

                    if (negocioData.userId === user.uid) {
                        tieneNegocios = true;
                    }

                    const premiosUsuario = historial.filter(
                        (item) => item.usuarioId === user.uid && !item.canjeado,
                    );

                    if (premiosUsuario.length > 0) {
                        premios.push(
                            ...premiosUsuario.map((premio) => ({
                                ...premio,
                                negocioId: negocioDoc.id,
                                negocioNombre:
                                    negocioData.name || negocioData.nombre,
                                negocioLogo: negocioData.logoURL,
                                negocioCategoria:
                                    negocioData.category || negocioData.genero,
                                negocioProductos: negocioData.productos || [],
                            })),
                        );
                    }
                }

                setPremiosGanados(premios);
                setEsDueno(tieneNegocios);
            } catch (error) {
                console.error("Error:", error);
                setMensaje("Error al cargar tus premios");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [navigate]);

    const generarCodigoCanje = () => {
        return Math.random().toString(36).substring(2, 10).toUpperCase();
    };

    const handleSeleccionarPremio = (premio) => {
        setPremioSeleccionado(premio);
        setProductosNegocio(premio.negocioProductos || []);
        setNegocioInfo({
            id: premio.negocioId,
            nombre: premio.negocioNombre,
            logo: premio.negocioLogo,
        });
        setMostrarProductos(true);
    };

    const handleCanjearProducto = async (producto) => {
        try {
            const negocioRef = doc(
                db,
                "negocios",
                premioSeleccionado.negocioId,
            );
            const docSnap = await getDoc(negocioRef);
            const negocioData = docSnap.data();
            const historialActual = negocioData.historial || [];

            const codigo = generarCodigoCanje();

            const historialActualizado = historialActual.map((item) => {
                const itemTimestamp = item.timestamp?.toDate
                    ? item.timestamp.toDate().getTime()
                    : new Date(item.timestamp).getTime();
                const premioTimestamp = premioSeleccionado.timestamp?.toDate
                    ? premioSeleccionado.timestamp.toDate().getTime()
                    : new Date(premioSeleccionado.timestamp).getTime();

                if (
                    itemTimestamp === premioTimestamp &&
                    item.usuarioId === premioSeleccionado.usuarioId
                ) {
                    return {
                        ...item,
                        canjeado: true,
                        codigoCanje: codigo,
                        fechaCanje: new Date(),
                        productoCanjeado: producto.nombre,
                        descuentoAplicado: producto.descuento || 0,
                    };
                }
                return item;
            });

            await updateDoc(negocioRef, { historial: historialActualizado });

            const productosActualizados = [...(negocioData.productos || [])];
            const productoIndex = productosActualizados.findIndex(
                (p) => p.id === producto.id,
            );
            if (
                productoIndex !== -1 &&
                productosActualizados[productoIndex].stock > 0
            ) {
                productosActualizados[productoIndex].stock -= 1;
                await updateDoc(negocioRef, {
                    productos: productosActualizados,
                });
            }

            let mensajeCanje = `✅ ¡Premio canjeado con éxito!\n\n`;
            mensajeCanje += `🎁 Premio: ${premioSeleccionado.premio}\n`;
            mensajeCanje += `📦 Producto: ${producto.nombre}\n`;
            mensajeCanje += `🏪 Negocio: ${premioSeleccionado.negocioNombre}\n`;
            if (producto.descuento && producto.descuento > 0) {
                mensajeCanje += `🎫 Descuento aplicado: ${producto.descuento}%\n`;
            }
            mensajeCanje += `\n🔑 Código de canje: ${codigo}\n\n`;
            mensajeCanje += `Presenta este código en el negocio para obtener tu producto.`;

            setMensaje(mensajeCanje);

            setPremiosGanados(
                premiosGanados.filter(
                    (p) =>
                        p.timestamp !== premioSeleccionado.timestamp ||
                        p.usuarioId !== premioSeleccionado.usuarioId,
                ),
            );
            setMostrarProductos(false);
            setPremioSeleccionado(null);

            setTimeout(() => {
                setMensaje("");
            }, 8000);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al canjear el premio");
        }
    };

    if (loading) {
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🔄 Cargando tus premios...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            <div className="app-explanation">
                <h1>🎁 Canjea tus Premios</h1>
                <p className="subtitle">
                    ¡Canjea los premios que has ganado en las ruletas!
                </p>
                <div
                    className="description"
                    style={{ maxWidth: "600px", margin: "0 auto" }}
                >
                    <p>
                        ✅ <strong>¿Cómo funciona?</strong>
                    </p>
                    <p>1. Gira la ruleta y gana premios exclusivos.</p>
                    <p>2. Cada premio lo puedes canjear en el mismo negocio.</p>
                    <p>
                        3. Selecciona un producto del negocio donde ganaste tu
                        premio.
                    </p>
                    <p>4. Confirma el canje y obtén un código único.</p>
                    <p>5. Presenta el código en el negocio.</p>
                </div>
            </div>

            {esDueno && (
                <div style={{ textAlign: "center", marginBottom: "20px" }}>
                    <button
                        className="btn-gestion-productos"
                        onClick={() => navigate("/gestion-productos")}
                    >
                        📦 Gestionar productos de mi negocio
                    </button>
                </div>
            )}

            {mensaje && (
                <div className="mensaje-flotante">
                    <p>{mensaje}</p>
                </div>
            )}

            {mostrarProductos && premioSeleccionado && (
                <div className="modal-overlay">
                    <div
                        className="modal-content"
                        style={{
                            maxWidth: "600px",
                            maxHeight: "80vh",
                            overflowY: "auto",
                        }}
                    >
                        <h2>🎁 Canjear: {premioSeleccionado.premio}</h2>
                        <p>
                            Selecciona un producto de{" "}
                            <strong>{premioSeleccionado.negocioNombre}</strong>:
                        </p>

                        {productosNegocio.length === 0 ? (
                            <div
                                style={{ textAlign: "center", padding: "20px" }}
                            >
                                <p>
                                    ⚠️ El negocio aún no tiene productos
                                    disponibles
                                </p>
                                <button
                                    className="btn-secundario"
                                    onClick={() => setMostrarProductos(false)}
                                >
                                    Cancelar
                                </button>
                            </div>
                        ) : (
                            <div className="productos-canje-grid">
                                {productosNegocio.map((producto, idx) => (
                                    <div
                                        key={idx}
                                        className="producto-canje-card"
                                        onClick={() =>
                                            handleCanjearProducto(producto)
                                        }
                                    >
                                        {producto.imagenURL && (
                                            <img
                                                src={producto.imagenURL}
                                                alt={producto.nombre}
                                                className="producto-canje-img"
                                            />
                                        )}
                                        <div className="producto-canje-info">
                                            <h3>{producto.nombre}</h3>
                                            <p>{producto.descripcion}</p>
                                            {producto.precio && (
                                                <p>
                                                    💰 Precio: {producto.precio}
                                                </p>
                                            )}
                                            {producto.descuento > 0 && (
                                                <p className="descuento-text">
                                                    🎫 Descuento:{" "}
                                                    {producto.descuento}%
                                                </p>
                                            )}
                                            <button className="btn-canjear-producto">
                                                🎫 Canjear con mi premio
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        <button
                            className="btn-secundario"
                            onClick={() => setMostrarProductos(false)}
                            style={{ marginTop: "15px" }}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            {premiosGanados.length === 0 && !mostrarProductos ? (
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🎯 No tienes premios pendientes</h3>
                    <button
                        className="btn-primary"
                        onClick={() => navigate("/")}
                    >
                        Ir al Dashboard
                    </button>
                </div>
            ) : (
                !mostrarProductos && (
                    <div className="business-grid">
                        {premiosGanados.map((premio, index) => (
                            <div key={index} className="business-card">
                                <div className="business-card-header">
                                    {premio.negocioLogo && (
                                        <img
                                            src={premio.negocioLogo}
                                            alt={premio.negocioNombre}
                                            className="business-logo"
                                        />
                                    )}
                                    <h3>{premio.negocioNombre}</h3>
                                    <span className="category">
                                        {premio.negocioCategoria || "Premio"}
                                    </span>
                                </div>
                                <div className="business-card-body">
                                    <p className="premio-nombre-ganado">
                                        🎁 Premio: {premio.premio}
                                    </p>
                                    <p>
                                        📅 Ganado:{" "}
                                        {premio.timestamp?.toDate
                                            ? new Date(
                                                  premio.timestamp.toDate(),
                                              ).toLocaleDateString()
                                            : new Date(
                                                  premio.timestamp,
                                              ).toLocaleDateString()}
                                    </p>
                                    <span className="estado-pendiente">
                                        ⏳ Pendiente de canje
                                    </span>
                                </div>
                                <div className="business-card-footer">
                                    <button
                                        className="play-button"
                                        onClick={() =>
                                            handleSeleccionarPremio(premio)
                                        }
                                    >
                                        🎫 Canjear Premio
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            )}
        </div>
    );
}

export default Canjear;
