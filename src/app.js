const app = document.getElementById('app');

let estado = {
    pantalla: 'inscripcion',
    jugadorAbierto: null,
    setTerminado: false,
    config: { setsTotales: 3, puntosSet: 20, puntosDesempate: 15 },
    partido: { setActual: 1, setsGanados: { A: 0, B: 0 }, terminado: false },
    equipos: {
        A: { nombre: 'Equipo 1', jugadores: [] },
        B: { nombre: 'Equipo 2', jugadores: [] }
    }
};

const calcularScore = (id) => {
    const rivalId = id === 'A' ? 'B' : 'A';
    const puntosPropios = estado.equipos[id].jugadores.reduce((sum, j) => sum + j.puntos, 0);
    const fallasRival = estado.equipos[rivalId].jugadores.reduce((sum, j) => sum + j.fallas, 0);
    return puntosPropios + fallasRival;
};

function verificarFinDeSet() {
    if (estado.partido.terminado || estado.setTerminado) return;

    const scoreA = calcularScore('A');
    const scoreB = calcularScore('B');
    const meta = (estado.partido.setActual === estado.config.setsTotales) ? estado.config.puntosDesempate : estado.config.puntosSet;

    // Regla: Ganar por al menos 2 puntos de diferencia (Win by 2)
    const hayGanadorSet = (scoreA >= meta || scoreB >= meta) && Math.abs(scoreA - scoreB) >= 2;

    if (hayGanadorSet) {
        if(scoreA > scoreB) estado.partido.setsGanados.A++;
        else estado.partido.setsGanados.B++;
        estado.setTerminado = true;
    }
}

window.siguienteSet = () => {
    const setsNecesarios = Math.ceil(estado.config.setsTotales / 2);
    if (estado.partido.setsGanados.A >= setsNecesarios || estado.partido.setsGanados.B >= setsNecesarios) {
        estado.partido.terminado = true;
    } else {
        estado.partido.setActual++;
        estado.setTerminado = false;
        ['A', 'B'].forEach(id => estado.equipos[id].jugadores.forEach(j => { j.puntos = 0; j.fallas = 0; }));
    }
    render();
};

function render() {
    app.innerHTML = `
        <div class="max-w-6xl mx-auto p-6 bg-gray-50 min-h-screen">
            <div class="bg-teal-900 text-white p-6 rounded-xl shadow-lg mb-8">
                <div class="flex justify-between items-center mb-4">
                    <div class="text-center"><p class="text-xs opacity-70">Equipo 1</p><p class="text-4xl font-bold">${calcularScore('A')}</p></div>
                    <div class="text-center">
                        <p class="text-xs opacity-70">${estado.partido.terminado ? 'PARTIDO FINALIZADO' : 'Set ' + estado.partido.setActual}</p>
                        <p class="text-xl font-bold">${estado.partido.setsGanados.A} - ${estado.partido.setsGanados.B}</p>
                    </div>
                    <div class="text-center"><p class="text-xs opacity-70">Equipo 2</p><p class="text-4xl font-bold">${calcularScore('B')}</p></div>
                </div>
            </div>
            
            ${estado.setTerminado && !estado.partido.terminado ? `
                <div class="bg-yellow-100 border-l-4 border-yellow-500 p-6 mb-8 text-center shadow-lg">
                    <h2 class="text-2xl font-bold text-yellow-800">¡Set terminado!</h2>
                    <button onclick="siguienteSet()" class="mt-4 bg-yellow-600 text-white px-8 py-3 rounded-lg font-bold">Pasar al siguiente set</button>
                </div>
            ` : ''}

            <div class="flex gap-4 mb-8">
                <button onclick="cambiarPantalla('inscripcion')" class="px-6 py-2 rounded-lg font-bold ${estado.pantalla === 'inscripcion' ? 'bg-teal-700 text-white' : 'bg-white border'}">1. Inscripción</button>
                <button onclick="cambiarPantalla('partido')" class="px-6 py-2 rounded-lg font-bold ${estado.pantalla === 'partido' ? 'bg-teal-700 text-white' : 'bg-white border'}">2. Panel Partido</button>
            </div>
            ${estado.pantalla === 'inscripcion' ? renderInscripcion() : renderPartido()}
        </div>
    `;
}

function renderInscripcion() {
    return `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="bg-white p-6 rounded-xl shadow-sm border">
                <h2 class="text-xl font-bold mb-4">Configurar Reglas</h2>
                <input type="number" id="sets" value="${estado.config.setsTotales}" class="w-full border p-2 mb-2" placeholder="Sets">
                <input type="number" id="pts" value="${estado.config.puntosSet}" class="w-full border p-2 mb-2" placeholder="Pts/Set">
                <input type="number" id="tie" value="${estado.config.puntosDesempate}" class="w-full border p-2 mb-4" placeholder="Pts/Desempate">
                <button onclick="guardarConfig()" class="w-full bg-teal-800 text-white py-2 rounded-lg font-bold">Guardar Reglas</button>
            </div>
            ${['A', 'B'].map(id => `
                <div class="bg-white p-6 rounded-xl shadow-sm border">
                    <h2 class="text-xl font-bold mb-4">${estado.equipos[id].nombre}</h2>
                    <input type="text" id="nombre${id}" placeholder="Nombre" class="w-full border p-2 mb-2">
                    <input type="number" id="dorsal${id}" placeholder="Dorsal" class="w-full border p-2 mb-2">
                    <button onclick="agregarJugador('${id}')" class="w-full bg-teal-600 text-white py-2 rounded-lg font-bold">+ Añadir</button>
                    <ul class="mt-4">${estado.equipos[id].jugadores.map(j => `<li class="border-b text-sm py-1">#${j.dorsal} ${j.nombre}</li>`).join('')}</ul>
                </div>
            `).join('')}
        </div>
    `;
}

function renderPartido() {
    if (estado.partido.terminado) return `<div class="text-center p-10 text-2xl font-bold text-teal-800">PARTIDO FINALIZADO: ${estado.partido.setsGanados.A} - ${estado.partido.setsGanados.B}</div>`;
    
    return `
        <div class="grid grid-cols-2 gap-8">
            ${['A', 'B'].map(id => `
                <div class="bg-white rounded-xl shadow-sm border p-6">
                    <h2 class="text-xl font-bold mb-6 border-b pb-4">${estado.equipos[id].nombre}</h2>
                    ${estado.equipos[id].jugadores.map(j => `
                        <div class="mb-4 border rounded-lg overflow-hidden">
                            <div class="flex justify-between items-center p-4 bg-white cursor-pointer" onclick="toggleJugador(${j.id})">
                                <div>
                                    <span class="font-semibold text-gray-700">${j.nombre} <span class="text-gray-400">#${j.dorsal}</span></span>
                                    <p class="text-xs text-red-500">Fallas: ${j.fallas}</p>
                                </div>
                                <span class="text-2xl font-bold text-teal-700">${j.puntos}</span>
                            </div>
                            ${estado.jugadorAbierto === j.id ? `
                                <div class="p-4 bg-gray-50 border-t flex gap-2">
                                    <button onclick="accion('${id}', ${j.id}, 1)" class="flex-1 py-3 rounded-lg bg-teal-600 text-white font-bold">+1</button>
                                    <button onclick="accion('${id}', ${j.id}, -1)" class="flex-1 py-3 rounded-lg bg-red-500 text-white font-bold">-1 (Falla)</button>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            `).join('')}
        </div>
    `;
}

window.cambiarPantalla = (p) => { estado.pantalla = p; render(); };
window.toggleJugador = (id) => { estado.jugadorAbierto = (estado.jugadorAbierto === id) ? null : id; render(); };
window.guardarConfig = () => {
    estado.config.setsTotales = parseInt(document.getElementById('sets').value);
    estado.config.puntosSet = parseInt(document.getElementById('pts').value);
    estado.config.puntosDesempate = parseInt(document.getElementById('tie').value);
    alert('Reglas actualizadas');
};
window.agregarJugador = (id) => {
    const nombre = document.getElementById(`nombre${id}`).value;
    const dorsal = document.getElementById(`dorsal${id}`).value;
    if(nombre && dorsal) {
        estado.equipos[id].jugadores.push({ id: Date.now(), nombre, dorsal, puntos: 0, fallas: 0 });
        render();
    }
};
window.accion = (eqId, jId, val) => {
    const jugador = estado.equipos[eqId].jugadores.find(j => j.id === jId);
    if (jugador) {
        if (val === 1) jugador.puntos++;
        else jugador.fallas++;
        verificarFinDeSet();
        render();
    }
};

render();