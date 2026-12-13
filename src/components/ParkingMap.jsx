import { ArrowRight, Check, Construction, Accessibility, Clock3 } from 'lucide-react';

export const spaces = {
  AVAILABLE: 'Libre', OCCUPIED: 'Ocupado', RESERVED: 'Reservado', MAINTENANCE: 'Mantenimiento', DISABLED: 'Cerrado',
};

function Car({ shade }) {
  return <svg viewBox="0 0 34 64" className="vehicle-icon" aria-hidden="true" style={{ color: shade }}>
    <rect width="34" height="6" y="17" rx="3" fill="#7a8d91" />
    <rect x="3" y="1" width="28" height="62" rx="10" fill="currentColor" stroke="#94a6ac" strokeWidth=".8" />
    <path d="M5 19Q17 13 29 19V49Q17 54 5 49Z" fill="#516670" />
    <rect x="8" y="25" width="18" height="19" rx="4" fill="currentColor" />
    <path d="M7 7l4-2m12 0 4 2" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <path d="M7 58h5m10 0h5" stroke="#aa5d57" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}

export default function ParkingMap({ spots, selected, mine, onSelect, locked }) {
  const blocks = [];
  for (let i = 0; i < spots.length; i += 12) blocks.push(spots.slice(i, i + 12));
  function renderRow(list, bottom) {
    return <div className={'parking-row' + (bottom ? ' bottom-row' : '')}>
      {list.map((spot, index) => {
        const self = mine === spot.id;
        const chosen = selected === spot.id || self;
        const accessible = spot.type === 'ACCESSIBLE';
        const state = self ? 'Tu lugar' : spot.type === 'STAFF' ? 'Personal' : spaces[spot.status] || 'Sin datos';
        return (
          <button key={spot.id} className={`stall ${spot.status} ${chosen ? 'selected' : ''}`}
            disabled={locked || spot.status !== 'AVAILABLE' || spot.type === 'STAFF'} onClick={() => onSelect(spot.id)}
            aria-label={`Cajón ${spot.number}${accessible ? ' accesible' : ''}, ${state}`} aria-pressed={chosen} title={state}>
            {chosen ? <Check size={20} /> : spot.status === 'OCCUPIED' ? <Car shade={['#bac9cd','#f7fafb','#839ba6'][index % 3]} /> :
              spot.status === 'RESERVED' ? <Clock3 size={18} /> : spot.status !== 'AVAILABLE' ? <Construction size={18} /> :
                accessible ? <Accessibility size={19} /> : spot.type === 'STAFF' ? <small>Personal</small> : <i />}
            <span>{spot.number}</span>
          </button>
        );
      })}
    </div>;
  }
  return <>
    <div className="lot-map" role="group" aria-label="Cajones por zona">
      {blocks.map((block, i) => <div key={block[0].id}>
        {renderRow(block.slice(0, 6))}
        <div className="drive" aria-hidden="true"><ArrowRight size={21} /><span>Pasillo {i + 1}</span><ArrowRight size={21} /></div>
        {block.length > 6 && renderRow(block.slice(6), true)}
      </div>)}
    </div>
    <div className="legend">
      <span><i /> Libre</span><span><i /> Ocupado</span><span><i /> Reservado</span>
      <span><Accessibility size={15} /> Accesible</span>
      {spots.some(spot => ['MAINTENANCE', 'DISABLED'].includes(spot.status)) && <span><Construction size={15} /> Cerrado</span>}
    </div>
  </>;
}
