import { Button } from "react-bootstrap";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

export const GoogleLoginButton = () => {
    const navigate = useNavigate();

    // Función para crear/actualizar el usuario en Firestore
    const actualizarUsuarioEnFirestore = async (user) => {
        const userRef = doc(db, "usuarios", user.uid);
        const userSnap = await getDoc(userRef);
        const data = {
            email: user.email,
            name: user.displayName || user.email?.split("@")[0] || "Usuario",
            uid: user.uid,
            tirosRestantes: 10,
            fechaRegistro: new Date(),
            historialCompras: [],
        };
        if (userSnap.exists()) {
            // Si ya existe, solo actualizar campos que puedan cambiar
            await updateDoc(userRef, {
                email: user.email,
                name:
                    user.displayName || user.email?.split("@")[0] || "Usuario",
            });
        } else {
            // Si no existe, crearlo con datos iniciales
            await setDoc(userRef, data);
        }
    };

    const handleGoogleLogin = async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            // ✅ Guardar/actualizar usuario en Firestore
            await actualizarUsuarioEnFirestore(result.user);
            console.log("Usuario logueado con Google:", result.user);
            navigate("/"); // Redirigir al dashboard
        } catch (error) {
            console.error("Error al iniciar sesión con Google:", error);
            alert("Error al iniciar sesión con Google. Intenta de nuevo.");
        }
    };

    return (
        <Button
            variant="danger"
            onClick={handleGoogleLogin}
            className="mt-3 w-100"
        >
            <i className="bi bi-google"></i> Iniciar sesión con Google
        </Button>
    );
};
