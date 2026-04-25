// Importa el cliente de MongoDB para conectarse a la base de datos
import { MongoClient } from "mongodb";

// Librería para encriptar contraseñas
import bcrypt from "bcrypt";

// Permite usar variables de entorno (.env)
import dotenv from "dotenv";

dotenv.config();

// URL de conexión a MongoDB
const urlMongo = process.env.MONGO_URL;

// Función para establecer conexión con la base de datos
function conectar() {
  return MongoClient.connect(urlMongo);
}

// Función que inserta un usuario en la base de datos
export function crearUsuario(objUsuario) {
  return new Promise((ok, ko) => {
    let conexion = null;

    conectar()
      .then(objConexion => {
        conexion = objConexion;

        // Accede a la colección "usuarios"
        let coleccion = conexion.db("recetas").collection("usuarios");

        // Inserta el usuario en la base de datos
        return coleccion.insertOne(objUsuario);
      })
      .then(({ insertedId }) => {
        // Devuelve el id del usuario creado
        ok(insertedId);
      })
      .catch(error => {
        // Muestra el error real en consola (útil para depuración)
        console.log("ERROR REAL:", error);
        ko({ error: "error en la base de datos" });
      })
      .finally(() => {
        // Cierra la conexión siempre
        if (conexion) conexion.close();
      });
  });
}


// Lista de usuarios a crear (en este caso el profesor)
let usuarios = [
  { usuario: "profe", password: "1234" }
];


// Función principal que recorre los usuarios y los guarda en la base de datos
async function ejecutar() {
  for (let i = 0; i < usuarios.length; i++) {

    let { usuario, password } = usuarios[i];

    // Genera un "salt" para hacer la encriptación más segura
    let salt = await bcrypt.genSalt(10);

    // Encripta la contraseña antes de guardarla
    let hash = await bcrypt.hash(password, salt);

    // Crea el usuario en la base de datos con la contraseña encriptada
    let id = await crearUsuario({
      usuario,
      password: hash
    });

    // Muestra el id del usuario creado
    console.log("Usuario creado con ID:", id);
  }
}


// Ejecuta la función automáticamente al correr el archivo
ejecutar();