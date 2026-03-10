import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Form,
    Button,
    Alert,
    Container,
    Row,
    Col,
    Image,
} from "react-bootstrap";
import {
    signInWithPopup,
    GoogleAuthProvider,
    signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "../firebase";
import "bootstrap-icons/font/bootstrap-icons.css";

export const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email, password);
            navigate("/");
        } catch (err) {
            if (
                err.code === "auth/user-not-found" ||
                err.code === "auth/wrong-password"
            ) {
                setError("Credenciales incorrectas");
            } else if (err.code === "auth/invalid-email") {
                setError("Correo no válido");
            } else {
                setError("Error al iniciar sesión");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
            navigate("/");
        } catch (err) {
            console.error(err);
            setError("Error al iniciar sesión con Google");
        }
    };

    return (
        <Container className="mt-5" style={{ maxWidth: "400px" }}>
            {/* Imagen desde public */}
            <Row className="justify-content-center mb-4">
                <Col xs={6} md={4}>
                    <Image src="/imagenes/logos.png" fluid roundedCircle />
                </Col>
            </Row>

            <h2 className="text-center mb-4">Iniciar Sesión</h2>
            {error && <Alert variant="danger">{error}</Alert>}

            <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3" controlId="formEmail">
                    <Form.Label>Correo electrónico</Form.Label>
                    <Form.Control
                        type="email"
                        placeholder="email@ejemplo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                        required
                    />
                </Form.Group>

                <Form.Group className="mb-3" controlId="formPassword">
                    <Form.Label>Contraseña</Form.Label>
                    <Form.Control
                        type="password"
                        placeholder="Contraseña"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        required
                    />
                </Form.Group>

                <Button
                    variant="primary"
                    type="submit"
                    disabled={loading}
                    className="w-100 mt-3"
                >
                    {loading ? "Iniciando..." : "Iniciar Sesión"}
                </Button>
            </Form>

            <div className="text-center text-muted mb-3">o</div>

            <Button
                variant="danger"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-100 mt-3"
            >
                <i className="bi bi-google me-2"></i>
                Iniciar sesión con Google
            </Button>

            {/* Enlace de registro */}
            <div className="text-center">
                ¿No tienes cuenta? <Link to="/crear">Regístrate aquí</Link>
            </div>
        </Container>
    );
};
