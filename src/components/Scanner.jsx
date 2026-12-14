import { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, ScanLine } from 'lucide-react';
import { useAction } from '../store/ParkingContext';
import { Alert } from './PanelControls';

async function decode(source) {
  const width = source.videoWidth || source.width;
  const height = source.videoHeight || source.height;
  if (!width || !height) return null;
  const scale = Math.min(1, 1024 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { default: jsQR } = await import('jsqr');
  return jsQR(frame.data, frame.width, frame.height)?.data;
}

function CameraReader({ onResult, onClose }) {
  const video = useRef(null);
  const [error, setError] = useState('');
  const callback = useRef(onResult);
  useEffect(() => { callback.current = onResult; }, [onResult]);
  useEffect(() => {
    let stream, timer;
    let running = true;
    const stop = () => {
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
    async function frame() {
      if (!running) return;
      try {
        const value = await decode(video.current);
        if (!running) return;
        if (value) {
          stop();
          callback.current(value);
        } else timer = setTimeout(frame, 220);
      } catch {
        stop();
        if (running) setError('No se pudo leer la cámara. Prueba con una imagen del pase.');
      }
    }
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!running) return stop();
        video.current.srcObject = stream;
        await video.current.play();
        frame();
      } catch {
        stop();
        if (running) setError('Cámara no disponible. Revisa los permisos o elige una imagen.');
      }
    }
    start();
    return () => { running = false; stop(); };
  }, []);
  return <div className="camera-reader">
    <video ref={video} muted playsInline aria-label="Vista de la cámara" hidden={!!error} />
    <Alert message={error} />
    <button className="button button-secondary" onClick={onClose}>Cerrar cámara</button>
  </div>;
}

export default function Scanner() {
  const action = useAction();
  const fileRef = useRef(null);
  const [camera, setCamera] = useState(false);
  const [exit, setExit] = useState(false);
  const [token, setToken] = useState('');
  const [result, setResult] = useState(null);
  const [reading, setReading] = useState(false);

  function clear() {
    action.clear();
    setResult(null);
    setToken('');
  }
  function capture(value) {
    clear();
    setCamera(false);
    if (!value?.trim() || value.length > 2048) return setResult({ message: 'No encontramos un código legible. Inténtalo de nuevo.' });
    setToken(value.trim());
  }
  async function fromFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    clear();
    setReading(true);
    let image;
    try {
      image = await createImageBitmap(file);
      capture(await decode(image));
    } catch {
      setResult({ message: 'No se pudo abrir la imagen. Prueba con otra foto.' });
    } finally {
      image?.close();
      setReading(false);
    }
  }
  function validate(event) {
    event.preventDefault();
    if (!token.trim()) return;
    if (!/^[a-f0-9]{24}\|[a-f0-9]{32}$/i.test(token.trim())) {
      setResult({ message: 'El formato del pase no es válido.' });
      return;
    }
    action.run(exit ? 'validateExitQr' : 'validateAccessQr', { token: token.trim() }, data => {
      const message = exit ? 'Salida registrada. El cajón quedó libre.' : 'Entrada registrada. El mismo QR sirve para salir.';
      setResult({ valid: data.valid, message: data.valid ? message : 'Pase rechazado. Revisa la reserva y la vigencia.' });
      setToken('');
    });
  }

  return <article className="panel-card scanner">
    <div className="card-title"><ScanLine size={21} /><h2>Validar pase QR</h2></div>
    <div className="zone-picker" role="group" aria-label="Movimiento del pase">
      <button type="button" aria-pressed={!exit} disabled={action.busy || reading} onClick={() => { clear(); setExit(false); }}>Entrada</button>
      <button type="button" aria-pressed={exit} disabled={action.busy || reading} onClick={() => { clear(); setExit(true); }}>Salida</button>
    </div>
    {camera ? <CameraReader onResult={capture} onClose={() => setCamera(false)} /> : <>
      <p>{exit ? 'Escanea el mismo QR de la entrada y confirma la salida para liberar el cajón.' : 'Escanea el pase del estudiante y confirma la entrada.'}</p>
      <div className="flex flex-wrap gap-3">
        <button disabled={reading || action.busy} className="button button-secondary" onClick={() => { clear(); setCamera(true); }}><Camera size={18} />Usar cámara</button>
        <button disabled={reading || action.busy} className="button button-secondary" onClick={() => fileRef.current.click()}><ImageUp size={18} />{reading ? 'Leyendo…' : 'Subir imagen'}</button>
        <input type="file" ref={fileRef} hidden accept="image/*" onChange={fromFile} />
      </div>
      <form className="panel-form" onSubmit={validate}>
        <label>Código del pase<input value={token} placeholder="Escanea o pega el código" maxLength={2048} type="password" autoComplete="off" disabled={action.busy || reading} onChange={event => { setResult(null); action.clear(); setToken(event.target.value); }} /></label>
        <button disabled={!token.trim() || action.busy || reading} className="button button-primary">{action.busy ? 'Validando…' : exit ? 'Confirmar salida' : 'Validar entrada'}</button>
      </form>
    </>}
    <Alert message={action.error || result?.message} success={!!result?.valid && !action.error} />
  </article>;
}
