// Carga las variables de entorno desde el archivo .env
import dotenv from "dotenv";
dotenv.config();

// Importación de librerías necesarias
import express from "express";        // Framework para crear el servidor
import cors from "cors";              // Permite peticiones desde otros dominios (frontend)
import bcrypt from "bcrypt";          // Para comparar contraseñas encriptadas
import jwt from "jsonwebtoken";       // Para generar y verificar tokens

// Importación de funciones de la base de datos
import { buscarUsuario, leerRecetas, crearReceta, borrarReceta, actualizarReceta } from "./db.js";

// Creación del servidor
const servidor = express();

// Middlewares globales
servidor.use(cors());          // Habilita CORS
servidor.use(express.json());  // Permite leer JSON en las peticiones

// Middleware de verificación de token
async function verificar(peticion, respuesta, siguiente) {
  // Si no hay cabecera Authorization, se bloquea el acceso
  if (!peticion.headers.authorization) {
    return respuesta.sendStatus(403);
  }

  // Extrae el token del formato "Bearer token"
  let [, token] = peticion.headers.authorization.split(" ");

  try {
    // Verifica el token usando la clave secreta
    let datos = await jwt.verify(token, process.env.JWT_SECRET);

    // Guarda el id del usuario dentro de la petición
    peticion.usuario = datos.id;

    // Continúa con la siguiente función (ruta)
    siguiente();
  } catch (e) {
    // Si el token no es válido o está mal formado
    respuesta.sendStatus(403);
  }
}

// Ruta de login (no protegida)
servidor.post("/login", async (peticion, respuesta) => {
  let { usuario, password } = peticion.body;

  // Validación básica de datos
  if (!usuario || !usuario.trim() || !password || !password.trim()) {
    return respuesta.sendStatus(403);
  }

  try {
    // Busca el usuario en la base de datos
    let posibleUsuario = await buscarUsuario(usuario);

    // Si no existe el usuario
    if (!posibleUsuario) {
      return respuesta.sendStatus(403);
    }

    // Compara la contraseña introducida con la almacenada (encriptada)
    let coincide = await bcrypt.compare(password, posibleUsuario.password);

    // Si no coincide
    if (!coincide) {
      return respuesta.sendStatus(401);
    }

    // Genera el token con el id del usuario
    let token = jwt.sign({ id: posibleUsuario._id }, process.env.JWT_SECRET);

    // Devuelve el token al frontend
    respuesta.json({ token });
  } catch (e) {
    // Error general del servidor
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

// A partir de aquí todas las rutas están protegidas por el middleware
servidor.use(verificar);

// Obtener todas las recetas del usuario autenticado
servidor.get("/recetas", async (peticion, respuesta) => {
  try {
    // Lee las recetas asociadas al usuario
    let recetas = await leerRecetas(peticion.usuario);
    respuesta.json(recetas);
  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en la base de datos" });
  }
});

// Crear una nueva receta
servidor.post("/recetas", async (peticion, respuesta) => {
  try {
    let { titulo, descripcion, ingredientes, pasos } = peticion.body;

    // Validación de campos obligatorios
    if (
      !titulo || !titulo.trim() ||
      !ingredientes || !Array.isArray(ingredientes) || ingredientes.length === 0 ||
      !pasos || !Array.isArray(pasos) || pasos.length === 0
    ) {
      return respuesta.status(400).json({ error: "datos incompletos" });
    }

    // Crea la receta en la base de datos
    let id = await crearReceta({
      titulo,
      descripcion,
      ingredientes,
      pasos,
      usuario: peticion.usuario // se asocia al usuario autenticado
    });

    // Devuelve el id de la nueva receta
    respuesta.json({ id });

  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en la base de datos" });
  }
});

// Eliminar una receta
servidor.delete("/recetas/:id", async (peticion, respuesta, siguiente) => {
  try {
    // Intenta borrar la receta (solo si pertenece al usuario)
    let cantidad = await borrarReceta(
      peticion.params.id,
      peticion.usuario
    );

    // Si se eliminó correctamente
    if (cantidad) {
      return respuesta.sendStatus(204);
    }

    // Si no se encontró la receta, pasa al siguiente middleware (404)
    siguiente();
  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

// Actualizar una receta
servidor.patch("/recetas/:id", async (peticion, respuesta, siguiente) => {
  try {
    let { titulo, descripcion, ingredientes, pasos } = peticion.body;

    let cambios = {};

    // Solo añade al objeto cambios los campos que vienen en la petición
    // (permite actualizar parcialmente la receta)
    if (titulo !== undefined) cambios.titulo = titulo;
    if (descripcion !== undefined) cambios.descripcion = descripcion;
    if (ingredientes !== undefined) cambios.ingredientes = ingredientes;
    if (pasos !== undefined) cambios.pasos = pasos;

    // Ejecuta la actualización en la base de datos
    let { existe, cambio } = await actualizarReceta(
      peticion.params.id,
      cambios,
      peticion.usuario
    );

    // Si se actualizó correctamente
    if (cambio) {
      return respuesta.sendStatus(204);
    }

    // Si la receta existe pero no hubo cambios
    if (existe) {
      return respuesta.json({ info: "no se actualizó el recurso" });
    }

    // Si no existe, pasa al 404
    siguiente();

  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

// Middleware de errores de petición
servidor.use((error, peticion, respuesta, siguiente) => {
  respuesta.status(400);
  respuesta.json({ error: "error en la petición" });
});

// Middleware para rutas no encontradas (404)
servidor.use((peticion, respuesta) => {
  respuesta.status(404);
  respuesta.json({ error: "recurso no encontrado" });
});

// Inicializa el servidor en el puerto definido en .env
servidor.listen(process.env.PORT, () => {
  console.log("Servidor corriendo en puerto " + process.env.PORT);
});