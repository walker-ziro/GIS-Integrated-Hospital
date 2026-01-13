import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Circle,
  useMap,
  Popup,
} from 'react-leaflet';
import L from 'leaflet';

// Custom hospital icon
const createHospitalIcon = () => {
  return L.divIcon({
    className: 'hospital-marker',
    html: '🏥',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

// Custom ambulance icon based on status
const createAmbulanceIcon = (status) => {
  const statusClass = status ? status.toLowerCase().replace('-', '-') : '';
  return L.divIcon({
    className: `ambulance-marker ${statusClass}`,
    html: '🚑',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
};

// Custom hand pointer icon for selected items
const createHandPointerIcon = () => {
  return L.divIcon({
    className: 'hand-pointer-marker',
    html: '<div class="hand-pointer-inner">👇</div>',
    iconSize: [40, 40],
    iconAnchor: [20, 20], // Center of the 40x40 box
    popupAnchor: [0, -40],
  });
};

// Component to handle map view changes
function MapController({ center, selectedHospital, selectedAmbulance, proximityResult }) {
  const map = useMap();
  const lastCenteredHospital = useRef(null);
  const lastCenteredAmbulance = useRef(null);

  useEffect(() => {
    if (proximityResult && proximityResult.type !== 'radius' && proximityResult.hospital && proximityResult.nearestAmbulance) {
      // Create bounds that include both hospital and ambulance
      try {
        const bounds = L.latLngBounds([
          [
            proximityResult.hospital.coordinates.latitude,
            proximityResult.hospital.coordinates.longitude,
          ],
          [
            proximityResult.nearestAmbulance.coordinates.latitude,
            proximityResult.nearestAmbulance.coordinates.longitude,
          ],
        ]);
        map.fitBounds(bounds, { padding: [50, 50] });
        lastCenteredHospital.current = null;
        lastCenteredAmbulance.current = null;
      } catch (e) {
        if (process.env.NODE_ENV === 'development') {
          console.warn("Could not fit bounds for proximity result", e);
        }
      }
    } else if (proximityResult && proximityResult.type === 'radius' && selectedHospital) {
        // For radius, maybe just center on hospital with zoom appropriate for radius
        // Or if we have ambulances, fit bounds to them
        map.setView([selectedHospital.latitude, selectedHospital.longitude], 13);
        lastCenteredHospital.current = null;
    } else if (selectedHospital && lastCenteredHospital.current !== selectedHospital.id) {
      map.setView([selectedHospital.latitude, selectedHospital.longitude], 15);
      lastCenteredHospital.current = selectedHospital.id;
      lastCenteredAmbulance.current = null;
    } else if (selectedAmbulance && lastCenteredAmbulance.current !== selectedAmbulance.id) {
      map.setView([selectedAmbulance.latitude, selectedAmbulance.longitude], 15);
      lastCenteredAmbulance.current = selectedAmbulance.id;
      lastCenteredHospital.current = null;
    }
  }, [map, selectedHospital, selectedAmbulance, proximityResult]);

  return null;
}

function HospitalMap({
  hospitals,
  ambulances,
  selectedHospital,
  selectedAmbulance,
  selectedHospitalCoords,
  selectedAmbulanceCoords,
  onHospitalClick,
  onAmbulanceClick,
  proximityResult,
  showRadius = false,
  radiusMeters = 5000,
  onAmbulanceStatusChange,
}) {
  // NYC center coordinates
  const defaultCenter = [40.7580, -73.9855];

  // Map tiles - using CartoDB Voyager for reliable, clean display
  const mapTileUrl = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

  // Calculate center based on hospitals
  const center = useMemo(() => {
    if (hospitals.length === 0) return defaultCenter;
    const avgLat = hospitals.reduce((sum, h) => sum + parseFloat(h.latitude), 0) / hospitals.length;
    const avgLng = hospitals.reduce((sum, h) => sum + parseFloat(h.longitude), 0) / hospitals.length;
    return [avgLat, avgLng];
  }, [hospitals]);

  // Create polyline coordinates if we have a proximity result
  const polylinePositions = useMemo(() => {
    if (!proximityResult || proximityResult.type === 'radius' || !proximityResult.hospital || !proximityResult.nearestAmbulance) return null;
    return [
      [
        proximityResult.hospital.coordinates.latitude,
        proximityResult.hospital.coordinates.longitude,
      ],
      [
        proximityResult.nearestAmbulance.coordinates.latitude,
        proximityResult.nearestAmbulance.coordinates.longitude,
      ],
    ];
  }, [proximityResult]);

  return (
    <MapContainer
      center={center}
      zoom={13}
      scrollWheelZoom={true}
      className="map-container"
    >
      <TileLayer
        attribution={attribution}
        url={mapTileUrl}
        maxZoom={19}
        minZoom={1}
      />

      <MapController
        center={center}
        selectedHospital={selectedHospital}
        selectedAmbulance={selectedAmbulance}
        proximityResult={proximityResult}
      />

      {/* Radius Circle */}
      {(selectedHospital && ((showRadius) || (proximityResult && proximityResult.type === 'radius'))) && (
        <Circle
          center={[parseFloat(selectedHospital.latitude), parseFloat(selectedHospital.longitude)]}
          radius={proximityResult && proximityResult.type === 'radius' ? proximityResult.radiusMeters : radiusMeters}
          pathOptions={{
            color: '#3498db',
            fillColor: '#3498db',
            fillOpacity: 0.1,
            weight: 2,
          }}
        />
      )}

      {/* Hand Pointer for Selected Hospital */}
      {selectedHospitalCoords && (
        <Marker
          key={`pointer-h-${selectedHospitalCoords.latitude}-${selectedHospitalCoords.longitude}`}
          position={[parseFloat(selectedHospitalCoords.latitude), parseFloat(selectedHospitalCoords.longitude)]}
          icon={createHandPointerIcon()}
          zIndexOffset={1000}
        />
      )}

      {/* Hand Pointer for Selected Ambulance */}
      {selectedAmbulanceCoords && (
        <Marker
          key={`pointer-a-${selectedAmbulanceCoords.latitude}-${selectedAmbulanceCoords.longitude}`}
          position={[parseFloat(selectedAmbulanceCoords.latitude), parseFloat(selectedAmbulanceCoords.longitude)]}
          icon={createHandPointerIcon()}
          zIndexOffset={1000}
        />
      )}

      {/* Hospital Markers */}
      {hospitals.map((hospital) => {
        return (
          <Marker
            key={`hospital-${hospital.id}`}
            position={[parseFloat(hospital.latitude), parseFloat(hospital.longitude)]}
            icon={createHospitalIcon()}
            eventHandlers={{
              click: () => onHospitalClick(hospital),
            }}
          />
        );
      })}

      {/* Ambulance Markers */}
      {ambulances.map((ambulance) => {
        return (
          <Marker
            key={`ambulance-${ambulance.id}`}
            position={[parseFloat(ambulance.latitude), parseFloat(ambulance.longitude)]}
            icon={createAmbulanceIcon(ambulance.status)}
            eventHandlers={{
              click: () => onAmbulanceClick && onAmbulanceClick(ambulance),
            }}
          >
            {onAmbulanceStatusChange && (
              <Popup>
                <div style={{ minWidth: '150px' }}>
                  <h4 style={{ marginBottom: '0.5rem' }}>🚑 {ambulance.unit_number}</h4>
                  <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                    Current: <strong>{ambulance.status}</strong>
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <button 
                      className="popup-btn" 
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', background: '#27ae60' }}
                      onClick={() => onAmbulanceStatusChange(ambulance.id, 'available')}
                      disabled={ambulance.status === 'available'}
                    >
                      Set Available
                    </button>
                    <button 
                      className="popup-btn" 
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', background: '#f39c12' }}
                      onClick={() => onAmbulanceStatusChange(ambulance.id, 'en-route')}
                      disabled={ambulance.status === 'en-route'}
                    >
                      Set En-Route
                    </button>
                    <button 
                      className="popup-btn" 
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', background: '#e74c3c' }}
                      onClick={() => onAmbulanceStatusChange(ambulance.id, 'busy')}
                      disabled={ambulance.status === 'busy'}
                    >
                      Set Busy
                    </button>
                  </div>
                </div>
              </Popup>
            )}
          </Marker>
        );
      })}

      {/* Proximity Line */}
      {polylinePositions && (
        <Polyline
          positions={polylinePositions}
          pathOptions={{
            color: '#3498db',
            weight: 4,
            opacity: 0.8,
            dashArray: '10, 10',
          }}
        />
      )}
    </MapContainer>
  );
}

export default HospitalMap;
