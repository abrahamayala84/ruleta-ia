import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { logoutUsuario } from "../services/userServices";
import { Navbar, Nav, Button } from "react-bootstrap";

export const NavigationBar = () => {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => setUser(user));
        return unsubscribe;
    }, []);

    const handleLogout = async () => {
        await logoutUsuario();
        navigate("/login");
    };

    return (
        <Navbar
            expand="lg"
            style={{
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            }}
        >
            <Navbar.Brand
                as={Link}
                to="/"
                style={{ color: "white", fontWeight: "bold" }}
            >
                Ruleta App
            </Navbar.Brand>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse id="basic-navbar-nav">
                <Nav className="me-auto">
                    <Nav.Link as={Link} to="/" style={{ color: "white" }}>
                        Inicio
                    </Nav.Link>
                    {!user && (
                        <Nav.Link
                            as={Link}
                            to="/crear"
                            style={{ color: "white" }}
                        >
                            Registrarse
                        </Nav.Link>
                    )}
                    {user && (
                        <Nav.Link
                            as={Link}
                            to="/perfil"
                            style={{ color: "white" }}
                        >
                            Mi Perfil
                        </Nav.Link>
                    )}
                </Nav>
                <Nav>
                    {user ? (
                        <>
                            <Navbar.Text
                                className="me-3"
                                style={{ color: "white" }}
                            >
                                Hola, {user.displayName || user.email}
                            </Navbar.Text>
                            <Button
                                variant="outline-light"
                                onClick={handleLogout}
                            >
                                Cerrar sesión
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="light"
                            onClick={() => navigate("/login")}
                        >
                            Iniciar sesión
                        </Button>
                    )}
                </Nav>
            </Navbar.Collapse>
        </Navbar>
    );
};
