import { Button } from "react-bootstrap";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import { crearNegocio } from "../services/userServices";
import { auth, storage } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export const Agregar = () => {
    const [nombre, setNombre] = useState("");
    const [genero, setGenero] = useState("");
    const [telefonos, setTelefonos] = useState("");
    const [redesSociales, setRedesSociales] = useState("");
    const [logo, setLogo] = useState(null);
    const [premios, setPremios] = useState(
        Array.from({ length: 12 }, () => ({
            tipo: "real",
            nombre: "",
            usos: 0,
            expiracion: "",
        })),
    );
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    if (!auth.currentUser) {
        navigate("/login");
        return null;
    }

    const handleClose = () => setShow(false);
    const handleShow = () => setShow(true);

    const handlePremioChange = (index, field, value) => {
        const nuevos = [...premios];
        nuevos[index][field] = value;
        setPremios(nuevos);
    };

    const handleTipoChange = (index, esSigue) => {
        const nuevos = [...premios];
        if (esSigue) {
            nuevos[index] = {
                tipo: "sigue",
                nombre: "Sigue participando",
                usos: 0,
                expiracion: "",
            };
        } else {
            nuevos[index] = {
                tipo: "real",
                nombre: "",
                usos: 0,
                expiracion: "",
            };
        }
        setPremios(nuevos);
    };

    const handleVerify = () => {
        if (!nombre || !telefonos || !genero) {
            alert("Por favor completa todos los campos del negocio");
            return;
        }
        const tieneAlgunPremio = premios.some(
            (p) =>
                p.tipo === "sigue" ||
                (p.tipo === "real" && p.nombre.trim() !== ""),
        );
        if (!tieneAlgunPremio) {
            alert(
                "Debes agregar al menos un premio (real o 'sigue participando')",
            );
            return;
        }
        handleShow();
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            let logoURL = null;
            if (logo) {
                const storageRef = ref(
                    storage,
                    `logos/${auth.currentUser.uid}/${Date.now()}_${logo.name}`,
                );
                await uploadBytes(storageRef, logo);
                logoURL = await getDownloadURL(storageRef);
            }

            const premiosConLimites = premios
                .filter(
                    (p) =>
                        p.tipo === "sigue" ||
                        (p.tipo === "real" && p.nombre.trim() !== ""),
                )
                .map((p) => {
                    let fechaExpiracion = null;
                    const now = new Date();
                    if (p.expiracion === "1d") {
                        fechaExpiracion = new Date(
                            now.setDate(now.getDate() + 1),
                        );
                    } else if (p.expiracion === "1w") {
                        fechaExpiracion = new Date(
                            now.setDate(now.getDate() + 7),
                        );
                    } else if (p.expiracion === "1m") {
                        fechaExpiracion = new Date(
                            now.setMonth(now.getMonth() + 1),
                        );
                    }
                    return {
                        nombre:
                            p.tipo === "sigue"
                                ? "Sigue participando"
                                : p.nombre,
                        tipo: p.tipo,
                        usosRestantes:
                            p.tipo === "sigue"
                                ? Infinity
                                : p.usos === 0
                                  ? Infinity
                                  : p.usos,
                        expiracion: p.tipo === "sigue" ? null : fechaExpiracion,
                    };
                });

            const negocioData = {
                nombre,
                telefonos,
                genero,
                redesSociales,
                creadoPor: auth.currentUser.uid,
                fechaCreacion: new Date(),
                premios: premiosConLimites,
                logoURL,
            };

            await crearNegocio(negocioData);
            alert("Negocio creado exitosamente");
            navigate("/dashboard");
        } catch (error) {
            console.error(error);
            alert("Error al crear negocio. Intenta de nuevo.");
        } finally {
            setLoading(false);
            handleClose();
        }
    };

    return (
        <div className="container mt-4">
            <h1>Registra tu Empresa</h1>
            <h4>{auth.currentUser?.displayName || auth.currentUser?.email}</h4>
            <Form>
                <Form.Group className="mb-3">
                    <Form.Label>
                        <h5>Logo</h5>
                    </Form.Label>
                    <Form.Control
                        type="file"
                        accept="image/*"
                        onChange={(e) => setLogo(e.target.files[0])}
                        disabled={loading}
                    />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>
                        <h5>Nombre</h5>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Nombre del negocio"
                        disabled={loading}
                    />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>
                        <h5>Teléfonos</h5>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        value={telefonos}
                        onChange={(e) => setTelefonos(e.target.value)}
                        placeholder="Teléfono de contacto"
                        disabled={loading}
                    />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>
                        <h5>Género / Categoría</h5>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        value={genero}
                        onChange={(e) => setGenero(e.target.value)}
                        placeholder="ej. Restaurante"
                        disabled={loading}
                    />
                </Form.Group>
                <Form.Group className="mb-3">
                    <Form.Label>
                        <h5>Redes Sociales (opcional)</h5>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        value={redesSociales}
                        onChange={(e) => setRedesSociales(e.target.value)}
                        placeholder="https://facebook.com/tupagina, https://instagram.com/tuusuario"
                        disabled={loading}
                    />
                    <Form.Text className="text-muted">
                        Puedes poner uno o varios enlaces separados por comas.
                    </Form.Text>
                </Form.Group>

                <h3>Premios y Descuentos</h3>
                <p className="text-muted">
                    Marca "Sigue participando" para casillas sin premio
                    tangible. Completa los datos solo para premios reales.
                </p>

                {premios.map((premio, index) => (
                    <div key={index} className="premio-block">
                        <div className="posicion-titulo">
                            Posición {index + 1}
                        </div>
                        <Form.Group className="mb-2">
                            <Form.Check
                                type="checkbox"
                                label="¿Es 'Sigue participando'? (sin premio real)"
                                checked={premio.tipo === "sigue"}
                                onChange={(e) =>
                                    handleTipoChange(index, e.target.checked)
                                }
                                disabled={loading}
                            />
                        </Form.Group>
                        {premio.tipo === "real" && (
                            <>
                                <Form.Group className="mb-2">
                                    <Form.Label>Nombre del premio</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={premio.nombre}
                                        onChange={(e) =>
                                            handlePremioChange(
                                                index,
                                                "nombre",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Ej. 10% de descuento"
                                        disabled={loading}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-2">
                                    <Form.Label>
                                        Usos disponibles (0 = ilimitado)
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        value={premio.usos}
                                        onChange={(e) =>
                                            handlePremioChange(
                                                index,
                                                "usos",
                                                parseInt(e.target.value) || 0,
                                            )
                                        }
                                        disabled={loading}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-2">
                                    <Form.Label>Vigencia</Form.Label>
                                    <Form.Select
                                        value={premio.expiracion}
                                        onChange={(e) =>
                                            handlePremioChange(
                                                index,
                                                "expiracion",
                                                e.target.value,
                                            )
                                        }
                                        disabled={loading}
                                    >
                                        <option value="">Sin expiración</option>
                                        <option value="1d">1 día</option>
                                        <option value="1w">1 semana</option>
                                        <option value="1m">1 mes</option>
                                    </Form.Select>
                                </Form.Group>
                            </>
                        )}
                    </div>
                ))}

                <Button
                    variant="primary"
                    onClick={handleVerify}
                    disabled={loading}
                >
                    Verificar y crear
                </Button>
            </Form>

            <Modal
                show={show}
                onHide={handleClose}
                backdrop="static"
                keyboard={false}
            >
                <Modal.Header closeButton>
                    <Modal.Title>{nombre}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>
                        <strong>Teléfono:</strong> {telefonos}
                    </p>
                    <p>
                        <strong>Género:</strong> {genero}
                    </p>
                    {redesSociales && (
                        <p>
                            <strong>Redes:</strong> {redesSociales}
                        </p>
                    )}
                    <h5>Premios:</h5>
                    <ul>
                        {premios
                            .filter(
                                (p) =>
                                    p.tipo === "sigue" ||
                                    (p.tipo === "real" &&
                                        p.nombre.trim() !== ""),
                            )
                            .map((p, i) => (
                                <li key={i}>
                                    {p.tipo === "sigue"
                                        ? "🎲 Sigue participando"
                                        : `🎁 ${p.nombre} - Usos: ${p.usos === 0 ? "Ilimitado" : p.usos} - Vigencia: ${
                                              p.expiracion === "1d"
                                                  ? "1 día"
                                                  : p.expiracion === "1w"
                                                    ? "1 semana"
                                                    : p.expiracion === "1m"
                                                      ? "1 mes"
                                                      : "Sin expiración"
                                          }`}
                                </li>
                            ))}
                    </ul>
                    {logo && <p>📸 Se subirá un logo.</p>}
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={handleClose}
                        disabled={loading}
                    >
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? "Guardando..." : "Confirmar"}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};
