import { CarFront, Navigation, Trees } from 'lucide-react';

const occupied = new Set([1, 3, 6, 9, 11, 17]);
const spaces = Array.from({ length: 20 }, (_, index) => index + 1);

function Space({ number, interactive, selected, onSelect }) {
  const isOccupied = occupied.has(number);
  const className = [
    'parking-space',
    isOccupied && 'occupied',
    selected === number && 'selected'
  ].filter(Boolean).join(' ');
  const contents = selected === number
    ? <><Navigation size={18} fill="currentColor" aria-hidden="true" /><span>{String(number).padStart(2, '0')}</span></>
    : isOccupied
      ? <CarFront size={21} aria-hidden="true" />
      : <span>{String(number).padStart(2, '0')}</span>;

  if (!interactive) return <div className={className}>{contents}</div>;
  return (
    <button
      type="button"
      className={className}
      disabled={isOccupied}
      aria-pressed={selected === number}
      aria-label={`Cajón de ejemplo ${number}, ${isOccupied ? 'ocupado en el diagrama' : selected === number ? 'seleccionado' : 'libre en el diagrama'}`}
      onClick={() => onSelect?.(number)}
    >{contents}</button>
  );
}

export default function ParkingMap({ interactive = false, selectedSpace = null, onSelect }) {
  return (
    <div
      className="parking-map"
      role={interactive ? 'group' : 'img'}
      aria-label="Diagrama conceptual de veinte cajones de ejemplo. No representa el plano oficial ni disponibilidad real."
    >
      <div className="map-campus"><Trees size={19} aria-hidden="true" /><span>DIAGRAMA DE EJEMPLO</span><Trees size={19} aria-hidden="true" /></div>
      <div className="parking-row">{spaces.slice(0, 10).map(number => <Space key={number} number={number} interactive={interactive} selected={selectedSpace} onSelect={onSelect} />)}</div>
      <div className="map-road"><span aria-hidden="true">→</span><span className="map-road-label">PASILLO ILUSTRATIVO</span><span aria-hidden="true">→</span></div>
      <div className="parking-row bottom-row">{spaces.slice(10).map(number => <Space key={number} number={number} interactive={interactive} selected={selectedSpace} onSelect={onSelect} />)}</div>
      <div className="map-entrance"><span className="map-tree"><Trees size={22} aria-hidden="true" /></span><span>↑ &nbsp; ACCESO DE EJEMPLO &nbsp; ↑</span><span className="map-tree"><Trees size={22} aria-hidden="true" /></span></div>
    </div>
  );
}
