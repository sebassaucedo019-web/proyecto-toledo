import { useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, MapPin, Plus, Save, Trash2 } from 'lucide-react';
import { Alert, Loading } from '../components/PanelControls';
import { useAction, useResource } from '../store/ParkingContext';

const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const officialGroups = [2, 4, 6].flatMap(semester => 'ABCDEFGHIJKLMNOPQRST'.split('').map(letter => `${semester}${letter}`));
const emptyClass = () => ({ localId: globalThis.crypto?.randomUUID?.() || String(Date.now() + Math.random()), subject: '', roomCode: '', dayOfWeek: 0, startTime: '07:30', endTime: '08:30' });

export default function Schedule() {
  const schedule = useResource('mySchedule');
  const action = useAction();
  const [term, setTerm] = useState('2026-1');
  const [group, setGroup] = useState('');
  const [classes, setClasses] = useState([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!schedule.data) return;
    setTerm(schedule.data.term || '2026-1');
    setGroup(schedule.data.group || '');
    setClasses(schedule.data.classes || []);
  }, [schedule.data]);

  function edit(index, field, value) {
    setSaved(false);
    setClasses(current => current.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function submit(event) {
    event.preventDefault();
    setSaved(false);
    const normalized = classes.map(({ subject, roomCode, dayOfWeek, startTime, endTime }) => ({
      subject: subject.trim(), roomCode: roomCode.trim().toUpperCase(), dayOfWeek: Number(dayOfWeek), startTime, endTime,
    }));
    action.run('updateMySchedule', { term: term.trim(), group: group.trim().toUpperCase(), classes: normalized }, () => setSaved(true));
  }

  const officialUrl = group.trim()
    ? `https://horarios.cbtis122.net/grupo.php?${new URLSearchParams({ carpeta: term.trim(), grupo: group.trim().toUpperCase() })}`
    : '';
  const scheduleImage = /^\d{4}-[12]$/.test(term.trim()) && /^[A-Z0-9][A-Z0-9 -]{0,11}$/.test(group.trim().toUpperCase())
    ? `https://horarios.cbtis122.net/${term.trim()}/${group.trim().toUpperCase()}.jpg`
    : '';

  return <div className="card-stack">
    <article className="panel-card">
      <div className="card-title"><CalendarDays size={20} /><h2>Mi horario de clases</h2></div>
      <p>Consulta la imagen oficial de tu grupo y registra aquí tus materias, aulas y horas. ParkSmart usará tu próxima clase para recomendarte una zona con cajones libres.</p>
      <Loading resource={schedule}>
        <form className="panel-form schedule-form" onSubmit={submit} onChange={() => setSaved(false)}>
          <div className="pair">
            <label>Periodo escolar<input value={term} onChange={event => setTerm(event.target.value)} required maxLength={12} pattern="\d{4}-[12]" placeholder="2026-1" /></label>
            <label>Grupo<input list="cbtis-groups" value={group} onChange={event => setGroup(event.target.value.toUpperCase())} required maxLength={12} pattern="[A-Za-z0-9][A-Za-z0-9 -]{0,11}" placeholder="2A" />
              <datalist id="cbtis-groups">{officialGroups.map(value => <option value={value} key={value} />)}</datalist>
            </label>
          </div>
          {officialUrl && <a className="text-link" href={officialUrl} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Consultar horario oficial del grupo {group.toUpperCase()}</a>}
          {scheduleImage && <details className="schedule-preview"><summary>Ver horario oficial aquí</summary><img src={scheduleImage} alt={`Horario oficial del grupo ${group.toUpperCase()} del periodo ${term}`} loading="lazy" /><a className="text-link" href={officialUrl} target="_blank" rel="noreferrer">Abrir horario en el sitio del CBTis <ExternalLink size={15} /></a></details>}
          <div className="schedule-entries">
            {!classes.length && <div className="empty"><CalendarDays size={30} />Agrega tus clases para activar la recomendación.</div>}
            {classes.map((item, index) => <div className="schedule-entry" key={item.id || item.localId}>
              <label>Materia<input value={item.subject} maxLength={80} required onChange={event => edit(index, 'subject', event.target.value)} placeholder="Matemáticas" /></label>
              <label>Aula o ubicación<input value={item.roomCode} maxLength={20} required onChange={event => edit(index, 'roomCode', event.target.value.toUpperCase())} placeholder="J24, LC4, SUM1" /></label>
              <label>Día<select value={item.dayOfWeek} onChange={event => edit(index, 'dayOfWeek', Number(event.target.value))}>{days.map((name, day) => <option value={day} key={name}>{name}</option>)}</select></label>
              <label>Inicio<input type="time" value={item.startTime} required onChange={event => edit(index, 'startTime', event.target.value)} /></label>
              <label>Fin<input type="time" value={item.endTime} required onChange={event => edit(index, 'endTime', event.target.value)} /></label>
              <button type="button" className="icon-button danger-text" aria-label={'Quitar ' + (item.subject || 'clase')} onClick={() => { setSaved(false); setClasses(current => current.filter((_, i) => i !== index)); }}><Trash2 size={18} /></button>
            </div>)}
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="button button-secondary" type="button" onClick={() => { setSaved(false); setClasses(current => [...current, emptyClass()]); }}><Plus size={17} />Agregar clase</button>
            <button className="button button-primary" disabled={action.busy || schedule.loading}><Save size={17} />{action.busy ? 'Guardando…' : 'Guardar horario'}</button>
          </div>
          <Alert message={action.error} />
          {saved && <Alert success message="Horario guardado. Actualizaremos tu recomendación de cajón." />}
        </form>
      </Loading>
    </article>
    <article className="panel-card schedule-note"><MapPin size={19} /><p>Para recomendar una zona cercana, el administrador debe vincular cada código de aula con una zona del estacionamiento. Si tu aula todavía no aparece asociada, podrás guardar el horario, pero no habrá sugerencia para esa clase.</p></article>
  </div>;
}
