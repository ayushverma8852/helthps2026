import React, { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HOSPITAL_TYPE_LABELS } from '../utils/format.js';

// Custom clean SVG marker icon (avoids broken Vite default PNG marker URLs)
function createMarkerIcon(color = '#02462E', active = false) {
  const size = active ? 32 : 26;
  const ring = active ? '#FEC700' : '#ffffff';
  return L.divIcon({
    className: 'custom-hn-marker',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid ${ring};box-shadow:0 2px 6px rgba(18,33,27,0.28);display:flex;align-items:center;justify-content:center;color:${active ? '#FEC700' : '#ffffff'};font-size:13px;font-weight:700;">+</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function getMarkerColor(type) {
  return {
    GOVERNMENT: '#153D2E',
    PRIVATE: '#02462E',
    TRUST_CHARITABLE: '#146D4D',
    DIAGNOSTIC_CENTER: '#3A6B58',
    CLINIC: '#2E6651',
  }[type] || '#02462E';
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, Math.max(map.getZoom(), 12), { duration: 0.5 });
    }
  }, [center, map]);
  return null;
}

export default function HospitalMap({ hospitals = [], selectedHospital = null, onSelect }) {
  const defaultCenter = [23.2329, 77.4195]; // Bhopal, MP, India
  const validHospitals = hospitals.filter((h) => h.latitude !== null && h.longitude !== null);
  const center =
    selectedHospital && selectedHospital.latitude && selectedHospital.longitude
      ? [Number(selectedHospital.latitude), Number(selectedHospital.longitude)]
      : null;

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-subtle h-[420px] lg:h-[520px] relative">
      <MapContainer center={defaultCenter} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center && <RecenterMap center={center} />}
        {validHospitals.map((h) => {
          const isSelected = selectedHospital?.id === h.id;
          return (
            <Marker
              key={h.id}
              position={[Number(h.latitude), Number(h.longitude)]}
              icon={createMarkerIcon(getMarkerColor(h.hospitalType), isSelected)}
              eventHandlers={{ click: () => onSelect && onSelect(h) }}
            >
              <Popup>
                <div className="min-w-[200px] space-y-1.5 text-ink">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                    {HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType}
                  </p>
                  <p className="text-sm font-bold leading-snug">{h.name}</p>
                  <p className="text-xs text-ink-secondary">{h.area ? `${h.area}, ` : ''}{h.city}</p>
                  <p className="text-[11px] text-ink-muted">
                    Approximate neighborhood pin · Sample data
                  </p>
                  {onSelect && (
                    <button
                      type="button"
                      onClick={() => onSelect(h)}
                      className="mt-1 inline-block text-xs font-semibold text-brand-700 underline"
                    >
                      View details
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
