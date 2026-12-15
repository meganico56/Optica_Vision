// rutas-panel.js - Rutas del panel del cliente: perfil y estado de pedidos.
// Se conecta en index.js con UNA línea (antes de app.listen):
//     app.use("/api", require("./rutas-panel"));
//
// Por qué rutas nuevas y no las que ya existen:
// - GET /api/usuarios devuelve TODOS los usuarios (es del panel de administrador).
// - PUT /api/usuarios/:id deja cambiar el rol (id_rol), así que un cliente podría volverse administrador.
// Estas rutas solo leen y escriben los campos del perfil.

const express = require("express");
const db = require("./db");

const router = express.Router();

let migracionFotoPerfil;

async function migrarFotoPerfilAUsuario() {
  const [columnas] = await db.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'usuario'
       AND COLUMN_NAME = 'foto_perfil'`,
  );

  if (columnas.length === 0) {
    try {
      await db.query("ALTER TABLE usuario ADD COLUMN foto_perfil MEDIUMTEXT NULL");
    } catch (error) {
      if (error.code !== "ER_DUP_FIELDNAME") throw error;
    }
  }

  const [tablas] = await db.query(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'foto_perfil_usuario'`,
  );

  if (tablas.length > 0) {
    await db.query(
      `UPDATE usuario u
       JOIN foto_perfil_usuario f ON f.id_usuario = u.id_usuario
       SET u.foto_perfil = f.foto_perfil
       WHERE u.foto_perfil IS NULL`,
    );
  }
}

async function asegurarFotoPerfilEnUsuario() {
  if (!migracionFotoPerfil) {
    migracionFotoPerfil = migrarFotoPerfilAUsuario().catch((error) => {
      migracionFotoPerfil = null;
      throw error;
    });
  }

  await migracionFotoPerfil;
}

function idValido(valor) {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Perfil del cliente
router.get("/perfil/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: "Identificador de usuario no válido" });

  try {
    await asegurarFotoPerfilEnUsuario();
    const [filas] = await db.query({
      sql: `SELECT u.id_usuario, u.nombre, u.apellido, u.tipo_documento, u.num_documento, u.telefono,
                   u.correo, u.direccion, u.ciudad, u.fecha_nacimiento, u.foto_perfil
            FROM usuario u
            WHERE u.id_usuario = ?`,
      values: [id],
      dateStrings: true,
    });
    if (filas.length === 0) return res.status(404).json({ mensaje: "Usuario no encontrado" });
    res.json(filas[0]);
  } catch (error) {
    console.error("Error en GET /api/perfil/:id:", error);
    res.status(500).json({ mensaje: "Error al consultar el perfil" });
  }
});

// Guardar cambios del perfil; el número de documento y el rol no se pueden cambiar desde aquí.
router.put("/perfil/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: "Identificador de usuario no válido" });

  const { nombre, apellido, tipo_documento, telefono, correo, direccion, ciudad, fecha_nacimiento } = req.body;
  const tiposDocumento = ["C.C.", "T.I.", "R.C.", "C.E.", "PAS"];
  const patronNombre = /^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u;
  const patronCiudad = /^[\p{L}]+(?:[ .'\u2019-][\p{L}]+)*\.?$/u;
  const patronDireccion = /^[\p{L}\p{N}][\p{L}\p{N}\s.,#°ºª/-]*$/u;

  if ([nombre, apellido, telefono, correo].some((valor) => typeof valor !== "string" || !valor.trim())) {
    return res.status(400).json({ mensaje: "Nombre, apellido, teléfono y correo son obligatorios" });
  }
  const nombreLimpio = nombre.trim().replace(/\s+/g, " ");
  const apellidoLimpio = apellido.trim().replace(/\s+/g, " ");
  const telefonoLimpio = telefono.trim();
  const correoLimpio = correo.trim();
  const direccionLimpia = typeof direccion === "string" ? direccion.trim().replace(/\s+/g, " ") : "";
  const ciudadLimpia = typeof ciudad === "string" ? ciudad.trim().replace(/\s+/g, " ") : "";
  if (!patronNombre.test(nombreLimpio) || nombreLimpio.length > 100) {
    return res.status(400).json({ mensaje: "El nombre no es válido" });
  }
  if (!patronNombre.test(apellidoLimpio) || apellidoLimpio.length > 100) {
    return res.status(400).json({ mensaje: "El apellido no es válido" });
  }
  if (!/^[0-9]{7,15}$/.test(telefonoLimpio)) {
    return res.status(400).json({ mensaje: "El teléfono debe tener entre 7 y 15 dígitos" });
  }
  if (correoLimpio.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
    return res.status(400).json({ mensaje: "El correo electrónico no es válido" });
  }
  if (
    (direccion !== undefined && direccion !== null && typeof direccion !== "string") ||
    (direccionLimpia && (direccionLimpia.length < 5 || direccionLimpia.length > 150 || !patronDireccion.test(direccionLimpia)))
  ) {
    return res.status(400).json({ mensaje: "La dirección no es válida" });
  }
  if (
    (ciudad !== undefined && ciudad !== null && typeof ciudad !== "string") ||
    (ciudadLimpia && (ciudadLimpia.length < 2 || ciudadLimpia.length > 60 || !patronCiudad.test(ciudadLimpia)))
  ) {
    return res.status(400).json({ mensaje: "La ciudad no es válida" });
  }
  if (fecha_nacimiento !== undefined && fecha_nacimiento !== null && fecha_nacimiento !== "") {
    const partesFecha = typeof fecha_nacimiento === "string"
      ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha_nacimiento)
      : null;
    const fecha = partesFecha
      ? new Date(Date.UTC(
        Number(partesFecha[1]),
        Number(partesFecha[2]) - 1,
        Number(partesFecha[3]),
      ))
      : null;
    const fechaValida = fecha && fecha.toISOString().slice(0, 10) === fecha_nacimiento;
    const ahora = new Date();
    const anioLimite = ahora.getUTCFullYear() - 10;
    const mesLimite = ahora.getUTCMonth();
    const fechaLimite = new Date(Date.UTC(anioLimite, mesLimite, ahora.getUTCDate() - 1))
      .toISOString()
      .slice(0, 10);
    if (!fechaValida || fecha_nacimiento > fechaLimite) {
      return res.status(400).json({ mensaje: "La fecha de nacimiento no es válida; debes tener al menos 10 años" });
    }
  }
  if (tipo_documento !== undefined && !tiposDocumento.includes(tipo_documento)) {
    return res.status(400).json({ mensaje: "Tipo de documento no válido" });
  }

  try {
    const [usuarios] = await db.query(
      "SELECT id_usuario FROM usuario WHERE id_usuario = ?",
      [id],
    );
    if (usuarios.length === 0) return res.status(404).json({ mensaje: "Usuario no encontrado" });

    await db.query(
      `UPDATE usuario SET nombre = ?, apellido = ?, tipo_documento = COALESCE(?, tipo_documento), telefono = ?, correo = ?,
                          direccion = ?, ciudad = ?, fecha_nacimiento = ?
       WHERE id_usuario = ?`,
      [
        nombreLimpio,
        apellidoLimpio,
        tipo_documento || null,
        telefonoLimpio,
        correoLimpio,
        direccionLimpia || null,
        ciudadLimpia || null,
        fecha_nacimiento || null,
        id,
      ]
    );
    res.json({ mensaje: "Perfil actualizado correctamente" });
  } catch (error) {
    console.error("Error en PUT /api/perfil/:id:", error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo o documento" });
    }
    res.status(500).json({ mensaje: "Error al actualizar el perfil" });
  }
});

// Guardar la foto del perfil, optimizada por el cliente como JPEG base64.
router.put("/perfil/:id/foto", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: "Identificador de usuario no válido" });

  const foto = req.body && req.body.foto_perfil;
  const prefijo = "data:image/jpeg;base64,";
  const maxBytes = 1024 * 1024;
  if (typeof foto !== "string" || !foto.startsWith(prefijo)) {
    return res.status(400).json({ mensaje: "La foto debe ser una imagen JPEG válida" });
  }

  const base64 = foto.slice(prefijo.length);
  if (base64.length > Math.ceil(maxBytes / 3) * 4) {
    return res.status(400).json({ mensaje: "La imagen debe ser un JPEG de máximo 1 MB" });
  }
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) {
    return res.status(400).json({ mensaje: "Los datos de la imagen no son válidos" });
  }

  const imagen = Buffer.from(base64, "base64");
  if (
    imagen.length === 0 ||
    imagen.length > maxBytes ||
    imagen.toString("base64") !== base64 ||
    imagen[0] !== 0xff ||
    imagen[1] !== 0xd8 ||
    imagen[2] !== 0xff
  ) {
    return res.status(400).json({ mensaje: "La imagen debe ser un JPEG de máximo 1 MB" });
  }

  try {
    await asegurarFotoPerfilEnUsuario();
    const [usuarios] = await db.query(
      "SELECT id_usuario FROM usuario WHERE id_usuario = ?",
      [id],
    );
    if (usuarios.length === 0) return res.status(404).json({ mensaje: "Usuario no encontrado" });

    await db.query(
      "UPDATE usuario SET foto_perfil = ? WHERE id_usuario = ?",
      [foto, id],
    );
    res.json({ mensaje: "Imagen de perfil actualizada correctamente" });
  } catch (error) {
    console.error("Error en PUT /api/perfil/:id/foto:", error);
    res.status(500).json({ mensaje: "Error al guardar la imagen de perfil" });
  }
});

// Estado de los pedidos de lentes del cliente (tabla orden_trabajo)
router.get("/pedidos", async (req, res) => {
  const idCliente = idValido(req.query.id_cliente);
  if (!idCliente) return res.status(400).json({ mensaje: "Falta el id_cliente" });

  try {
    const [filas] = await db.query({
      sql: `SELECT id_orden, id_venta, tipo_lente, estado, fecha_promesa, fecha_entrega
            FROM orden_trabajo
            WHERE id_cliente = ?
            ORDER BY id_orden DESC`,
      values: [idCliente],
      dateStrings: true,
    });
    res.json(filas);
  } catch (error) {
    console.error("Error en GET /api/pedidos:", error);
    res.status(500).json({ mensaje: "Error al consultar los pedidos" });
  }
});

module.exports = router;