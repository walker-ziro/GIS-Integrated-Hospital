const db = require('./index');
require('dotenv').config();

// Mock hospital data - 10 hospitals in New York City area
const hospitals = [
  {
    name: 'NewYork-Presbyterian Hospital',
    address: '525 East 68th Street, New York, NY 10065',
    longitude: -73.9549,
    latitude: 40.7649,
    capacity: 2600,
    emergency_services: true
  },
  {
    name: 'Mount Sinai Hospital',
    address: '1 Gustave L. Levy Place, New York, NY 10029',
    longitude: -73.9526,
    latitude: 40.7903,
    capacity: 1171,
    emergency_services: true
  },
  {
    name: 'NYU Langone Health',
    address: '550 First Avenue, New York, NY 10016',
    longitude: -73.9739,
    latitude: 40.7421,
    capacity: 1069,
    emergency_services: true
  },
  {
    name: 'Bellevue Hospital Center',
    address: '462 First Avenue, New York, NY 10016',
    longitude: -73.9752,
    latitude: 40.7390,
    capacity: 844,
    emergency_services: true
  },
  {
    name: 'Lenox Hill Hospital',
    address: '100 East 77th Street, New York, NY 10075',
    longitude: -73.9595,
    latitude: 40.7736,
    capacity: 652,
    emergency_services: true
  },
  {
    name: 'Hospital for Special Surgery',
    address: '535 East 70th Street, New York, NY 10021',
    longitude: -73.9534,
    latitude: 40.7647,
    capacity: 215,
    emergency_services: false
  },
  {
    name: 'Memorial Sloan Kettering',
    address: '1275 York Avenue, New York, NY 10065',
    longitude: -73.9565,
    latitude: 40.7645,
    capacity: 514,
    emergency_services: true
  },
  {
    name: 'NYC Health + Hospitals/Harlem',
    address: '506 Lenox Avenue, New York, NY 10037',
    longitude: -73.9397,
    latitude: 40.8146,
    capacity: 286,
    emergency_services: true
  },
  {
    name: 'Metropolitan Hospital Center',
    address: '1901 First Avenue, New York, NY 10029',
    longitude: -73.9428,
    latitude: 40.7853,
    capacity: 338,
    emergency_services: true
  },
  {
    name: 'St. Luke\'s Hospital',
    address: '1111 Amsterdam Avenue, New York, NY 10025',
    longitude: -73.9621,
    latitude: 40.8024,
    capacity: 524,
    emergency_services: true
  }
];

// Mock ambulance data - 5 ambulances
const ambulances = [
  {
    unit_number: 'AMB-001',
    status: 'available',
    longitude: -73.9680,
    latitude: 40.7580
  },
  {
    unit_number: 'AMB-002',
    status: 'available',
    longitude: -73.9450,
    latitude: 40.7820
  },
  {
    unit_number: 'AMB-003',
    status: 'en-route',
    longitude: -73.9720,
    latitude: 40.7450
  },
  {
    unit_number: 'AMB-004',
    status: 'available',
    longitude: -73.9380,
    latitude: 40.8050
  },
  {
    unit_number: 'AMB-005',
    status: 'available',
    longitude: -73.9550,
    latitude: 40.7700
  }
];

async function seed() {
  try {
    console.log('Starting database seeding...');

    // Clear existing data
    await db.query('TRUNCATE TABLE hospitals RESTART IDENTITY CASCADE');
    await db.query('TRUNCATE TABLE ambulances RESTART IDENTITY CASCADE');
    console.log('Cleared existing data');

    // Insert hospitals
    for (const hospital of hospitals) {
      await db.query(
        `INSERT INTO hospitals (name, address, location, capacity, emergency_services)
         VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, $5, $6)`,
        [hospital.name, hospital.address, hospital.longitude, hospital.latitude, hospital.capacity, hospital.emergency_services]
      );
    }
    console.log(`Inserted ${hospitals.length} hospitals`);

    // Insert ambulances
    for (const ambulance of ambulances) {
      await db.query(
        `INSERT INTO ambulances (unit_number, status, location)
         VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography)`,
        [ambulance.unit_number, ambulance.status, ambulance.longitude, ambulance.latitude]
      );
    }
    console.log(`Inserted ${ambulances.length} ambulances`);

    console.log('Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
