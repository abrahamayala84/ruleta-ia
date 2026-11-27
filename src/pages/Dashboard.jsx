import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

function Dashboard() {
    const navigate = useNavigate();
    const [businesses, setBusinesses] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [category, setCategory] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [premiosPendientes, setPremiosPendientes] = useState([]);
    const [miNegocio, setMiNegocio] = useState(null);

    useEffect(() => {
        cargarTodo();
    }, []);

    const cargarTodo = async () => {
        try {
            setLoading(true);
            const user = auth.currentUser;
            const snap = await getDocs(collection(db, "negocios"));
            const lista = [];
            const pendientes = [];
            let negocioPropio = null;

            for (const d of snap.docs) {
                const data = d.data();

                if (
                    user &&
                    (data.userId === user.uid ||
                        data.creadoPor === user.uid ||
                        data.userEmail === user.email)
                ) {
                    negocioPropio = { id: d.id, ...data };
                }

                if (user) {
                    (data.historial || [])
                        .filter((h) => h.usuarioId === user.uid && !h.canjeado)
                        .forEach((h) =>
                            pendientes.push({
                                ...h,
                                negocioId: d.id,
                                negocioNombre: data.name || data.nombre,
                            }),
                        );
                }

                // OBTENER PREMIOS REALES (mejorado)
                const premiosRaw = data.prizes || data.premios || [];
                const tienePremiosReales = premiosRaw.some((p) => {
                    const esSigue =
                        p.isFollow === true ||
                        p.tipo === "sigue" ||
                        p.nombre === "Sigue participando" ||
                        p.name === "Sigue participando";
                    const esGenerico =
                        p.nombre === "Premio" ||
                        p.name === "Premio" ||
                        !p.nombre ||
                        p.nombre.trim() === "";
                    return (
                        !esSigue &&
                        !esGenerico &&
                        (p.nombre?.length > 2 || p.name?.length > 2)
                    );
                });

                const premiosMostrar = premiosRaw.slice(0, 4).map((p) => ({
                    nombre: (p.nombre || p.name || "Premio").substring(0, 18),
                    isFollow:
                        p.isFollow === true ||
                        p.tipo === "sigue" ||
                        p.nombre === "Sigue participando",
                }));

                lista.push({
                    id: d.id,
                    name: data.name || data.nombre || "Sin nombre",
                    category: data.category || data.genero || "General",
                    phone: data.phone || data.telefonos || "",
                    address: data.address || data.direccion || "",
                    imageUrl: data.logoURL || data.imagenURL || null,
                    prizes: premiosMostrar,
                    tienePremiosReales: tienePremiosReales,
                });
            }

            setBusinesses(lista);
            setPremiosPendientes(pendientes);
            setMiNegocio(negocioPropio);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const filtrados = businesses.filter((biz) => {
        const mSearch =
            searchTerm === "" ||
            biz.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            biz.category.toLowerCase().includes(searchTerm.toLowerCase());
        const mCat = category === "" || biz.category === category;
        return mSearch && mCat;
    });

    const categorias = [
        ...new Set(businesses.map((b) => b.category).filter(Boolean)),
    ];

    if (loading)
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>🔄 Cargando...</h3>
                </div>
            </div>
        );

    if (error)
        return (
            <div className="dashboard-container">
                <div className="form-container" style={{ textAlign: "center" }}>
                    <h3>❌ Error</h3>
                    <p>{error}</p>
                    <button
                        className="btn-primary"
                        onClick={cargarTodo}
                        style={{ marginTop: "20px" }}
                    >
                        🔄 Reintentar
                    </button>
                </div>
            </div>
        );

    return (
        <div className="dashboard-container">
            {/* ── BANNER INTELIGENTE DE PREMIOS ── */}
            {premiosPendientes.length > 0 && (
                <div
                    onClick={() => navigate("/tienda?canjeables=1")}
                    style={{
                        background:
                            "linear-gradient(135deg, rgba(127,119,221,0.2), rgba(241,91,181,0.2))",
                        border: "1px solid rgba(127,119,221,0.5)",
                        borderRadius: "16px",
                        padding: "14px 18px",
                        marginBottom: "20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        cursor: "pointer",
                        transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) =>
                        (e.currentTarget.style.background =
                            "linear-gradient(135deg, rgba(127,119,221,0.3), rgba(241,91,181,0.3))")
                    }
                    onMouseLeave={(e) =>
                        (e.currentTarget.style.background =
                            "linear-gradient(135deg, rgba(127,119,221,0.2), rgba(241,91,181,0.2))")
                    }
                >
                    <span style={{ fontSize: "1.8rem" }}>🎁</span>
                    <div style={{ flex: 1 }}>
                        <div
                            style={{
                                fontWeight: "600",
                                color: "#fff",
                                marginBottom: "2px",
                            }}
                        >
                            ¡Tienes {premiosPendientes.length} premio(s) por
                            canjear!
                        </div>
                        <div
                            style={{
                                fontSize: "12px",
                                color: "rgba(255,255,255,0.6)",
                            }}
                        >
                            {premiosPendientes
                                .map((p) => p.negocioNombre)
                                .filter((v, i, a) => a.indexOf(v) === i)
                                .join(", ")}
                        </div>
                    </div>
                    <div
                        style={{
                            color: "#7F77DD",
                            fontWeight: "500",
                            fontSize: "13px",
                            whiteSpace: "nowrap",
                        }}
                    >
                        Canjear ahora →
                    </div>
                </div>
            )}

            {/* ── HEADER ── */}
            <div className="dashboard-header" style={{ marginBottom: "16px" }}>
                <h1>🎰 Negocios</h1>
                <p>Gira la ruleta, gana premios y canjéalos en la tienda</p>
            </div>

            {/* ── EXPLICACIÓN DE LA PÁGINA ── */}
            <div
                style={{
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: "16px",
                    padding: "18px 20px",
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
                        ¿Qué puedes hacer aquí?
                    </strong>
                    <br />
                    🎡 <strong>Explora negocios</strong> – Descubre todos los
                    negocios registrados y sus premios.
                    <br />
                    🎲 <strong>Gira la ruleta</strong> – Participa y gana
                    premios exclusivos de cada negocio.
                    <br />
                    🛒 <strong>Canjea tus premios</strong> – Llévate descuentos,
                    productos gratis y más en la tienda.
                    <br />
                    🏪 <strong>Crea tu tienda virtual</strong> – Si eres dueño
                    de un negocio, regístrate y ofrece tus propios premios.
                </p>
            </div>

            {/* ── BOTÓN MI NEGOCIO / CREAR TIENDA VIRTUAL ── */}
            <div
                style={{
                    display: "flex",
                    gap: "10px",
                    marginBottom: "16px",
                    flexWrap: "wrap",
                }}
            >
                {miNegocio ? (
                    <button
                        onClick={() =>
                            navigate(`/tienda-virtual/${miNegocio.id}`)
                        }
                        style={{
                            background:
                                "linear-gradient(135deg,#7F77DD,#f15bb5)",
                            color: "#fff",
                            border: "none",
                            borderRadius: "25px",
                            padding: "9px 18px",
                            fontSize: "13px",
                            fontWeight: "500",
                            cursor: "pointer",
                        }}
                    >
                        🏪 Administrar mi tienda virtual
                    </button>
                ) : (
                    <button
                        onClick={() => navigate("/tienda-virtual")}
                        style={{
                            background:
                                "linear-gradient(135deg,#7F77DD,#f15bb5)",
                            color: "#fff",
                            border: "none",
                            borderRadius: "25px",
                            padding: "9px 18px",
                            fontSize: "13px",
                            fontWeight: "500",
                            cursor: "pointer",
                        }}
                    >
                        + Crear mi tienda virtual
                    </button>
                )}
            </div>

            {/* ── FILTROS ── */}
            {businesses.length > 0 && (
                <div className="filters" style={{ marginBottom: "16px" }}>
                    <input
                        type="text"
                        placeholder="🔍 Buscar negocio..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {categorias.length > 0 && (
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            <option value="">📁 Todas las categorías</option>
                            {categorias.map((c, i) => (
                                <option key={i} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    )}
                    {(searchTerm || category) && (
                        <button
                            onClick={() => {
                                setSearchTerm("");
                                setCategory("");
                            }}
                        >
                            🧹 Limpiar
                        </button>
                    )}
                </div>
            )}

            {/* ── GRID DE NEGOCIOS ── */}
            {filtrados.length === 0 ? (
                <div className="form-container" style={{ textAlign: "center" }}>
                    {businesses.length === 0 ? (
                        <>
                            <div
                                style={{
                                    fontSize: "3rem",
                                    marginBottom: "12px",
                                }}
                            >
                                🏪
                            </div>
                            <h3>No hay negocios registrados</h3>
                            <p
                                style={{
                                    color: "var(--color-text-secondary)",
                                    marginBottom: "20px",
                                }}
                            >
                                ¡Sé el primero en registrar tu tienda virtual y
                                ofrecer premios a los clientes!
                            </p>
                            <button
                                className="btn-primary"
                                onClick={() => navigate("/tienda-virtual")}
                            >
                                + Crear mi tienda virtual
                            </button>
                        </>
                    ) : (
                        <>
                            <h3>Sin resultados para "{searchTerm}"</h3>
                            <button
                                className="btn-primary"
                                style={{ marginTop: "14px" }}
                                onClick={() => {
                                    setSearchTerm("");
                                    setCategory("");
                                }}
                            >
                                Ver todos
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <div className="business-grid">
                    {filtrados.map((biz) => (
                        <div
                            key={biz.id}
                            className="business-card"
                            onClick={() => navigate(`/ruleta/${biz.id}`)}
                        >
                            <div className="business-card-header">
                                <div className="business-logo-container">
                                    {biz.imageUrl ? (
                                        <img
                                            src={biz.imageUrl}
                                            alt={biz.name}
                                            className="business-logo"
                                            loading="lazy"
                                            onError={(e) => {
                                                e.target.style.display = "none";
                                                const ph =
                                                    e.target.parentElement.querySelector(
                                                        ".business-logo-placeholder",
                                                    );
                                                if (ph)
                                                    ph.style.display = "flex";
                                            }}
                                        />
                                    ) : null}
                                    <div
                                        className="business-logo-placeholder"
                                        style={{
                                            display: biz.imageUrl
                                                ? "none"
                                                : "flex",
                                        }}
                                    >
                                        🎰
                                    </div>
                                </div>
                                <h3>{biz.name}</h3>
                                <span className="category">{biz.category}</span>
                            </div>

                            <div className="business-card-body">
                                {biz.phone && <p>📞 {biz.phone}</p>}
                                {biz.address && <p>📍 {biz.address}</p>}
                                <div className="prizes-preview">
                                    <strong
                                        style={{
                                            fontSize: "11px",
                                            marginBottom: "6px",
                                            display: "block",
                                        }}
                                    >
                                        🎁 Premios:
                                    </strong>
                                    <div
                                        style={{
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: "5px",
                                        }}
                                    >
                                        {biz.prizes.length > 0 ? (
                                            biz.prizes.map((p, i) => (
                                                <span
                                                    key={i}
                                                    className="prize-badge"
                                                >
                                                    {p.isFollow ? "🔄" : "🎲"}{" "}
                                                    {p.nombre}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="prize-badge">
                                                🎁 ¡Gira y gana!
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div
                                className="business-card-footer"
                                style={{ display: "flex", gap: "8px" }}
                            >
                                <button
                                    className="play-button"
                                    style={{ flex: 1 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        navigate(`/ruleta/${biz.id}`);
                                    }}
                                    disabled={!biz.tienePremiosReales}
                                    title={
                                        !biz.tienePremiosReales
                                            ? "Este negocio no tiene premios configurados o todos son genéricos"
                                            : ""
                                    }
                                >
                                    {biz.tienePremiosReales
                                        ? "🎡 Girar"
                                        : "🎡 Sin premios"}
                                </button>
                                <button
                                    className="play-button"
                                    style={{
                                        flex: 1,
                                        background:
                                            "linear-gradient(135deg,#f7971e,#ffd200)",
                                        color: "#1a1a1a",
                                    }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        navigate(`/tienda?negocio=${biz.id}`);
                                    }}
                                >
                                    🛒 Productos
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Dashboard;
