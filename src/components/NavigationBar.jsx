import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";

function NavigationBar({ user }) {
    const navigate = useNavigate();
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [userName, setUserName] = useState("");
    const menuRef = useRef(null);
    const buttonRef = useRef(null);

    // Obtener nombre del usuario desde Firestore
    useEffect(() => {
        if (user) {
            const obtenerNombre = async () => {
                try {
                    const userRef = doc(db, "usuarios", user.uid);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        const data = userSnap.data();
                        setUserName(
                            data.name ||
                                user.displayName ||
                                user.email?.split("@")[0] ||
                                "Usuario",
                        );
                    } else {
                        setUserName(
                            user.displayName ||
                                user.email?.split("@")[0] ||
                                "Usuario",
                        );
                    }
                } catch (error) {
                    console.error("Error al obtener nombre:", error);
                    setUserName(
                        user.displayName ||
                            user.email?.split("@")[0] ||
                            "Usuario",
                    );
                }
            };
            obtenerNombre();
        } else {
            setUserName("");
        }
    }, [user]);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate("/login");
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
        }
    };

    const toggleMenu = () => {
        setMenuAbierto((prev) => !prev);
    };

    const cerrarMenu = () => {
        setMenuAbierto(false);
    };

    // Cerrar menú al hacer clic fuera
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target)
            ) {
                cerrarMenu();
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Cerrar menú al hacer scroll
    useEffect(() => {
        const handleScroll = () => {
            if (menuAbierto) {
                cerrarMenu();
            }
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, [menuAbierto]);

    // Cerrar menú al redimensionar a escritorio
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth > 768 && menuAbierto) {
                cerrarMenu();
            }
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [menuAbierto]);

    return (
        <>
            {/* Overlay para fondo oscuro cuando el menú está abierto */}
            {menuAbierto && (
                <div className="menu-overlay" onClick={cerrarMenu}></div>
            )}

            <nav className="navbar" ref={menuRef}>
                <div className="navbar-container">
                    <div className="logo">
                        <Link to={user ? "/" : "/login"} onClick={cerrarMenu}>
                            🎰 Premia App
                        </Link>
                    </div>

                    <button
                        ref={buttonRef}
                        className={`menu-hamburguesa ${menuAbierto ? "abierto" : ""}`}
                        onClick={toggleMenu}
                        aria-label="Menú"
                    >
                        <span className="hamburguesa-linea"></span>
                        <span className="hamburguesa-linea"></span>
                        <span className="hamburguesa-linea"></span>
                    </button>

                    <div
                        className={`nav-links ${menuAbierto ? "abierto" : ""}`}
                    >
                        {user ? (
                            <>
                                <Link to="/" onClick={cerrarMenu}>
                                    🏪 Negocios
                                </Link>
                                <Link to="/tienda-virtual" onClick={cerrarMenu}>
                                    🛍️ Crear Tienda
                                </Link>
                                <Link to="/canjear" onClick={cerrarMenu}>
                                    🏷️ Tienda
                                </Link>
                                <Link to="/escanear" onClick={cerrarMenu}>
                                    📷 Escanear QR
                                </Link>
                                <Link to="/perfil" onClick={cerrarMenu}>
                                    👤 Mi Perfil
                                </Link>
                                <div className="user-info">
                                    <span>👋 {userName}</span>
                                    <button
                                        onClick={handleLogout}
                                        className="logout-btn"
                                    >
                                        Cerrar sesión
                                    </button>
                                </div>
                            </>
                        ) : (
                            <Link to="/login" onClick={cerrarMenu}>
                                Iniciar sesión
                            </Link>
                        )}
                    </div>
                </div>
            </nav>
        </>
    );
}

export default NavigationBar;
