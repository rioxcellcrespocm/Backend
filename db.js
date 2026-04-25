import dotenv from "dotenv";
dotenv.config();

import { MongoClient, ObjectId } from "mongodb";

const urlMongo = process.env.MONGO_URL;

function conectar() {
  return MongoClient.connect(urlMongo);
}

//  USUARIOS 
export function buscarUsuario(nombreUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("usuarios");

        return coleccion.findOne({ usuario: nombreUsuario });
      })
      .then(usuario => {
        ok(usuario);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// LEER RECETAS
export function leerRecetas(idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        return coleccion.find({ usuario: idUsuario }).toArray();
      })
      .then(recetas => {
        ok(recetas);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// CREAR RECETA
export function crearReceta(objReceta) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        return coleccion.insertOne(objReceta);
      })
      .then(({ insertedId }) => {
        ok(insertedId);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// BORRAR RECETA
export function borrarReceta(idReceta, idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        return coleccion.deleteOne({
          _id: new ObjectId(idReceta),
          usuario: idUsuario
        });
      })
      .then(({ deletedCount }) => {
        ok(deletedCount);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// ACTUALIZAR RECETA
export function actualizarReceta(id, objCambios, idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        return coleccion.updateOne(
          { _id: new ObjectId(id), usuario: idUsuario },
          { $set: objCambios }
        );
      })
      .then(({ modifiedCount, matchedCount }) => {
        ok({
          existe: matchedCount,
          cambio: modifiedCount
        });
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}