import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { logoutUsuario } from "../services/userServices";
import { Navbar, Nav, Button } from "react-bootstrap";

export const NavigationBar = () => {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            setUser(user);
        });
        return unsubscribe;
    }, []);

    const handleLogout = async () => {
        try {
            await logoutUsuario();
            navigate("/login");
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
        }
    };

    return (
        <Navbar bg="light" expand="lg">
            <Navbar.Brand as={Link} to="/">
                Ruleta App
            </Navbar.Brand>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse id="basic-navbar-nav">
                <Nav className="me-auto">
                    <Nav.Link as={Link} to="/">
                        Inicio
                    </Nav.Link>
                    {!user && (
                        <Nav.Link as={Link} to="/crear">
                            Registrarse
                        </Nav.Link>
                    )}
                    {user && (
                        <Nav.Link as={Link} to="/perfil">
                            Mi Perfil
                        </Nav.Link>
                    )}
                </Nav>
                <Nav>
                    {user ? (
                        <>
                            <Navbar.Text className="me-3">
                                Hola, {user.displayName || user.email}
                            </Navbar.Text>
                            <Button
                                variant="outline-danger"
                                onClick={handleLogout}
                            >
                                Cerrar sesión
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="primary"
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
