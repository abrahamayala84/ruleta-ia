import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import {
    logoutUsuario,
    getHistorialUsuario,
    getMisNegocios,
    borrarHistorial,
    borrarNegocio,
} from "../services/userServices";
import {
    Button,
    Card,
    ListGroup,
    Alert,
    Spinner,
    Modal,
    Row,
    Col,
} from "react-bootstrap";
import { QRCodeCanvas as QRCode } from "qrcode.react";

export const Perfil = () => {
    const [user, setUser] = useState(null);
    const [historial, setHistorial] = useState([]);
    const [misNegocios, setMisNegocios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [qrGiro, setQrGiro] = useState(null);
    const [showQr, setShowQr] = useState(false);
    const [showConfirmBorrar, setShowConfirmBorrar] = useState(false);
    const [showConfirmBorrarNegocio, setShowConfirmBorrarNegocio] =
        useState(null);
    const navigate = useNavigate();

    const cargarDatos = async (currentUser) => {
        try {
            console.log("Cargando datos para usuario:", currentUser.uid);
            const [hist, negocios] = await Promise.all([
                getHistorialUsuario(),
                getMisNegocios(),
            ]);
            console.log("Negocios obtenidos:", negocios);
            setHistorial(hist);
            setMisNegocios(negocios);
        } catch (err) {
            console.error("Error al cargar datos:", err);
            setError("Error al cargar datos: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((currentUser) => {
            console.log("Auth state changed:", currentUser);
            if (currentUser) {
                setUser(currentUser);
                cargarDatos(currentUser);
            } else {
                navigate("/login");
            }
        });
        return unsubscribe;
    }, [navigate]);

    const handleLogout = async () => {
        await logoutUsuario();
        navigate("/login");
    };

    const handleBorrarHistorial = async () => {
        try {
            await borrarHistorial();
            setHistorial([]);
            setShowConfirmBorrar(false);
            alert("Historial eliminado");
        } catch (error) {
            console.error(error);
            alert("Error al borrar historial");
        }
    };

    const handleBorrarNegocio = async (negocioId) => {
        try {
            await borrarNegocio(negocioId);
            setMisNegocios(misNegocios.filter((n) => n.id !== negocioId));
            setShowConfirmBorrarNegocio(null);
            alert("Negocio eliminado");
        } catch (error) {
            console.error(error);
            alert("Error al borrar negocio");
        }
    };

    if (loading) {
        return (
            <div className="container text-center mt-5">
                <Spinner animation="border" variant="light" />
                <p>Cargando perfil...</p>
            </div>
        );
    }

    return (
        <div className="container perfil-container">
            <h1 className="text-center mb-4">Mi Perfil</h1>
            {error && <Alert variant="danger">{error}</Alert>}

            {/* Información de la cuenta */}
            <Card className="mb-4">
                <Card.Header>Información de la cuenta</Card.Header>
                <Card.Body>
                    <p>
                        <strong>Nombre:</strong>{" "}
                        {user?.displayName || "No especificado"}
                    </p>
                    <p>
                        <strong>Email:</strong> {user?.email}
                    </p>
                    <p>
                        <strong>UID:</strong> {user?.uid}
                    </p>
                    <Button variant="danger" onClick={handleLogout}>
                        Cerrar sesión
                    </Button>
                </Card.Body>
            </Card>

            {/* Mis Negocios */}
            <Card className="mb-4">
                <Card.Header>Mis Negocios</Card.Header>
                <Card.Body>
                    {misNegocios.length === 0 ? (
                        <p>Aún no has creado ningún negocio.</p>
                    ) : (
                        <Row xs={1} md={2} className="g-3">
                            {misNegocios.map((neg) => (
                                <Col key={neg.id}>
                                    <Card>
                                        {neg.logoURL && (
                                            <Card.Img
                                                variant="top"
                                                src={neg.logoURL}
                                                style={{
                                                    height: "100px",
                                                    objectFit: "cover",
                                                }}
                                            />
                                        )}
                                        <Card.Body>
                                            <Card.Title>
                                                {neg.nombre}
                                            </Card.Title>
                                            <Card.Text>
                                                <strong>Teléfono:</strong>{" "}
                                                {neg.telefonos}
                                                <br />
                                                <strong>Género:</strong>{" "}
                                                {neg.genero}
                                                <br />
                                                <strong>Premios:</strong>{" "}
                                                {neg.premios.length}
                                            </Card.Text>
                                            <div className="d-flex gap-2">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() =>
                                                        navigate(
                                                            `/editar-negocio/${neg.id}`,
                                                        )
                                                    }
                                                >
                                                    Editar
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    onClick={() =>
                                                        setShowConfirmBorrarNegocio(
                                                            neg.id,
                                                        )
                                                    }
                                                >
                                                    Eliminar
                                                </Button>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    )}
                </Card.Body>
            </Card>

            {/* Historial de premios */}
            <Card className="mb-4">
                <Card.Header>Premios obtenidos</Card.Header>
                <Card.Body>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <p>
                            <strong>Total de giros:</strong> {historial.length}
                        </p>
                        {historial.length > 0 && (
                            <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => setShowConfirmBorrar(true)}
                            >
                                Borrar historial
                            </Button>
                        )}
                    </div>
                    {historial.filter((g) => g.tipoPremio === "real").length >
                    0 ? (
                        <ListGroup>
                            {historial
                                .filter((g) => g.tipoPremio === "real")
                                .map((giro) => (
                                    <ListGroup.Item
                                        key={giro.id}
                                        className="d-flex justify-content-between align-items-center"
                                    >
                                        <span>
                                            🏆 {giro.premioObtenido} -{" "}
                                            <strong>
                                                {giro.negocioNombre}
                                            </strong>{" "}
                                            -{" "}
                                            {giro.fechaGiro?.seconds
                                                ? new Date(
                                                      giro.fechaGiro.seconds *
                                                          1000,
                                                  ).toLocaleDateString()
                                                : "Fecha no disponible"}
                                        </span>
                                        {!giro.canjeado && giro.codigoCanje && (
                                            <Button
                                                size="sm"
                                                variant="info"
                                                onClick={() => {
                                                    setQrGiro(giro);
                                                    setShowQr(true);
                                                }}
                                            >
                                                QR
                                            </Button>
                                        )}
                                    </ListGroup.Item>
                                ))}
                        </ListGroup>
                    ) : (
                        <p>Aún no has ganado premios reales. ¡Sigue jugando!</p>
                    )}
                </Card.Body>
            </Card>

            {/* Suscripción */}
            <Card>
                <Card.Header>Suscripción y métodos de pago</Card.Header>
                <Card.Body>
                    <p>
                        <strong>Plan actual:</strong> Prueba gratuita
                    </p>
                    <p>
                        <strong>Precio mensual:</strong> $60 MXN
                    </p>
                    <p>
                        <em>Próximamente podrás gestionar tu pago.</em>
                    </p>
                    <Button variant="primary" disabled>
                        Administrar pago
                    </Button>
                </Card.Body>
            </Card>

            {/* Modal QR */}
            <Modal show={showQr} onHide={() => setShowQr(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>QR de Canje</Modal.Title>
                </Modal.Header>
                <Modal.Body className="text-center">
                    {qrGiro && (
                        <>
                            <QRCode
                                value={`${window.location.origin}/canjear/${qrGiro.codigoCanje}`}
                                size={200}
                            />
                            <p className="mt-3">
                                Escanea este código para canjear tu premio.
                            </p>
                            <p>
                                <strong>Premio:</strong> {qrGiro.premioObtenido}
                            </p>
                            <p>
                                <strong>Negocio:</strong> {qrGiro.negocioNombre}
                            </p>
                            <p>
                                <strong>Fecha:</strong>{" "}
                                {new Date(
                                    qrGiro.fechaGiro?.seconds * 1000,
                                ).toLocaleDateString()}
                            </p>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowQr(false)}
                    >
                        Cerrar
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal confirmar borrar historial */}
            <Modal
                show={showConfirmBorrar}
                onHide={() => setShowConfirmBorrar(false)}
            >
                <Modal.Header closeButton>
                    <Modal.Title>Borrar historial</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    ¿Estás seguro de que deseas borrar todo tu historial de
                    giros? Esta acción no se puede deshacer.
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowConfirmBorrar(false)}
                    >
                        Cancelar
                    </Button>
                    <Button variant="danger" onClick={handleBorrarHistorial}>
                        Borrar
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal confirmar borrar negocio */}
            <Modal
                show={!!showConfirmBorrarNegocio}
                onHide={() => setShowConfirmBorrarNegocio(null)}
            >
                <Modal.Header closeButton>
                    <Modal.Title>Eliminar negocio</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    ¿Estás seguro de eliminar este negocio? Se perderán todos
                    sus datos.
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowConfirmBorrarNegocio(null)}
                    >
                        Cancelar
                    </Button>
                    <Button
                        variant="danger"
                        onClick={() =>
                            handleBorrarNegocio(showConfirmBorrarNegocio)
                        }
                    >
                        Eliminar
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};
