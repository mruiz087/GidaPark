// --- MODALES Y INTERFAZ ---

function cerrarModal() {
    document.querySelectorAll('.fixed.inset-0').forEach(m => m.classList.add('hidden'));
}

async function abrirMenuViaje(dStr, trip, driverId) {
    const modal = document.getElementById('modal-viaje');
    const subtitle = document.getElementById('modal-type-subtitle');

    const btnRelevar = document.getElementById('btn-relevar');
    const btnPedirRelevo = document.getElementById('btn-pedir-relevo');
    const btnCanjearDeuda = document.getElementById('btn-canjear-deuda');
    const btnFestivo = document.getElementById('btn-festivo');
    const btnNadie = document.getElementById('btn-nadie');
    const btnUnirsePuntual = document.getElementById('btn-unirse-puntual');
    const btnEliminarViaje = document.getElementById('btn-eliminar-viaje');
    const btnBajarseViaje = document.getElementById('btn-bajarse-viaje');

    const setupActions = document.getElementById('setup-actions');
    const statusActions = document.getElementById('status-actions');
    const btnCrearRutina = document.getElementById('btn-crear-rutina');
    const btnCrearPuntual = document.getElementById('btn-crear-puntual');
    const pasajerosList = document.getElementById('pasajeros-list');

    document.getElementById('modal-date-title').innerText = formatReadableDate(dStr, currentLang);
    modal.dataset.date = dStr;

    const esMiTurno = driverId === currentUser.id;
    const estaVacante = trip?.status === 'pending_relevo';
    const hasRoutineOnDay = Boolean(typeof getRecommendedDriver === 'function' ? getRecommendedDriver(dStr) : driverId);

    [btnRelevar, btnPedirRelevo, btnCanjearDeuda, btnCrearRutina, btnCrearPuntual, btnFestivo,
        btnNadie, btnUnirsePuntual, btnEliminarViaje, btnBajarseViaje].forEach(b => b?.classList.add('hidden'));

    if (btnFestivo) {
        btnFestivo.innerText = t('fixed.festivo');
        btnFestivo.classList.remove('col-span-2');
    }
    if (btnNadie) btnNadie.innerText = t('fixed.nadie_va');
    if (btnCrearPuntual) btnCrearPuntual.innerText = t('fixed.viaje_puntual');

    if (!trip && !driverId) {
        setupActions.classList.remove('hidden');
        statusActions.classList.remove('hidden');
        if (pasajerosList) {
            pasajerosList.innerHTML = '';
            pasajerosList.classList.add('hidden');
        }
        subtitle.innerText = t('fixed.dia_sin_planificar');

        const currentMember = state.members.find(m => m.user_id === currentUser.id);
        const isOnLeave = currentMember?.is_on_leave || false;

        if (isOnLeave) {
            subtitle.innerText = t('fixed.no_crear_baja');
            setupActions.classList.add('hidden');
        } else {
            const tieneRutina = currentGroup?.metadata?.rutina?.dias?.length > 0;
            if (tieneRutina) {
                btnCrearPuntual?.classList.remove('hidden');
            } else {
                btnCrearRutina?.classList.remove('hidden');
                btnCrearPuntual?.classList.remove('hidden');
            }
        }

        if (btnFestivo) {
            btnFestivo.classList.remove('hidden');
            btnFestivo.classList.add('col-span-2');
            btnFestivo.onclick = () => marcarEspecial('holiday');
        }
    } else if (trip?.type === 'single') {
        const singleTrips = getSingleTripsFromRow(trip);
        const currentMember = state.members.find(m => m.user_id === currentUser.id);
        const isOnLeave = currentMember?.is_on_leave || false;
        const isDriverAny = singleTrips.some(st => st.driverId === currentUser.id);
        const isPassengerAny = singleTrips.some(st => st.pasajeros.includes(currentUser.id));

        if (singleTrips.length === 1) {
            const conductor = state.members.find(m => m.user_id === singleTrips[0].driverId);
            subtitle.innerText = `${t('fixed.viaje_puntual_de')} ${conductor?.display_name || '---'}`;
        } else {
            subtitle.innerText = `${singleTrips.length} ${t('fixed.viajes_puntuales_dia')}`;
        }
        if (isOnLeave && !isDriverAny && !isPassengerAny) {
            subtitle.innerText = t('fixed.no_unir_baja');
        }

        if (pasajerosList) {
            pasajerosList.innerHTML = `
                <div class="space-y-3">
                    ${singleTrips.map(sub => {
                        const conductor = state.members.find(m => m.user_id === sub.driverId);
                        const isThisDriver = sub.driverId === currentUser.id;
                        const isOwner = isThisDriver || sub.creatorId === currentUser.id;
                        const isJoinedThis = sub.pasajeros.includes(currentUser.id);

                        const pasajerosInfo = sub.pasajeros
                            .map(pId => {
                                const p = state.members.find(m => m.user_id === pId);
                                return p ? { id: pId, nombre: p.display_name, color: p.color } : null;
                            })
                            .filter(Boolean);

                        let actionHtml = '';
                        if (isOwner) {
                            actionHtml = `
                                <button type="button" data-single-action="delete" data-trip-id="${escapeHtml(sub.id)}"
                                    class="w-full bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 py-2.5 rounded-xl font-bold uppercase text-[10px] transition-colors">
                                    ${t('fixed.eliminar_viaje')}
                                </button>
                            `;
                        } else if (isJoinedThis) {
                            actionHtml = `
                                <button type="button" data-single-action="leave" data-trip-id="${escapeHtml(sub.id)}"
                                    class="w-full bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 border border-orange-500/30 py-2.5 rounded-xl font-bold uppercase text-[10px] transition-colors">
                                    ${t('fixed.bajarse_viaje')}
                                </button>
                            `;
                        } else if (!isDriverAny && !isPassengerAny && !isOnLeave) {
                            actionHtml = `
                                <button type="button" data-single-action="join" data-trip-id="${escapeHtml(sub.id)}"
                                    class="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-black uppercase text-[10px] flex items-center justify-center gap-2 transition-colors">
                                    ${t('fixed.unirse_al_viaje')}
                                </button>
                            `;
                        } else if (isDriverAny) {
                            actionHtml = `<p class="text-[10px] text-amber-400/80 font-bold text-center uppercase">${t('fixed.ya_eres_conductor')}</p>`;
                        } else if (isPassengerAny) {
                            actionHtml = `<p class="text-[10px] text-indigo-300/80 font-bold text-center uppercase">${t('fixed.ya_eres_pasajero')}</p>`;
                        }

                        return `
                            <div class="bg-slate-900/60 p-3.5 rounded-xl space-y-2.5 border border-slate-700/80">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <div class="w-3.5 h-3.5 rounded-full shrink-0" style="background: ${escapeHtml(conductor?.color || '#6366f1')}"></div>
                                        <span class="text-sm font-black text-white truncate">${escapeHtml(conductor?.display_name || t('fixed.conductor'))}</span>
                                        ${isThisDriver ? `<span class="text-[9px] font-black text-indigo-400 uppercase shrink-0">(${t('shared.tu')})</span>` : ''}
                                    </div>
                                    <span class="text-[10px] font-black text-slate-400 uppercase shrink-0 tabular-nums">
                                        <i class="fas fa-users text-emerald-400 mr-1"></i>${pasajerosInfo.length}
                                    </span>
                                </div>
                                ${pasajerosInfo.length > 0 ? `
                                    <div class="space-y-1.5 pt-2 border-t border-slate-800">
                                        ${pasajerosInfo.map(p => `
                                            <div class="flex items-center gap-2.5 bg-slate-800/90 px-2.5 py-2 rounded-lg">
                                                <div class="w-3 h-3 rounded-full shrink-0" style="background: ${escapeHtml(p.color || '#6366f1')}"></div>
                                                <span class="text-xs font-bold text-slate-100 truncate">${escapeHtml(p.nombre)}</span>
                                                ${p.id === currentUser.id ? `<span class="text-[8px] font-black text-indigo-400 ml-auto uppercase shrink-0">(${t('shared.tu')})</span>` : ''}
                                            </div>
                                        `).join('')}
                                    </div>
                                ` : `
                                    <p class="text-[10px] text-slate-500 italic pt-1 border-t border-slate-800">${t('fixed.sin_pasajeros')}</p>
                                `}
                                ${actionHtml ? `<div class="pt-1">${actionHtml}</div>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

            pasajerosList.querySelectorAll('[data-single-action]').forEach(btn => {
                const action = btn.dataset.singleAction;
                const tripId = btn.dataset.tripId;
                if (action === 'delete') btn.onclick = () => eliminarViajePuntual(tripId);
                else if (action === 'leave') btn.onclick = () => bajarseViajePuntual(trip, tripId);
                else if (action === 'join') btn.onclick = () => ejecutarUnionPuntual(trip, tripId);
            });

            pasajerosList.classList.remove('hidden');
        }

        if (!isDriverAny && !isPassengerAny && !isOnLeave) {
            setupActions.classList.remove('hidden');
            if (btnCrearPuntual) {
                btnCrearPuntual.innerText = t('fixed.ofrecer_otro_coche');
                btnCrearPuntual.classList.remove('hidden');
            }
        } else {
            setupActions.classList.add('hidden');
        }

        statusActions.classList.remove('hidden');
        if (btnFestivo) {
            btnFestivo.classList.remove('hidden');
            btnFestivo.classList.add('col-span-2');
            btnFestivo.onclick = () => marcarEspecial('holiday');
        }
    } else {
        setupActions.classList.add('hidden');
        statusActions.classList.remove('hidden');
        if (pasajerosList) {
            pasajerosList.innerHTML = '';
            pasajerosList.classList.add('hidden');
        }

        if (trip?.status === 'holiday') {
            subtitle.innerText = t('fixed.dia_festivo_marcado');
            if (btnFestivo) {
                btnFestivo.classList.remove('hidden');
                btnFestivo.innerText = t('fixed.quitar_festivo');
                btnFestivo.onclick = () => marcarEspecial('holiday');
            }
            if (btnNadie && hasRoutineOnDay) {
                btnNadie.classList.remove('hidden');
                btnNadie.onclick = () => marcarEspecial('canceled');
            } else if (btnFestivo) {
                btnFestivo.classList.add('col-span-2');
            }
        } else if (trip?.status === 'canceled') {
            subtitle.innerText = t('fixed.viaje_cancelado_op');
            if (btnFestivo) {
                btnFestivo.classList.remove('hidden');
                btnFestivo.onclick = () => marcarEspecial('holiday');
            }
            if (btnNadie) {
                btnNadie.classList.remove('hidden');
                btnNadie.innerText = t('fixed.quitar_nadie');
                btnNadie.onclick = () => marcarEspecial('canceled');
            }
        } else if (estaVacante) {
            subtitle.innerText = t('fixed.pending_relevo');
            if (!esMiTurno && btnRelevar) {
                btnRelevar.classList.remove('hidden');
                btnRelevar.onclick = tomarRelevo;
            }
            if (btnFestivo) {
                btnFestivo.classList.remove('hidden');
                btnFestivo.onclick = () => marcarEspecial('holiday');
            }
            if (btnNadie) {
                btnNadie.classList.remove('hidden');
                btnNadie.onclick = () => marcarEspecial('canceled');
            }
        } else if (esMiTurno) {
            subtitle.innerText = t('fixed.te_toca_conducir');
            if (btnPedirRelevo) {
                btnPedirRelevo.classList.remove('hidden');
                btnPedirRelevo.onclick = pedirRelevo;
            }
            if (btnFestivo) {
                btnFestivo.classList.remove('hidden');
                btnFestivo.onclick = () => marcarEspecial('holiday');
            }
            if (btnNadie) {
                btnNadie.classList.remove('hidden');
                btnNadie.onclick = () => marcarEspecial('canceled');
            }

            const alguienMeDebe = state.debts?.some(d =>
                d.creditor_id === currentUser.id && d.amount > 0
            );

            if (alguienMeDebe && btnCanjearDeuda) {
                btnCanjearDeuda.classList.remove('hidden');
                btnCanjearDeuda.onclick = abrirCanjeDeuda;
            }
        } else {
            const d = state.members.find(m => m.user_id === driverId);
            subtitle.innerText = t('fixed.conduce') + " " + (d?.display_name || '---');
            if (btnFestivo) {
                btnFestivo.classList.remove('hidden');
                btnFestivo.onclick = () => marcarEspecial('holiday');
            }
            if (btnNadie) {
                btnNadie.classList.remove('hidden');
                btnNadie.onclick = () => marcarEspecial('canceled');
            }
        }
    }

    modal.classList.remove('hidden');
}

let originalOrderSnapshot = null;

function openEditFixedRoutine() {
    configurarViaje('shared');
}

function cancelarConfigRutina() {
    if (Array.isArray(originalOrderSnapshot)) {
        originalOrderSnapshot.forEach(snap => {
            const member = state.members.find(m => m.id === snap.id);
            if (member) member.order_index = snap.order_index;
        });
        originalOrderSnapshot = null;
        if (window.renderFixedCalendar) renderFixedCalendar();
    }
    cerrarModal();
}

function configurarViaje(type) {
    if (type === 'shared') {
        cerrarModal();
        originalOrderSnapshot = state.members.map(m => ({ id: m.id, order_index: m.order_index }));
        const existingDays = Array.isArray(currentGroup?.metadata?.rutina?.dias)
            ? currentGroup.metadata.rutina.dias.map(Number).filter(n => !Number.isNaN(n))
            : [];
        selectedDays = existingDays;
        window.selectedDays = selectedDays;

        document.querySelectorAll('#modal-config-rutina .day-btn-pill').forEach(btn => {
            const day = Number(btn.dataset.day);
            btn.classList.toggle('active', selectedDays.includes(day));
        });

        const modalConfig = document.getElementById('modal-config-rutina');
        if (modalConfig) {
            renderOrderSetup();
            const inputConsecutivos = document.getElementById('consectuvios-input');
            if (inputConsecutivos) {
                inputConsecutivos.value = currentGroup?.metadata?.rutina?.consecutivos || 2;
            }
            const btnDeleteRutina = document.getElementById('btn-delete-fixed-rutina');
            if (btnDeleteRutina) {
                const hasRoutine = existingDays.length > 0;
                btnDeleteRutina.classList.toggle('hidden', !hasRoutine);
            }
            modalConfig.classList.remove('hidden');
        }
    } else if (type === 'single') {
        const date = document.getElementById('modal-viaje').dataset.date;
        crearViajePuntualDirecto(date);
    }
}

function toggleDay(day) {
    const btn = document.querySelector(`#modal-config-rutina .day-btn-pill[data-day="${day}"]`);
    if (!btn) return;
    if (selectedDays.includes(day)) {
        selectedDays = selectedDays.filter(d => d !== day);
        btn.classList.remove('active');
    } else {
        selectedDays.push(day);
        btn.classList.add('active');
    }
}

function renderOrderSetup() {
    const cont = document.getElementById('order-setup-list');
    if (!cont) return;
    cont.innerHTML = state.members.map((m, i) => `
        <div class="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-700">
            <div class="flex items-center gap-2">
                <div class="w-3 h-3 rounded-full" style="background: ${escapeHtml(m.color || '#6366f1')}"></div>
                <span class="text-xs font-bold text-slate-200">${escapeHtml(m.display_name)}</span>
            </div>
            <input type="number" min="1" value="${m.order_index || i + 1}" class="w-12 bg-slate-800 text-center rounded-lg py-1 text-indigo-400 font-bold border border-slate-700" id="order-input-${i}" onchange="updateOrder(${i})" oninput="updateOrder(${i})">
        </div>
    `).join('');
}

function updateOrder(index) {
    state.members[index].order_index = Number(document.getElementById(`order-input-${index}`).value);
    if (window.renderFixedCalendar) renderFixedCalendar();
}

Object.assign(window, {
    cerrarModal,
    abrirMenuViaje,
    openEditFixedRoutine,
    cancelarConfigRutina,
    configurarViaje,
    toggleDay,
    updateOrder
});
