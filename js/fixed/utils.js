// ========== FIXED CARPOOLING UTILS ==========
// Additional helper functions for fixed carpooling

let selectedDays = [];

/** Local calendar date as YYYY-MM-DD (avoids UTC shift from Date#toISOString). */
function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Yesterday as YYYY-MM-DD in local time. */
function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Parse YYYY-MM-DD as a local midnight Date. */
function parseLocalDate(dateStr) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    return new Date(y, m - 1, d);
}

function isPastDateStr(dateStr) {
    if (!dateStr) return false;
    return dateStr < todayStr();
}

/** Returns false and shows toast if dateStr is before today. */
function assertNotPastDate(dateStr) {
    if (isPastDateStr(dateStr)) {
        showToast(t('fixed.no_modificar_pasadas'));
        return false;
    }
    return true;
}

/**
 * Whether a member was on leave on a given local date string.
 * Open leave: is_on_leave + dateStr >= (leave_since || today) — legacy rows without leave_since
 * only affect today onward so the past stays frozen.
 * Closed periods in leave_history: { from, to } inclusive.
 */
function wasOnLeaveOn(member, dateStr) {
    if (!member || !dateStr) return false;

    const history = Array.isArray(member.leave_history) ? member.leave_history : [];
    for (const period of history) {
        if (!period?.from) continue;
        const to = period.to || period.from;
        if (dateStr >= period.from && dateStr <= to) return true;
    }

    if (member.is_on_leave) {
        const since = member.leave_since || todayStr();
        if (dateStr >= since) return true;
    }

    return false;
}

/**
 * Normalizes a fixed_trips row of type 'single' into an array of sub-trips.
 * Primary trip lives on top-level fields (effective_id, creator_id, metadata.pasajeros);
 * additional drivers on the same day live in metadata.extra_trips.
 */
function getSingleTripsFromRow(tripRow) {
    if (!tripRow || tripRow.type !== 'single') return [];
    const trips = [];
    const primaryDriver = tripRow.effective_id || tripRow.creator_id;
    if (primaryDriver) {
        trips.push({
            id: 'primary',
            driverId: primaryDriver,
            creatorId: tripRow.creator_id || primaryDriver,
            pasajeros: Array.isArray(tripRow.metadata?.pasajeros) ? [...tripRow.metadata.pasajeros] : []
        });
    }
    const extra = Array.isArray(tripRow.metadata?.extra_trips) ? tripRow.metadata.extra_trips : [];
    extra.forEach((sub, idx) => {
        if (!sub || !sub.driverId) return;
        trips.push({
            id: sub.id || `extra_${idx}`,
            driverId: sub.driverId,
            creatorId: sub.creatorId || sub.driverId,
            pasajeros: Array.isArray(sub.pasajeros) ? [...sub.pasajeros] : []
        });
    });
    return trips;
}

/**
 * Serializes a list of normalized single trips back into fixed_trips row fields.
 * Returns null if no trips remain (caller should delete the row).
 */
function serializeSingleTripsToRow(tripsList, existingMetadata = {}) {
    if (!Array.isArray(tripsList) || tripsList.length === 0) return null;
    const [primary, ...rest] = tripsList;
    const cleanMeta = { ...(existingMetadata || {}) };
    cleanMeta.pasajeros = Array.isArray(primary.pasajeros) ? [...primary.pasajeros] : [];
    if (rest.length > 0) {
        cleanMeta.extra_trips = rest.map((sub, idx) => ({
            id: sub.id && sub.id !== 'primary' ? sub.id : `trip_${Date.now()}_${idx}`,
            driverId: sub.driverId,
            creatorId: sub.creatorId || sub.driverId,
            pasajeros: Array.isArray(sub.pasajeros) ? [...sub.pasajeros] : []
        }));
    } else {
        delete cleanMeta.extra_trips;
    }
    return {
        status: 'substituted',
        effective_id: primary.driverId,
        creator_id: primary.creatorId || primary.driverId,
        type: 'single',
        metadata: cleanMeta
    };
}

Object.assign(window, {
    selectedDays,
    todayStr,
    yesterdayStr,
    parseLocalDate,
    isPastDateStr,
    assertNotPastDate,
    wasOnLeaveOn,
    getSingleTripsFromRow,
    serializeSingleTripsToRow
});
