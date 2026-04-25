import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { buscarUsuario, leerRecetas, crearReceta, borrarReceta, actualizarReceta } from "./db.js";

const servidor = express();

servidor.use(cors());
servidor.use(express.json());

async function verificar(peticion, respuesta, siguiente) {
  if (!peticion.headers.authorization) {
    return respuesta.sendStatus(403);
  }

  let [, token] = peticion.headers.authorization.split(" ");

  try {
    let datos = await jwt.verify(token, process.env.JWT_SECRET);

    peticion.usuario = datos.id;

    siguiente();
  } catch (e) {
    respuesta.sendStatus(403);
  }
}
servidor.post("/login", async (peticion, respuesta) => {
  let { usuario, password } = peticion.body;

  if (!usuario || !usuario.trim() || !password || !password.trim()) {
    return respuesta.sendStatus(403);
  }

  try {
    let posibleUsuario = await buscarUsuario(usuario);

    if (!posibleUsuario) {
      return respuesta.sendStatus(403);
    }

    let coincide = await bcrypt.compare(password, posibleUsuario.password);

    if (!coincide) {
      return respuesta.sendStatus(401);
    }

    let token = jwt.sign({ id: posibleUsuario._id }, process.env.JWT_SECRET);

    respuesta.json({ token });
  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

servidor.use(verificar);

servidor.get("/recetas", async (peticion, respuesta) => {
  try {
    let recetas = await leerRecetas(peticion.usuario);
    respuesta.json(recetas);
  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en la base de datos" });
  }
});

servidor.post("/recetas", async (peticion, respuesta) => {
  try {
    let { titulo, descripcion, ingredientes, pasos } = peticion.body;

    if (
      !titulo || !titulo.trim() ||
      !ingredientes || !Array.isArray(ingredientes) || ingredientes.length === 0 ||
      !pasos || !Array.isArray(pasos) || pasos.length === 0
    ) {
      return respuesta.status(400).json({ error: "datos incompletos" });
    }

    let id = await crearReceta({
      titulo,
      descripcion,
      ingredientes,
      pasos,
      usuario: peticion.usuario
    });

    respuesta.json({ id });

  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en la base de datos" });
  }
});

servidor.delete("/recetas/:id", async (peticion, respuesta, siguiente) => {
  try {
    let cantidad = await borrarReceta(
      peticion.params.id,
      peticion.usuario
    );

    if (cantidad) {
      return respuesta.sendStatus(204);
    }

    siguiente();
  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

servidor.patch("/recetas/:id", async (peticion, respuesta, siguiente) => {
  try {
    let { titulo, descripcion, ingredientes, pasos } = peticion.body;

    let cambios = {};

    // Solo actualiza si el campo viene (aunque esté vacío)
    if (titulo !== undefined) cambios.titulo = titulo;
    if (descripcion !== undefined) cambios.descripcion = descripcion;
    if (ingredientes !== undefined) cambios.ingredientes = ingredientes;
    if (pasos !== undefined) cambios.pasos = pasos;

    let { existe, cambio } = await actualizarReceta(
      peticion.params.id,
      cambios,
      peticion.usuario
    );

    if (cambio) {
      return respuesta.sendStatus(204);
    }

    if (existe) {
      return respuesta.json({ info: "no se actualizó el recurso" });
    }

    siguiente();

  } catch (e) {
    respuesta.status(500);
    respuesta.json({ error: "error en el servidor" });
  }
});

servidor.use((error, peticion, respuesta, siguiente) => {
  respuesta.status(400);
  respuesta.json({ error: "error en la petición" });
});

servidor.use((peticion, respuesta) => {
  respuesta.status(404);
  respuesta.json({ error: "recurso no encontrado" });
});

servidor.listen(process.env.PORT, () => {
  console.log("Servidor corriendo en puerto " + process.env.PORT);
});