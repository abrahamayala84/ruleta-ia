import React, { useState } from "react";

function EditarPremios({ negocio, onGuardar, onCancelar }) {
    const premiosOriginal =
        negocio.prizes ||
        negocio.premios ||
        Array(8).fill({ nombre: "", isFollow: false, disponibles: 0 });
    const [premios, setPremios] = useState(
        premiosOriginal.map((p, i) => ({
            id: i,
            nombre: p.nombre || p.name || "",
            isFollow: p.isFollow || false,
            disponibles: p.disponibles || p.available || 0,
        })),
    );

    const handlePremioChange = (index, field, value) => {
        const nuevosPremios = [...premios];
        nuevosPremios[index] = { ...nuevosPremios[index], [field]: value };
        if (field === "isFollow" && value === true) {
            nuevosPremios[index].nombre = "Sigue participando";
            nuevosPremios[index].disponibles = 0;
        }
        setPremios(nuevosPremios);
    };

    const handleSubmit = () => {
        onGuardar(negocio.id, { prizes: premios });
    };

    return (
        <div className="editar-premios-modal">
            <h3>🎁 Editar Premios de la Ruleta</h3>
            <p>Configura los 8 premios que aparecerán en la ruleta</p>

            <div className="premios-editar-grid">
                {premios.map((premio, idx) => (
                    <div key={idx} className="premio-editar-card">
                        <h4>Posición {idx + 1}</h4>
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={premio.isFollow}
                                onChange={(e) =>
                                    handlePremioChange(
                                        idx,
                                        "isFollow",
                                        e.target.checked,
                                    )
                                }
                            />
                            <span>🔄 Sigue participando (sin premio)</span>
                        </label>

                        {!premio.isFollow && (
                            <>
                                <input
                                    type="text"
                                    placeholder="Nombre del premio"
                                    value={premio.nombre}
                                    onChange={(e) =>
                                        handlePremioChange(
                                            idx,
                                            "nombre",
                                            e.target.value,
                                        )
                                    }
                                />
                                <input
                                    type="number"
                                    placeholder="Cantidad disponible (0 = ilimitado)"
                                    value={premio.disponibles}
                                    onChange={(e) =>
                                        handlePremioChange(
                                            idx,
                                            "disponibles",
                                            parseInt(e.target.value) || 0,
                                        )
                                    }
                                />
                            </>
                        )}
                    </div>
                ))}
            </div>

            <div className="form-actions">
                <button className="btn-guardar" onClick={handleSubmit}>
                    💾 Guardar Premios
                </button>
                <button className="btn-cancelar" onClick={onCancelar}>
                    Cancelar
                </button>
            </div>
        </div>
    );
}

export default EditarPremios;
