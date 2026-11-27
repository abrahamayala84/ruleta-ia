import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";

// ---- Mocks de Firebase (estilo SDK modular real: doc() NO tiene .get()) ----
const mockUpdateDoc = jest.fn(() => Promise.resolve());
const mockSetDoc = jest.fn(() => Promise.resolve());
const mockGetDoc = jest.fn();
let mockTiros = 3; // tiros del usuario en la transacción simulada
jest.mock("../firebase", () => ({
    db: {},
    auth: { currentUser: { uid: "u1", email: "a@b.com" } },
    storage: {},
}));
jest.mock("firebase/firestore", () => ({
    doc: (...args) => ({ path: args.slice(1).join("/") }),
    getDoc: (...a) => mockGetDoc(...a),
    updateDoc: (...a) => mockUpdateDoc(...a),
    setDoc: (...a) => mockSetDoc(...a),
    increment: (n) => ({ __increment: n }),
    arrayUnion: (x) => x,
    runTransaction: async (_db, fn) => {
        let nuevo = null;
        const tx = {
            get: async () => ({ exists: () => true, data: () => ({ tiros: mockTiros }) }),
            set: (_ref, data) => { nuevo = data.tiros; },
        };
        const r = await fn(tx);
        if (nuevo !== null) mockTiros = nuevo;
        return r;
    },
}));

import PagoTiros from "../components/PagoTiros";
import Ruleta from "../pages/Ruleta";

beforeEach(() => {
    jest.clearAllMocks();
    mockTiros = 3;
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
    HTMLCanvasElement.prototype.getContext = () =>
        new Proxy({}, { get: () => () => {}, set: () => true });
});

describe("PagoTiros", () => {
    test("Pago simulado agrega tiros (esperado) ", async () => {
        const onSuccess = jest.fn();
        render(<PagoTiros cantidad={5} precio={50} ahorro={0} onSuccess={onSuccess} onClose={() => {}} />);
        fireEvent.click(screen.getByText(/Pago simulado/i));
        fireEvent.click(await screen.findByText(/Pagar \(Modo Prueba\)/i));
        await waitFor(() => expect(screen.queryByText(/Procesando/)).toBeNull(), { timeout: 4000 });
        expect(mockSetDoc).toHaveBeenCalledTimes(1);
        expect(mockSetDoc.mock.calls[0][1].tiros).toEqual({ __increment: 5 });
        expect(onSuccess).toHaveBeenCalled();
    }, 8000);
});

function LocationProbe() {
    const l = useLocation();
    return <div data-testid="loc">{l.pathname}</div>;
}

describe("Ruleta", () => {
    test("Girar: consume tiros? redirige a ruta existente?", async () => {
        jest.useFakeTimers();
        mockGetDoc.mockResolvedValue({
            exists: () => true,
            data: () => ({
                name: "Neg",
                prizes: [
                    { nombre: "Taco", disponibles: 5 }, { nombre: "Taco", disponibles: 5 },
                    { nombre: "Taco", disponibles: 5 }, { nombre: "Taco", disponibles: 5 },
                    { nombre: "Taco", disponibles: 5 }, { nombre: "Taco", disponibles: 5 },
                    { nombre: "Taco", disponibles: 5 }, { nombre: "Taco", disponibles: 5 },
                ],
            }),
        });
        let t = 0;
        jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => setTimeout(() => cb((t += 400)), 0));

        render(
            <MemoryRouter initialEntries={["/ruleta/abc"]}>
                <LocationProbe />
                <Routes>
                    <Route path="/ruleta/:id" element={<Ruleta />} />
                    <Route path="/catalogo-negocio/:id" element={<div>catalogo-negocio</div>} />
                    <Route path="*" element={<div>otra</div>} />
                </Routes>
            </MemoryRouter>
        );
        const btn = await screen.findByText(/🎡 Girar/);
        await act(async () => { fireEvent.click(btn); });
        for (let i = 0; i < 30; i++) await act(async () => { jest.advanceTimersByTime(500); });
        await act(async () => { jest.advanceTimersByTime(3000); });
        expect(mockTiros).toBe(2); // descontó 1 tiro
        expect(mockUpdateDoc.mock.calls.length).toBeGreaterThan(0); // guardó premio
        expect(screen.getByTestId("loc").textContent).toBe("/catalogo-negocio/abc");
        jest.useRealTimers();
    }, 20000);

    test("Sin tiros: no gira, no guarda y avisa", async () => {
        mockTiros = 0;
        mockGetDoc.mockResolvedValue({
            exists: () => true,
            data: () => ({ name: "Neg", prizes: [{ nombre: "Taco", disponibles: 5 }] }),
        });
        render(
            <MemoryRouter initialEntries={["/ruleta/abc"]}>
                <Routes><Route path="/ruleta/:id" element={<Ruleta />} /></Routes>
            </MemoryRouter>
        );
        fireEvent.click(await screen.findByText(/🎡 Girar/));
        expect(await screen.findByText(/No tienes tiros disponibles/)).toBeTruthy();
        expect(mockUpdateDoc).not.toHaveBeenCalled();
        expect(screen.getByText(/🎡 Girar/)).toBeTruthy(); // botón habilitado de nuevo
    });
});
