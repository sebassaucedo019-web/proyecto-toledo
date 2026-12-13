import { Flag, Footprints, MapPin } from 'lucide-react';

export default function CampusOverview({ zones, selected, onSelect }) {
  return <section className="campus-overview" aria-label="Croquis conceptual del campus y estacionamiento ficticio">
    <div className="campus-overview-head">
      <div><span className="eyebrow">Croquis de simulación</span><h3>Distribución del campus</h3></div>
      <span className="simulation-pill">50 cajones ficticios</span>
    </div>
    <div className="campus-diagram">
      <div className="campus-parking-zones" aria-label="Zonas del estacionamiento">
        {zones.map(zone => <button key={zone.id} type="button" className={selected === zone.id ? 'campus-zone selected' : 'campus-zone'}
          aria-pressed={selected === zone.id} onClick={() => onSelect(zone.id)}>
          <span className="campus-zone-title"><strong>Zona {zone.zone}</strong><small>{zone.spots.length} cajones</small></span>
          <span className="mini-stalls" aria-hidden="true">
            {zone.spots.map(spot => <i key={spot.id} className={'mini-stall ' + spot.status} />)}
          </span>
          <small>{zone.spots.filter(spot => spot.status === 'AVAILABLE' && spot.type !== 'STAFF').length} disponibles</small>
        </button>)}
        <div className="campus-gate"><Flag size={16} /> Acceso principal</div>
      </div>
      <div className="campus-buildings" aria-label="Edificios ficticios del plantel">
        <div className="campus-building building-a"><span>Edificio A</span><small>Aulas</small></div>
        <div className="campus-building building-b"><span>Edificio B</span><small>Aulas</small></div>
        <div className="campus-building workshops"><span>Talleres</span><small>Área técnica</small></div>
        <div className="campus-walk"><Footprints size={15} /> Andador central</div>
      </div>
      <div className="campus-field"><MapPin size={17} /><strong>Cancha</strong><small>Referencia visual</small></div>
    </div>
    <p>Esquema ficticio inspirado en el plano compartido. No está a escala ni confirma ubicaciones reales.</p>
  </section>;
}
