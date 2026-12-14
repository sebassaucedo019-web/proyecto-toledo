import catalog from '../data/2026-1.json' with { type: 'json' };

export const schoolTerm = '2026-1';
export const groupCodes = Object.keys(catalog);
export const classroomCodes = [...new Set(Object.values(catalog).flat(2).map(row => row[2]).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
export const noRoom = 'SIN AULA';
export const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Cada fila de la imagen del CBTis equivale a una hora. Los recesos quedan fuera.
export function groupClasses(term, group) {
  if (term !== schoolTerm || !Object.hasOwn(catalog, group)) return null;
  return catalog[group].flatMap((rows, dayOfWeek) => rows.map(([startTime, subject, room]) => ({
    subject, roomCode: room || noRoom, dayOfWeek, startTime,
    endTime: String(Number(startTime.slice(0, 2)) + 1).padStart(2, '0') + startTime.slice(2),
  })));
}

export function scheduleIssue(term, group) {
  if (term !== schoolTerm) return '';
  if (group === '6I') return 'El lunes, ORG.E. P en R27 aparece en un receso. Confirma la hora con el plantel antes de añadirla.';
  if (group === '2B') return 'El horario del plantel omite el aula de SOC EM II del miércoles a las 13:00.';
  return '';
}

export function sortedClasses(classes) {
  return [...classes].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
}

export function withEditedClass(classes, previous, next) {
  if (next.startTime >= next.endTime) throw new Error('La clase debe terminar después de su hora de inicio.');
  const remaining = classes.filter(item => item !== previous);
  if (remaining.some(item => item.dayOfWeek === next.dayOfWeek &&
      next.startTime < item.endTime && item.startTime < next.endTime)) {
    throw new Error('Esta hora se cruza con otra clase del mismo día.');
  }
  return sortedClasses([...remaining, next]);
}

// Distribución de referencia del proyecto. Un vínculo de Administración siempre tiene prioridad.
export function referenceZone(room) {
  if (!classroomCodes.includes(room) || room === 'CENALTEC') return '';
  if (/^[AJ]\d+$/.test(room)) return 'Zona A';
  if (/^(B|R|S|SUM)\d+$/.test(room)) return 'Zona B';
  return 'Zona C';
}

export function suggestedSpace(mapping, room, lots) {
  if (mapping) return mapping;
  const zone = referenceZone(room);
  if (!zone) return null;
  const lot = lots?.find(item => item.zone === zone);
  if (!lot) return null;
  const space = lot.spots.find(item => item.type === 'STANDARD' && item.status === 'AVAILABLE');
  return {
    zone, locationName: room, approximate: true,
    spot: space && { ...space, lotId: { id: lot.lotId } },
  };
}
