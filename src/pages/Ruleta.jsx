import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ListGroup, Spinner, Alert } from "react-bootstrap";
import {
    getNegocioById,
    realizarGiroConTransaccion,
} from "../services/userServices";
import { auth } from "../firebase";
import "../App.css";

export const Ruleta = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [negocio, setNegocio] = useState(null);
    const [premios, setPremios] = useState([]);
    const [colors, setColors] = useState([]);
    const [ganador, setGanador] = useState(null);
    const [girando, setGirando] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const getRandomColor = () => {
        const letters = "0123456789ABCDEF";
        let color = "#";
        for (let i = 0; i < 6; i++)
            color += letters[Math.floor(Math.random() * 16)];
        return color;
    };
    const generarColores = (cantidad) =>
        Array.from({ length: cantidad }, () => getRandomColor());

    useEffect(() => {
        const cargarNegocio = async () => {
            try {
                setLoading(true);
                const data = await getNegocioById(id);
                setNegocio(data);
                setPremios(data.premios);
                setColors(generarColores(data.premios.length));
            } catch (err) {
                setError("Error al cargar el negocio");
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        cargarNegocio();
    }, [id]);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) navigate("/login");
        });
        return unsubscribe;
    }, [navigate]);

    const realizarGiro = async () => {
        if (girando) return;
        setGirando(true);
        setMensaje("");
        setGanador(null);

        const indiceAleatorio = Math.floor(Math.random() * premios.length);
        const premioSeleccionado = premios[indiceAleatorio];

        if (
            premioSeleccionado.usosRestantes !== Infinity &&
            premioSeleccionado.usosRestantes <= 0
        ) {
            setMensaje("Este premio ya no está disponible. Intenta de nuevo.");
            setGirando(false);
            return;
        }
        if (premioSeleccionado.expiracion) {
            const fechaExp = premioSeleccionado.expiracion.toDate();
            if (fechaExp < new Date()) {
                setMensaje("Este premio ha expirado. Intenta de nuevo.");
                setGirando(false);
                return;
            }
        }

        setTimeout(async () => {
            try {
                const user = auth.currentUser;
                if (!user) throw new Error("No autenticado");
                const resultado = await realizarGiroConTransaccion(
                    id,
                    indiceAleatorio,
                    user.uid,
                );
                setGanador(resultado.indice + 1);
                setMensaje(`¡Ganaste: ${resultado.premio}!`);
                // Redirigir al perfil después de 2 segundos
                setTimeout(() => navigate("/perfil"), 2000);
            } catch (error) {
                console.error(error);
                setMensaje(
                    error.message ||
                        "Error al registrar el giro. Intenta de nuevo.",
                );
                setGirando(false);
            }
        }, 3000);
    };

    if (loading) {
        return (
            <div className="container text-center mt-5">
                <Spinner animation="border" variant="light" />
                <p>Cargando ruleta...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mt-5">
                <Alert variant="danger">{error}</Alert>
            </div>
        );
    }

    return (
        <div className="container">
            <header>
                <h1>Bienvenido a {negocio?.nombre}</h1>
                <h2 style={{ color: "white" }}>¡Gira y gana!</h2>
            </header>

            <div className="ruleta-container">
                <ul id="ruleta" className={girando ? "rodar" : "detener"}>
                    {premios.map((premio, index) => (
                        <li key={index} id={index + 1}>
                            <div className="texto">
                                {index + 1}. {premio.nombre}
                            </div>
                        </li>
                    ))}
                </ul>
                <div className="arrow"></div>
            </div>

            <button onClick={realizarGiro} className="RL" disabled={girando}>
                {girando ? "Girando..." : "Girar"}
            </button>

            {mensaje && (
                <div className="mt-4 text-center">
                    <Alert variant={ganador ? "success" : "warning"}>
                        {mensaje}
                    </Alert>
                </div>
            )}

            <br />
            <br />

            <div>
                <h3>Premios disponibles</h3>
                <ListGroup>
                    {premios.map((premio, index) => {
                        const disponible =
                            (premio.usosRestantes === Infinity ||
                                premio.usosRestantes > 0) &&
                            (!premio.expiracion ||
                                premio.expiracion.toDate() > new Date());
                        return (
                            <ListGroup.Item
                                key={index}
                                style={{
                                    backgroundColor: disponible
                                        ? colors[index]
                                        : "#ccc",
                                    opacity: disponible ? 1 : 0.5,
                                }}
                            >
                                {index + 1}. {premio.nombre}{" "}
                                {!disponible && "(Agotado)"}
                            </ListGroup.Item>
                        );
                    })}
                </ListGroup>
            </div>
        </div>
    );
};
