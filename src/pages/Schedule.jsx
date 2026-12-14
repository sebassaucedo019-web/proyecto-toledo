import { useState } from 'react';
import { CalendarDays, ExternalLink, MapPin, Pencil, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Alert, Confirm, Loading, Modal } from '../components/PanelControls';
import { useAction, useResource } from '../store/ParkingContext';
import {
  classroomCodes, dayNames, groupClasses, groupCodes, noRoom,
  scheduleIssue, schoolTerm, sortedClasses, withEditedClass,
} from '../utils/groupSchedule';
import './Schedule.css';

function GroupPicker({ value, onPick, disabled, manual }) {
  return <label>Grupo
    <select value={value} onChange={event => onPick(event.target.value)} disabled={disabled}>
      <option disabled value="">Selecciona tu grupo</option>
      {['2', '4', '6'].map(grade => <optgroup key={grade} label={grade + '° semestre'}>
        {groupCodes.filter(code => code.startsWith(grade)).map(code => <option key={code}>{code}</option>)}
      </optgroup>)}
      {manual && <option value="manual">Otro grupo o periodo</option>}
    </select>
  </label>;
}

function LessonForm({ initial, classes, day, close, apply }) {
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const item = {
      subject: fields.subject.trim(), roomCode: fields.room.trim().toUpperCase() || noRoom,
      dayOfWeek: Number(fields.day), startTime: fields.start, endTime: fields.end,
    };
    if (!item.subject || !/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(item.roomCode)) {
      return setError('Escribe una materia y revisa el código del aula.');
    }
    try {
      apply(withEditedClass(classes, initial, item), item.dayOfWeek);
    } catch (cause) {
      setError(cause.message);
    }
  }
  return <Modal title={initial ? 'Editar clase' : 'Agregar clase'} onClose={close}>
    <form className="panel-form" onSubmit={submit}>
      <label>Materia<input required maxLength={80} name="subject" defaultValue={initial?.subject} placeholder="PM II" /></label>
      <div className="pair">
        <label>Aula (opcional)<input name="room" maxLength={20} list="known-rooms" placeholder="LC4" defaultValue={initial?.roomCode === noRoom ? '' : initial?.roomCode} /></label>
        <datalist id="known-rooms">{classroomCodes.map(code => <option key={code} value={code} />)}</datalist>
        <label>Día<select name="day" defaultValue={initial?.dayOfWeek ?? day}>
          {dayNames.map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select></label>
      </div>
      <div className="pair">
        <label>Inicio<input type="time" name="start" required defaultValue={initial?.startTime || '07:30'} /></label>
        <label>Fin<input type="time" name="end" required defaultValue={initial?.endTime || '08:30'} /></label>
      </div>
      <Alert message={error} />
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className="button button-secondary" onClick={close}>Cancelar</button>
        <button className="button button-primary">Aplicar cambios</button>
      </div>
    </form>
  </Modal>;
}

function Timetable({ classes, day, setDay, edit, remove, disabled }) {
  const visible = classes.filter(item => item.dayOfWeek === day);
  return <section className="school-grid">
    <div className="school-days" role="group" aria-label="Día de la semana">
      {dayNames.map((name, i) => <button type="button" key={name} aria-pressed={day === i}
        aria-label={name} onClick={() => setDay(i)}>
        {name.slice(0, 3)}<span>{classes.filter(item => item.dayOfWeek === i).length}</span>
      </button>)}
    </div>
    <div className="school-heading">
      <h3>{dayNames[day]}</h3>
      <small>{visible.length ? visible[0].startTime + ' – ' + visible.at(-1).endTime : 'Sin clases'}</small>
    </div>
    <ol aria-label={'Clases del ' + dayNames[day].toLowerCase()}>
      {visible.map(item => <li className="school-lesson" key={item.startTime}>
        <div className="school-time">{item.startTime}<small>{item.endTime}</small></div>
        <div className="school-subject">
          <strong>{item.subject}</strong>
          <span><MapPin size={14} aria-hidden="true" />{item.roomCode === noRoom ? 'Aula por confirmar' : item.roomCode}</span>
        </div>
        {edit && <div className="school-actions">
          <button type="button" disabled={disabled} className="icon-button" aria-label={'Editar ' + item.subject + ' de las ' + item.startTime} onClick={() => edit(item)}><Pencil size={16} /></button>
          <button type="button" disabled={disabled} className="icon-button danger-text" aria-label={'Quitar ' + item.subject + ' de las ' + item.startTime} onClick={() => remove(item)}><Trash2 size={16} /></button>
        </div>}
      </li>)}
    </ol>
    {!visible.length && <p className="school-free">No hay clases registradas para este día.</p>}
  </section>;
}

function SchedulePanel({ initial, readOnly = false }) {
  const action = useAction();
  const [term, setTerm] = useState(initial.term || schoolTerm);
  const [group, setGroup] = useState(initial.group || '');
  const [manual, setManual] = useState(Boolean(initial.group && !groupClasses(initial.term, initial.group)));
  const [classes, setClasses] = useState(() => sortedClasses(initial.classes || []));
  const [day, setDay] = useState(0);
  const [edited, setEdited] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [lesson, setLesson] = useState(null);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [showImage, setShowImage] = useState(false);
  const fromSchool = !manual && groupCodes.includes(group);
  const issue = fromSchool && scheduleIssue(term, group);
  const officialUrl = fromSchool && 'https://horarios.cbtis122.net/grupo.php?' + new URLSearchParams({ carpeta: term, grupo: group });
  function change() {
    setSaved(false);
    setDirty(true);
    setEdited(true);
    setError('');
    action.clear();
  }
  function choose(code) {
    const custom = code === 'manual';
    setManual(custom);
    setGroup(custom ? '' : code);
    setTerm(custom ? '' : schoolTerm);
    setClasses(custom ? [] : groupClasses(schoolTerm, code));
    setDay(0);
    setShowImage(false);
    setPending(null);
    if (!readOnly) change();
    setEdited(false);
  }
  function pick(code) {
    if (edited || (code === group && classes.length > 0)) setPending(code);
    else choose(code);
  }
  function save() {
    if (!/^\d{4}-[12]$/.test(term.trim()) || !/^[A-Z0-9][A-Z0-9 -]{0,11}$/.test(group.trim())) {
      return setError('Revisa el periodo escolar y el grupo.');
    }
    const rows = classes.map(({ subject, roomCode, dayOfWeek, startTime, endTime }) => ({
      subject, roomCode, dayOfWeek, startTime, endTime,
    }));
    action.run('updateMySchedule', { term: term.trim(), group: group.trim(), classes: rows }, () => {
      setEdited(false);
      setDirty(false);
      setSaved(true);
    });
  }

  return <article className="panel-card school-panel">
    <div className="school-heading">
      <div className="card-title"><CalendarDays size={20} /><h2>{readOnly ? 'Horarios por grupo' : 'Mi horario de clases'}</h2></div>
      {group && <span className="status">{classes.length} bloques por semana</span>}
    </div>
    <p>{readOnly ? 'Consulta las clases y aulas publicadas por el CBTis 122.' :
      'Elige tu grupo para cargar la semana completa. Guarda el horario para recibir sugerencias de estacionamiento.'}</p>
    <div className="school-select">
      <GroupPicker value={manual ? 'manual' : group} onPick={pick} disabled={action.busy} manual={!readOnly} />
      {!manual && <div><small>Periodo 2026-1</small><strong>Febrero – julio de 2026</strong></div>}
    </div>
    {manual && <div className="pair">
      <label>Periodo escolar<input value={term} disabled={action.busy} onChange={e => { change(); setTerm(e.target.value); }} maxLength={6} placeholder="2026-2" /></label>
      <label>Grupo<input value={group} disabled={action.busy} onChange={e => { change(); setGroup(e.target.value.toUpperCase()); }} maxLength={12} placeholder="3H" /></label>
    </div>}
    {fromSchool && <div className="school-links">
      <a href={officialUrl} className="text-link" target="_blank" rel="noreferrer">Ver original de {group} <ExternalLink size={15} /></a>
      <button type="button" className="text-link" aria-expanded={showImage} onClick={() => setShowImage(!showImage)}>{showImage ? 'Ocultar imagen' : 'Ver imagen aquí'}</button>
    </div>}
    {showImage && fromSchool && <img className="school-image" src={'https://horarios.cbtis122.net/' + schoolTerm + '/' + group + '.jpg'} alt={'Horario original de ' + group + ' del CBTis 122'} />}
    {issue && <p className="school-issue">{issue}</p>}
    {!readOnly && (group || manual) && <>
      <div className="school-links">
        <button type="button" className="button button-primary" disabled={action.busy || !dirty} onClick={save}>
          <Save size={17} />{action.busy ? 'Guardando…' : 'Guardar horario'}
        </button>
        {fromSchool && <button type="button" disabled={action.busy} className="text-link" onClick={() => pick(group)}>
          <RotateCcw size={15} />Recuperar horario de {group}
        </button>}
      </div>
      <Alert message={error || action.error} />
      {saved && <Alert success message="Horario guardado. El mapa usará tus clases para sugerir un cajón." />}
      {dirty && !error && !action.error && <small role="status">Cambios sin guardar. Al guardar se actualizan todos los días de tu horario personal.</small>}
    </>}
    {(group || manual) && <Timetable classes={classes} day={day} setDay={setDay} disabled={action.busy}
      edit={readOnly ? null : item => setLesson({ item })}
      remove={item => { change(); setClasses(classes.filter(row => row !== item)); }} />}
    {!readOnly && (manual || group) && <div className="school-links">
      <button type="button" className="button button-secondary" onClick={() => setLesson({})} disabled={action.busy || classes.length >= 60}>
        <Plus size={17} />Agregar clase
      </button>
      {dirty && <button type="button" className="text-link" onClick={save} disabled={action.busy}>Guardar cambios</button>}
    </div>}
    {lesson && <LessonForm initial={lesson.item} day={day} classes={classes} close={() => setLesson(null)}
      apply={(items, newDay) => { change(); setDay(newDay); setClasses(items); setLesson(null); }} />}
    {pending && <Confirm title="¿Reemplazar las clases de la pantalla?" text="Se descartarán los ajustes de esta vista. Tu horario personal seguirá igual hasta que vuelvas a guardar."
      label="Descartar cambios" action={{}} onClose={() => setPending(null)} onConfirm={() => choose(pending)} />}
  </article>;
}

export function GroupSchedules() {
  return <SchedulePanel readOnly initial={{ term: schoolTerm, group: '2H', classes: groupClasses(schoolTerm, '2H') }} />;
}

export default function Schedule() {
  const schedule = useResource('mySchedule');
  return <Loading resource={schedule}>
    {schedule.data && <SchedulePanel initial={schedule.data} />}
  </Loading>;
}
