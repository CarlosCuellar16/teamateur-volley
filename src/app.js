const app = document.getElementById('app');

const iconPlay = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
const iconPause = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`;
const iconReset = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>`;
const iconStop = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9 9h6v6H9V9z"/></svg>`;

let estado = {
    pantalla: 'inscripcion',
    seleccionandoPara: null,
    accionPendiente: null,
    setTerminado: false,
    cronometro: { tiempo: 0, intervalId: null, nombre: " " },
    config: { setsTotales: 3, puntosSet: 20, puntosDesempate: 15 },
    partido: { setActual: 1, setsGanados: { A: 0, B: 0 }, terminado: false, historial: [] },
    equipos: {
        A: { nombre: 'Equipo 1', jugadores: [] },
        B: { nombre: 'Equipo 2', jugadores: [] }
    }
};

window.cancelarAccion = () => {
    estado.seleccionandoPara = null;
    estado.accionPendiente = null;
    render();
};

window.toggleCronometro = (accion) => {
    if (accion === 'play') {
        if (estado.cronometro.intervalId) return;
        estado.cronometro.intervalId = setInterval(() => { estado.cronometro.tiempo++; render(); }, 1000);
    } else if (accion === 'pause') {
        clearInterval(estado.cronometro.intervalId);
        estado.cronometro.intervalId = null;
    } else if (accion === 'reset') {
        clearInterval(estado.cronometro.intervalId);
        estado.cronometro.intervalId = null;
        estado.cronometro.tiempo = 0;
    }
    render();
};

const formatearTiempo = (segundos) => {
    const mins = Math.floor(segundos / 60).toString().padStart(2, '0');
    const segs = (segundos % 60).toString().padStart(2, '0');
    return `${mins}:${segs}`;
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

window.accion = (eqId, tipo) => {
    if (estado.setTerminado) return;
    estado.seleccionandoPara = eqId;
    estado.accionPendiente = tipo;
    render();
};

window.confirmarAccion = (eqId, jId) => {
    if (estado.setTerminado) return;
    const jugador = estado.equipos[eqId].jugadores.find(j => j.id === jId);
    if (jugador) {
        const tiempoEvento = estado.cronometro.tiempo;
        if (estado.accionPendiente === 'punto') { jugador.puntos++; estado.partido.historial.unshift({tiempo: tiempoEvento, jugador: jugador.nombre, accion: 'Punto'}); }
        else if (estado.accionPendiente === 'falla') { jugador.fallas++; estado.partido.historial.unshift({tiempo: tiempoEvento, jugador: jugador.nombre, accion: 'Falla'}); }
        else if (estado.accionPendiente === 'falta') { estado.partido.historial.unshift({tiempo: tiempoEvento, jugador: jugador.nombre, accion: 'Falta'}); }
        else if (estado.accionPendiente === 'tarjeta') { estado.partido.historial.unshift({tiempo: tiempoEvento, jugador: jugador.nombre, accion: 'T. Amarilla'}); }
        
        estado.seleccionandoPara = null;
        estado.accionPendiente = null;
        verificarFinDeSet();
        render();
    }
};

function render() {
    app.innerHTML = `
        <div class="max-w-6xl mx-auto p-6 bg-gray-100 min-h-screen">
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
                    <h2 class="text-xl font-bold mb-4">Equipo ${id}</h2>
                    <input type="text" id="nombreEquipo${id}" value="${estado.equipos[id].nombre}" onchange="actualizarNombreEquipo('${id}')" class="w-full border p-2 mb-4 font-bold text-teal-800" placeholder="Nombre del equipo">
                    <input type="text" id="nombre${id}" placeholder="Nombre jugador" class="w-full border p-2 mb-2">
                    <input type="number" id="dorsal${id}" placeholder="Dorsal" class="w-full border p-2 mb-2">
                    <button onclick="agregarJugador('${id}')" class="w-full bg-teal-600 text-white py-2 rounded-lg font-bold">+ Añadir Jugador</button>
                    <ul class="mt-4">${estado.equipos[id].jugadores.map(j => `<li class="border-b text-sm py-1">#${j.dorsal} ${j.nombre}</li>`).join('')}</ul>
                </div>
            `).join('')}
        </div>
    `;
}

function renderPartido() {
    if (estado.partido.terminado) return `<div class="text-center p-10 text-2xl font-bold text-teal-800">PARTIDO FINALIZADO: ${estado.partido.setsGanados.A} - ${estado.partido.setsGanados.B}</div>`;
    
    return `
        <div class="bg-white p-8 rounded-3xl shadow-sm border border-gray-200 mb-8">
            <div class="flex justify-between items-center">
                <div class="text-center flex flex-col items-center">
                    <span class="text-xl font-bold mb-2">${estado.equipos['A'].nombre}</span>
                    <div class="flex items-center gap-4">
                        <span class="text-4xl font-bold text-teal-800 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">${estado.partido.setsGanados.A}</span>
                        <span class="text-8xl font-black text-teal-800 tabular-nums">${calcularScore('A')}</span>
                    </div>
                </div>
                <div class="text-center">
                    <p class="text-gray-400 uppercase text-xs font-bold tracking-widest">Set Actual</p>
                    <p class="text-4xl font-bold text-gray-800">${estado.partido.setActual}</p>
                </div>
                <div class="text-center flex flex-col items-center">
                    <span class="text-xl font-bold mb-2">${estado.equipos['B'].nombre}</span>
                    <div class="flex items-center gap-4">
                        <span class="text-8xl font-black text-teal-800 tabular-nums">${calcularScore('B')}</span>
                        <span class="text-4xl font-bold text-teal-800 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">${estado.partido.setsGanados.B}</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${['A', 'B'].map(id => `
                <div class="bg-white p-6 rounded-3xl shadow-sm border border-gray-200">
                    <h2 class="text-lg font-bold mb-4 text-gray-800">${estado.equipos[id].nombre}</h2>
                    ${estado.seleccionandoPara === id ? `
                        <div class="bg-teal-50 p-3 rounded-xl mb-4 border border-teal-200">
                            <p class="text-[10px] font-bold text-teal-800 mb-2 uppercase">Seleccionar quien hizo ${estado.accionPendiente}:</p>
                            ${estado.equipos[id].jugadores.map(j => `
                                <button onclick="confirmarAccion('${id}', ${j.id})" class="block w-full text-left p-2 hover:bg-teal-100 rounded text-sm font-bold">#${j.dorsal} ${j.nombre}</button>
                            `).join('')}
                            <button onclick="cancelarAccion()" class="w-full text-red-500 text-[10px] mt-2 underline">Cancelar</button>
                        </div>
                    ` : `
                        <button onclick="accion('${id}', 'punto')" class="w-full ${estado.setTerminado ? 'bg-gray-300 cursor-not-allowed' : 'bg-teal-800 hover:bg-teal-900'} text-white py-6 rounded-2xl font-black text-xl mb-4 shadow-lg transition-all">PUNTO</button>
                        <div class="grid grid-cols-3 gap-2">
                            <button onclick="accion('${id}', 'falla')" class="${estado.setTerminado ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-50 text-red-600 hover:bg-red-50'} py-3 rounded-xl font-bold text-xs transition-colors">FALLA</button>
                            <button onclick="accion('${id}', 'falta')" class="${estado.setTerminado ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'} py-3 rounded-xl font-bold text-xs transition-colors">FALTA</button>
                            <button onclick="accion('${id}', 'tarjeta')" class="${estado.setTerminado ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'} py-3 rounded-xl font-bold text-xs transition-colors">T. AMARILLA</button>
                        </div>
                    `}
                </div>
            `).join('')}

            <div class="bg-white p-6 rounded-3xl shadow-sm border border-gray-200 flex flex-col items-center justify-center">
                <h2 class="text-5xl font-mono font-bold text-gray-900 mb-2">${formatearTiempo(estado.cronometro.tiempo)}</h2>
                <p class="text-xs font-bold text-gray-400 uppercase mb-6 tracking-widest">${estado.cronometro.nombre}</p>
                
                <div class="flex gap-2 mb-6">
                    <button onclick="toggleCronometro('play')" class="p-2 rounded-full bg-gray-100 text-teal-700">${iconPlay}</button>
                    <button onclick="toggleCronometro('pause')" class="p-2 rounded-full bg-gray-100 text-gray-600">${iconPause}</button>
                    <button onclick="toggleCronometro('reset')" class="p-2 rounded-full bg-gray-100 text-gray-600">${iconReset}</button>
                    <button onclick="toggleCronometro('stop')" class="p-2 rounded-full bg-gray-100 text-gray-600">${iconStop}</button>
                </div>
                
                ${estado.setTerminado ? `<button onclick="siguienteSet()" class="w-full bg-teal-700 text-white py-4 rounded-xl font-bold mb-3 shadow-lg hover:bg-teal-800">SIGUIENTE SET</button>` : ''}
                <button class="w-full border-2 border-red-100 text-red-600 py-4 rounded-xl font-black uppercase text-sm hover:bg-red-50 transition-colors">Terminar Partido</button>
            </div>
        </div>

        <div class="mt-8 bg-white p-6 rounded-3xl shadow-sm border border-gray-200">
            <h3 class="text-xl font-bold text-gray-800 mb-6 uppercase text-sm tracking-wider">Eventos en el partido</h3>
            <div class="space-y-4">
                ${estado.partido.historial && estado.partido.historial.length > 0 ? estado.partido.historial.map(ev => `
                    <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                        <span class="font-mono font-bold text-teal-800 bg-teal-50 px-2 py-1 rounded text-xs">${formatearTiempo(ev.tiempo)}</span>
                        <div class="font-bold text-gray-700">${ev.jugador} - ${ev.accion}</div>
                    </div>
                `).join('') : '<p class="text-gray-400 text-center py-4">No hay eventos.</p>'}
            </div>
        </div>
    `;
}

window.cambiarPantalla = (p) => { estado.pantalla = p; render(); };
window.actualizarNombreEquipo = (id) => { estado.equipos[id].nombre = document.getElementById('nombreEquipo'+id).value; };
window.guardarConfig = () => {
    estado.config.setsTotales = parseInt(document.getElementById('sets').value);
    estado.config.puntosSet = parseInt(document.getElementById('pts').value);
    estado.config.puntosDesempate = parseInt(document.getElementById('tie').value);
    alert('Reglas actualizadas');
};
window.agregarJugador = (id) => {
    const nombre = document.getElementById('nombre'+id).value;
    const dorsal = document.getElementById('dorsal'+id).value;
    if(nombre && dorsal) { 
        estado.equipos[id].jugadores.push({id:Date.now(), nombre:nombre, dorsal:dorsal, puntos:0, fallas:0}); 
        render(); 
    }
};

render();