document.addEventListener('DOMContentLoaded', () => {
    // Selectores de elementos
    const tipoPreguntaSelect = document.getElementById('tipo-pregunta');
    const btnIniciar = document.getElementById('btn-iniciar');
    const quizArea = document.getElementById('quiz-area');
    const preguntaTexto = document.getElementById('pregunta-texto');
    const instruccionesTexto = document.getElementById('instrucciones-texto');
    
    // Contenedores de tipos de pregunta
    const opcionesContainer = document.getElementById('opciones-container');
    const respuestaAbiertaContainer = document.getElementById('respuesta-abierta-container');
    const relacionarContainer = document.getElementById('relacionar-container');
    const completarContainer = document.getElementById('completar-container');
    const colAElement = document.getElementById('columna-a');
    const colBElement = document.getElementById('columna-b');

    // Botones y áreas de respuesta
    const btnMostrarRespuesta = document.getElementById('btn-mostrar-respuesta');
    const respuestaTexto = document.getElementById('respuesta-texto');
    const btnRevisarRelacion = document.getElementById('btn-revisar-relacion');
    const btnRevisarCompletar = document.getElementById('btn-revisar-completar');
    const feedback = document.getElementById('feedback');
    const btnSiguiente = document.getElementById('btn-siguiente');

    // Almacenes de preguntas
    let preguntasOpcionMultiple = [];
    let preguntasAbiertas = [];
    let preguntasRelacionar = [];
    let preguntasCompletar = [];

    let preguntasActuales = [];
    let indicePreguntaActual = 0;
    let tipoActual = '';

    // Variables para Drag & Drop
    let draggedItem = null;
    let originalParent = null;
    let relacionarListenersRegistrados = false;

    // --- Event Listeners ---
    btnIniciar.addEventListener('click', cargarPreguntas);
    btnSiguiente.addEventListener('click', mostrarSiguientePregunta);
    
    btnMostrarRespuesta.addEventListener('click', () => {
        respuestaTexto.classList.remove('hidden');
        btnSiguiente.classList.remove('hidden');
        btnMostrarRespuesta.classList.add('hidden');
    });

    btnRevisarRelacion.addEventListener('click', revisarRespuestasRelacion);
    btnRevisarCompletar.addEventListener('click', revisarRespuestasCompletar);

    // --- Carga de Preguntas ---
    async function fetchPreguntas(url) {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Error HTTP: ${res.status} al cargar ${url}`);
        return await res.json();
    }

    async function cargarPreguntas() {
        tipoActual = tipoPreguntaSelect.value;
        btnIniciar.disabled = true;
        btnIniciar.textContent = 'Cargando...';

        try {
            // Carga selectiva de archivos JSON
            if (tipoActual === 'opcion_multiple' && preguntasOpcionMultiple.length === 0) {
                preguntasOpcionMultiple = await fetchPreguntas('preguntas_opcion_multiple.json');
            } else if (tipoActual === 'abiertas' && preguntasAbiertas.length === 0) {
                preguntasAbiertas = await fetchPreguntas('preguntas_abiertas.json');
            } else if (tipoActual === 'relacionar' && preguntasRelacionar.length === 0) {
                preguntasRelacionar = await fetchPreguntas('preguntas_relacionar.json');
            } else if (tipoActual === 'completar' && preguntasCompletar.length === 0) {
                preguntasCompletar = await fetchPreguntas('preguntas_completar.json');
            }

            // Asigna el banco de preguntas actual
            switch (tipoActual) {
                case 'opcion_multiple': preguntasActuales = [...preguntasOpcionMultiple]; break;
                case 'abiertas': preguntasActuales = [...preguntasAbiertas]; break;
                case 'relacionar': preguntasActuales = [...preguntasRelacionar]; break;
                case 'completar': preguntasActuales = [...preguntasCompletar]; break;
            }

            preguntasActuales.sort(() => Math.random() - 0.5); // Barajar
            indicePreguntaActual = 0;
            quizArea.classList.remove('hidden');
            mostrarPregunta();
            
        } catch (error) {
            console.error('Error al cargar las preguntas:', error);
            alert(`No se pudieron cargar las preguntas: ${error.message}. Asegúrate de que los archivos .json estén en la misma carpeta.`);
        } finally {
            btnIniciar.disabled = false;
            btnIniciar.textContent = 'Cargar Preguntas';
        }
    }

    // --- Lógica Principal de Quiz ---
    function mostrarPregunta() {
        limpiarEstadoGeneral();
        
        if (indicePreguntaActual >= preguntasActuales.length) {
            preguntaTexto.textContent = '¡Has completado todas las preguntas de este tipo!';
            instruccionesTexto.textContent = '';
            return;
        }

        const pregunta = preguntasActuales[indicePreguntaActual];
        preguntaTexto.textContent = pregunta.pregunta;
        instruccionesTexto.textContent = pregunta.instrucciones || '';

        switch (tipoActual) {
            case 'opcion_multiple':
                prepararOpcionMultiple(pregunta);
                break;
            case 'abiertas':
                prepararAbiertas(pregunta);
                break;
            case 'relacionar':
                prepararRelacionar(pregunta);
                break;
            case 'completar':
                prepararCompletar(pregunta);
                break;
        }
    }

    function limpiarEstadoGeneral() {
        // Ocultar todos los contenedores
        [opcionesContainer, respuestaAbiertaContainer, relacionarContainer, completarContainer].forEach(c => c.classList.add('hidden'));
        
        // Limpiar contenido
        opcionesContainer.innerHTML = '';
        relacionarContainer.querySelector('#columna-a').innerHTML = '';
        relacionarContainer.querySelector('#columna-b').innerHTML = '';
        completarContainer.querySelector('#banco-respuestas').innerHTML = '';
        completarContainer.querySelector('#frases-completar').innerHTML = '';

        // Resetear feedback y botones
        feedback.textContent = '';
        feedback.classList.add('hidden');
        feedback.classList.remove('correct', 'incorrect');
        btnSiguiente.classList.add('hidden');
        respuestaTexto.classList.add('hidden');
        btnMostrarRespuesta.classList.remove('hidden');
        btnRevisarRelacion.classList.remove('hidden');
        btnRevisarCompletar.classList.remove('hidden');
    }

    function mostrarSiguientePregunta() {
        indicePreguntaActual++;
        mostrarPregunta();
    }

    // --- Lógica Específica: Opción Múltiple ---
    function prepararOpcionMultiple(pregunta) {
        opcionesContainer.classList.remove('hidden');
        const opcionesBarajadas = [...pregunta.opciones].sort(() => Math.random() - 0.5);

        opcionesBarajadas.forEach(opcion => {
            const botonOpcion = document.createElement('button');
            botonOpcion.textContent = opcion.texto;
            botonOpcion.classList.add('opcion');
            botonOpcion.dataset.esCorrecta = opcion.esCorrecta;
            botonOpcion.addEventListener('click', () => seleccionarRespuestaOM(botonOpcion));
            opcionesContainer.appendChild(botonOpcion);
        });
    }

    function seleccionarRespuestaOM(botonSeleccionado) {
        const esCorrecta = botonSeleccionado.dataset.esCorrecta === 'true';

        Array.from(opcionesContainer.children).forEach(boton => {
            boton.disabled = true;
            if (boton.dataset.esCorrecta === 'true') {
                boton.classList.add('correct');
            }
        });

        feedback.classList.remove('hidden');
        if (esCorrecta) {
            feedback.textContent = '¡Correcto!';
            feedback.classList.add('correct');
        } else {
            botonSeleccionado.classList.add('incorrect');
            feedback.textContent = 'Incorrecto.';
            feedback.classList.add('incorrect');
        }
        btnSiguiente.classList.remove('hidden');
    }

    // --- Lógica Específica: Abiertas ---
    function prepararAbiertas(pregunta) {
        respuestaAbiertaContainer.classList.remove('hidden');
        respuestaTexto.textContent = pregunta.respuesta;
    }

    // --- Lógica Específica: Relacionar Columnas (Drag & Drop) ---
    function prepararRelacionar(pregunta) {
        relacionarContainer.classList.remove('hidden');
        if (!relacionarListenersRegistrados) {
            colAElement.addEventListener('dragover', dragOver);
            colAElement.addEventListener('drop', drop);
            colAElement.addEventListener('dragleave', dragLeave);
            relacionarListenersRegistrados = true;
        }

        // Barajar conceptos y definiciones de forma independiente
        const conceptosBarajados = [...pregunta.conceptos].sort(() => Math.random() - 0.5);
        const definicionesBarajadas = [...pregunta.definiciones].sort(() => Math.random() - 0.5);

        conceptosBarajados.forEach(concepto => {
            const item = document.createElement('div');
            item.classList.add('columna-item');
            item.textContent = concepto.texto;
            item.dataset.id = concepto.id; // ID de la respuesta correcta
            item.draggable = true;
            item.addEventListener('dragstart', dragStart);
            item.addEventListener('dragover', dragOver);
            item.addEventListener('drop', drop);
            item.addEventListener('dragleave', dragLeave);
            item.addEventListener('dragend', dragEnd);
            colAElement.appendChild(item);
        });

        definicionesBarajadas.forEach(def => {
            const item = document.createElement('div');
            item.classList.add('columna-item');
            item.textContent = def.texto;
            item.dataset.id = def.id; // ID que debe coincidir
            item.addEventListener('dragover', dragOver);
            item.addEventListener('drop', drop);
            item.addEventListener('dragleave', dragLeave);
            colBElement.appendChild(item);
        });
    }

    function revisarRespuestasRelacion() {
        const colA = document.getElementById('columna-a');
        const colB = document.getElementById('columna-b');
        let correctas = 0;

        // Compara el ID del concepto (colA) con el ID de la definición (colB)
        // Asumiendo que se han movido los elementos de A a B
        // Simplificación: Revisamos A vs B en el orden actual
        
        const conceptos = Array.from(colA.children);
        const definiciones = Array.from(colB.children);

        if (conceptos.length !== definiciones.length) {
            console.error("Las columnas no tienen el mismo número de elementos.");
            return;
        }

        for (let i = 0; i < conceptos.length; i++) {
            const concepto = conceptos[i];
            const definicion = definiciones[i];
            
            // Revisa si el id del concepto (data-id) coincide con el id de la definición (data-id)
            if (concepto.dataset.id === definicion.dataset.id) {
                concepto.classList.add('correct');
                definicion.classList.add('correct');
                correctas++;
            } else {
                concepto.classList.add('incorrect');
                definicion.classList.add('incorrect');
            }
        }

        feedback.classList.remove('hidden');
        feedback.textContent = `Obtuviste ${correctas} de ${conceptos.length} correctas.`;
        feedback.classList.add(correctas === conceptos.length ? 'correct' : 'incorrect');

        btnRevisarRelacion.classList.add('hidden');
        btnSiguiente.classList.remove('hidden');
    }

    // --- Lógica Específica: Completar Frase (Drag & Drop) ---
    function prepararCompletar(pregunta) {
        completarContainer.classList.remove('hidden');
        const banco = document.getElementById('banco-respuestas');
        const frasesContainer = document.getElementById('frases-completar');

        // Llenar banco
        const palabrasBarajadas = [...pregunta.banco].sort(() => Math.random() - 0.5);
        palabrasBarajadas.forEach((palabra, index) => {
            const item = document.createElement('div');
            item.classList.add('palabra-banco');
            item.textContent = palabra;
            item.dataset.texto = palabra; // Usamos el texto como ID
            item.id = `palabra-${index}`;
            item.draggable = true;
            item.addEventListener('dragstart', dragStart);
            item.addEventListener('dragend', dragEnd);
            banco.appendChild(item);
        });

        // Event listener para el banco (para devolver palabras)
        banco.addEventListener('dragover', dragOver);
        banco.addEventListener('drop', drop);
        banco.addEventListener('dragleave', dragLeave);

        // Crear frases
        pregunta.frases.forEach((frase, index) => {
            const fraseDiv = document.createElement('div');
            fraseDiv.classList.add('frase-container');
            
            // Dividir la frase por el placeholder "[...]"
            const partes = frase.texto.split('[...]');
            
            fraseDiv.appendChild(document.createTextNode(partes[0])); // Texto antes
            
            const dropZone = document.createElement('div');
            dropZone.classList.add('drop-zone');
            dropZone.dataset.respuesta = frase.respuesta; // Respuesta correcta
            dropZone.id = `dropzone-${index}`;
            dropZone.addEventListener('dragover', dragOver);
            dropZone.addEventListener('drop', drop);
            dropZone.addEventListener('dragleave', dragLeave);
            
            fraseDiv.appendChild(dropZone);
            fraseDiv.appendChild(document.createTextNode(partes[1])); // Texto después
            
            frasesContainer.appendChild(fraseDiv);
        });
    }

    function revisarRespuestasCompletar() {
        const dropZones = document.querySelectorAll('.drop-zone');
        let correctas = 0;

        dropZones.forEach(zone => {
            const palabra = zone.querySelector('.palabra-banco');
            if (palabra) {
                if (palabra.dataset.texto === zone.dataset.respuesta) {
                    zone.classList.add('correct');
                    correctas++;
                } else {
                    zone.classList.add('incorrect');
                }
            } else {
                zone.classList.add('incorrect'); // Vacío
            }
        });

        feedback.classList.remove('hidden');
        feedback.textContent = `Obtuviste ${correctas} de ${dropZones.length} correctas.`;
        feedback.classList.add(correctas === dropZones.length ? 'correct' : 'incorrect');

        // Deshabilitar drag & drop
        document.querySelectorAll('.palabra-banco').forEach(p => p.draggable = false);
        document.querySelectorAll('.drop-zone').forEach(z => {
            z.removeEventListener('dragover', dragOver);
            z.removeEventListener('drop', drop);
        });

        btnRevisarCompletar.classList.add('hidden');
        btnSiguiente.classList.remove('hidden');
    }

    // --- Funciones de Drag & Drop (Comunes para Relacionar y Completar) ---

    function dragStart(e) {
        draggedItem = e.target;
        originalParent = e.target.parentElement;
        setTimeout(() => e.target.classList.add('hidden'), 0); // Oculta el original
    }

    function dragEnd(e) {
        e.target.classList.remove('hidden');
        document.querySelectorAll('.hover-relacionar').forEach(el => el.classList.remove('hover-relacionar'));
        draggedItem = null;
        originalParent = null;
    }

    function dragOver(e) {
        e.preventDefault();
        const rawTarget = e.target;
        const target = rawTarget && rawTarget.nodeType === Node.TEXT_NODE ? rawTarget.parentElement : rawTarget;
        if (!target) return;

        // Lógica para 'Completar' (drop-zone o banco)
        if (target.classList.contains('drop-zone') && !target.hasChildNodes()) {
            target.classList.add('hover');
        } else if (target.id === 'banco-respuestas') {
            target.classList.add('hover');
        }

        // Lógica para 'Relacionar' (columna A)
        if (target.classList.contains('columna-item') && target.parentElement && target.parentElement.id === 'columna-a') {
            target.classList.add('hover-relacionar');
        } else if (target.id === 'columna-a') {
            target.classList.add('hover-relacionar');
        }
    }
    
    function dragLeave(e) {
        const rawTarget = e.target;
        const target = rawTarget && rawTarget.nodeType === Node.TEXT_NODE ? rawTarget.parentElement : rawTarget;
        if (!target) return;

        if (target.classList.contains('drop-zone') || target.id === 'banco-respuestas') {
            target.classList.remove('hover');
        }

        if (target.classList.contains('columna-item') && target.parentElement && target.parentElement.id === 'columna-a') {
            target.classList.remove('hover-relacionar');
        } else if (target.id === 'columna-a') {
            target.classList.remove('hover-relacionar');
        }
    }

    function drop(e) {
        e.preventDefault();
        const rawTarget = e.target;
        const target = rawTarget && rawTarget.nodeType === Node.TEXT_NODE ? rawTarget.parentElement : rawTarget;
        if (!draggedItem || !target) return;
        draggedItem.classList.remove('hidden'); // Vuelve a mostrar el item
        let handled = false;

        // --- Lógica para 'Completar' ---
        if (target.classList.contains('drop-zone')) {
            target.classList.remove('hover');
            
            // Si el drop-zone ya tiene un item, devolverlo al banco
            if (target.hasChildNodes()) {
                const itemExistente = target.firstElementChild;
                document.getElementById('banco-respuestas').appendChild(itemExistente);
                itemExistente.classList.remove('usada');
            }

            // Mover el item arrastrado al drop-zone
            target.appendChild(draggedItem);
            draggedItem.classList.add('usada'); // Marca como usada
            target.classList.add('filled');
            handled = true;
        } else if (target.id === 'banco-respuestas') {
            // Devolver al banco
            target.classList.remove('hover');
            target.appendChild(draggedItem);
            draggedItem.classList.remove('usada');
            if (originalParent.classList.contains('drop-zone')) {
                originalParent.classList.remove('filled');
            }
            handled = true;
        }

        // --- Lógica para 'Relacionar': reordenar elementos en Columna A ---
        if (!handled && target.classList.contains('columna-item') && target.parentElement && target.parentElement.id === 'columna-a') {
            target.classList.remove('hover-relacionar');
            if (draggedItem !== target) {
                const parent = target.parentElement;
                const rect = target.getBoundingClientRect();
                const isAfter = e.clientY > rect.top + rect.height / 2;
                const referenceNode = isAfter ? target.nextElementSibling : target;
                parent.insertBefore(draggedItem, referenceNode);
            }
            handled = true;
        } else if (!handled && target.id === 'columna-a') {
            target.classList.remove('hover-relacionar');
            target.appendChild(draggedItem);
            handled = true;
        }

        // --- Lógica para 'Relacionar' ---
        // Permite reordenar los conceptos en la Columna A para que coincidan por índice con las definiciones de la Columna B.

        // Si el drop fue en un lugar no válido (fuera de un drop-zone o el banco)
        // y el item venía de un drop-zone...
        if (!handled && draggedItem && originalParent && originalParent.classList.contains('drop-zone')) {
            // Devolver al banco si se suelta en cualquier otro lado
             document.getElementById('banco-respuestas').appendChild(draggedItem);
             draggedItem.classList.remove('usada');
             originalParent.classList.remove('filled');
             handled = true;
        }
        
        // Resetear
        draggedItem = null;
        originalParent = null;
    }

});
