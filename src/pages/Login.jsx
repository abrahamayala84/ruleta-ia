import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
} from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { GoogleLoginButton } from "../components/GoogleLoginButton";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [mensajeRecuperacion, setMensajeRecuperacion] = useState("");
    const navigate = useNavigate();

    // Función para crear/actualizar usuario en Firestore
    const actualizarUsuarioEnFirestore = async (user) => {
        const userRef = doc(db, "usuarios", user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            await updateDoc(userRef, {
                email: user.email,
                name:
                    user.displayName || user.email?.split("@")[0] || "Usuario",
            });
        } else {
            await setDoc(userRef, {
                email: user.email,
                name:
                    user.displayName || user.email?.split("@")[0] || "Usuario",
                uid: user.uid,
                tirosRestantes: 3,
                fechaRegistro: new Date(),
                historialCompras: [],
            });
        }
    };

    // Login con email/contraseña
    const handleEmailLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password,
            );
            await actualizarUsuarioEnFirestore(userCredential.user);
            navigate("/");
        } catch (err) {
            if (err.code === "auth/user-not-found") {
                setError("No existe una cuenta con este correo");
            } else if (err.code === "auth/wrong-password") {
                setError("Contraseña incorrecta");
            } else {
                setError("Error al iniciar sesión. Intenta de nuevo.");
            }
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // Recuperar contraseña
    const handleResetPassword = async () => {
        if (!email) {
            setError(
                "Ingresa tu correo electrónico para recuperar la contraseña",
            );
            return;
        }
        setLoading(true);
        try {
            await sendPasswordResetEmail(auth, email);
            setMensajeRecuperacion(
                "📧 Se envió un enlace de recuperación a tu correo",
            );
            setTimeout(() => setMensajeRecuperacion(""), 5000);
        } catch (err) {
            setError("Error al enviar el correo de recuperación");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
                {/* Encabezado */}
                <div className="login-header">
                    <h1>🎰 PREMIA</h1>
                    <h2>
                        Gana premios reales, descubre negocios, aprovecha
                        promociones.
                    </h2>
                    <p>
                        Conectamos clientes con negocios locales mediante
                        experiencias interactivas, recompensas y promociones
                        exclusivas.
                    </p>
                </div>

                {/* Tarjeta de Login */}
                <div className="login-card">
                    <h3>Iniciar sesión</h3>

                    {error && <div className="login-error">{error}</div>}
                    {mensajeRecuperacion && (
                        <div className="login-success">
                            {mensajeRecuperacion}
                        </div>
                    )}

                    <form onSubmit={handleEmailLogin}>
                        <div className="form-group">
                            <label>Correo electrónico</label>
                            <input
                                type="email"
                                placeholder="ejemplo@correo.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Contraseña</label>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div className="login-options">
                            <button
                                type="button"
                                className="btn-forgot"
                                onClick={handleResetPassword}
                            >
                                ¿Olvidaste tu contraseña?
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="btn-primary btn-login"
                            disabled={loading}
                        >
                            {loading ? "⏳ Cargando..." : "Iniciar sesión"}
                        </button>
                    </form>

                    <div className="divider">
                        <span>o</span>
                    </div>

                    {/* Botón de Google */}
                    <GoogleLoginButton />

                    <p className="register-link">
                        ¿No tienes cuenta?{" "}
                        <Link to="/crear">Crea una ahora</Link>
                    </p>

                    <p className="security-note">
                        🔒 Tus datos están protegidos y seguros
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Login;
