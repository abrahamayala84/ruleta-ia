import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
} from "firebase/auth";
import {
    doc,
    setDoc,
    getDoc,
    collection,
    addDoc,
    getDocs,
    query,
    where,
    runTransaction,
    updateDoc,
    writeBatch,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { v4 as uuidv4 } from "uuid";

// ============================================
// Autenticación
// ============================================
export const creaUsuario = async (name, email, password) => {
    const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
    );
    const user = userCredential.user;
    await updateProfile(user, { displayName: name });
    await setDoc(doc(db, "usuarios", user.uid), {
        uid: user.uid,
        name,
        email,
        fechaRegistro: new Date(),
    });
    return { success: true, user };
};

export const loginUsuario = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
    );
    return { success: true, user: userCredential.user };
};

export const logoutUsuario = async () => {
    await signOut(auth);
    return { success: true };
};

// ============================================
// Negocios
// ============================================
export const crearNegocio = async (negocioData) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const docRef = await addDoc(collection(db, "negocios"), {
        ...negocioData,
        creadoPor: user.uid,
        fechaCreacion: new Date(),
    });
    return { id: docRef.id, ...negocioData };
};

export const getNegocios = async () => {
    const querySnapshot = await getDocs(collection(db, "negocios"));
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getNegocioById = async (negocioId) => {
    const docRef = doc(db, "negocios", negocioId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Negocio no encontrado");
    return { id: docSnap.id, ...docSnap.data() };
};

export const getMisNegocios = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const q = query(
        collection(db, "negocios"),
        where("creadoPor", "==", user.uid),
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const actualizarNegocio = async (negocioId, nuevosDatos) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const negocioRef = doc(db, "negocios", negocioId);
    const negocioSnap = await getDoc(negocioRef);
    if (!negocioSnap.exists()) throw new Error("El negocio no existe");
    if (negocioSnap.data().creadoPor !== user.uid) {
        throw new Error("No tienes permiso para editar este negocio");
    }
    await updateDoc(negocioRef, nuevosDatos);
    return { success: true };
};

export const borrarNegocio = async (negocioId) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const negocioRef = doc(db, "negocios", negocioId);
    const negocioSnap = await getDoc(negocioRef);
    if (!negocioSnap.exists()) throw new Error("El negocio no existe");
    if (negocioSnap.data().creadoPor !== user.uid) {
        throw new Error("No tienes permiso para eliminar este negocio");
    }
    await updateDoc(negocioRef, { activo: false }); // O borrado lógico
    // O si prefieres borrado físico: await deleteDoc(negocioRef);
    return { success: true };
};

// ============================================
// Giros y transacciones
// ============================================
export const realizarGiroConTransaccion = async (
    negocioId,
    indicePremio,
    usuarioId,
) => {
    const negocioRef = doc(db, "negocios", negocioId);
    const girosRef = collection(db, "giros");

    const result = await runTransaction(db, async (transaction) => {
        const negocioDoc = await transaction.get(negocioRef);
        if (!negocioDoc.exists()) throw new Error("El negocio no existe");

        const negocio = negocioDoc.data();
        const premios = negocio.premios;

        if (indicePremio < 0 || indicePremio >= premios.length)
            throw new Error("Premio no válido");
        const premio = premios[indicePremio];

        if (premio.usosRestantes !== Infinity && premio.usosRestantes <= 0) {
            throw new Error("Este premio ya no tiene usos disponibles");
        }
        if (premio.expiracion) {
            const fechaExpiracion = premio.expiracion.toDate();
            if (fechaExpiracion < new Date())
                throw new Error("Este premio ha expirado");
        }

        if (premio.usosRestantes !== Infinity) premio.usosRestantes -= 1;
        transaction.update(negocioRef, { premios });

        const nuevoGiro = {
            usuarioId,
            negocioId,
            premioObtenido: premio.nombre,
            tipoPremio: premio.tipo,
            indicePremio,
            fechaGiro: new Date(),
            canjeado: false,
            codigoCanje: premio.tipo === "real" ? uuidv4() : null,
        };
        const giroRef = doc(girosRef);
        transaction.set(giroRef, nuevoGiro);

        return { premio: premio.nombre, indice: indicePremio };
    });

    return { success: true, ...result };
};

export const getHistorialUsuario = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const q = query(
        collection(db, "giros"),
        where("usuarioId", "==", user.uid),
    );
    const querySnapshot = await getDocs(q);
    const giros = [];
    for (const docSnap of querySnapshot.docs) {
        const giro = { id: docSnap.id, ...docSnap.data() };
        // Obtener nombre del negocio
        const negocioRef = doc(db, "negocios", giro.negocioId);
        const negocioSnap = await getDoc(negocioRef);
        giro.negocioNombre = negocioSnap.exists()
            ? negocioSnap.data().nombre
            : "Negocio eliminado";
        giros.push(giro);
    }
    return giros;
};

export const borrarHistorial = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("Usuario no autenticado");
    const q = query(
        collection(db, "giros"),
        where("usuarioId", "==", user.uid),
    );
    const querySnapshot = await getDocs(q);
    const batch = writeBatch(db);
    querySnapshot.forEach((doc) => {
        batch.delete(doc.ref);
    });
    await batch.commit();
    return { success: true };
};
