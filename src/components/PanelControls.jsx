import { useEffect, useId, useRef } from 'react';
import { CircleAlert, RefreshCw, X } from 'lucide-react';

export function Modal({ title, onClose, busy, children }) {
  const ref = useRef(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={label} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="section-head"><h2 id={label}>{title}</h2><button type="button" aria-label="Cerrar" className="icon-button" disabled={busy} onClick={onClose}><X size={19} /></button></div>
    {children}
  </dialog>;
}

export function Confirm({ title, text, action, onClose, onConfirm, label }) {
  return <Modal title={title} busy={action.busy} onClose={onClose}>
    <p>{text}</p>
    <Alert message={action.error} />
    <div className="flex flex-wrap justify-end gap-3 mt-5">
      <button className="button button-secondary" onClick={onClose} disabled={action.busy}>Volver</button>
      <button className="button button-danger" onClick={onConfirm} disabled={action.busy}>{action.busy ? 'Procesando…' : label}</button>
    </div>
  </Modal>;
}

export function Alert({ message, success }) {
  return message ? <p role={success ? 'status' : 'alert'} className={success ? 'alert-success' : 'alert-error'}>{message}</p> : null;
}

export function Loading({ resource, children }) {
  if (resource.error) return <div role="alert" className="resource-error">
    <CircleAlert size={20} /><span>{resource.error}</span>
    <button className="text-link" onClick={resource.retry}><RefreshCw size={15} /> Reintentar</button>
  </div>;
  if (resource.loading && resource.data === undefined) return <div role="status" className="loading">Cargando…</div>;
  return children;
}

export const roleName = { ADMIN: 'Administrador', GUARD: 'Guardia', USER: 'Estudiante', STUDENT: 'Estudiante' };
export const bookingStatus = { ACTIVE: 'Reservado', CHECKED_IN: 'En el campus', EXPIRED: 'Vencida', CANCELLED: 'Cancelada', COMPLETED: 'Completada' };
export const spotName = spot => spot ? `${spot.lot?.name || spot.zone || 'Zona'} · Cajón ${spot.number}` : 'Cajón sin asignar';
export const formatTime = value => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '—';
export const formatDate = value => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
