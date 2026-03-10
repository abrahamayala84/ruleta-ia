import { Button } from "react-bootstrap";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import { getNegocioById, actualizarNegocio } from "../services/userServices";
import { auth, storage } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export const EditarNegocio = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [show, setShow] = useState(false);
    const [nombre, setNombre] = useState("");
    const [genero, setGenero] = useState("");
    const [telefonos, setTelefonos] = useState("");
    const [redesSociales, setRedesSociales] = useState("");
    const [logo, setLogo] = useState(null);
    const [logoURL, setLogoURL] = useState("");
    const [premios, setPremios] = useState([]);

    useEffect(() => {
        const cargar = async () => {
            try {
                const data = await getNegocioById(id);
                setNombre(data.nombre);
                setGenero(data.genero);
                setTelefonos(data.telefonos);
                setRedesSociales(data.redesSociales || "");
                setLogoURL(data.logoURL || "");
                setPremios(data.premios || []);
            } catch (error) {
                alert("Error al cargar el negocio");
                navigate("/perfil");
            } finally {
                setLoading(false);
            }
        };
        cargar();
    }, [id, navigate]);

    const handlePremioChange = (index, field, value) => {
        const nuevos = [...premios];
        if (field === "usosRestantes") {
            nuevos[index][field] = value === 0 ? Infinity : parseInt(value);
        } else if (field === "expiracion") {
            nuevos[index][field] = value ? new Date(value) : null;
        } else {
            nuevos[index][field] = value;
        }
        setPremios(nuevos);
    };

    const handleTipoChange = (index, esSigue) => {
        const nuevos = [...premios];
        if (esSigue) {
            nuevos[index] = {
                tipo: "sigue",
                nombre: "Sigue participando",
                usosRestantes: Infinity,
                expiracion: null,
            };
        } else {
            nuevos[index] = {
                tipo: "real",
                nombre: "",
                usosRestantes: 0,
                expiracion: null,
            };
        }
        setPremios(nuevos);
    };

    const handleVerify = () => {
        if (!nombre || !telefonos || !genero) {
            alert("Completa todos los campos del negocio");
            return;
        }
        setShow(true);
    };

    const handleSubmit = async () => {
        setSaving(true);
        try {
            let nuevaLogoURL = logoURL;
            if (logo) {
                const storageRef = ref(
                    storage,
                    `logos/${auth.currentUser.uid}/${Date.now()}_${logo.name}`,
                );
                await uploadBytes(storageRef, logo);
                nuevaLogoURL = await getDownloadURL(storageRef);
            }

            const negocioActualizado = {
                nombre,
                telefonos,
                genero,
                redesSociales,
                premios,
                logoURL: nuevaLogoURL,
            };

            await actualizarNegocio(id, negocioActualizado);
            alert("Negocio actualizado");
            navigate("/perfil");
        } catch (error) {
            console.error(error);
            alert("Error al actualizar");
        } finally {
            setSaving(false);
            setShow(false);
        }
    };

    if (loading) return <div className="container mt-5">Cargando...</div>;

    return (
        <div className="container mt-4">
            <h1>Editar Negocio</h1>
            <Form>
                <Form.Group className="mb-3">
                    <Form.Label>Logo</Form.Label>
                    {logoURL && (
                        <img
                            src={logoURL}
                            alt="logo"
                            style={{
                                width: 100,
                                height: 100,
                                objectFit: "cover",
                                display: "block",
                                marginBottom: 10,
                            }}
                        />
                    )}
                    <Form.Control
                        type="file"
                        accept="image/*"
                        onChange={(e) => setLogo(e.target.files[0])}
                        disabled={saving}
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label>Nombre</Form.Label>
                    <Form.Control
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        disabled={saving}
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label>Teléfonos</Form.Label>
                    <Form.Control
                        type="text"
                        value={telefonos}
                        onChange={(e) => setTelefonos(e.target.value)}
                        disabled={saving}
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label>Género</Form.Label>
                    <Form.Control
                        type="text"
                        value={genero}
                        onChange={(e) => setGenero(e.target.value)}
                        disabled={saving}
                    />
                </Form.Group>

                <Form.Group className="mb-3">
                    <Form.Label>Redes Sociales</Form.Label>
                    <Form.Control
                        type="text"
                        value={redesSociales}
                        onChange={(e) => setRedesSociales(e.target.value)}
                        disabled={saving}
                    />
                </Form.Group>

                <h3>Premios</h3>
                {premios.map((premio, index) => (
                    <div key={index} className="premio-block">
                        <div className="posicion-titulo">
                            Posición {index + 1}
                        </div>
                        <Form.Group className="mb-2">
                            <Form.Check
                                type="checkbox"
                                label="¿Es 'Sigue participando'?"
                                checked={premio.tipo === "sigue"}
                                onChange={(e) =>
                                    handleTipoChange(index, e.target.checked)
                                }
                                disabled={saving}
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
                                        disabled={saving}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-2">
                                    <Form.Label>
                                        Usos restantes (0 = ilimitado)
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="0"
                                        value={
                                            premio.usosRestantes === Infinity
                                                ? 0
                                                : premio.usosRestantes
                                        }
                                        onChange={(e) =>
                                            handlePremioChange(
                                                index,
                                                "usosRestantes",
                                                e.target.value,
                                            )
                                        }
                                        disabled={saving}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-2">
                                    <Form.Label>Expiración</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={
                                            premio.expiracion
                                                ? new Date(
                                                      premio.expiracion
                                                          .seconds * 1000,
                                                  )
                                                      .toISOString()
                                                      .split("T")[0]
                                                : ""
                                        }
                                        onChange={(e) =>
                                            handlePremioChange(
                                                index,
                                                "expiracion",
                                                e.target.value,
                                            )
                                        }
                                        disabled={saving}
                                    />
                                </Form.Group>
                            </>
                        )}
                    </div>
                ))}

                <Button
                    variant="primary"
                    onClick={handleVerify}
                    disabled={saving}
                >
                    Guardar cambios
                </Button>
            </Form>

            <Modal show={show} onHide={() => setShow(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Confirmar cambios</Modal.Title>
                </Modal.Header>
                <Modal.Body>¿Estás seguro de guardar los cambios?</Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShow(false)}>
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        disabled={saving}
                    >
                        {saving ? "Guardando..." : "Confirmar"}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};
