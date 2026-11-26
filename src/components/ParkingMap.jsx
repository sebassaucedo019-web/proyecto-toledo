import { CarFront, Navigation, Trees } from 'lucide-react';

const occupied = new Set([1, 3, 4, 6, 8, 9, 11, 12, 16, 17, 20]);

export default function ParkingMap() {
  return (
    <div className="parking-map" role="img" aria-label="Mapa ilustrativo de la Zona B: lugar B-14 seleccionado, acceso por la puerta norte. No representa disponibilidad real.">
      <div className="map-campus"><Trees size={19} /><span>CAMPUS · EDIFICIO B</span><Trees size={19} /></div>
      <div className="parking-row">
        {Array.from({ length: 10 }, (_, i) => i + 1).map(n => <div key={n} className={`parking-space ${occupied.has(n) ? 'occupied' : ''}`}>{occupied.has(n) ? <CarFront size={23} /> : <span>{String(n).padStart(2, '0')}</span>}</div>)}
      </div>
      <div className="map-road"><span>→</span><span className="map-road-label">ZONA B</span><span>→</span></div>
      <div className="parking-row bottom-row">
        {Array.from({ length: 10 }, (_, i) => i + 11).map(n => <div key={n} className={`parking-space ${n === 14 ? 'selected' : occupied.has(n) ? 'occupied' : ''}`}>{n === 14 ? <><Navigation size={19} fill="currentColor" /><span>14</span></> : occupied.has(n) ? <CarFront size={23} /> : <span>{n}</span>}</div>)}
      </div>
      <div className="map-entrance"><span className="map-tree"><Trees size={22} /></span><span>↑ &nbsp; PUERTA NORTE &nbsp; ↑</span><span className="map-tree"><Trees size={22} /></span></div>
    </div>
  );
}
