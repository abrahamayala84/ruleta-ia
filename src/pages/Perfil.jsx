import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth, db, storage } from "../firebase";
import { updateProfile } from "firebase/auth";
import {
    doc,
    getDoc,
    setDoc,
    collection,
    getDocs,
    query,
    where,
    deleteDoc,
    arrayUnion,
} from "firebase/firestore";
import {
    ref,
    uploadBytes,
    getDownloadURL,
    deleteObject,
} from "firebase/storage";
import { QRCodeSVG } from "qrcode.react";
import { getFunctions, httpsCallable } from "firebase/functions";
import PagoTiros from "../components/PagoTiros";

function Perfil() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [mensaje, setMensaje] = useState("");
    const [seccionActiva, setSeccionActiva] = useState("datos");
    const functions = getFunctions();

    // Estados para pagos
    const [mostrarPago, setMostrarPago] = useState(false);
    const [paqueteSeleccionado, setPaqueteSeleccionado] = useState(null);
    const [historialCompras, setHistorialCompras] = useState([]);

    // Datos del usuario
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [editandoDatos, setEditandoDatos] = useState(false);
    const [fechaRegistro, setFechaRegistro] = useState("");
    const [tiros, setTiros] = useState(3);
    const [premiosPendientes, setPremiosPendientes] = useState([]);
    const [premiosCanjeados, setPremiosCanjeados] = useState([]);

    // Negocios del usuario
    const [misNegocios, setMisNegocios] = useState([]);
    const [confirmarEliminacion, setConfirmarEliminacion] = useState(null);

    // Refrescar
    const [refrescando, setRefrescando] = useState(false);

    // Productos de tienda (precios actualizados)
    const productosTienda = [
        {
            id: "tiros_1",
            nombre: "1 Tiro",
            cantidad: 1,
            precio: 2,
            ahorro: 0,
            popular: false,
        },
        {
            id: "tiros_5",
            nombre: "5 Tiros",
            cantidad: 5,
            precio: 9,
            ahorro: 1,
            popular: true,
        },
        {
            id: "tiros_10",
            nombre: "10 Tiros",
            cantidad: 10,
            precio: 15,
            ahorro: 5,
            popular: false,
        },
        {
            id: "tiros_20",
            nombre: "20 Tiros",
            cantidad: 20,
            precio: 25,
            ahorro: 15,
            popular: false,
        },
        {
            id: "tiros_50",
            nombre: "50 Tiros",
            cantidad: 50,
            precio: 50,
            ahorro: 50,
            popular: false,
        },
        {
            id: "tiros_100",
            nombre: "100 Tiros",
            cantidad: 100,
            precio: 80,
            ahorro: 120,
            popular: true,
        },
    ];

    useEffect(() => {
        cargarDatosCompletos();
        cargarHistorialCompras();
    }, []);

    // ============================================
    // CARGAR HISTORIAL DE COMPRAS (usando httpsCallable)
    // ============================================
    const cargarHistorialCompras = async () => {
        try {
            const getUserPurchases = httpsCallable(
                functions,
                "getUserPurchases",
            );
            const result = await getUserPurchases();
            if (result.data.success) {
                setHistorialCompras(result.data.purchases || []);
            }
        } catch (error) {
            console.error("Error cargando historial:", error);
        }
    };

    // ============================================
    // CARGAR TODOS LOS DATOS DEL USUARIO
    // ============================================
    const cargarDatosCompletos = async () => {
        const currentUser = auth.currentUser;
        if (!currentUser) {
            navigate("/login");
            return;
        }

        setUser(currentUser);
        setDisplayName(currentUser.displayName || "");
        setEmail(currentUser.email || "");

        try {
            const userDoc = await getDoc(doc(db, "users", currentUser.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                setFechaRegistro(
                    data.fechaRegistro || new Date().toLocaleDateString(),
                );
                setTiros(data.tiros ?? 3);
            } else {
                await setDoc(
                    doc(db, "users", currentUser.uid),
                    {
                        fechaRegistro: new Date().toLocaleDateString(),
                        tiros: 3,
                        historialCompras: [],
                    },
                    { merge: true },
                ).catch(() => {});
            }

            await cargarPremios(currentUser.uid);
            await cargarNegociosDelUsuario(currentUser.uid);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("Error al cargar datos: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    // ============================================
    // CARGAR PREMIOS (PENDIENTES Y CANJEADOS)
    // ============================================
    const cargarPremios = async (userId) => {
        try {
            const negociosRef = collection(db, "negocios");
            const querySnapshot = await getDocs(negociosRef);
            const pendientes = [];
            const canjeados = [];

            for (const negocioDoc of querySnapshot.docs) {
                const negocioData = negocioDoc.data();
                const historial = negocioData.historial || [];

                const premiosPendientesUsuario = historial.filter(
                    (item) => item.usuarioId === userId && !item.canjeado,
                );

                premiosPendientesUsuario.forEach((premio) => {
                    pendientes.push({
                        id: `${negocioDoc.id}_${premio.timestamp}`,
                        ...premio,
                        negocioId: negocioDoc.id,
                        negocioNombre: negocioData.name || negocioData.nombre,
                        negocioLogo: negocioData.logoURL,
                        negocioCategoria:
                            negocioData.category || negocioData.genero,
                        negocioPhone:
                            negocioData.phone || negocioData.telefonos,
                        negocioAddress:
                            negocioData.address || negocioData.direccion,
                    });
                });

                const premiosCanjeadosUsuario = historial.filter(
                    (item) =>
                        item.usuarioId === userId && item.canjeado === true,
                );

                premiosCanjeadosUsuario.forEach((premio) => {
                    canjeados.push({
                        id: `${negocioDoc.id}_${premio.timestamp}`,
                        ...premio,
                        negocioId: negocioDoc.id,
                        negocioNombre: negocioData.name || negocioData.nombre,
                        negocioLogo: negocioData.logoURL,
                        negocioCategoria:
                            negocioData.category || negocioData.genero,
                    });
                });
            }

            pendientes.sort((a, b) => {
                const fechaA = a.timestamp?.toDate
                    ? a.timestamp.toDate()
                    : new Date(a.timestamp);
                const fechaB = b.timestamp?.toDate
                    ? b.timestamp.toDate()
                    : new Date(b.timestamp);
                return fechaB - fechaA;
            });

            canjeados.sort((a, b) => {
                const fechaA = a.fechaCanje?.toDate
                    ? a.fechaCanje.toDate()
                    : new Date(a.fechaCanje);
                const fechaB = b.fechaCanje?.toDate
                    ? b.fechaCanje.toDate()
                    : new Date(b.fechaCanje);
                return fechaB - fechaA;
            });

            setPremiosPendientes(pendientes);
            setPremiosCanjeados(canjeados);
        } catch (error) {
            console.error("Error al cargar premios:", error);
        }
    };

    // ============================================
    // CARGAR NEGOCIOS DEL USUARIO (donde es dueño)
    // ============================================
    const cargarNegociosDelUsuario = async (userId) => {
        try {
            const negociosRef = collection(db, "negocios");
            const negocios = [];

            const q1 = query(negociosRef, where("userId", "==", userId));
            const snapshot1 = await getDocs(q1);
            snapshot1.forEach((doc) => {
                negocios.push({ id: doc.id, ...doc.data() });
            });

            const q2 = query(negociosRef, where("creadoPor", "==", userId));
            const snapshot2 = await getDocs(q2);
            snapshot2.forEach((doc) => {
                if (!negocios.find((n) => n.id === doc.id)) {
                    negocios.push({ id: doc.id, ...doc.data() });
                }
            });

            setMisNegocios(negocios);
        } catch (error) {
            console.error("Error al cargar negocios:", error);
        }
    };

    // ============================================
    // ELIMINAR NEGOCIO
    // ============================================
    const eliminarNegocio = async (negocio) => {
        try {
            if (negocio.logoURL) {
                try {
                    const logoRef = ref(
                        storage,
                        `logos/${user.uid}/${negocio.id}`,
                    );
                    await deleteObject(logoRef);
                } catch (err) {
                    console.log("No se pudo eliminar el logo:", err);
                }
            }

            const negocioRef = doc(db, "negocios", negocio.id);
            await deleteDoc(negocioRef);

            setMensaje(
                `✅ Negocio "${negocio.name || negocio.nombre}" eliminado correctamente`,
            );
            await cargarNegociosDelUsuario(user.uid);
            setConfirmarEliminacion(null);
            setTimeout(() => setMensaje(""), 3000);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al eliminar el negocio");
        }
    };

    // ============================================
    // ACTUALIZAR DATOS DEL USUARIO
    // ============================================
    const actualizarDatos = async () => {
        try {
            await updateProfile(user, { displayName });
            setEditandoDatos(false);
            setMensaje("✅ Datos actualizados");
            setTimeout(() => setMensaje(""), 3000);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al actualizar");
        }
    };

    // ============================================
    // INICIAR PAGO
    // ============================================
    const iniciarPago = (producto) => {
        console.log("🛒 Iniciando pago:", producto);
        setPaqueteSeleccionado(producto);
        setMostrarPago(true);
    };

    // ============================================
    // PAGO EXITOSO – recarga los datos
    // ============================================
    const handlePagoExitoso = async () => {
        setMostrarPago(false);
        setPaqueteSeleccionado(null);
        await cargarDatosCompletos();
        await cargarHistorialCompras();
        setMensaje(
            `✅ ¡Pago completado! Se agregaron ${paqueteSeleccionado?.cantidad} tiros`,
        );
        setTimeout(() => setMensaje(""), 4000);
    };

    // ============================================
    // REFRESCAR DATOS
    // ============================================
    const refrescarDatos = async () => {
        setRefrescando(true);
        await cargarDatosCompletos();
        await cargarHistorialCompras();
        setRefrescando(false);
        setMensaje("✅ Datos actualizados");
        setTimeout(() => setMensaje(""), 2000);
    };

    if (loading) {
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🔄 Cargando perfil...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="perfil-container">
            {/* Pestañas */}
            <div className="perfil-tabs">
                <button
                    className={`tab-btn ${seccionActiva === "datos" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("datos")}
                >
                    👤 Mis Datos
                </button>
                <button
                    className={`tab-btn ${seccionActiva === "tiros" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("tiros")}
                >
                    🎯 Comprar Tiros
                </button>
                <button
                    className={`tab-btn ${seccionActiva === "negocios" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("negocios")}
                >
                    🏪 Mis Negocios ({misNegocios.length})
                </button>
                <button
                    className={`tab-btn ${seccionActiva === "refresh" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("refresh")}
                >
                    🔄 Refrescar
                </button>
            </div>

            {mensaje && <div className="mensaje-flotante">{mensaje}</div>}

            {/* SECCIÓN 1: DATOS DEL USUARIO + PREMIOS */}
            {seccionActiva === "datos" && (
                <div className="seccion-perfil">
                    <div className="card-perfil">
                        <h2>👤 Datos del Usuario</h2>
                        <div className="info-usuario">
                            <div className="campo">
                                <label>Nombre:</label>
                                {editandoDatos ? (
                                    <input
                                        type="text"
                                        value={displayName}
                                        onChange={(e) =>
                                            setDisplayName(e.target.value)
                                        }
                                    />
                                ) : (
                                    <p>{displayName || "Sin nombre"}</p>
                                )}
                            </div>
                            <div className="campo">
                                <label>Email:</label>
                                <p>{email}</p>
                            </div>
                            <div className="campo">
                                <label>Fecha de registro:</label>
                                <p>{fechaRegistro}</p>
                            </div>
                            <div className="campo">
                                <label>Tiros disponibles:</label>
                                <p className="tiros-disponibles">
                                    🎯 {tiros} tiros
                                </p>
                            </div>
                        </div>
                        {editandoDatos ? (
                            <div className="acciones">
                                <button
                                    className="btn-guardar"
                                    onClick={actualizarDatos}
                                >
                                    💾 Guardar
                                </button>
                                <button
                                    className="btn-cancelar"
                                    onClick={() => setEditandoDatos(false)}
                                >
                                    Cancelar
                                </button>
                            </div>
                        ) : (
                            <button
                                className="btn-editar"
                                onClick={() => setEditandoDatos(true)}
                            >
                                ✏️ Editar perfil
                            </button>
                        )}
                    </div>

                    <div className="card-perfil">
                        <h2>📜 Historial de Compras</h2>
                        {historialCompras.length === 0 ? (
                            <p>Aún no has realizado compras</p>
                        ) : (
                            <div className="historial-compras">
                                {historialCompras.map((compra, idx) => (
                                    <div key={idx} className="compra-item">
                                        <div className="compra-info">
                                            <span className="compra-cantidad">
                                                🎯 {compra.cantidad} tiros
                                            </span>
                                            <span className="compra-precio">
                                                💵 ${compra.precio} MXN
                                            </span>
                                        </div>
                                        <div className="compra-metodo">
                                            <span>
                                                💳{" "}
                                                {compra.metodoPago ||
                                                    "Mercado Pago"}
                                            </span>
                                            <span className="compra-fecha">
                                                {new Date(
                                                    compra.fecha?.toDate(),
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="card-perfil">
                        <h2>🎁 Premios Pendientes de Canje</h2>
                        {premiosPendientes.length === 0 ? (
                            <div className="vacio-container">
                                <p>📭 No tienes premios pendientes</p>
                                <button
                                    className="btn-primary"
                                    onClick={() => navigate("/")}
                                >
                                    Girar ruleta
                                </button>
                            </div>
                        ) : (
                            <div className="premios-pendientes-grid">
                                {premiosPendientes.map((premio, idx) => (
                                    <div
                                        key={idx}
                                        className="premio-pendiente-card"
                                    >
                                        <div className="premio-card-header">
                                            {premio.negocioLogo && (
                                                <img
                                                    src={premio.negocioLogo}
                                                    alt={premio.negocioNombre}
                                                    className="negocio-logo-mini"
                                                />
                                            )}
                                            <div className="negocio-info-mini">
                                                <h3>{premio.negocioNombre}</h3>
                                                <span className="categoria-mini">
                                                    {premio.negocioCategoria ||
                                                        "Negocio"}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="premio-card-body">
                                            <div className="premio-info">
                                                <p className="premio-nombre">
                                                    🎁 {premio.premio}
                                                </p>
                                                <p className="premio-fecha">
                                                    📅 Ganado:{" "}
                                                    {new Date(
                                                        premio.timestamp?.toDate(),
                                                    ).toLocaleDateString()}
                                                </p>
                                                <div className="negocio-contacto">
                                                    <p>
                                                        📞{" "}
                                                        {premio.negocioPhone ||
                                                            "Sin teléfono"}
                                                    </p>
                                                    <p>
                                                        📍{" "}
                                                        {premio.negocioAddress ||
                                                            "Sin dirección"}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="premio-qr-container">
                                                <QRCodeSVG
                                                    value={`${premio.codigoCanje || premio.id}|${premio.negocioId}|${premio.premio}`}
                                                    size={100}
                                                />
                                                <p className="qr-text">
                                                    Escanea para canjear
                                                </p>
                                            </div>
                                        </div>
                                        <div className="premio-card-footer">
                                            <span className="estado-pendiente-badge">
                                                ⏳ Pendiente
                                            </span>
                                            <button
                                                className="btn-canjear-ahora"
                                                onClick={() =>
                                                    navigate("/canjear")
                                                }
                                            >
                                                🎫 Canjear ahora
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="card-perfil">
                        <h2>📜 Historial de Premios Canjeados</h2>
                        {premiosCanjeados.length === 0 ? (
                            <p>Aún no has canjeado ningún premio</p>
                        ) : (
                            <div className="premios-canjeados-grid">
                                {premiosCanjeados.map((premio, idx) => (
                                    <div
                                        key={idx}
                                        className="premio-canjeado-card"
                                    >
                                        <div className="canjeado-header">
                                            {premio.negocioLogo && (
                                                <img
                                                    src={premio.negocioLogo}
                                                    alt={premio.negocioNombre}
                                                    className="canjeado-logo"
                                                />
                                            )}
                                            <div>
                                                <h4>{premio.negocioNombre}</h4>
                                                <p>{premio.premio}</p>
                                            </div>
                                        </div>
                                        <div className="canjeado-body">
                                            <p>
                                                ✅ Canjeado:{" "}
                                                {new Date(
                                                    premio.fechaCanje?.toDate(),
                                                ).toLocaleDateString()}
                                            </p>
                                            {premio.codigoCanje && (
                                                <p>
                                                    🔑 Código:{" "}
                                                    {premio.codigoCanje}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* SECCIÓN 2: COMPRA DE TIROS */}
            {seccionActiva === "tiros" && (
                <div className="seccion-perfil">
                    <div className="card-perfil">
                        <h2>🎯 Comprar Tiros para la Ruleta</h2>
                        <p className="tiros-actuales">
                            Tiros actuales: <strong>{tiros}</strong>
                        </p>
                        <div className="paquetes-tiros">
                            {productosTienda.map((producto) => (
                                <div
                                    key={producto.id}
                                    className={`paquete ${producto.popular ? "popular" : ""}`}
                                    onClick={() => iniciarPago(producto)}
                                >
                                    {producto.popular && (
                                        <span className="badge-popular">
                                            🔥 Más vendido
                                        </span>
                                    )}
                                    <h3>🎯 {producto.nombre}</h3>
                                    <p className="precio">
                                        ${producto.precio} MXN
                                    </p>
                                    {producto.ahorro > 0 && (
                                        <p className="ahorro">
                                            🔥 Ahorra ${producto.ahorro}
                                        </p>
                                    )}
                                    <button type="button">Comprar</button>
                                </div>
                            ))}
                        </div>
                        <div className="tabla-precios">
                            <h4>📊 Precios por volumen</h4>
                            <div className="precios-grid">
                                <div className="precio-item">
                                    <span>1 tiro</span>
                                    <span>$2</span>
                                    <span>-</span>
                                </div>
                                <div className="precio-item">
                                    <span>5 tiros</span>
                                    <span>$9</span>
                                    <span>$1</span>
                                </div>
                                <div className="precio-item">
                                    <span>10 tiros</span>
                                    <span>$15</span>
                                    <span>$5</span>
                                </div>
                                <div className="precio-item">
                                    <span>20 tiros</span>
                                    <span>$25</span>
                                    <span>$15</span>
                                </div>
                                <div className="precio-item">
                                    <span>50 tiros</span>
                                    <span>$50</span>
                                    <span>$50</span>
                                </div>
                                <div className="precio-item destacado">
                                    <span>🔥 100 tiros</span>
                                    <span>$80</span>
                                    <span>$120</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* SECCIÓN 3: MIS NEGOCIOS */}
            {seccionActiva === "negocios" && (
                <div className="seccion-perfil">
                    {misNegocios.length === 0 ? (
                        <div className="card-perfil">
                            <h2>🏪 Mis Negocios</h2>
                            <p>No tienes negocios registrados como dueño</p>
                            <button
                                className="btn-crear"
                                onClick={() => navigate("/tienda-virtual")}
                            >
                                + Crear mi tienda virtual
                            </button>
                        </div>
                    ) : (
                        misNegocios.map((negocio) => (
                            <div
                                key={negocio.id}
                                className="card-perfil negocio-card"
                            >
                                <div className="negocio-header">
                                    {negocio.logoURL && (
                                        <img
                                            src={negocio.logoURL}
                                            alt="Logo"
                                            className="negocio-logo"
                                        />
                                    )}
                                    <div className="negocio-info">
                                        <h3>
                                            {negocio.name || negocio.nombre}
                                        </h3>
                                        <p className="categoria">
                                            {negocio.category || negocio.genero}
                                        </p>
                                        <p>
                                            📞{" "}
                                            {negocio.phone || negocio.telefonos}
                                        </p>
                                        <p>
                                            📍{" "}
                                            {negocio.address ||
                                                negocio.direccion}
                                        </p>
                                    </div>
                                </div>
                                <div className="negocio-acciones">
                                    <button
                                        className="btn-editar"
                                        onClick={() =>
                                            navigate(
                                                `/tienda-virtual/${negocio.id}`,
                                            )
                                        }
                                    >
                                        ✏️ Administrar Tienda
                                    </button>
                                    <button
                                        className="btn-ver"
                                        onClick={() =>
                                            navigate(`/ruleta/${negocio.id}`)
                                        }
                                    >
                                        🎡 Ver ruleta
                                    </button>
                                    <button
                                        className="btn-eliminar-negocio"
                                        onClick={() =>
                                            setConfirmarEliminacion(negocio)
                                        }
                                    >
                                        🗑️ Eliminar
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* SECCIÓN 4: REFRESCAR */}
            {seccionActiva === "refresh" && (
                <div className="seccion-perfil">
                    <div className="card-perfil refresh-card">
                        <h2>🔄 Actualizar Datos</h2>
                        <button
                            className="btn-refrescar"
                            onClick={refrescarDatos}
                            disabled={refrescando}
                        >
                            {refrescando
                                ? "🔄 Actualizando..."
                                : "🔄 Refrescar Datos"}
                        </button>
                    </div>
                </div>
            )}

            {/* Modal de pago */}
            {mostrarPago && paqueteSeleccionado && (
                <PagoTiros
                    cantidad={paqueteSeleccionado.cantidad}
                    precio={paqueteSeleccionado.precio}
                    ahorro={paqueteSeleccionado.ahorro || 0}
                    onSuccess={handlePagoExitoso}
                    onClose={() => setMostrarPago(false)}
                />
            )}

            {/* Modal de confirmación para eliminar negocio */}
            {confirmarEliminacion && (
                <div className="modal-overlay">
                    <div className="modal-confirm">
                        <h3>⚠️ Eliminar Negocio</h3>
                        <p>
                            ¿Eliminar{" "}
                            <strong>
                                {confirmarEliminacion.name ||
                                    confirmarEliminacion.nombre}
                            </strong>
                            ?
                        </p>
                        <div className="modal-actions">
                            <button
                                className="btn-danger"
                                onClick={() =>
                                    eliminarNegocio(confirmarEliminacion)
                                }
                            >
                                Sí, eliminar
                            </button>
                            <button
                                className="btn-secundario"
                                onClick={() => setConfirmarEliminacion(null)}
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Perfil;
