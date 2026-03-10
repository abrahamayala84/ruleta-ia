// src/pages/Dashboard.jsx
import { Button, Card, Badge, Row, Col, Spinner } from "react-bootstrap";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getNegocios } from "../services/userServices";
import { auth } from "../firebase";

export const Dashboard = () => {
    const [negocios, setNegocios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    // Obtener usuario actual
    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                navigate("/login");
            }
        });
        return unsubscribe;
    }, [navigate]);

    // Cargar negocios
    useEffect(() => {
        const cargarNegocios = async () => {
            try {
                setLoading(true);
                const data = await getNegocios();
                setNegocios(data);
            } catch (error) {
                console.error("Error al cargar negocios:", error);
            } finally {
                setLoading(false);
            }
        };
        cargarNegocios();
    }, []);

    // Función para obtener color basado en el género
    const getColorByGenero = (genero) => {
        const colores = {
            restaurante: "#FF6B6B",
            bar: "#4ECDC4",
            tienda: "#FFE66D",
            default: "#6C5B7B",
        };
        return colores[genero?.toLowerCase()] || colores.default;
    };

    if (loading) {
        return (
            <div className="container text-center mt-5">
                <Spinner animation="border" variant="primary" />
                <p>Cargando negocios...</p>
            </div>
        );
    }

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1>Bienvenido, {user?.displayName || user?.email}!</h1>
                    <p className="text-muted">
                        Explora los negocios disponibles y juega por premios.
                    </p>
                </div>
                <Button variant="success" onClick={() => navigate("/agregar")}>
                    + Agregar negocio
                </Button>
            </div>

            {negocios.length === 0 ? (
                <p className="text-center">
                    No hay negocios registrados aún. ¡Sé el primero en agregar
                    uno!
                </p>
            ) : (
                <Row xs={1} md={2} lg={3} className="g-4">
                    {negocios.map((negocio) => (
                        <Col key={negocio.id}>
                            <Card
                                style={{
                                    border: "none",
                                    borderRadius: "15px",
                                    overflow: "hidden",
                                    boxShadow: "0 6px 20px rgba(0,0,0,0.1)",
                                    transition: "transform 0.2s",
                                    cursor: "pointer",
                                }}
                                onMouseEnter={(e) =>
                                    (e.currentTarget.style.transform =
                                        "scale(1.02)")
                                }
                                onMouseLeave={(e) =>
                                    (e.currentTarget.style.transform =
                                        "scale(1)")
                                }
                                onClick={() =>
                                    navigate(`/ruleta/${negocio.id}`)
                                }
                            >
                                <div
                                    style={{
                                        height: "120px",
                                        background: `linear-gradient(135deg, ${getColorByGenero(negocio.genero)} 0%, #333 100%)`,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    {negocio.logoURL ? (
                                        <img
                                            src={negocio.logoURL}
                                            alt={negocio.nombre}
                                            style={{
                                                maxHeight: "80px",
                                                maxWidth: "80px",
                                                borderRadius: "50%",
                                            }}
                                        />
                                    ) : (
                                        <span
                                            style={{
                                                fontSize: "3rem",
                                                color: "white",
                                                fontWeight: "bold",
                                            }}
                                        >
                                            {negocio.nombre
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                    )}
                                </div>

                                <Card.Body>
                                    <Card.Title>{negocio.nombre}</Card.Title>
                                    <Card.Subtitle className="mb-2 text-muted">
                                        {negocio.genero}
                                    </Card.Subtitle>
                                    <div className="mb-2">
                                        <Badge bg="info" className="me-1">
                                            📞 {negocio.telefonos}
                                        </Badge>
                                        <Badge bg="secondary">
                                            🎁 {negocio.premios.length} premios
                                        </Badge>
                                        {negocio.redesSociales && (
                                            <a
                                                href={
                                                    negocio.redesSociales.split(
                                                        ",",
                                                    )[0]
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <i className="bi bi-facebook"></i>
                                            </a>
                                        )}
                                    </div>
                                    <div>
                                        {negocio.premios
                                            .slice(0, 3)
                                            .map((p, idx) => (
                                                <Badge
                                                    key={idx}
                                                    bg="light"
                                                    text="dark"
                                                    className="me-1 mb-1"
                                                >
                                                    {p.nombre.length > 15
                                                        ? p.nombre.substring(
                                                              0,
                                                              12,
                                                          ) + "…"
                                                        : p.nombre}
                                                </Badge>
                                            ))}
                                        {negocio.premios.length > 3 && (
                                            <Badge bg="light" text="dark">
                                                +{negocio.premios.length - 3}
                                            </Badge>
                                        )}
                                    </div>
                                </Card.Body>

                                <Card.Footer className="bg-white border-0 pb-3">
                                    <Button
                                        variant="primary"
                                        className="w-100"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/ruleta/${negocio.id}`);
                                        }}
                                    >
                                        Jugar ahora
                                    </Button>
                                </Card.Footer>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );
};
