import { Routes, Route } from "react-router-dom"; // ← solo importas Routes y Route
import { NavigationBar } from "./components/NavigationBar";
import { Login } from "./pages/Login";
import { Crear } from "./pages/Crear";
import { Dashboard } from "./pages/Dashboard";
import { Agregar } from "./pages/Agregar";
import { Ruleta } from "./pages/Ruleta";
import { Perfil } from "./pages/Perfil";
import { EditarNegocio } from "./pages/EditarNegocio";
import { Canjear } from "./pages/Canjear";

function App() {
    return (
        <>
            <NavigationBar />
            <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/login" element={<Login />} />
                <Route path="/crear" element={<Crear />} />
                <Route path="/agregar" element={<Agregar />} />
                <Route path="/ruleta/:id" element={<Ruleta />} />
                <Route path="/perfil" element={<Perfil />} />
                <Route path="/editar-negocio/:id" element={<EditarNegocio />} />
                {<Route path="/canjear/:codigo" element={<Canjear />} />}
            </Routes>
        </>
    );
}

export default App;
