/**
 * ============================================================
 * CINELOG — app.js
 * Catálogo personal de películas y series
 *
 * Estructura del archivo:
 *   1.  Constantes y referencias al DOM
 *   2.  Modelo de datos (objeto Pelicula)
 *   3.  CRUD con localStorage
 *   4.  Renderizado de la tabla (DOM dinámico)
 *   5.  Estadísticas del header
 *   6.  Validación del formulario
 *   7.  Manejadores de eventos del formulario
 *   8.  Filtros y búsqueda
 *   9.  Modal de confirmación
 *  10.  Sistema de notificaciones (Toast)
 *  11.  Exportar / Importar JSON
 *  12.  Inicialización
 * ============================================================
 */

'use strict'; // Activa el modo estricto de JavaScript para evitar errores silenciosos


/* ============================================================
   1. CONSTANTES Y REFERENCIAS AL DOM
   querySelector captura los elementos HTML una sola vez
   para no repetir la búsqueda en el DOM cada vez que los usamos
============================================================ */
const STORAGE_KEY = 'cinelog_catalogo'; // Clave usada en localStorage

// --- Formulario ---
const formulario        = document.getElementById('formulario');
const inputTitulo       = document.getElementById('inputTitulo');
const inputGenero       = document.getElementById('inputGenero');
const inputAnio         = document.getElementById('inputAnio');
const inputTipo         = document.getElementById('inputTipo');
const inputEstado       = document.getElementById('inputEstado');
const inputCalificacion = document.getElementById('inputCalificacion');
const inputNotas        = document.getElementById('inputNotas');
const btnGuardar        = document.getElementById('btnGuardar');
const btnCancelar       = document.getElementById('btnCancelar');
const formTituloTexto   = document.getElementById('formTituloTexto');

// --- Errores del formulario ---
const errorTitulo = document.getElementById('errorTitulo');
const errorGenero = document.getElementById('errorGenero');
const errorAnio   = document.getElementById('errorAnio');
const errorCalif  = document.getElementById('errorCalif');

// --- Catálogo ---
const cuerpoTabla   = document.getElementById('cuerpoTabla');
const estadoVacio   = document.getElementById('estadoVacio');
const catalogCount  = document.getElementById('catalogCount');

// --- Filtros ---
const inputBusqueda = document.getElementById('inputBusqueda');
const filtroGenero  = document.getElementById('filtroGenero');
const filtroEstado  = document.getElementById('filtroEstado');

// --- Estadísticas del header ---
const statTotal      = document.getElementById('totalPeliculas');
const statVistas     = document.getElementById('totalVistas');
const statPendientes = document.getElementById('totalPendientes');
const statPromedio   = document.getElementById('promedioCalif');

// --- Modal ---
const modalEliminar        = document.getElementById('modalEliminar');
const modalMensaje         = document.getElementById('modalMensaje');
const btnConfirmarEliminar = document.getElementById('btnConfirmarEliminar');
const btnCancelarEliminar  = document.getElementById('btnCancelarEliminar');

// --- Toast ---
const toastEl = document.getElementById('toast');

// --- Exportar / Importar ---
const btnExportar      = document.getElementById('btnExportar');
const btnImportar      = document.getElementById('btnImportar');
const inputArchivoJSON = document.getElementById('inputArchivoJSON');


/* ============================================================
   2. MODELO DE DATOS
   crearPelicula() es una función de fábrica: devuelve un
   objeto con estructura definida (el "molde" de cada entrada).
   Uso de objetos y arreglos: el catálogo es un arreglo de estos objetos.
============================================================ */

/**
 * Crea un nuevo objeto película con todos sus campos.
 * @param {Object} datos - Campos del formulario
 * @returns {Object} Objeto película listo para guardar
 */
function crearPelicula(datos) {
  return {
    id:            generarId(),          // Identificador único
    titulo:        datos.titulo.trim(),
    genero:        datos.genero,
    anio:          Number(datos.anio),
    tipo:          datos.tipo,
    estado:        datos.estado,
    calificacion:  datos.calificacion !== '' ? Number(datos.calificacion) : null,
    notas:         datos.notas.trim(),
    fechaAgregado: new Date().toLocaleDateString('es-PE') // Fecha local del usuario
  };
}

/**
 * Genera un ID único combinando timestamp y un número aleatorio.
 * No depende de internet ni de una base de datos.
 * @returns {string} ID único
 */
function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
}


/* ============================================================
   3. CRUD CON LOCALSTORAGE
   localStorage solo almacena texto, por eso usamos
   JSON.stringify() para convertir objetos → texto al guardar
   y JSON.parse() para convertir texto → objetos al leer.
============================================================ */

/**
 * Lee el catálogo completo desde localStorage.
 * Si no existe nada guardado, retorna un arreglo vacío.
 * @returns {Array} Arreglo de objetos película
 */
function leerCatalogo() {
  const json = localStorage.getItem(STORAGE_KEY); // Leer cadena de texto
  return json ? JSON.parse(json) : [];             // Convertir JSON → arreglo
}

/**
 * Guarda el arreglo completo del catálogo en localStorage.
 * @param {Array} catalogo - Arreglo de objetos película
 */
function guardarCatalogo(catalogo) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(catalogo)); // Convertir arreglo → JSON
}

/**
 * Agrega una nueva película al catálogo y lo persiste.
 * @param {Object} pelicula - Objeto creado con crearPelicula()
 */
function agregarPelicula(pelicula) {
  const catalogo = leerCatalogo();
  catalogo.push(pelicula);       // Agregar al final del arreglo
  guardarCatalogo(catalogo);
}

/**
 * Actualiza una película existente buscándola por ID.
 * @param {Object} peliculaActualizada - Objeto con el mismo id
 */
function actualizarPelicula(peliculaActualizada) {
  const catalogo = leerCatalogo();
  // map() recorre el arreglo; reemplaza el elemento cuyo id coincida
  const nuevo = catalogo.map(function(p) {
    return p.id === peliculaActualizada.id ? peliculaActualizada : p;
  });
  guardarCatalogo(nuevo);
}

/**
 * Elimina una película del catálogo usando su ID.
 * filter() devuelve un nuevo arreglo SIN el elemento eliminado.
 * @param {string} id - ID de la película a eliminar
 */
function eliminarPelicula(id) {
  const catalogo = leerCatalogo();
  const nuevo = catalogo.filter(function(p) { return p.id !== id; });
  guardarCatalogo(nuevo);
}


/* ============================================================
   4. RENDERIZADO DE LA TABLA (MANIPULACIÓN DEL DOM)
   renderCatalogo() es la función central que dibuja la tabla
   completa cada vez que los datos cambian.
   Crea elementos HTML dinámicamente con createElement() y
   los inserta en el DOM.
============================================================ */

/**
 * Renderiza la tabla del catálogo aplicando los filtros activos.
 * También actualiza el contador de resultados y el estado vacío.
 */
function renderCatalogo() {
  const catalogo = leerCatalogo();

  // Obtener valores actuales de los filtros
  const textoBusqueda = inputBusqueda.value.toLowerCase().trim();
  const generoFiltro  = filtroGenero.value;
  const estadoFiltro  = filtroEstado.value;

  // Filtrar el arreglo con filter() (función callback)
  const resultados = catalogo.filter(function(p) {
    const coincideTitulo = p.titulo.toLowerCase().includes(textoBusqueda);
    const coincideGenero = generoFiltro  === '' || p.genero === generoFiltro;
    const coincideEstado = estadoFiltro  === '' || p.estado === estadoFiltro;
    return coincideTitulo && coincideGenero && coincideEstado;
  });

  // Limpiar la tabla actual antes de redibujar
  cuerpoTabla.innerHTML = '';

  // Mostrar u ocultar el estado vacío
  if (resultados.length === 0) {
    estadoVacio.hidden = false;
  } else {
    estadoVacio.hidden = true;

    // Por cada película filtrada, crear una fila en la tabla
    resultados.forEach(function(pelicula) {
      const fila = crearFilaTabla(pelicula);
      cuerpoTabla.appendChild(fila); // Insertar fila en el DOM
    });
  }

  // Actualizar contador de resultados
  catalogCount.textContent =
    resultados.length === 1
      ? '1 título encontrado'
      : `${resultados.length} títulos encontrados`;

  // Actualizar estadísticas del header (con todos los datos, no solo los filtrados)
  actualizarEstadisticas(catalogo);
}

/**
 * Crea y retorna un elemento <tr> completo para una película.
 * Aquí se usan createElement(), textContent y appendChild.
 * También se aplican callbacks en los eventos de los botones.
 *
 * @param {Object} pelicula - Objeto película
 * @returns {HTMLTableRowElement} Fila lista para insertar en el DOM
 */
function crearFilaTabla(pelicula) {
  // Crear el elemento <tr>
  const tr = document.createElement('tr');
  tr.dataset.id = pelicula.id;     // Guardar el ID en el atributo data-id
  tr.classList.add('fila-nueva');  // Clase para la animación de entrada

  // --- Celda: Título ---
  const tdTitulo = document.createElement('td');
  tdTitulo.classList.add('col-titulo');
  tdTitulo.textContent = pelicula.titulo;

  // --- Celda: Tipo ---
  const tdTipo = document.createElement('td');
  tdTipo.textContent = pelicula.tipo;

  // --- Celda: Género ---
  const tdGenero = document.createElement('td');
  tdGenero.textContent = pelicula.genero;

  // --- Celda: Año ---
  const tdAnio = document.createElement('td');
  tdAnio.textContent = pelicula.anio;

  // --- Celda: Estado (Badge de color) ---
  const tdEstado = document.createElement('td');
  const badge = crearBadgeEstado(pelicula.estado); // Función auxiliar
  tdEstado.appendChild(badge);

  // --- Celda: Calificación ---
  const tdCalif = document.createElement('td');
  if (pelicula.calificacion !== null) {
    const span = document.createElement('span');
    span.classList.add('calificacion');
    span.textContent = `★ ${pelicula.calificacion}`;
    tdCalif.appendChild(span);
  } else {
    const span = document.createElement('span');
    span.classList.add('calificacion--vacia');
    span.textContent = '—';
    tdCalif.appendChild(span);
  }

  // --- Celda: Notas ---
  const tdNotas = document.createElement('td');
  tdNotas.classList.add('col-notas');
  tdNotas.textContent = pelicula.notas || '—';
  tdNotas.title = pelicula.notas || ''; // Tooltip con el texto completo

  // --- Celda: Acciones (Editar / Eliminar) ---
  const tdAcciones = document.createElement('td');
  const divAcciones = document.createElement('div');
  divAcciones.classList.add('acciones');

  // Botón Editar — usa un callback para llamar a editarPelicula()
  const btnEditar = document.createElement('button');
  btnEditar.classList.add('btn', 'btn--sm', 'btn--edit');
  btnEditar.textContent = '✏️ Editar';
  btnEditar.setAttribute('aria-label', `Editar ${pelicula.titulo}`);
  // CALLBACK: cuando el usuario hace clic, se ejecuta editarPelicula con el id
  btnEditar.addEventListener('click', function() {
    editarPelicula(pelicula.id);
  });

  // Botón Eliminar — usa un callback para abrir el modal
  const btnEliminar = document.createElement('button');
  btnEliminar.classList.add('btn', 'btn--sm', 'btn--delete');
  btnEliminar.textContent = '🗑️ Eliminar';
  btnEliminar.setAttribute('aria-label', `Eliminar ${pelicula.titulo}`);
  // CALLBACK: cuando el usuario hace clic, se muestra el modal de confirmación
  btnEliminar.addEventListener('click', function() {
    abrirModalEliminar(pelicula.id, pelicula.titulo);
  });

  divAcciones.appendChild(btnEditar);
  divAcciones.appendChild(btnEliminar);
  tdAcciones.appendChild(divAcciones);

  // Ensamblar la fila agregando todas las celdas
  tr.appendChild(tdTitulo);
  tr.appendChild(tdTipo);
  tr.appendChild(tdGenero);
  tr.appendChild(tdAnio);
  tr.appendChild(tdEstado);
  tr.appendChild(tdCalif);
  tr.appendChild(tdNotas);
  tr.appendChild(tdAcciones);

  return tr;
}

/**
 * Crea el badge (etiqueta de color) según el estado.
 * Función auxiliar que encapsula la lógica de creación del badge.
 * @param {string} estado - 'Vista', 'Pendiente' o 'En progreso'
 * @returns {HTMLSpanElement} Badge con la clase CSS correspondiente
 */
function crearBadgeEstado(estado) {
  const span = document.createElement('span');
  span.classList.add('badge');

  // Asignar clase según el estado usando un objeto como diccionario
  const clases = {
    'Vista':       'badge--vista',
    'Pendiente':   'badge--pendiente',
    'En progreso': 'badge--progreso'
  };

  const iconos = {
    'Vista':       '✅',
    'Pendiente':   '⏳',
    'En progreso': '▶️'
  };

  span.classList.add(clases[estado] || 'badge--pendiente');
  span.textContent = `${iconos[estado] || ''} ${estado}`;

  return span;
}


/* ============================================================
   5. ESTADÍSTICAS DEL HEADER
   actualizarEstadisticas() recorre el catálogo y calcula
   los valores que se muestran en tiempo real en el header.
============================================================ */

/**
 * Actualiza los contadores del encabezado.
 * Usa reduce() como función callback para calcular el promedio.
 * @param {Array} catalogo - Arreglo de objetos película
 */
function actualizarEstadisticas(catalogo) {
  const total      = catalogo.length;
  const vistas     = catalogo.filter(function(p) { return p.estado === 'Vista'; }).length;
  const pendientes = catalogo.filter(function(p) { return p.estado === 'Pendiente'; }).length;

  // Calcular promedio de calificaciones usando reduce() (callback)
  const conCalif = catalogo.filter(function(p) { return p.calificacion !== null; });
  let promedio = '—';
  if (conCalif.length > 0) {
    // reduce(): acumula la suma de todas las calificaciones
    const suma = conCalif.reduce(function(acumulador, p) {
      return acumulador + p.calificacion;
    }, 0); // 0 es el valor inicial del acumulador
    promedio = (suma / conCalif.length).toFixed(1);
  }

  // Actualizar el DOM y disparar la animación de "pop"
  actualizarStat(statTotal,      total);
  actualizarStat(statVistas,     vistas);
  actualizarStat(statPendientes, pendientes);
  actualizarStat(statPromedio,   promedio);
}

/**
 * Actualiza un elemento de estadística y dispara la animación.
 * Función auxiliar que separa responsabilidades.
 * @param {HTMLElement} elemento - El span de la estadística
 * @param {*} valor             - El nuevo valor a mostrar
 */
function actualizarStat(elemento, valor) {
  if (elemento.textContent !== String(valor)) {
    elemento.textContent = valor;
    // Remover y volver a agregar la clase para reiniciar la animación
    elemento.classList.remove('animating');
    void elemento.offsetWidth; // Truco para forzar el reflow del navegador
    elemento.classList.add('animating');
  }
}


/* ============================================================
   6. VALIDACIÓN DEL FORMULARIO
   Las funciones de validación son puras: reciben datos y
   retornan true/false. No tocan el DOM directamente.
============================================================ */

/**
 * Limpia todos los mensajes de error del formulario.
 */
function limpiarErrores() {
  [errorTitulo, errorGenero, errorAnio, errorCalif].forEach(function(el) {
    el.textContent = '';
  });
  [inputTitulo, inputGenero, inputAnio, inputCalificacion].forEach(function(el) {
    el.classList.remove('input-error');
  });
}

/**
 * Muestra un mensaje de error en un campo específico.
 * @param {HTMLElement} campo    - El input o select con error
 * @param {HTMLElement} errorEl  - El span donde se muestra el mensaje
 * @param {string}      mensaje  - El texto del error
 */
function mostrarError(campo, errorEl, mensaje) {
  campo.classList.add('input-error');
  errorEl.textContent = mensaje;
}

/**
 * Valida todos los campos del formulario.
 * Retorna true si todo está bien, false si hay errores.
 * Este patrón de validación es un callback de validación centralizado.
 * @returns {boolean}
 */
function validarFormulario() {
  limpiarErrores();
  let esValido = true;
  const anioActual = new Date().getFullYear();

  // Validar título
  if (inputTitulo.value.trim() === '') {
    mostrarError(inputTitulo, errorTitulo, 'El título es obligatorio.');
    esValido = false;
  }

  // Validar género
  if (inputGenero.value === '') {
    mostrarError(inputGenero, errorGenero, 'Selecciona un género.');
    esValido = false;
  }

  // Validar año
  const anio = Number(inputAnio.value);
  if (inputAnio.value === '' || isNaN(anio)) {
    mostrarError(inputAnio, errorAnio, 'Ingresa un año válido.');
    esValido = false;
  } else if (anio < 1888 || anio > anioActual + 5) {
    mostrarError(inputAnio, errorAnio, `El año debe estar entre 1888 y ${anioActual + 5}.`);
    esValido = false;
  }

  // Validar calificación (solo si se ingresó algo)
  if (inputCalificacion.value !== '') {
    const calif = Number(inputCalificacion.value);
    if (isNaN(calif) || calif < 1 || calif > 10) {
      mostrarError(inputCalificacion, errorCalif, 'La calificación debe ser entre 1 y 10.');
      esValido = false;
    }
  }

  return esValido;
}


/* ============================================================
   7. MANEJADORES DE EVENTOS DEL FORMULARIO
   idEnEdicion guarda el ID de la película que se está editando.
   Si es null, estamos en modo "agregar"; si tiene valor, en modo "editar".
============================================================ */

let idEnEdicion = null; // Variable de estado del formulario

/**
 * Maneja el envío del formulario (agregar o editar).
 * Se dispara con el evento 'submit'.
 * El parámetro 'evento' es el objeto Event inyectado por el navegador.
 */
formulario.addEventListener('submit', function(evento) {
  evento.preventDefault(); // Evita que la página se recargue

  // Si la validación falla, no continuar
  if (!validarFormulario()) return;

  // Construir el objeto con los datos del formulario
  const datos = {
    titulo:        inputTitulo.value,
    genero:        inputGenero.value,
    anio:          inputAnio.value,
    tipo:          inputTipo.value,
    estado:        inputEstado.value,
    calificacion:  inputCalificacion.value,
    notas:         inputNotas.value
  };

  if (idEnEdicion === null) {
    // MODO AGREGAR: crear objeto y guardarlo
    const nueva = crearPelicula(datos);
    agregarPelicula(nueva);
    mostrarToast('✅ Título agregado al catálogo.', 'success');
  } else {
    // MODO EDITAR: actualizar el objeto manteniendo el id y la fecha original
    const catalogo = leerCatalogo();
    const original = catalogo.find(function(p) { return p.id === idEnEdicion; });
    const actualizada = Object.assign({}, crearPelicula(datos), {
      id: idEnEdicion,
      fechaAgregado: original ? original.fechaAgregado : datos.fechaAgregado
    });
    actualizarPelicula(actualizada);
    mostrarToast('✏️ Título actualizado correctamente.', 'info');
    idEnEdicion = null;
  }

  resetFormulario();
  renderCatalogo();
});

/**
 * Carga los datos de una película en el formulario para editarla.
 * Cambia el título del formulario y activa el modo edición.
 * @param {string} id - ID de la película a editar
 */
function editarPelicula(id) {
  const catalogo = leerCatalogo();
  // find() busca el primer elemento que cumple la condición (callback)
  const pelicula = catalogo.find(function(p) { return p.id === id; });

  if (!pelicula) return;

  // Rellenar los campos del formulario con los datos existentes
  inputTitulo.value       = pelicula.titulo;
  inputGenero.value       = pelicula.genero;
  inputAnio.value         = pelicula.anio;
  inputTipo.value         = pelicula.tipo;
  inputEstado.value       = pelicula.estado;
  inputCalificacion.value = pelicula.calificacion !== null ? pelicula.calificacion : '';
  inputNotas.value        = pelicula.notas;

  // Activar modo edición
  idEnEdicion = id;
  formTituloTexto.textContent = '✏️ Editando título';

  // Hacer scroll suave hasta el formulario
  formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
  inputTitulo.focus();
}

/**
 * Cancela la edición y reinicia el formulario al estado inicial.
 */
btnCancelar.addEventListener('click', function() {
  resetFormulario();
  mostrarToast('Edición cancelada.', 'info');
});

/**
 * Resetea el formulario: limpia campos, errores y modo edición.
 */
function resetFormulario() {
  formulario.reset();           // Limpia todos los campos
  limpiarErrores();
  idEnEdicion = null;
  formTituloTexto.textContent = '➕ Agregar Título';
}


/* ============================================================
   8. FILTROS Y BÚSQUEDA
   Cada cambio en los filtros llama a renderCatalogo(),
   que aplica todos los filtros activos al mismo tiempo.
============================================================ */

// Búsqueda en tiempo real (callback del evento 'input')
inputBusqueda.addEventListener('input', function() {
  renderCatalogo();
});

// Filtro por género (callback del evento 'change')
filtroGenero.addEventListener('change', function() {
  renderCatalogo();
});

// Filtro por estado (callback del evento 'change')
filtroEstado.addEventListener('change', function() {
  renderCatalogo();
});


/* ============================================================
   9. MODAL DE CONFIRMACIÓN
   El modal es un patrón UX que evita eliminar por accidente.
   idParaEliminar guarda el ID mientras el usuario decide.
============================================================ */

let idParaEliminar = null; // ID temporal hasta confirmar la eliminación

/**
 * Abre el modal de confirmación y guarda el ID a eliminar.
 * @param {string} id     - ID de la película
 * @param {string} titulo - Título para mostrarlo en el mensaje
 */
function abrirModalEliminar(id, titulo) {
  idParaEliminar = id;
  modalMensaje.textContent = `¿Eliminar "${titulo}" del catálogo? Esta acción no se puede deshacer.`;
  modalEliminar.hidden = false;
  btnConfirmarEliminar.focus(); // Accesibilidad: enfocar el botón principal
}

/** Cierra el modal sin eliminar nada. */
function cerrarModal() {
  modalEliminar.hidden = true;
  idParaEliminar = null;
}

// Confirmar eliminación
btnConfirmarEliminar.addEventListener('click', function() {
  if (idParaEliminar === null) return;

  // Animar la fila antes de eliminarla
  const fila = cuerpoTabla.querySelector(`tr[data-id="${idParaEliminar}"]`);
  if (fila) {
    fila.classList.add('fila-saliendo');
    // CALLBACK diferido con setTimeout: espera la animación antes de eliminar del DOM
    setTimeout(function() {
      eliminarPelicula(idParaEliminar);
      renderCatalogo();
      mostrarToast('🗑️ Título eliminado del catálogo.', 'error');
    }, 300); // 300ms = duración de la animación rowOut en CSS
  } else {
    eliminarPelicula(idParaEliminar);
    renderCatalogo();
    mostrarToast('🗑️ Título eliminado.', 'error');
  }

  cerrarModal();
});

// Cancelar desde el botón
btnCancelarEliminar.addEventListener('click', cerrarModal);

// Cerrar modal haciendo clic fuera del cuadro (en el overlay)
modalEliminar.addEventListener('click', function(evento) {
  if (evento.target === modalEliminar) cerrarModal();
});

// Cerrar modal con la tecla Escape (accesibilidad)
document.addEventListener('keydown', function(evento) {
  if (evento.key === 'Escape' && !modalEliminar.hidden) {
    cerrarModal();
  }
});


/* ============================================================
  10. SISTEMA DE NOTIFICACIONES (TOAST)
   El toast aparece brevemente y desaparece solo.
   Usa setTimeout como función callback diferida.
============================================================ */

let timerToast = null; // Referencia al temporizador activo

/**
 * Muestra una notificación temporal en pantalla.
 * @param {string} mensaje - Texto a mostrar
 * @param {string} tipo    - 'success' | 'error' | 'info'
 */
function mostrarToast(mensaje, tipo) {
  // Cancelar cualquier toast anterior que aún esté visible
  if (timerToast) clearTimeout(timerToast);

  // Limpiar clases anteriores
  toastEl.className = 'toast';

  // Configurar el nuevo toast
  toastEl.textContent = mensaje;
  toastEl.classList.add(`toast--${tipo}`, 'visible');

  // CALLBACK: después de 3 segundos, ocultar el toast
  timerToast = setTimeout(function() {
    toastEl.classList.remove('visible');
  }, 3000);
}


/* ============================================================
  11. EXPORTAR / IMPORTAR JSON
   Permite al usuario descargar su catálogo como archivo .json
   y también importarlo desde un archivo guardado previamente.
   Demuestra la conversión entre objetos JavaScript y JSON.
============================================================ */

/**
 * Exporta el catálogo actual como un archivo .json descargable.
 * Proceso:
 *   1. Leer arreglo de localStorage
 *   2. Convertir a JSON (stringify)
 *   3. Crear un Blob (objeto binario de texto)
 *   4. Generar una URL temporal con URL.createObjectURL()
 *   5. Simular un clic en un enlace para iniciar la descarga
 */
btnExportar.addEventListener('click', function() {
  const catalogo = leerCatalogo();

  if (catalogo.length === 0) {
    mostrarToast('⚠️ El catálogo está vacío. No hay nada que exportar.', 'info');
    return;
  }

  // Convertir arreglo → JSON con formato legible (2 espacios de indentación)
  const json = JSON.stringify(catalogo, null, 2);

  // Crear un objeto binario de tipo texto
  const blob = new Blob([json], { type: 'application/json' });

  // Crear URL temporal para descargar el blob
  const url = URL.createObjectURL(blob);

  // Crear enlace invisible, hacer clic y limpiar
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `cinelog_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url); // Liberar la URL temporal de memoria

  mostrarToast(`📤 Exportados ${catalogo.length} títulos.`, 'success');
});

/**
 * Abre el selector de archivos cuando se hace clic en "Importar JSON".
 */
btnImportar.addEventListener('click', function() {
  inputArchivoJSON.value = ''; // Limpiar para permitir importar el mismo archivo dos veces
  inputArchivoJSON.click();    // Simular clic en el input oculto
});

/**
 * Procesa el archivo JSON seleccionado por el usuario.
 * FileReader es una API del navegador para leer archivos locales.
 * Usa una función callback que se ejecuta cuando la lectura termina.
 */
inputArchivoJSON.addEventListener('change', function() {
  const archivo = this.files[0];
  if (!archivo) return;

  const lector = new FileReader();

  // CALLBACK: se llama cuando FileReader termina de leer el archivo
  lector.onload = function(evento) {
    try {
      // Convertir el texto leído → arreglo de objetos (JSON.parse)
      const importado = JSON.parse(evento.target.result);

      // Validar que sea un arreglo
      if (!Array.isArray(importado)) {
        throw new Error('El archivo no contiene un arreglo válido.');
      }

      // Validar que cada elemento tenga los campos mínimos
      const validos = importado.filter(function(item) {
        return item.titulo && item.genero && item.anio && item.tipo;
      });

      if (validos.length === 0) {
        mostrarToast('⚠️ No se encontraron títulos válidos en el archivo.', 'error');
        return;
      }

      // Asegurar que cada objeto importado tenga ID (por compatibilidad)
      const preparados = validos.map(function(item) {
        return Object.assign({ id: generarId(), estado: 'Pendiente', calificacion: null, notas: '', fechaAgregado: '—' }, item);
      });

      // Combinar con el catálogo existente (sin duplicar por ID)
      const existente = leerCatalogo();
      const idsExistentes = existente.map(function(p) { return p.id; });
      const nuevos = preparados.filter(function(p) { return !idsExistentes.includes(p.id); });
      const combinado = existente.concat(nuevos);
      guardarCatalogo(combinado);
      renderCatalogo();

      mostrarToast(`📥 ${nuevos.length} título(s) importado(s) correctamente.`, 'success');
    } catch (error) {
      mostrarToast('❌ Error al leer el archivo. Asegúrate de que sea un JSON válido.', 'error');
      console.error('Error al importar JSON:', error);
    }
  };

  // Leer el archivo como texto (el callback onload se ejecutará al terminar)
  lector.readAsText(archivo);
});


/* ============================================================
  12. INICIALIZACIÓN
   Al cargar la página, renderCatalogo() dibuja la tabla
   con los datos que ya estén en localStorage.
   También se agregan datos de ejemplo si el catálogo está vacío.
============================================================ */

/**
 * Agrega películas de ejemplo si el catálogo está completamente vacío.
 * Esto ayuda al usuario a ver cómo funciona la app desde el primer momento.
 */
function cargarEjemplos() {
  const catalogo = leerCatalogo();
  if (catalogo.length > 0) return; // Ya hay datos, no insertar ejemplos

  const ejemplos = [
    { titulo: 'Interstellar',            genero: 'Ciencia Ficción', anio: 2014, tipo: 'Película',   estado: 'Vista',       calificacion: 10, notas: 'Obra maestra de Christopher Nolan.' },
    { titulo: 'Breaking Bad',            genero: 'Drama',           anio: 2008, tipo: 'Serie',      estado: 'Vista',       calificacion: 10, notas: 'La mejor serie de la historia.' },
    { titulo: 'Dune: Parte Dos',         genero: 'Ciencia Ficción', anio: 2024, tipo: 'Película',   estado: 'Vista',       calificacion: 9,  notas: 'Épica visual impresionante.' },
    { titulo: 'Oppenheimer',             genero: 'Drama',           anio: 2023, tipo: 'Película',   estado: 'Vista',       calificacion: 9,  notas: 'Impactante y densa, necesita re-verla.' },
    { titulo: 'Arcane',                  genero: 'Animación',       anio: 2021, tipo: 'Serie',      estado: 'Vista',       calificacion: 9,  notas: 'Animación increíble. Mejor serie animada.' },
    { titulo: 'The Bear',                genero: 'Drama',           anio: 2022, tipo: 'Serie',      estado: 'En progreso', calificacion: null, notas: 'Muy intensa y realista.' },
    { titulo: 'Alien: Romulus',          genero: 'Terror',          anio: 2024, tipo: 'Película',   estado: 'Pendiente',   calificacion: null, notas: 'En mi lista de Halloween.' },
    { titulo: 'Succession',              genero: 'Drama',           anio: 2018, tipo: 'Serie',      estado: 'Pendiente',   calificacion: null, notas: 'Me la recomendó un amigo.' }
  ];

  // Crear objetos película con ID únicos y guardar en localStorage
  const peliculas = ejemplos.map(function(datos) {
    return Object.assign(crearPelicula(datos), datos);
  });

  guardarCatalogo(peliculas);
}

/**
 * Punto de entrada de la aplicación.
 * Se ejecuta una sola vez al cargar la página.
 */
function inicializar() {
  cargarEjemplos();  // Insertar datos de ejemplo si está vacío
  renderCatalogo();  // Dibujar la tabla con los datos actuales
}

// Llamar a inicializar cuando el DOM esté completamente cargado.
// Como el script está al final del body, el DOM ya está listo,
// pero esta verificación hace el código más robusto.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', inicializar);
} else {
  inicializar();
}