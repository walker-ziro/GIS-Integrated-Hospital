import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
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

// Component to handle map view changes
function MapController({ center, selectedHospital, proximityResult }) {
  const map = useMap();

  useEffect(() => {
    if (proximityResult) {
      // Create bounds that include both hospital and ambulance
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
    } else if (selectedHospital) {
      map.setView([selectedHospital.latitude, selectedHospital.longitude], 15);
    }
  }, [map, selectedHospital, proximityResult]);

  return null;
}

function HospitalMap({
  hospitals,
  ambulances,
  selectedHospital,
  onHospitalClick,
  proximityResult,
  showRadius = false,
  radiusMeters = 5000,
  theme = 'light',
}) {
  // NYC center coordinates
  const defaultCenter = [40.7580, -73.9855];

  // Map tiles based on theme - using more reliable tile providers
  const mapTileUrl = theme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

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
    if (!proximityResult) return null;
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
        key={theme}
        attribution={attribution}
        url={mapTileUrl}
        maxZoom={19}
        minZoom={1}
      />

      <MapController
        center={center}
        selectedHospital={selectedHospital}
        proximityResult={proximityResult}
      />

      {/* Radius Circle */}
      {showRadius && selectedHospital && (
        <Circle
          center={[parseFloat(selectedHospital.latitude), parseFloat(selectedHospital.longitude)]}
          radius={radiusMeters}
          pathOptions={{
            color: '#3498db',
            fillColor: '#3498db',
            fillOpacity: 0.1,
            weight: 2,
          }}
        />
      )}

      {/* Hospital Markers */}
      {hospitals.map((hospital) => (
        <Marker
          key={`hospital-${hospital.id}`}
          position={[parseFloat(hospital.latitude), parseFloat(hospital.longitude)]}
          icon={createHospitalIcon()}
          eventHandlers={{
            click: () => onHospitalClick(hospital),
          }}
        >
          <Popup>
            <div className="popup-content">
              <h4>{hospital.name}</h4>
              <p>📍 {hospital.address}</p>
              <p>🛏️ Capacity: {hospital.capacity} beds</p>
              <p>
                🚨 Emergency:{' '}
                {hospital.emergency_services ? (
                  <span style={{ color: '#27ae60' }}>Yes</span>
                ) : (
                  <span style={{ color: '#e74c3c' }}>No</span>
                )}
              </p>
              <button
                className="popup-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onHospitalClick(hospital);
                }}
              >
                Find Nearest Ambulance
              </button>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* Ambulance Markers */}
      {ambulances.map((ambulance) => (
        <Marker
          key={`ambulance-${ambulance.id}`}
          position={[parseFloat(ambulance.latitude), parseFloat(ambulance.longitude)]}
          icon={createAmbulanceIcon(ambulance.status)}
        >
          <Popup>
            <div className="popup-content">
              <h4>🚑 {ambulance.unit_number}</h4>
              <p>
                Status:{' '}
                <span className={`status-badge status-${ambulance.status}`}>
                  {ambulance.status}
                </span>
              </p>
              <p>
                📍 {parseFloat(ambulance.latitude).toFixed(4)},{' '}
                {parseFloat(ambulance.longitude).toFixed(4)}
              </p>
              <p>
                🕐 Updated:{' '}
                {new Date(ambulance.last_updated).toLocaleTimeString()}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}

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
