import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { auth, db, storage } from "../firebase";
import {
    doc,
    getDoc,
    updateDoc,
    addDoc,
    collection,
    serverTimestamp,
} from "firebase/firestore";
import {
    ref,
    uploadBytes,
    getDownloadURL,
    deleteObject,
} from "firebase/storage";
import Webcam from "react-webcam";

function TiendaVirtual() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [loading, setLoading] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [seccionActiva, setSeccionActiva] = useState("datos");

    // Estado para la cámara
    const [mostrarCamara, setMostrarCamara] = useState(false);
    const webcamRef = React.useRef(null);

    // ========== DATOS DEL NEGOCIO ==========
    const [business, setBusiness] = useState({
        id: null,
        name: "",
        phone: "",
        address: "",
        category: "",
        social: "",
        logoURL: null,
        userId: "",
        userEmail: "",
    });

    // ========== PREMIOS DE LA RULETA ==========
    const [premios, setPremios] = useState(
        Array(8).fill({
            isFollow: false,
            nombre: "",
            disponibles: 0,
            expiracion: "",
        }),
    );

    // ========== PRODUCTOS ==========
    const [productos, setProductos] = useState([]);
    const [mostrarFormProducto, setMostrarFormProducto] = useState(false);
    const [editandoProducto, setEditandoProducto] = useState(null);
    const [formProducto, setFormProducto] = useState({
        nombre: "",
        descripcion: "",
        precio: "",
        descuento: "",
        imagen: null,
        imagenPreview: null,
        stock: 0,
    });

    // ========== LOGO ==========
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);

    useEffect(() => {
        if (id) {
            cargarNegocioExistente();
        }
    }, [id]);

    const cargarNegocioExistente = async () => {
        setLoading(true);
        try {
            const docRef = doc(db, "negocios", id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                setBusiness({
                    id: docSnap.id,
                    name: data.name || data.nombre || "",
                    phone: data.phone || data.telefonos || "",
                    address: data.address || data.direccion || "",
                    category: data.category || data.genero || "",
                    social: data.social || "",
                    logoURL: data.logoURL || null,
                    userId: data.userId || data.creadoPor || "",
                    userEmail: data.userEmail || "",
                });
                setLogoPreview(data.logoURL);
                setPremios(
                    data.prizes ||
                        data.premios ||
                        Array(8).fill({
                            isFollow: false,
                            nombre: "",
                            disponibles: 0,
                            expiracion: "",
                        }),
                );
                setProductos(data.productos || []);
            }
        } catch (error) {
            console.error("Error:", error);
            setMensaje("Error al cargar el negocio");
        } finally {
            setLoading(false);
        }
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            const previewUrl = URL.createObjectURL(file);
            setLogoPreview(previewUrl);
        }
    };

    const subirLogo = async (negocioId) => {
        if (!logoFile) return business.logoURL;
        const imageRef = ref(storage, `logos/${business.userId}/${negocioId}`);
        await uploadBytes(imageRef, logoFile);
        return await getDownloadURL(imageRef);
    };

    const handlePremioChange = (index, field, value) => {
        const nuevosPremios = [...premios];
        nuevosPremios[index] = { ...nuevosPremios[index], [field]: value };
        if (field === "isFollow" && value === true) {
            nuevosPremios[index].nombre = "Sigue participando";
            nuevosPremios[index].disponibles = 0;
        }
        setPremios(nuevosPremios);
    };

    // ========== FUNCIONES DE PRODUCTOS ==========
    const handleProductoImagenChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const previewUrl = URL.createObjectURL(file);
            setFormProducto({
                ...formProducto,
                imagen: file,
                imagenPreview: previewUrl,
            });
        }
    };

    const tomarFotoProducto = () => {
        if (webcamRef.current) {
            const imageSrc = webcamRef.current.getScreenshot();
            if (imageSrc) {
                fetch(imageSrc)
                    .then((res) => res.blob())
                    .then((blob) => {
                        const file = new File(
                            [blob],
                            `producto_${Date.now()}.jpg`,
                            { type: "image/jpeg" },
                        );
                        setFormProducto({
                            ...formProducto,
                            imagen: file,
                            imagenPreview: imageSrc,
                        });
                        setMostrarCamara(false);
                        setMensaje("✅ Foto tomada correctamente");
                        setTimeout(() => setMensaje(""), 2000);
                    });
            }
        }
    };

    const subirProductoImagen = async (negocioId, productoId) => {
        if (!formProducto.imagen) return null;
        const imageRef = ref(storage, `productos/${negocioId}/${productoId}`);
        await uploadBytes(imageRef, formProducto.imagen);
        return await getDownloadURL(imageRef);
    };

    const guardarProducto = async () => {
        if (!business.id) {
            setMensaje(
                "⚠️ Primero guarda la tienda antes de agregar productos",
            );
            setTimeout(() => setMensaje(""), 3000);
            return;
        }
        if (!formProducto.nombre.trim()) {
            setMensaje("❌ El nombre del producto es obligatorio");
            return;
        }

        try {
            let productosActualizados = [...productos];

            if (editandoProducto) {
                const index = productosActualizados.findIndex(
                    (p) => p.id === editandoProducto.id,
                );
                let imagenURL = editandoProducto.imagenURL;
                if (formProducto.imagen) {
                    if (editandoProducto.imagenURL) {
                        await deleteObject(
                            ref(
                                storage,
                                `productos/${business.id}/${editandoProducto.id}`,
                            ),
                        ).catch(() => {});
                    }
                    imagenURL = await subirProductoImagen(
                        business.id,
                        editandoProducto.id,
                    );
                }
                productosActualizados[index] = {
                    ...productosActualizados[index],
                    nombre: formProducto.nombre,
                    descripcion: formProducto.descripcion,
                    precio: formProducto.precio,
                    descuento: formProducto.descuento,
                    imagenURL: imagenURL,
                    stock: parseInt(formProducto.stock) || 0,
                };
            } else {
                const nuevoId = Date.now().toString();
                const imagenURL = await subirProductoImagen(
                    business.id,
                    nuevoId,
                );
                productosActualizados.push({
                    id: nuevoId,
                    nombre: formProducto.nombre,
                    descripcion: formProducto.descripcion,
                    precio: formProducto.precio,
                    descuento: formProducto.descuento,
                    imagenURL: imagenURL,
                    stock: parseInt(formProducto.stock) || 0,
                });
            }

            await updateDoc(doc(db, "negocios", business.id), {
                productos: productosActualizados,
            });
            setProductos(productosActualizados);
            setMostrarFormProducto(false);
            setEditandoProducto(null);
            setFormProducto({
                nombre: "",
                descripcion: "",
                precio: "",
                descuento: "",
                imagen: null,
                imagenPreview: null,
                stock: 0,
            });
            setMensaje(
                editandoProducto
                    ? "✅ Producto actualizado"
                    : "✅ Producto agregado",
            );
            setTimeout(() => setMensaje(""), 3000);
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al guardar producto");
        }
    };

    const eliminarProducto = async (producto) => {
        if (!window.confirm(`¿Eliminar "${producto.nombre}"?`)) return;
        try {
            if (producto.imagenURL) {
                await deleteObject(
                    ref(storage, `productos/${business.id}/${producto.id}`),
                ).catch(() => {});
            }
            const productosActualizados = productos.filter(
                (p) => p.id !== producto.id,
            );
            await updateDoc(doc(db, "negocios", business.id), {
                productos: productosActualizados,
            });
            setProductos(productosActualizados);
            setMensaje("✅ Producto eliminado");
            setTimeout(() => setMensaje(""), 3000);
        } catch (error) {
            setMensaje("❌ Error al eliminar producto");
        }
    };

    const guardarTienda = async () => {
        if (!business.name.trim()) {
            setMensaje("❌ El nombre del negocio es obligatorio");
            return;
        }

        setLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                navigate("/login");
                return;
            }

            let negocioId = business.id;
            let logoURL = business.logoURL;

            if (!id) {
                const negocioData = {
                    name: business.name,
                    phone: business.phone || "",
                    address: business.address || "",
                    category: business.category,
                    social: business.social || "",
                    userId: user.uid,
                    userEmail: user.email,
                    createdAt: serverTimestamp(),
                    prizes: premios,
                    productos: productos,
                    historial: [],
                };
                const docRef = await addDoc(
                    collection(db, "negocios"),
                    negocioData,
                );
                negocioId = docRef.id;
                business.id = negocioId;
                setMensaje("✅ Tienda creada exitosamente");
                setTimeout(
                    () => navigate(`/tienda-virtual/${negocioId}`),
                    1500,
                );
            } else {
                if (logoFile) {
                    logoURL = await subirLogo(negocioId);
                }
                await updateDoc(doc(db, "negocios", negocioId), {
                    name: business.name,
                    phone: business.phone || "",
                    address: business.address || "",
                    category: business.category,
                    social: business.social || "",
                    prizes: premios,
                    productos: productos,
                    logoURL: logoURL,
                    updatedAt: serverTimestamp(),
                });
                setMensaje("✅ Tienda actualizada");
                setTimeout(() => setMensaje(""), 2000);
            }
        } catch (error) {
            console.error("Error:", error);
            setMensaje("❌ Error al guardar la tienda");
        } finally {
            setLoading(false);
        }
    };

    const getTodayDate = () => {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, "0");
        const dd = String(today.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    };

    const abrirModalProducto = () => {
        if (!business.id) {
            setMensaje(
                "⚠️ Primero guarda la tienda para poder agregar productos",
            );
            setTimeout(() => setMensaje(""), 3000);
            return;
        }
        setMostrarFormProducto(true);
        setEditandoProducto(null);
        setFormProducto({
            nombre: "",
            descripcion: "",
            precio: "",
            descuento: "",
            imagen: null,
            imagenPreview: null,
            stock: 0,
        });
    };

    if (loading) {
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🔄 Cargando...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="tienda-virtual-container">
            {/* HEADER */}
            <div className="tienda-header">
                <button
                    className="btn-volver"
                    onClick={() => navigate("/perfil")}
                >
                    ← Volver
                </button>
                <div className="header-info">
                    <h1>
                        {id
                            ? "✏️ Editar Tienda Virtual"
                            : "📦 Crear Tienda Virtual"}
                    </h1>
                    <p className="header-explicacion">
                        Configura tu negocio, los premios de la ruleta y el
                        catálogo de productos
                    </p>
                </div>
                <button
                    className="btn-guardar-tienda"
                    onClick={guardarTienda}
                    disabled={loading}
                >
                    {loading ? "Guardando..." : "💾 Guardar Cambios"}
                </button>
            </div>

            {/* ── EXPLICACIÓN DE LA PÁGINA ── */}
            <div
                style={{
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: "16px",
                    padding: "16px 20px",
                    marginBottom: "20px",
                    border: "1px solid rgba(255,255,255,0.06)",
                }}
            >
                <p
                    style={{
                        fontSize: "14px",
                        lineHeight: "1.6",
                        color: "#ccc",
                    }}
                >
                    <strong style={{ color: "#fff" }}>
                        🏪 ¿Cómo crear tu tienda virtual?
                    </strong>
                    <br />
                    <strong>1. Datos del negocio</strong> – Completa la
                    información básica (nombre, categoría, teléfono, dirección,
                    logo).
                    <br />
                    <strong>2. Premios de la ruleta</strong> – Define los 8
                    premios que los clientes podrán ganar al girar la ruleta.
                    <br />
                    <strong>3. Productos</strong> – Agrega el catálogo de
                    productos o servicios que los clientes podrán canjear con
                    sus premios.
                    <br />
                    <br />
                    ⚠️ <strong>Importante:</strong> Los productos solo se pueden
                    agregar una vez que hayas guardado la tienda por primera
                    vez. Primero completa los pasos 1 y 2, guarda la tienda, y
                    luego podrás añadir productos.
                </p>
            </div>

            {/* PROGRESS STEPS */}
            <div className="progress-threshold">
                <div className="progress-steps">
                    <div
                        className={`step ${seccionActiva === "datos" ? "active" : ""} ${business.name ? "completed" : ""}`}
                    >
                        <span className="step-number">1</span>
                        <span className="step-label">Datos</span>
                    </div>
                    <div
                        className={`step-line ${seccionActiva === "premios" || seccionActiva === "productos" ? "active" : ""}`}
                    ></div>
                    <div
                        className={`step ${seccionActiva === "premios" ? "active" : ""} ${premios.some((p) => p.nombre && !p.isFollow) ? "completed" : ""}`}
                    >
                        <span className="step-number">2</span>
                        <span className="step-label">Premios</span>
                    </div>
                    <div
                        className={`step-line ${seccionActiva === "productos" ? "active" : ""}`}
                    ></div>
                    <div
                        className={`step ${seccionActiva === "productos" ? "active" : ""} ${productos.length > 0 ? "completed" : ""}`}
                    >
                        <span className="step-number">3</span>
                        <span className="step-label">Productos</span>
                    </div>
                </div>
                <div className="progress-info">
                    <span>✅ Completa los 3 pasos para activar tu tienda</span>
                </div>
            </div>

            {mensaje && <div className="mensaje-flotante">{mensaje}</div>}

            {/* PESTAÑAS */}
            <div className="tienda-tabs">
                <button
                    className={`tab-btn ${seccionActiva === "datos" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("datos")}
                >
                    📋 Datos del Negocio
                </button>
                <button
                    className={`tab-btn ${seccionActiva === "premios" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("premios")}
                >
                    🎁 Premios (8 posiciones)
                </button>
                <button
                    className={`tab-btn ${seccionActiva === "productos" ? "active" : ""}`}
                    onClick={() => setSeccionActiva("productos")}
                >
                    🛍️ Productos ({productos.length})
                </button>
            </div>

            {/* SECCIÓN 1: DATOS */}
            {seccionActiva === "datos" && (
                <div className="tienda-seccion">
                    <div className="form-card">
                        <h3>🏪 Información del Negocio</h3>

                        <div className="logo-section">
                            <label>Logo del negocio</label>
                            <div className="logo-area">
                                {logoPreview ? (
                                    <img
                                        src={logoPreview}
                                        alt="Logo"
                                        className="logo-preview"
                                    />
                                ) : (
                                    <div className="logo-placeholder">📸</div>
                                )}
                                <label className="btn-subir-logo">
                                    📁 Subir Logo
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleLogoChange}
                                        style={{ display: "none" }}
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Nombre del negocio *</label>
                            <input
                                type="text"
                                className="input-moderno"
                                value={business.name}
                                onChange={(e) =>
                                    setBusiness({
                                        ...business,
                                        name: e.target.value,
                                    })
                                }
                                placeholder="Ej: Pizzería Roma"
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Categoría *</label>
                                <input
                                    type="text"
                                    className="input-moderno"
                                    value={business.category}
                                    onChange={(e) =>
                                        setBusiness({
                                            ...business,
                                            category: e.target.value,
                                        })
                                    }
                                    placeholder="Ej: Restaurante"
                                />
                            </div>
                            <div className="form-group">
                                <label>Teléfono</label>
                                <input
                                    type="tel"
                                    className="input-moderno"
                                    value={business.phone}
                                    onChange={(e) =>
                                        setBusiness({
                                            ...business,
                                            phone: e.target.value,
                                        })
                                    }
                                    placeholder="Teléfono de contacto"
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Dirección</label>
                            <input
                                type="text"
                                className="input-moderno"
                                value={business.address}
                                onChange={(e) =>
                                    setBusiness({
                                        ...business,
                                        address: e.target.value,
                                    })
                                }
                                placeholder="Dirección del negocio"
                            />
                        </div>

                        <div className="form-group">
                            <label>Redes Sociales</label>
                            <input
                                type="url"
                                className="input-moderno"
                                value={business.social}
                                onChange={(e) =>
                                    setBusiness({
                                        ...business,
                                        social: e.target.value,
                                    })
                                }
                                placeholder="https://facebook.com/tu-negocio"
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* SECCIÓN 2: PREMIOS */}
            {seccionActiva === "premios" && (
                <div className="tienda-seccion">
                    <div className="form-card">
                        <h3>🎁 Configurar Premios de la Ruleta</h3>
                        <p>Define los 8 premios que aparecerán en la ruleta</p>

                        <div className="premios-config-grid">
                            {premios.map((premio, idx) => (
                                <div key={idx} className="premio-config-card">
                                    <div className="premio-header">
                                        <span className="premio-numero">
                                            Posición {idx + 1}
                                        </span>
                                        <label className="switch-label">
                                            <input
                                                type="checkbox"
                                                checked={premio.isFollow}
                                                onChange={(e) =>
                                                    handlePremioChange(
                                                        idx,
                                                        "isFollow",
                                                        e.target.checked,
                                                    )
                                                }
                                            />
                                            <span>🔄 Sigue participando</span>
                                        </label>
                                    </div>
                                    {!premio.isFollow && (
                                        <div className="premio-datos">
                                            <input
                                                type="text"
                                                className="input-moderno"
                                                placeholder="Nombre del premio"
                                                value={premio.nombre}
                                                onChange={(e) =>
                                                    handlePremioChange(
                                                        idx,
                                                        "nombre",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <div className="premio-stats">
                                                <input
                                                    type="number"
                                                    className="input-moderno"
                                                    placeholder="Cantidad"
                                                    value={premio.disponibles}
                                                    onChange={(e) =>
                                                        handlePremioChange(
                                                            idx,
                                                            "disponibles",
                                                            parseInt(
                                                                e.target.value,
                                                            ) || 0,
                                                        )
                                                    }
                                                />
                                                <input
                                                    type="date"
                                                    className="input-moderno"
                                                    value={premio.expiracion}
                                                    onChange={(e) =>
                                                        handlePremioChange(
                                                            idx,
                                                            "expiracion",
                                                            e.target.value,
                                                        )
                                                    }
                                                    min={getTodayDate()}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* SECCIÓN 3: PRODUCTOS */}
            {seccionActiva === "productos" && (
                <div className="tienda-seccion">
                    <div className="form-card">
                        <div className="productos-header">
                            <h3>🛍️ Catálogo de Productos</h3>
                            {business.id ? (
                                <button
                                    className="btn-agregar-producto"
                                    onClick={abrirModalProducto}
                                >
                                    + Agregar Producto
                                </button>
                            ) : (
                                <div
                                    style={{
                                        fontSize: "13px",
                                        color: "#f15bb5",
                                        background: "rgba(241,91,181,0.15)",
                                        padding: "8px 16px",
                                        borderRadius: "30px",
                                        border: "1px solid rgba(241,91,181,0.3)",
                                    }}
                                >
                                    ⚠️ Guarda la tienda primero
                                </div>
                            )}
                        </div>

                        {!business.id && (
                            <div
                                style={{
                                    background: "rgba(255,255,255,0.05)",
                                    borderRadius: "12px",
                                    padding: "16px",
                                    marginBottom: "20px",
                                    border: "1px solid rgba(255,255,255,0.08)",
                                }}
                            >
                                <p
                                    style={{
                                        fontSize: "13px",
                                        color: "#aaa",
                                        margin: 0,
                                    }}
                                >
                                    <strong style={{ color: "#fff" }}>
                                        ℹ️ Para agregar productos:
                                    </strong>{" "}
                                    Primero completa los datos de la tienda y
                                    los premios, luego haz clic en{" "}
                                    <strong>"Guardar Cambios"</strong>. Una vez
                                    creada la tienda, podrás añadir productos
                                    desde esta sección.
                                </p>
                            </div>
                        )}

                        {productos.length === 0 ? (
                            <div className="empty-productos">
                                <div className="empty-icon">📦</div>
                                <p>No hay productos agregados</p>
                                {business.id && (
                                    <p
                                        style={{
                                            fontSize: "12px",
                                            color: "#aaa",
                                        }}
                                    >
                                        Haz clic en "Agregar Producto" para
                                        comenzar
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="productos-gestion-grid">
                                {productos.map((producto) => (
                                    <div
                                        key={producto.id}
                                        className="producto-card-moderno"
                                    >
                                        <div className="producto-imagen">
                                            {producto.imagenURL ? (
                                                <img
                                                    src={producto.imagenURL}
                                                    alt={producto.nombre}
                                                />
                                            ) : (
                                                <div className="no-imagen">
                                                    📷
                                                </div>
                                            )}
                                        </div>
                                        <div className="producto-info">
                                            <h4>{producto.nombre}</h4>
                                            <p>{producto.descripcion}</p>
                                            <div className="precio-row">
                                                <span className="precio">
                                                    💰 {producto.precio}
                                                </span>
                                                {producto.descuento > 0 && (
                                                    <span className="descuento-badge">
                                                        -{producto.descuento}%
                                                    </span>
                                                )}
                                            </div>
                                            <span className="stock">
                                                📦 Stock:{" "}
                                                {producto.stock === 0
                                                    ? "∞"
                                                    : producto.stock}
                                            </span>
                                        </div>
                                        <div className="producto-acciones">
                                            <button
                                                onClick={() => {
                                                    setEditandoProducto(
                                                        producto,
                                                    );
                                                    setFormProducto({
                                                        nombre: producto.nombre,
                                                        descripcion:
                                                            producto.descripcion,
                                                        precio: producto.precio,
                                                        descuento:
                                                            producto.descuento,
                                                        imagen: null,
                                                        imagenPreview:
                                                            producto.imagenURL,
                                                        stock: producto.stock,
                                                    });
                                                    setMostrarFormProducto(
                                                        true,
                                                    );
                                                }}
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                onClick={() =>
                                                    eliminarProducto(producto)
                                                }
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODAL PRODUCTO */}
            {mostrarFormProducto && (
                <div
                    className="modal-overlay"
                    onClick={() => setMostrarFormProducto(false)}
                >
                    <div
                        className="modal-content-producto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2>
                            {editandoProducto
                                ? "✏️ Editar Producto"
                                : "➕ Nuevo Producto"}
                        </h2>

                        <div className="form-group">
                            <label>Nombre del producto *</label>
                            <input
                                type="text"
                                className="input-moderno"
                                placeholder="Nombre"
                                value={formProducto.nombre}
                                onChange={(e) =>
                                    setFormProducto({
                                        ...formProducto,
                                        nombre: e.target.value,
                                    })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Descripción</label>
                            <textarea
                                className="textarea-moderno"
                                placeholder="Descripción"
                                value={formProducto.descripcion}
                                onChange={(e) =>
                                    setFormProducto({
                                        ...formProducto,
                                        descripcion: e.target.value,
                                    })
                                }
                                rows="2"
                            />
                        </div>

                        <div className="form-row">
                            <input
                                type="text"
                                className="input-moderno"
                                placeholder="Precio"
                                value={formProducto.precio}
                                onChange={(e) =>
                                    setFormProducto({
                                        ...formProducto,
                                        precio: e.target.value,
                                    })
                                }
                            />
                            <input
                                type="number"
                                className="input-moderno"
                                placeholder="Descuento %"
                                value={formProducto.descuento}
                                onChange={(e) =>
                                    setFormProducto({
                                        ...formProducto,
                                        descuento: e.target.value,
                                    })
                                }
                            />
                            <input
                                type="number"
                                className="input-moderno"
                                placeholder="Stock (0=∞)"
                                value={formProducto.stock}
                                onChange={(e) =>
                                    setFormProducto({
                                        ...formProducto,
                                        stock: parseInt(e.target.value) || 0,
                                    })
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Imagen del producto</label>
                            <div className="imagen-upload-area">
                                {formProducto.imagenPreview ? (
                                    <img
                                        src={formProducto.imagenPreview}
                                        alt="Preview"
                                        className="imagen-preview"
                                    />
                                ) : (
                                    <div className="imagen-placeholder">
                                        📷 Sin imagen
                                    </div>
                                )}
                                <div className="botones-imagen">
                                    <label className="btn-subir">
                                        📁 Subir archivo
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={
                                                handleProductoImagenChange
                                            }
                                            style={{ display: "none" }}
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        className="btn-camara"
                                        onClick={() => setMostrarCamara(true)}
                                    >
                                        📷 Tomar foto
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions">
                            <button
                                className="btn-primary"
                                onClick={guardarProducto}
                            >
                                💾 Guardar
                            </button>
                            <button
                                className="btn-secundario"
                                onClick={() => setMostrarFormProducto(false)}
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* VISTA DE CÁMARA */}
            {mostrarCamara && (
                <div
                    className="camara-modal"
                    onClick={() => setMostrarCamara(false)}
                >
                    <div
                        className="camara-preview"
                        onClick={(e) => e.stopPropagation()}
                    >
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
                            <button
                                className="btn-tomar"
                                onClick={tomarFotoProducto}
                            >
                                📸 Tomar foto
                            </button>
                            <button
                                className="btn-cerrar"
                                onClick={() => setMostrarCamara(false)}
                            >
                                ❌ Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default TiendaVirtual;
