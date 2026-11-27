// src/pages/Crear.jsx
// ✅ Da 3 tiros gratis al registrarse por primera vez
// ✅ Guarda el perfil en Firestore con el campo tiros:3

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const TIROS_BIENVENIDA = 3;

function Crear() {
    const [nombre, setNombre] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!nombre.trim()) {
            setError("El nombre es requerido");
            return;
        }
        if (password.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres");
            return;
        }
        if (password !== confirm) {
            setError("Las contraseñas no coinciden");
            return;
        }

        setLoading(true);
        try {
            // 1. Crear usuario en Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password,
            );
            const user = userCredential.user;

            // 2. Actualizar nombre en Auth
            await updateProfile(user, { displayName: nombre.trim() });

            // 3. Verificar que no tenga ya un perfil (seguridad doble)
            const userRef = doc(db, "usuarios", user.uid);
            const userSnap = await getDoc(userRef);

            if (!userSnap.exists()) {
                // 4. Crear perfil en Firestore con 3 tiros gratis
                await setDoc(userRef, {
                    uid: user.uid,
                    nombre: nombre.trim(),
                    email: user.email,
                    tiros: TIROS_BIENVENIDA, // ✅ 3 tiros gratis
                    tirosGratisRecibidos: true, // Evita dar dos veces
                    fechaRegistro: new Date(),
                    historialCompras: [],
                    rol: "jugador", // jugador | vendedor (se actualiza al crear negocio)
                });
            }

            // 5. Ir directo al dashboard
            navigate("/");
        } catch (err) {
            if (err.code === "auth/email-already-in-use") {
                setError("Este correo ya está registrado");
            } else if (err.code === "auth/invalid-email") {
                setError("El correo no es válido");
            } else if (err.code === "auth/weak-password") {
                setError("La contraseña es muy débil (mínimo 6 caracteres)");
            } else {
                setError("Error al crear la cuenta. Intenta de nuevo.");
                console.error(err);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="form-container">
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
                <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>
                    🎰
                </div>
                <h2 style={{ marginBottom: "4px" }}>Crear cuenta</h2>
                {/* Banner de tiros gratis */}
                <div
                    style={{
                        background:
                            "linear-gradient(135deg, rgba(127,119,221,0.2), rgba(241,91,181,0.2))",
                        border: "1px solid rgba(127,119,221,0.4)",
                        borderRadius: "12px",
                        padding: "10px 16px",
                        marginTop: "12px",
                        fontSize: "13px",
                        color: "rgba(255,255,255,0.85)",
                    }}
                >
                    🎁 <strong>¡{TIROS_BIENVENIDA} tiros gratis</strong> al
                    registrarte
                </div>
            </div>

            {error && (
                <div
                    style={{
                        background: "rgba(241,91,181,0.15)",
                        border: "1px solid rgba(241,91,181,0.3)",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        marginBottom: "16px",
                        color: "#f15bb5",
                        fontSize: "13px",
                        textAlign: "center",
                    }}
                >
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Nombre completo</label>
                    <input
                        type="text"
                        placeholder="Tu nombre"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label>Correo electrónico</label>
                    <input
                        type="email"
                        placeholder="email@ejemplo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label>Contraseña</label>
                    <input
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label>Confirmar contraseña</label>
                    <input
                        type="password"
                        placeholder="Repite tu contraseña"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading}
                    style={{
                        width: "100%",
                        marginTop: "8px",
                        opacity: loading ? 0.7 : 1,
                    }}
                >
                    {loading
                        ? "⏳ Creando cuenta..."
                        : "🎰 Crear cuenta y jugar"}
                </button>

                <p
                    style={{
                        marginTop: "16px",
                        textAlign: "center",
                        fontSize: "13px",
                        color: "rgba(255,255,255,0.5)",
                    }}
                >
                    ¿Ya tienes cuenta?{" "}
                    <Link to="/login" style={{ color: "#7F77DD" }}>
                        Iniciar sesión
                    </Link>
                </p>
            </form>
        </div>
    );
}

export default Crear;
