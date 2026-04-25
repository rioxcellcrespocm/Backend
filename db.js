// Carga las variables de entorno (.env)
import dotenv from "dotenv";
dotenv.config();

// Importa el cliente de MongoDB y ObjectId para manejar IDs
import { MongoClient, ObjectId } from "mongodb";

// URL de conexión a la base de datos (definida en .env)
const urlMongo = process.env.MONGO_URL;

// Función para conectar a MongoDB
function conectar() {
  return MongoClient.connect(urlMongo);
}

// =======================
// USUARIOS
// =======================

// Busca un usuario por su nombre
export function buscarUsuario(nombreUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        // Accede a la colección "usuarios"
        let coleccion = conexion.db("recetas").collection("usuarios");

        // Busca un usuario por el campo "usuario"
        return coleccion.findOne({ usuario: nombreUsuario });
      })
      .then(usuario => {
        // Devuelve el usuario encontrado (o null si no existe)
        ok(usuario);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        // Cierra la conexión siempre
        if (conexion) conexion.close();
      });
  });
}

// =======================
// RECETAS
// =======================

// Obtiene todas las recetas de un usuario
export function leerRecetas(idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        // Accede a la colección "recetas"
        let coleccion = conexion.db("recetas").collection("recetas");

        // Busca todas las recetas del usuario
        return coleccion.find({ usuario: idUsuario }).toArray();
      })
      .then(recetas => {
        // Devuelve el listado de recetas
        ok(recetas);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// Crea una nueva receta
export function crearReceta(objReceta) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        // Inserta la receta en la base de datos
        return coleccion.insertOne(objReceta);
      })
      .then(({ insertedId }) => {
        // Devuelve el id de la receta creada
        ok(insertedId);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// Borra una receta (solo si pertenece al usuario)
export function borrarReceta(idReceta, idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        // Elimina la receta por id y usuario (seguridad)
        return coleccion.deleteOne({
          _id: new ObjectId(idReceta),
          usuario: idUsuario
        });
      })
      .then(({ deletedCount }) => {
        // Devuelve cuántos documentos se eliminaron (0 o 1)
        ok(deletedCount);
      })
      .catch(() => ko({ error: "error en bbdd" }))
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}

// Actualiza una receta (solo si pertenece al usuario)
export function actualizarReceta(id, objCambios, idUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("recetas");

        // Actualiza solo los campos enviados usando $set
        return coleccion.updateOne(
          { _id: new ObjectId(id), usuario: idUsuario },
          { $set: objCambios }
        );
      })
      .then(({ modifiedCount, matchedCount }) => {
        // matchedCount → si la receta existe
        // modifiedCount → si hubo cambios reales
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