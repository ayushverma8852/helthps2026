import React, { useEffect, useMemo } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HOSPITAL_TYPE_LABELS } from '../utils/format.js';
import {
  DEFAULT_MAP_CENTER,
  buildGoogleMapsDirectionsUrl,
  formatDistanceKm,
  isValidCoordinate,
} from '../utils/geo.js';

function createHospitalMarkerIcon(color = '#02462E', active = false, isDemo = false) {
  const size = active ? 32 : 26;
  const ring = active ? '#FEC700' : isDemo ? '#FDE68A' : '#FFFFFF';
  const symbol = isDemo ? 'D' : '+';
  return L.divIcon({
    className: 'custom-hn-marker',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid ${ring};box-shadow:0 2px 6px rgba(18,33,27,0.28);display:flex;align-items:center;justify-content:center;color:${active ? '#FEC700' : '#ffffff'};font-size:${isDemo ? '11px' : '13px'};font-weight:700;">${symbol}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:22px;height:22px;border-radius:9999px;background:rgba(37,99,235,0.22);"></div>
      <div style="width:12px;height:12px;border-radius:9999px;background:#2563EB;border:2.5px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>
    </div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

function getMarkerStyle(hospital) {
  if (hospital.source === 'DATABASE_DEMO' || hospital.verificationStatus === 'SAMPLE_DEMO') {
    return { color: '#64748B', isDemo: true, sourceLabel: 'Sample Demo' };
  }
  if (hospital.source === 'OSM_OVERPASS' || hospital.verificationStatus === 'OSM_COMMUNITY_DATA') {
    const colorByType = {
      GOVERNMENT: '#0F766E',
      PRIVATE: '#02462E',
      TRUST_CHARITABLE: '#146D4D',
      DIAGNOSTIC_CENTER: '#0369A1',
      CLINIC: '#15803D',
    };
    return {
      color: colorByType[hospital.hospitalType] || '#047857',
      isDemo: false,
      sourceLabel: 'OpenStreetMap',
    };
  }
  return {
    color: '#02462E',
    isDemo: false,
    sourceLabel: hospital.verificationStatus === 'VERIFIED' ? 'Verified Directory' : 'Directory Record',
  };
}

function MapViewportController({ userLocation, radiusKm, selectedHospital }) {
  const map = useMap();

  useEffect(() => {
    if (
      selectedHospital &&
      isValidCoordinate(Number(selectedHospital.latitude), Number(selectedHospital.longitude))
    ) {
      map.flyTo(
        [Number(selectedHospital.latitude), Number(selectedHospital.longitude)],
        Math.max(map.getZoom(), 14),
        { duration: 0.45 }
      );
      return;
    }

    if (
      userLocation &&
      isValidCoordinate(Number(userLocation.lat), Number(userLocation.lon))
    ) {
      const center = L.latLng(Number(userLocation.lat), Number(userLocation.lon));
      if (radiusKm && radiusKm > 0) {
        const bounds = center.toBounds(radiusKm * 2000);
        map.fitBounds(bounds, { padding: [24, 24], maxZoom: 15, animate: true });
      } else {
        map.flyTo([center.lat, center.lng], 13, { duration: 0.5 });
      }
    }
  }, [
    userLocation?.lat,
    userLocation?.lon,
    radiusKm,
    selectedHospital?.id,
    selectedHospital?.latitude,
    selectedHospital?.longitude,
    map,
  ]);

  return null;
}

function MapClickPicker({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active && typeof onPick === 'function') {
        onPick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function HospitalMap({
  hospitals = [],
  selectedHospital = null,
  onSelect,
  userLocation = null,
  radiusKm = null,
  pickMode = false,
  onMapPick = null,
}) {
  const hasUserLocation =
    userLocation && isValidCoordinate(Number(userLocation.lat), Number(userLocation.lon));

  const validHospitals = useMemo(
    () =>
      hospitals.filter(
        (h) =>
          h.latitude !== null &&
          h.latitude !== undefined &&
          h.longitude !== null &&
          h.longitude !== undefined &&
          isValidCoordinate(Number(h.latitude), Number(h.longitude))
      ),
    [hospitals]
  );

  const initialCenter = hasUserLocation
    ? [Number(userLocation.lat), Number(userLocation.lon)]
    : DEFAULT_MAP_CENTER;

  return (
    <div className="space-y-2">
      <div className={`overflow-hidden rounded-lg border bg-subtle h-[380px] sm:h-[440px] lg:h-[520px] relative ${pickMode ? 'border-brand-700 ring-2 ring-brand-700/25 cursor-crosshair' : 'border-line'}`}>
        {pickMode && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] rounded-full bg-brand-700 text-white px-4 py-1.5 text-xs font-medium shadow-pop pointer-events-none">
            Click anywhere on the map to place your location pin
          </div>
        )}
        <MapContainer center={initialCenter} zoom={12} scrollWheelZoom className={`h-full w-full ${pickMode ? 'cursor-crosshair' : ''}`}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickPicker active={pickMode} onPick={onMapPick} />

          <MapViewportController
            userLocation={hasUserLocation ? userLocation : null}
            radiusKm={radiusKm}
            selectedHospital={selectedHospital}
          />

          {hasUserLocation && radiusKm > 0 && (
            <Circle
              center={[Number(userLocation.lat), Number(userLocation.lon)]}
              radius={radiusKm * 1000}
              pathOptions={{
                color: '#02462E',
                weight: 1.5,
                dashArray: '6 6',
                fillColor: '#02462E',
                fillOpacity: 0.06,
              }}
            />
          )}

          {hasUserLocation && userLocation.accuracy > 0 && userLocation.accuracy <= 5000 && (
            <Circle
              center={[Number(userLocation.lat), Number(userLocation.lon)]}
              radius={userLocation.accuracy}
              pathOptions={{
                color: '#2563EB',
                weight: 1,
                fillColor: '#2563EB',
                fillOpacity: 0.12,
              }}
            />
          )}

          {hasUserLocation && (
            <Marker
              position={[Number(userLocation.lat), Number(userLocation.lon)]}
              icon={createUserLocationIcon()}
              zIndexOffset={1000}
            >
              <Popup>
                <div className="min-w-[180px] space-y-1 text-ink">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    {userLocation.mode === 'gps' ? 'Your location (GPS)' : 'Selected area'}
                  </p>
                  {userLocation.label && (
                    <p className="text-xs text-ink-secondary leading-snug">{userLocation.label}</p>
                  )}
                  {userLocation.accuracy != null && (
                    <p className="text-[11px] text-ink-muted">
                      Accuracy: ±{Math.round(userLocation.accuracy)} m
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {validHospitals.map((h) => {
            const isSelected = selectedHospital?.id === h.id;
            const style = getMarkerStyle(h);
            const distLabel = formatDistanceKm(h.distanceKm);
            const directionsUrl =
              h.googleMapsDirectionsUrl ||
              buildGoogleMapsDirectionsUrl(
                h.latitude,
                h.longitude,
                hasUserLocation ? userLocation.lat : null,
                hasUserLocation ? userLocation.lon : null
              );
            const typeLabel = h.hospitalType
              ? HOSPITAL_TYPE_LABELS[h.hospitalType] || h.hospitalType
              : h.osmFacilityTag
                ? h.osmFacilityTag.replace(/_/g, ' ')
                : 'Healthcare facility';

            return (
              <Marker
                key={h.id}
                position={[Number(h.latitude), Number(h.longitude)]}
                icon={createHospitalMarkerIcon(style.color, isSelected, style.isDemo)}
                eventHandlers={{ click: () => onSelect && onSelect(h) }}
              >
                <Popup>
                  <div className="min-w-[210px] space-y-1.5 text-ink">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                        {typeLabel}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          style.isDemo
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-teal-50 text-teal-800'
                        }`}
                      >
                        {style.sourceLabel}
                      </span>
                    </div>
                    <p className="text-sm font-bold leading-snug">{h.name}</p>
                    {(h.address || h.locality || h.city) && (
                      <p className="text-xs text-ink-secondary leading-snug">
                        {h.address || [h.locality, h.city].filter(Boolean).join(', ')}
                      </p>
                    )}
                    {distLabel && (
                      <p className="text-[11px] font-medium text-brand-700">
                        ~{distLabel} away (straight-line)
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {onSelect && (
                        <button
                          type="button"
                          onClick={() => onSelect(h)}
                          className="text-xs font-semibold text-brand-700 underline"
                        >
                          View details
                        </button>
                      )}
                      {directionsUrl && (
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-blue-700 underline"
                        >
                          Get Directions
                        </a>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Compact Map Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-muted px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-blue-100" />
          Your / selected location
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
          Real facility (OpenStreetMap)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500 ring-1 ring-amber-300" />
          Sample Demo directory
        </span>
        {hasUserLocation && radiusKm > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0 w-4 border-t border-dashed border-brand-700" />
            {radiusKm} km radius
          </span>
        )}
      </div>
    </div>
  );
}
