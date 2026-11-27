import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import NavigationBar from "./components/NavigationBar";
import Login from "./pages/Login";
import Crear from "./pages/Crear";
import Dashboard from "./pages/Dashboard";
import Ruleta from "./pages/Ruleta";
import Perfil from "./pages/Perfil";
import Tienda from "./pages/Tienda";
import TiendaVirtual from "./pages/TiendaVirtual";
import EscannerQR from "./pages/EscannerQR";
import "./App.css";

function ProtectedRoute({ children, user }) {
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (u) => {
            setUser(u);
            setLoading(false);
        });
        return unsub;
    }, []);

    if (loading)
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100vh",
                    background: "linear-gradient(135deg,#1e1e2f,#2a2a40)",
                    color: "white",
                }}
            >
                <div style={{ textAlign: "center" }}>
                    <h2>🎰 Ruleta App</h2>
                    <p style={{ opacity: 0.6, marginTop: "8px" }}>
                        Cargando...
                    </p>
                </div>
            </div>
        );

    return (
        <>
            <NavigationBar user={user} />
            <Routes>
                {/* ── PÚBLICAS ── */}
                <Route path="/login" element={<Login />} />
                <Route path="/crear" element={<Crear />} />

                {/* ── 🎰 NEGOCIOS — dashboard principal ── */}
                <Route
                    path="/"
                    element={
                        <ProtectedRoute user={user}>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                {/* ── 🎡 RULETA de un negocio ── */}
                <Route
                    path="/ruleta/:id"
                    element={
                        <ProtectedRoute user={user}>
                            <Ruleta />
                        </ProtectedRoute>
                    }
                />

                {/* ── 🛒 TIENDA — catálogo + canje + QR ── */}
                <Route
                    path="/tienda"
                    element={
                        <ProtectedRoute user={user}>
                            <Tienda />
                        </ProtectedRoute>
                    }
                />

                {/* ── 👤 PERFIL — tiros + historial premios + mi negocio ── */}
                <Route
                    path="/perfil"
                    element={
                        <ProtectedRoute user={user}>
                            <Perfil />
                        </ProtectedRoute>
                    }
                />

                {/* ── 🏪 CREAR / EDITAR NEGOCIO (desde Perfil) ── */}
                <Route
                    path="/negocio/nuevo"
                    element={
                        <ProtectedRoute user={user}>
                            <TiendaVirtual />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/negocio/:id"
                    element={
                        <ProtectedRoute user={user}>
                            <TiendaVirtual />
                        </ProtectedRoute>
                    }
                />

                {/* ── 📷 ESCANEAR QR (vendedor confirma canje) ── */}
                <Route
                    path="/escanear"
                    element={
                        <ProtectedRoute user={user}>
                            <EscannerQR />
                        </ProtectedRoute>
                    }
                />

                {/* ── REDIRECCIONES MERCADOPAGO ── */}
                <Route
                    path="/pago-exitoso"
                    element={
                        <ProtectedRoute user={user}>
                            <Perfil />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/pago-fallido"
                    element={
                        <ProtectedRoute user={user}>
                            <Perfil />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/pago-pendiente"
                    element={
                        <ProtectedRoute user={user}>
                            <Perfil />
                        </ProtectedRoute>
                    }
                />

                {/* ── COMPATIBILIDAD CON RUTAS VIEJAS ── */}
                <Route
                    path="/tienda-virtual"
                    element={<Navigate to="/negocio/nuevo" replace />}
                />
                <Route
                    path="/tienda-virtual/:id"
                    element={<Navigate to="/negocio/nuevo" replace />}
                />
                <Route
                    path="/catalogo-productos"
                    element={<Navigate to="/tienda" replace />}
                />
                <Route
                    path="/canjear"
                    element={<Navigate to="/tienda" replace />}
                />
                <Route
                    path="/catalogo-negocio/:id"
                    element={<Navigate to="/tienda" replace />}
                />

                {/* ── CATCH ALL ── */}
                <Route
                    path="*"
                    element={<Navigate to={user ? "/" : "/login"} replace />}
                />
            </Routes>
        </>
    );
}

export default App;
