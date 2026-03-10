// src/pages/Canjear.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    collection,
    query,
    where,
    getDocs,
    doc,
    updateDoc,
    getDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { Button, Alert, Spinner } from "react-bootstrap";

export const Canjear = () => {
    const { codigo } = useParams();
    const [giro, setGiro] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [canjeado, setCanjeado] = useState(false);
    const [user, setUser] = useState(null);
    const [puedeCanjear, setPuedeCanjear] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) navigate("/login");
            else setUser(user);
        });
        return unsubscribe;
    }, [navigate]);

    useEffect(() => {
        const buscarGiro = async () => {
            if (!user) return;
            try {
                const girosRef = collection(db, "giros");
                const q = query(girosRef, where("codigoCanje", "==", codigo));
                const querySnapshot = await getDocs(q);
                if (querySnapshot.empty) {
                    setError("Código no válido");
                } else {
                    const docSnap = querySnapshot.docs[0];
                    const data = docSnap.data();
                    setGiro({ id: docSnap.id, ...data });

                    if (data.usuarioId === user.uid) {
                        setPuedeCanjear(true);
                    } else {
                        const negocioRef = doc(db, "negocios", data.negocioId);
                        const negocioSnap = await getDoc(negocioRef);
                        if (
                            negocioSnap.exists() &&
                            negocioSnap.data().creadoPor === user.uid
                        ) {
                            setPuedeCanjear(true);
                        }
                    }
                }
            } catch (err) {
                setError("Error al verificar el código");
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        buscarGiro();
    }, [codigo, user]);

    const handleCanjear = async () => {
        if (!giro) return;
        try {
            const giroRef = doc(db, "giros", giro.id);
            await updateDoc(giroRef, { canjeado: true });
            setCanjeado(true);
        } catch (err) {
            alert("Error al canjear el premio");
            console.error(err);
        }
    };

    if (loading)
        return (
            <div className="container text-center mt-5">
                <Spinner animation="border" />
            </div>
        );
    if (error)
        return (
            <div className="container mt-5">
                <Alert variant="danger">{error}</Alert>
            </div>
        );

    return (
        <div className="container mt-5" style={{ maxWidth: "500px" }}>
            <h2 className="text-center">Canje de Premio</h2>
            {canjeado ? (
                <Alert variant="success">¡Premio canjeado exitosamente!</Alert>
            ) : giro.canjeado ? (
                <Alert variant="warning">
                    Este premio ya fue canjeado anteriormente.
                </Alert>
            ) : (
                <>
                    <p>
                        <strong>Premio:</strong> {giro.premioObtenido}
                    </p>
                    <p>
                        <strong>Fecha:</strong>{" "}
                        {new Date(
                            giro.fechaGiro?.seconds * 1000,
                        ).toLocaleDateString()}
                    </p>
                    {puedeCanjear ? (
                        <Button
                            variant="success"
                            onClick={handleCanjear}
                            className="w-100"
                        >
                            Confirmar Canje
                        </Button>
                    ) : (
                        <Alert variant="info">
                            No tienes permisos para canjear este premio.
                        </Alert>
                    )}
                </>
            )}
        </div>
    );
};
