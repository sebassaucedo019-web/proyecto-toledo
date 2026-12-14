import test from 'node:test';
import assert from 'node:assert/strict';
import { readParkingEvents } from '../src/api/parkingEvents.js';

test('recibe eventos cortados entre paquetes, sin confundir latidos con escaneos', async () => {
  const events = [];
  let heartbeats = 0;
  const stream = new ReadableStream({
    start(controller) {
      for (const part of ['data: rea', 'dy\n\n: ping\n\n', 'data: reser', 'vation\n\ndata: inventory\r\n\r\ndata: notification\n\n']) {
        controller.enqueue(new TextEncoder().encode(part));
      }
      controller.close();
    },
  });
  await readParkingEvents(stream, event => events.push(event), () => heartbeats++);
  assert.deepEqual(events, ['ready', 'reservation', 'inventory', 'notification']);
  assert.equal(heartbeats, 4);
  assert.equal(stream.locked, false);
});

test('una conexión interrumpida libera el lector sin inventar cambios', async () => {
  const stream = new ReadableStream({
    start(controller) { controller.error(new Error('sin red')); },
  });
  await assert.rejects(readParkingEvents(stream, assert.fail, assert.fail), /sin red/);
  assert.equal(stream.locked, false);
});
