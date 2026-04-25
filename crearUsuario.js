import { MongoClient } from "mongodb";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

const urlMongo = process.env.MONGO_URL;

function conectar() {
  return MongoClient.connect(urlMongo);
}

export function crearUsuario(objUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        let coleccion = conexion.db("recetas").collection("usuarios");

        return coleccion.insertOne(objUsuario);
      })
      .then(({ insertedId }) => {
        ok(insertedId);
      })
      .catch(error => {
        console.log("ERROR REAL:", error);
        ko({ error: "error en la base de datos" });
      })
      .finally(() => {
        if (conexion) conexion.close();
      });
  });
}


let usuarios = [
  { usuario: "profe", password: "1234" }
];


async function ejecutar() {
  for (let i = 0; i < usuarios.length; i++) {

    let { usuario, password } = usuarios[i];

    let salt = await bcrypt.genSalt(10);
    let hash = await bcrypt.hash(password, salt);

    let id = await crearUsuario({
      usuario,
      password: hash
    });

    console.log("Usuario creado con ID:", id);
  }
}


ejecutar();