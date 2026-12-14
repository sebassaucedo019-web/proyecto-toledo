import test from 'node:test';
import assert from 'node:assert/strict';
import { classroomCodes, groupClasses, groupCodes, noRoom, referenceZone, schoolTerm, suggestedSpace, withEditedClass } from '../src/utils/groupSchedule.js';
import { nextClass } from '../src/utils/schedule.js';

const read = group => groupClasses(schoolTerm, group);

test('los 60 grupos tienen bloques por hora, sin cruces ni recesos', () => {
  const expected = [2, 4, 6].flatMap(n => [...'ABCDEFGHIJKLMNOPQRST'].map(c => n + c));
  assert.deepEqual(groupCodes, expected);
  const rooms = new Set();
  const times = ['07:30','08:30','09:50','10:50','12:00','13:00','14:00','15:20','16:20','17:30','18:30'];
  let count = 0;
  for (const code of expected) {
    const classes = read(code);
    assert.equal(classes.length, code === '6I' ? 32 : ({ 2: 36, 4: 34, 6: 33 })[code[0]]);
    let previous;
    for (const item of classes) {
      assert.ok(item.subject && item.subject.length <= 80);
      assert.match(item.roomCode, /^[A-Z0-9][A-Z0-9 ._/-]{0,19}$/);
      assert.ok(item.dayOfWeek >= 0 && item.dayOfWeek <= 5 && times.includes(item.startTime));
      assert.ok(!previous || previous.dayOfWeek < item.dayOfWeek || previous.endTime <= item.startTime);
      previous = item;
      if (item.roomCode !== noRoom) {
        const key = [item.dayOfWeek, item.startTime, item.roomCode].join('/');
        assert.ok(!rooms.has(key), code + ' ' + key);
        rooms.add(key);
      }
      count++;
    }
  }
  assert.equal(count, 2059);
  assert.equal(rooms.size, 2058);
  assert.equal(classroomCodes.length, 67);
});

test('la primera clase de cada grupo de las imágenes del alumno coincide', () => {
  for (const [group, subject, roomCode] of [
    ['2A', 'PM II', 'A1'], ['2B', 'INST. ELECTR.', 'TEBC_INST'], ['2C', 'CIRC. ELECTR.', 'SUM3'],
    ['2D', 'C. SEMICONDUC', 'LRED_FACET'], ['2E', 'LYC II', 'A5'], ['2F', 'CULTURA D II', 'LMS'],
    ['2G', 'IMPLEMENTA S.', 'LC2'], ['2H', 'C. DIGITALES', 'LMCTA1B'],
  ]) {
    assert.deepEqual(read(group)[0], { dayOfWeek: 0, startTime: '07:30', endTime: '08:30', subject, roomCode });
  }
  assert.equal(read('2B').find(item => item.dayOfWeek === 2 && item.startTime === '13:00').roomCode, noRoom);
  assert.equal(groupClasses('2026-2', '2H'), null);
  assert.equal(groupClasses(schoolTerm, '2Z'), null);
});

test('se respetan recesos, turno vespertino y el cambio de semana', () => {
  const monday = (h, m) => new Date(2026, 1, 2, h, m);
  assert.equal(nextClass(read('2H'), monday(9, 35)).roomCode, 'A8');
  assert.equal(nextClass(read('4G'), monday(10, 50)).roomCode, 'LC3');
  assert.equal(nextClass(read('6M'), monday(18, 30)).roomCode, 'B11');
  assert.equal(nextClass(read('2H'), new Date(2026, 1, 8, 12)).dayOffset, 1);
});

test('editar una clase no cambia el catálogo y se evitan traslapes', () => {
  const rows = read('2H');
  const changed = withEditedClass(rows, rows[0], { ...rows[0], roomCode: 'LC4' });
  assert.equal(changed[0].roomCode, 'LC4');
  assert.equal(read('2H')[0].roomCode, 'LMCTA1B');
  assert.throws(() => withEditedClass(rows, null, rows[0]));
  assert.throws(() => withEditedClass(rows, rows[0], { ...rows[0], endTime: '07:30' }));
});

test('la zona del administrador tiene prioridad y la referencia solo ofrece cajones generales libres', () => {
  const assigned = { zone: 'Zona A', spot: null };
  const lots = [{ lotId: 'lot', zone: 'Zona C', spots: [
    { type: 'ACCESSIBLE', status: 'AVAILABLE' }, { type: 'STAFF', status: 'AVAILABLE' },
    { type: 'STANDARD', status: 'OCCUPIED' }, { type: 'STANDARD', status: 'AVAILABLE', number: 'C4' },
  ] }];
  assert.equal(suggestedSpace(assigned, 'LC2', lots), assigned);
  assert.equal(suggestedSpace(null, 'LC2', lots).spot.number, 'C4');
  assert.equal(suggestedSpace(null, noRoom, lots), null);
  assert.equal(suggestedSpace(null, 'CENALTEC', lots), null);
  assert.equal(referenceZone('J24'), 'Zona A');
  assert.equal(referenceZone('SUM1'), 'Zona B');
});
