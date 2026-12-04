
const SUPABASE_URL =
  "https://sjzwegwxkdovqzultkqc.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_3oBzIUiH6Qoa73vGDhZUBQ_53mEyibG";

const BUCKET_MOTOS = "motos-yamaha";

const cliente = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// 2. ELEMENTOS DEL HTML

const form = document.getElementById("formMoto");
const lista = document.getElementById("listaMotos");
const buscar = document.getElementById("buscador");
const mensaje = document.getElementById("mensaje");
const contador = document.getElementById("contador");
const sinResultados = document.getElementById("sinResultados");
const cancelarBtn = document.getElementById("cancelarBtn");
const guardarBtn = document.getElementById("guardarBtn");

let motos = [];

// 3. MOSTRAR MENSAJES

function avisar(texto) {
  mensaje.textContent = texto;
}

// 4. FORMATO DEL PRECIO

function formatoPrecio(precio) {
  return Number(precio).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN"
  });
}

// 5. MOSTRAR TEXTO DE FORMA SEGURA

function textoSeguro(elemento, texto) {
  elemento.textContent = String(texto ?? "");
}

// 6. OBTENER MOTOCICLETAS DE SUPABASE

async function obtenerMotos() {
  try {
    const { data, error } = await cliente
      .from("motos_yamaha")
      .select("*")
      .order("id", { ascending: false });

    if (error) throw error;

    motos = data || [];
    mostrarMotos();

  } catch (error) {
    avisar("Error al cargar motos: " + error.message);
  }
}

// 7. REINICIAR FORMULARIO

function reiniciarFormulario() {
  form.reset();

  document.getElementById("idMoto").value = "";

  guardarBtn.textContent = "▣ Guardar";

  cancelarBtn.classList.add("oculto");
}

// 8. MOSTRAR IMAGEN DE REEMPLAZO

function crearReemplazo() {
  const div = document.createElement("div");

  div.className = "sin-imagen";
  div.textContent = "🏍";

  div.setAttribute(
    "aria-label",
    "Motocicleta sin fotografía"
  );

  return div;
}

// 9. CREAR TARJETA DE CADA MOTO

function crearTarjeta(moto) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "moto";

  const url = String(moto.imagen || "").trim();

  let urlValida = false;

  try {
    const u = new URL(url);

    urlValida = ["https:", "http:"].includes(
      u.protocol
    );
  } catch {
    urlValida = false;
  }

  if (urlValida) {
    const img = document.createElement("img");

    img.src = url;
    img.alt = "Imagen de " + moto.nombre;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";

    img.onerror = () => {
      img.replaceWith(crearReemplazo());
    };

    tarjeta.append(img);

  } else {
    tarjeta.append(crearReemplazo());
  }

  const cuerpo = document.createElement("div");
  cuerpo.className = "moto-contenido";

  const titulo = document.createElement("h3");
  textoSeguro(titulo, moto.nombre);

  const descripcion = document.createElement("p");
  textoSeguro(
    descripcion,
    moto.descripcion || "Sin descripción."
  );

  const precio = document.createElement("div");
  precio.className = "precio";

  textoSeguro(precio, formatoPrecio(moto.costo));

  const acciones = document.createElement("div");
  acciones.className = "acciones-tarjeta";

  const editar = document.createElement("button");
  editar.className = "editar";
  editar.type = "button";
  editar.textContent = "Editar";

  editar.addEventListener("click", () => {
    editarMoto(moto.id);
  });

  const borrar = document.createElement("button");
  borrar.className = "borrar";
  borrar.type = "button";
  borrar.textContent = "Eliminar";

  borrar.addEventListener("click", () => {
    eliminarMoto(moto.id);
  });

  acciones.append(editar, borrar);

  cuerpo.append(
    titulo,
    descripcion,
    precio,
    acciones
  );

  tarjeta.append(cuerpo);

  return tarjeta;
}

// 10. MOSTRAR Y BUSCAR MOTOCICLETAS

function mostrarMotos() {
  const termino = buscar.value
    .trim()
    .toLocaleLowerCase("es");

  const filtradas = motos.filter(m =>
    String(m.nombre)
      .toLocaleLowerCase("es")
      .includes(termino)
  );

  lista.replaceChildren(
    ...filtradas.map(crearTarjeta)
  );

  contador.textContent =
    `${filtradas.length} ` +
    (filtradas.length === 1 ? "moto" : "motos");

  sinResultados.classList.toggle(
    "oculto",
    filtradas.length > 0
  );

  sinResultados.textContent =
    motos.length === 0
      ? "Todavía no hay motocicletas registradas."
      : "No hay motocicletas que coincidan con tu búsqueda.";
}

// 11. SUBIR IMAGEN A SUPABASE STORAGE

async function subirImagen(archivo) {
  const tiposPermitidos = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!tiposPermitidos.includes(archivo.type)) {
    throw new Error(
      "Solo se permiten imágenes JPG, PNG o WEBP."
    );
  }

  if (archivo.size > 5 * 1024 * 1024) {
    throw new Error(
      "La imagen no puede superar los 5 MB."
    );
  }

  const extensiones = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensiones[archivo.type];

  const nombreArchivo =
    crypto.randomUUID() + "." + extension;

  const { error } = await cliente.storage
    .from(BUCKET_MOTOS)
    .upload(nombreArchivo, archivo, {
      contentType: archivo.type,
      upsert: false
    });

  if (error) throw error;

  const { data } = cliente.storage
    .from(BUCKET_MOTOS)
    .getPublicUrl(nombreArchivo);

  return data.publicUrl;
}

// 12. EDITAR MOTOCICLETA

function editarMoto(id) {
  const moto = motos.find(
    m => Number(m.id) === Number(id)
  );

  if (!moto) return;

  document.getElementById("idMoto").value = moto.id;

  document.getElementById("nombre").value =
    moto.nombre;

  document.getElementById("descripcion").value =
    moto.descripcion || "";

  document.getElementById("costo").value =
    moto.costo;

  document.getElementById("imagen").value =
    moto.imagen || "";

  document.getElementById("archivoImagen").value = "";

  guardarBtn.textContent = "Guardar cambios";

  cancelarBtn.classList.remove("oculto");

  document.getElementById("nombre").focus();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// 13. ELIMINAR MOTOCICLETA DE SUPABASE

async function eliminarMoto(id) {
  const confirmar = confirm(
    "¿Deseas eliminar esta motocicleta del catálogo?"
  );

  if (!confirmar) return;

  try {
    const { data, error } = await cliente
      .from("motos_yamaha")
      .delete()
      .eq("id", Number(id))
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error(
        "No se eliminó el registro. Revisa los permisos."
      );
    }

    reiniciarFormulario();

    await obtenerMotos();

    avisar("Motocicleta eliminada correctamente.");

  } catch (error) {
    avisar("Error al eliminar: " + error.message);
  }
}

// 14. GUARDAR O ACTUALIZAR MOTOCICLETA

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!form.reportValidity()) return;

  const id = document.getElementById("idMoto").value;

  const nombre = document.getElementById("nombre")
    .value.trim();

  const descripcion = document.getElementById(
    "descripcion"
  ).value.trim();

  const costo = Number(
    document.getElementById("costo").value
  );

  let imagen = document.getElementById("imagen")
    .value.trim();

  const archivo = document.getElementById(
    "archivoImagen"
  ).files[0];

  if (
    !nombre ||
    !Number.isFinite(costo) ||
    costo < 0 ||
    costo > 99999999.99
  ) {
    avisar("Escribe un nombre y un precio válido.");
    return;
  }

  guardarBtn.disabled = true;
  guardarBtn.textContent = "Guardando...";

  try {
    // Si hay archivo, subirlo a Storage
    if (archivo) {
      avisar("Subiendo fotografía...");

      imagen = await subirImagen(archivo);
    }

    const moto = {
      nombre,
      descripcion,
      costo,
      imagen: imagen || null
    };

    let resultado;

    // Actualizar una motocicleta existente
    if (id) {
      resultado = await cliente
        .from("motos_yamaha")
        .update(moto)
        .eq("id", Number(id))
        .select("id");

    } else {
      // Registrar una motocicleta nueva
      resultado = await cliente
        .from("motos_yamaha")
        .insert([moto])
        .select("id");
    }

    if (resultado.error) {
      throw resultado.error;
    }

    if (!resultado.data?.length) {
      throw new Error(
        "No se guardó el registro. Revisa los permisos."
      );
    }

    reiniciarFormulario();

    await obtenerMotos();

    avisar(
      id
        ? "Cambios guardados correctamente."
        : "Motocicleta registrada correctamente."
    );

  } catch (error) {
    avisar("Error al guardar: " + error.message);

  } finally {
    guardarBtn.disabled = false;

    guardarBtn.textContent =
      document.getElementById("idMoto").value
        ? "Guardar cambios"
        : "▣ Guardar";
  }
});

// 15. BUSCADOR

buscar.addEventListener("input", mostrarMotos);

// 16. CANCELAR EDICIÓN

cancelarBtn.addEventListener("click", () => {
  reiniciarFormulario();
  avisar("Edición cancelada.");
});

// 17. CARGAR MOTOCICLETAS AL ABRIR LA PÁGINA

obtenerMotos();
