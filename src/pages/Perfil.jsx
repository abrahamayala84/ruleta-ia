// src/pages/Perfil.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import {
    logoutUsuario,
    getHistorialUsuario,
    getMisNegocios,
    borrarNegocio,
    eliminarCuenta,
    getTirosRestantes,
    comprarPaquete,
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
    Badge,
    Form,
} from "react-bootstrap";
import { QRCodeCanvas as QRCode } from "qrcode.react";

export const Perfil = () => {
    const [user, setUser] = useState(null);
    const [historial, setHistorial] = useState([]);
    const [misNegocios, setMisNegocios] = useState([]);
    const [tiros, setTiros] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [qrGiro, setQrGiro] = useState(null);
    const [showQr, setShowQr] = useState(false);
    const [showConfirmBorrarNegocio, setShowConfirmBorrarNegocio] =
        useState(null);
    const [showConfirmEliminarCuenta, setShowConfirmEliminarCuenta] =
        useState(false);
    const [showCompra, setShowCompra] = useState(false);
    const [cantidadPaquetes, setCantidadPaquetes] = useState(1);
    const navigate = useNavigate();

    const cargarDatos = async (currentUser) => {
        try {
            const [hist, negocios, tirosRestantes] = await Promise.all([
                getHistorialUsuario(),
                getMisNegocios(),
                getTirosRestantes(),
            ]);
            setHistorial(hist);
            setMisNegocios(negocios);
            setTiros(tirosRestantes);
        } catch (err) {
            setError("Error al cargar datos: " + err.message);
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((currentUser) => {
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

    const handleBorrarNegocio = async (negocioId) => {
        if (!negocioId) {
            alert("Error: ID de negocio no válido");
            return;
        }
        try {
            await borrarNegocio(negocioId);
            setMisNegocios(misNegocios.filter((n) => n.id !== negocioId));
            setShowConfirmBorrarNegocio(null);
            alert("Negocio eliminado correctamente");
        } catch (error) {
            console.error(error);
            alert("Error al borrar negocio: " + error.message);
        }
    };

    const handleEliminarCuenta = async () => {
        try {
            await eliminarCuenta();
            navigate("/login");
        } catch (error) {
            console.error(error);
            alert("Error al eliminar la cuenta: " + error.message);
        } finally {
            setShowConfirmEliminarCuenta(false);
        }
    };

    const handleComprarPaquete = async () => {
        try {
            const result = await comprarPaquete(cantidadPaquetes);
            setTiros((prev) => prev + result.tirosAgregados);
            setShowCompra(false);
            alert(
                `¡Compra exitosa! Se agregaron ${result.tirosAgregados} tiros.`,
            );
        } catch (error) {
            alert("Error al comprar: " + error.message);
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
                    <div className="d-flex gap-2">
                        <Button variant="danger" onClick={handleLogout}>
                            Cerrar sesión
                        </Button>
                        <Button
                            variant="outline-danger"
                            onClick={() => setShowConfirmEliminarCuenta(true)}
                        >
                            Eliminar cuenta
                        </Button>
                    </div>
                </Card.Body>
            </Card>

            {/* Mis Tiros (nueva sección) */}
            <Card className="mb-4">
                <Card.Header>Mis Tiros</Card.Header>
                <Card.Body>
                    <p>
                        <strong>Tiros disponibles:</strong> {tiros}
                    </p>
                    <Button
                        variant="success"
                        onClick={() => setShowCompra(true)}
                    >
                        Comprar más tiros ($60 x 5 tiros)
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
                    <p>
                        <strong>Total de giros:</strong> {historial.length}
                    </p>
                    {historial.filter((g) => g.tipoPremio === "real").length >
                    0 ? (
                        <ListGroup>
                            {historial
                                .filter((g) => g.tipoPremio === "real")
                                .map((giro) => {
                                    const fechaGiro = giro.fechaGiro?.seconds
                                        ? new Date(
                                              giro.fechaGiro.seconds * 1000,
                                          )
                                        : null;
                                    const fechaExp = giro.expiracionPremio
                                        ?.seconds
                                        ? new Date(
                                              giro.expiracionPremio.seconds *
                                                  1000,
                                          )
                                        : null;
                                    const hoy = new Date();
                                    const expirado = fechaExp
                                        ? fechaExp < hoy
                                        : false;

                                    return (
                                        <ListGroup.Item
                                            key={giro.id}
                                            className="d-flex justify-content-between align-items-center"
                                        >
                                            <div>
                                                <span>
                                                    🏆{" "}
                                                    <strong>
                                                        {giro.premioObtenido}
                                                    </strong>
                                                </span>
                                                <br />
                                                <small className="text-muted">
                                                    Negocio:{" "}
                                                    {giro.negocioNombre} |
                                                    Obtenido:{" "}
                                                    {fechaGiro
                                                        ? fechaGiro.toLocaleDateString()
                                                        : "?"}
                                                </small>
                                                {fechaExp && (
                                                    <div>
                                                        <small
                                                            className={
                                                                expirado
                                                                    ? "text-danger"
                                                                    : "text-warning"
                                                            }
                                                        >
                                                            {expirado
                                                                ? "Expirado"
                                                                : `Expira: ${fechaExp.toLocaleDateString()}`}
                                                        </small>
                                                    </div>
                                                )}
                                            </div>
                                            <div>
                                                {!giro.canjeado &&
                                                    giro.codigoCanje &&
                                                    !expirado && (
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
                                                {expirado && (
                                                    <Badge bg="secondary">
                                                        Expirado
                                                    </Badge>
                                                )}
                                            </div>
                                        </ListGroup.Item>
                                    );
                                })}
                        </ListGroup>
                    ) : (
                        <p>Aún no has ganado premios reales. ¡Sigue jugando!</p>
                    )}
                </Card.Body>
            </Card>

            {/* Suscripción (placeholder) */}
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
                                <strong>Fecha obtenido:</strong>{" "}
                                {qrGiro.fechaGiro?.seconds
                                    ? new Date(
                                          qrGiro.fechaGiro.seconds * 1000,
                                      ).toLocaleDateString()
                                    : "?"}
                            </p>
                            {qrGiro.expiracionPremio?.seconds && (
                                <p>
                                    <strong>Expira:</strong>{" "}
                                    {new Date(
                                        qrGiro.expiracionPremio.seconds * 1000,
                                    ).toLocaleDateString()}
                                </p>
                            )}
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

            {/* Modal confirmar eliminar negocio */}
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

            {/* Modal confirmar eliminar cuenta */}
            <Modal
                show={showConfirmEliminarCuenta}
                onHide={() => setShowConfirmEliminarCuenta(false)}
            >
                <Modal.Header closeButton>
                    <Modal.Title>Eliminar cuenta</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    ¿Estás seguro de que deseas eliminar tu cuenta? Esta acción
                    es irreversible y eliminará todos tus datos.
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowConfirmEliminarCuenta(false)}
                    >
                        Cancelar
                    </Button>
                    <Button variant="danger" onClick={handleEliminarCuenta}>
                        Eliminar cuenta
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal comprar paquetes */}
            <Modal show={showCompra} onHide={() => setShowCompra(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Comprar paquetes de tiros</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Cada paquete de 5 tiros cuesta $60 MXN.</p>
                    <Form.Group>
                        <Form.Label>Número de paquetes</Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            value={cantidadPaquetes}
                            onChange={(e) =>
                                setCantidadPaquetes(
                                    parseInt(e.target.value) || 1,
                                )
                            }
                        />
                    </Form.Group>
                    <p className="mt-2">
                        Total a pagar: ${cantidadPaquetes * 60} MXN
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={() => setShowCompra(false)}
                    >
                        Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleComprarPaquete}>
                        Pagar
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};
