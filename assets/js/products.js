/**
 * DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES
 * Engineering Services, Rewinding, Installations, Architectural Lighting & Power Solutions Catalog
 * Address: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */

const DELAW_CATEGORIES = [
  {
    id: 'motor-rewinding',
    name: 'Motor Rewinding & Coil Repairs',
    subtitle: 'Single & Three-Phase Stator, Rotor & Armature Rewinding',
    bannerImg: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
    accent: '#10243A',
    badge: 'Core Specialty',
    layoutStyle: 'grid',
    desc: 'Precision copper coil rewinding, varnish baking, insulation testing, bearing replacement, and load balancing for industrial and domestic electric motors.'
  },
  {
    id: 'electrical-installations',
    name: 'Electrical Installations & Wiring',
    subtitle: 'Surface & Conduit Wiring, Changeover Panels & Load Audits',
    bannerImg: 'public/assets/aistudio/IMG-20261212-WA0053_e3129490.jpg',
    accent: '#1B3654',
    badge: 'Field Wiring',
    layoutStyle: 'editorial',
    desc: 'Safe residential, commercial, and factory surface/conduit electrical wiring, distribution board installation, earthing, NEPA bypass, and changeover switchgear.'
  },
  {
    id: 'architectural-pop-lighting',
    name: 'Architectural & POP LED Lighting',
    subtitle: 'Linear POP Profiles, Cove Strips, Chandeliers & Track Lights',
    bannerImg: 'public/assets/aistudio/IMG-20261212-WA0066_77e2ef40.jpg',
    accent: '#F28C28',
    badge: 'Lighting Finishing',
    layoutStyle: 'showcase',
    desc: 'Custom POP ceiling linear strip lighting, concealed warm/cool cove illumination, backlit TV walls, crystal chandeliers, vanity mirrors, and under-cabinet LEDs.'
  },
  {
    id: 'industrial-engineering',
    name: 'Industrial Electrical Engineering',
    subtitle: '100A Switchgear, Control Panels, Contactors & 3-Phase Plants',
    bannerImg: 'public/assets/aistudio/IMG-20261212-WA0059_f711180f.jpg',
    accent: '#F28C28',
    badge: 'Industrial Power',
    layoutStyle: 'showcase',
    desc: 'Motor control center (MCC) troubleshooting, 100A 3-phase knife isolators, contactor/overload relay replacements, voltage stabilizers, and factory automation panels.'
  },
  {
    id: 'solar-inverter-systems',
    name: 'Solar & Inverter Systems',
    subtitle: 'Hybrid Inverters, LiFePO4 Power Walls & Multi-Bank Arrays',
    bannerImg: 'public/assets/aistudio/IMG-20261212-WA0068_fee812e8.jpg',
    accent: '#10243A',
    badge: 'Clean Energy',
    layoutStyle: 'cards',
    desc: 'Complete DELAW Solar Engineering sizing, rooftop solar panel mounting, hybrid inverter setup, LiFePO4/Gel battery banks, fire suppression balls, and energy audits.'
  },
  {
    id: 'water-pumps-motors',
    name: 'Water Pumps & Pressure Systems',
    subtitle: 'Surface Pumps, Submersible Motors & Air Compressors',
    bannerImg: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
    accent: '#0369A1',
    badge: 'Pump Specialists',
    layoutStyle: 'grid',
    desc: 'Mechanical seal replacement, capacitor diagnostics, motor rewinding, and pressure switch calibration for surface pumps, borehole pumps, and compressors.'
  },
  {
    id: 'generator-servicing',
    name: 'Generator Repair & Servicing',
    subtitle: 'Gas & Petrol Generator Alternators, AVR & Electrical Faults',
    bannerImg: 'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
    accent: '#B45309',
    badge: 'Power Backup',
    layoutStyle: 'split',
    desc: 'Gas and petrol generator diagnostics, alternator copper rewinding, AVR voltage regulation, starter circuits, and preventive engine servicing.'
  },
  {
    id: 'appliance-heating-repairs',
    name: 'Appliance & Heating Repairs',
    subtitle: 'Cookers, Microwaves, Baking Ovens, Air Fryers, Fans & Irons',
    bannerImg: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg',
    accent: '#334155',
    badge: 'Precision Bench',
    layoutStyle: 'grid',
    desc: 'Workshop and on-site repair for electric & gas cookers, microwave & baking ovens, air fryers, induction cookers, toasters, standing/ceiling fans, and electric irons.'
  },
  {
    id: 'washing-machine-service',
    name: 'Washing Machine Maintenance',
    subtitle: 'Domestic & Commercial Laundry Drum, Motor & PCB Repair',
    bannerImg: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp',
    accent: '#0F172A',
    badge: 'Appliance Care',
    layoutStyle: 'cards',
    desc: 'Complete troubleshooting of front-load and top-load washing machines: drain pumps, drive belts, spin motors, door locks, and control boards.'
  }
];

const DELAW_PRODUCTS = [
  // 1. MOTOR REWINDING & COIL REPAIRS
  {
    id: 'dl-rw-01',
    name: '3-Phase Industrial Electric Motor Rewinding & Load Testing',
    category: 'Motor Rewinding & Coil Repairs',
    type: 'Industrial Rewinding Service',
    price: 85000,
    originalPrice: 105000,
    member: 78000,
    img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
    gallery: [
      'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
      'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg'
    ],
    desc: 'Full stripping, Class-F enamelled copper wire rewinding, insulating varnish curing, bearing replacement, and Megger insulation testing for 3-phase industrial motors.',
    sizes: ['1HP – 5HP', '7.5HP – 15HP', '20HP+ Industrial Quote'],
    colors: [{ name: 'Class-F Copper Winding', hex: '#F28C28' }],
    availability: 'Workshop & On-Site Pickup',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 218,
    rating: 5.0,
    fabric: 'Class-F Thermal Enamelled Copper & Nomex Slot Insulation',
    fit: 'Factories, Mills, Cold Rooms & Industrial Plants',
    care: '6-month winding workmanship warranty; keep cooling fan intake clear'
  },
  {
    id: 'dl-rw-02',
    name: 'Single-Phase Stator Coil Rewinding & Capacitor Replacement',
    category: 'Motor Rewinding & Coil Repairs',
    type: 'Coil Rewinding Service',
    price: 35000,
    originalPrice: 45000,
    member: 32000,
    img: 'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
      'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg'
    ],
    desc: 'Precision single-phase electric motor coil rewinding with thermal protector reset, new start/run capacitors, and shaft bearing lubrication.',
    sizes: ['0.5HP – 1HP', '1.5HP – 2HP', '3HP Heavy Duty'],
    colors: [{ name: 'Standard Copper Spec', hex: '#B45309' }],
    availability: '24–48h Turnaround',
    isNewArrival: false,
    isBestSeller: true,
    featured: true,
    salesCount: 312,
    rating: 4.9,
    fabric: 'High-Conductivity Pure Copper Winding',
    fit: 'Domestic Pumps, Workshop Grinders & Commercial Machines',
    care: 'Use rated voltage stabilizer on fluctuating mains'
  },

  // 2. ELECTRICAL INSTALLATIONS & WIRING
  {
    id: 'dl-el-01',
    name: 'Full Building Electrical Wiring & Circuitry (Surface & Conduit)',
    category: 'Electrical Installations & Wiring',
    type: 'Building Electrical Engineering',
    price: 150000,
    originalPrice: 185000,
    member: 140000,
    img: 'public/assets/aistudio/inverter__12__2b892944.jpg',
    gallery: [
      'public/assets/aistudio/inverter__12__2b892944.jpg',
      'public/assets/aistudio/inverter__2__fe0c8ae0.jpg'
    ],
    desc: 'End-to-end surface and concealed conduit electrical wiring for apartments, offices, shops, and industrial workshops across Ekiti, Lagos, and Ogun State.',
    sizes: ['2–3 Bedroom Unit', 'Commercial Plaza / Shop', 'Site Survey Quote'],
    colors: [{ name: 'Nigerian Cable Spec (Coleman/Kabelmetal)', hex: '#10243A' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 185,
    rating: 5.0,
    fabric: 'Pure Copper Armored & PVC Conduit Cabling',
    fit: 'New Builds, Renovations & Fault Rewiring',
    care: 'Annual earth resistance & breaker trip inspection'
  },
  {
    id: 'dl-el-02',
    name: 'Distribution Board (DB) Dressing, Changeover & NEPA Bypass Panel',
    category: 'Electrical Installations & Wiring',
    type: 'Distribution & Protection',
    price: 65000,
    originalPrice: 80000,
    member: 60000,
    img: 'public/assets/aistudio/IMG-20261212-WA0053_e3129490.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0053_e3129490.jpg',
      'public/assets/aistudio/inverter__19__fb494a39.jpg'
    ],
    desc: 'Clean PVC trunked distribution board installation with labeled orange changeover switches, NEPA bypass isolators, surge protection, and rated MCB breakers.',
    sizes: ['Single-Phase 6-Way', 'Three-Phase Industrial DB'],
    colors: [{ name: 'DIN Breaker Assembly', hex: '#1B3654' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 140,
    rating: 4.9,
    fabric: 'Surge Guard + MCB / RCCB Breakers',
    fit: 'Homes, Offices, Churches & Shops',
    care: 'Verify digital under/over-voltage cutoff thresholds quarterly'
  },
  {
    id: 'dl-el-03',
    name: 'Emergency Electrical Troubleshooting & Fault Tracing Callout',
    category: 'Electrical Installations & Wiring',
    type: 'Diagnostics & Repair',
    price: 20000,
    originalPrice: 25000,
    member: 18000,
    img: 'public/assets/aistudio/inverter__11__e72c40cc.jpg',
    gallery: [
      'public/assets/aistudio/inverter__11__e72c40cc.jpg',
      'public/assets/aistudio/inverter__19__fb494a39.jpg'
    ],
    desc: 'Rapid troubleshooting for earth leakage, breaker tripping, burnt socket circuits, phase loss, and partial power blackouts across Ogun, Lagos & Ekiti.',
    sizes: ['Ogun / Sango Ota Zone', 'Lagos Metro Zone', 'Ekiti / Nationwide'],
    colors: [{ name: 'Diagnostic Dispatch', hex: '#F28C28' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: false,
    isBestSeller: true,
    featured: false,
    salesCount: 410,
    rating: 5.0,
    fabric: 'Fluke/Digital Clamp Diagnostics & Thermal Inspection',
    fit: 'Residential & Commercial Emergencies',
    care: 'Includes written fault root-cause summary'
  },
  {
    id: 'dl-el-04',
    name: 'Digital Voltage-Current Display DB & Itel Smart Backup Wiring',
    category: 'Electrical Installations & Wiring',
    type: 'Smart Metered Distribution',
    price: 58000,
    originalPrice: 72000,
    member: 54000,
    img: 'public/assets/aistudio/IMG-20261212-WA0036_2e413c06.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0036_2e413c06.jpg',
      'public/assets/aistudio/inverter__19__fb494a39.jpg'
    ],
    desc: 'Wall-mounted distribution box installation with live digital voltage/current display protection and sleek concealed conduit routing for compact inverters.',
    sizes: ['2kVA–3.5kVA Home Setup', '5kVA Apartment Setup'],
    colors: [{ name: 'Metered PVC Trunking', hex: '#10243A' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: false,
    featured: false,
    salesCount: 92,
    rating: 4.9,
    fabric: 'Digital VA Protector + Flame-Retardant Conduit',
    fit: 'Modern Flats, Clinics & Offices',
    care: 'Monitor digital voltage cutoffs during grid spikes'
  },

  // 3. ARCHITECTURAL & POP LED LIGHTING
  {
    id: 'dl-lt-01',
    name: 'Recessed Linear POP Ceiling LED Profile & Warm Cove Illumination',
    category: 'Architectural & POP LED Lighting',
    type: 'POP & Linear LED Wiring',
    price: 95000,
    originalPrice: 115000,
    member: 88000,
    img: 'public/assets/aistudio/IMG-20261212-WA0045_3944d64d.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0045_3944d64d.jpg',
      'public/assets/aistudio/IMG-20261212-WA0040_66452b7c.jpg',
      'public/assets/aistudio/IMG-20261212-WA0066_77e2ef40.jpg',
      'public/assets/aistudio/IMG-20261212-WA0054_2054a50b.jpg',
      'public/assets/aistudio/IMG-20261212-WA0042_49a430f9.jpg',
      'public/assets/aistudio/IMG-20261212-WA0046_1__1_0224d63a.jpg'
    ],
    desc: 'Architectural POP ceiling electrical layout combining cool white linear aluminum LED channels, warm gold cove strips, recessed spot downlights, and dual-zone switching.',
    sizes: ['Living Room / Lounge', 'Full 3-Bed Apartment', 'Hotel / Lobby Spec'],
    colors: [{ name: 'Warm 3000K + Cool 6000K LED', hex: '#F28C28' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 164,
    rating: 5.0,
    fabric: 'Aluminum LED Channels, Surge-Safe Drivers & Concealed Conduit',
    fit: 'New Apartments, Duplexes, Lounges & Hallways',
    care: 'Accessible ceiling void drivers with overload protection'
  },
  {
    id: 'dl-lt-02',
    name: 'Feature TV Wall Backlit LED, Skirting Strips & AC Point Finishing',
    category: 'Architectural & POP LED Lighting',
    type: 'Feature Wall & Interior Fit-Out',
    price: 72000,
    originalPrice: 90000,
    member: 66000,
    img: 'public/assets/aistudio/IMG-20261212-WA0051_618cda3e.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0051_618cda3e.jpg',
      'public/assets/aistudio/IMG-20261212-WA0047_a059266d.jpg',
      'public/assets/aistudio/IMG-20261212-WA0060_abdd49f2.jpg'
    ],
    desc: 'Concealed fluted wood & marble TV wall backlighting, floor skirting LEDs, under-cabinet kitchen hob downlights, and hidden socket/HVAC terminations.',
    sizes: ['TV Console Wall', 'Kitchen + Lounge Combo', 'Boutique Fit-Out'],
    colors: [{ name: 'Warm Architectural Amber', hex: '#D97415' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 118,
    rating: 5.0,
    fabric: '24V Flicker-Free LED Drivers & Concealed Media Conduits',
    fit: 'Media Walls, Kitchens, Salons & Showrooms',
    care: 'Dedicated wall dimmer and isolator switch control'
  },
  {
    id: 'dl-lt-03',
    name: 'Chandelier Rigging, Boutique Vanity Mirrors & Track Spotlighting',
    category: 'Architectural & POP LED Lighting',
    type: 'Commercial & Luxury Lighting',
    price: 48000,
    originalPrice: 60000,
    member: 44000,
    img: 'public/assets/aistudio/IMG-20261212-WA0050_b0f0c4b6.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0050_b0f0c4b6.jpg',
      'public/assets/aistudio/IMG-20261212-WA0056_6b154685.jpg',
      'public/assets/aistudio/IMG-20261212-WA0066_77e2ef40.jpg'
    ],
    desc: 'Heavy chandelier ceiling anchoring, multi-circuit geometric pendant installation, boutique track rail spots, and illuminated display shelf & mirror LED wiring.',
    sizes: ['Single Chandelier + Spots', 'Retail / Salon Lighting Studio'],
    colors: [{ name: 'Studio Daylight & Warm Brass', hex: '#10243A' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: false,
    featured: false,
    salesCount: 95,
    rating: 4.9,
    fabric: 'Reinforced Anchors & High-CRI Track Fixtures',
    fit: 'Living Rooms, Salons, Studios & Retail Stores',
    care: 'Balanced load separation from high-draw socket rings'
  },

  // 4. INDUSTRIAL ELECTRICAL ENGINEERING
  {
    id: 'dl-in-01',
    name: 'Industrial Motor Control Panel Wiring & Contactor Maintenance',
    category: 'Industrial Electrical Engineering',
    type: 'Control Panel Engineering',
    price: 120000,
    originalPrice: 145000,
    member: 110000,
    img: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
    gallery: [
      'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
      'public/assets/aistudio/inverter__10__2d567975.jpg'
    ],
    desc: 'Design, wiring, and field servicing of Direct-On-Line (DOL), Star-Delta starters, contactor racks, emergency stops, and thermal overload protection boxes.',
    sizes: ['Single Motor Panel', 'Multi-Pump Control Cabinet', 'Factory Audit'],
    colors: [{ name: 'Industrial Enclosure Grey', hex: '#697586' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 128,
    rating: 5.0,
    fabric: 'IP65 Control Enclosures & DIN Rail Contactors',
    fit: 'Water Plants, Bakeries, Factories & Farms',
    care: '6-month contactor contact cleaning schedule'
  },
  {
    id: 'dl-in-02',
    name: 'Voltage Stabilizers & Power Control Systems Calibration & Repair',
    category: 'Industrial Electrical Engineering',
    type: 'Voltage Protection',
    price: 25000,
    originalPrice: 32000,
    member: 22500,
    img: 'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg',
      'public/assets/aistudio/inverter__10__2d567975.jpg'
    ],
    desc: 'Relay board servicing, servo motor calibration, carbon brush replacement, and transformer coil rewinding for 2kVA–30kVA voltage stabilizers.',
    sizes: ['2kVA – 5kVA Home', '10kVA – 30kVA Three-Phase'],
    colors: [{ name: 'Servo & Relay Stabilizers', hex: '#10243A' }],
    availability: 'Workshop Repair',
    isNewArrival: false,
    isBestSeller: false,
    featured: false,
    salesCount: 162,
    rating: 4.8,
    fabric: 'Servo Motor & Copper Toroidal Coils',
    fit: 'AC Circuits, Cold Rooms, Medical Equipment & Homes',
    care: 'Inspect carbon brush wear every 12 months'
  },
  {
    id: 'dl-in-03',
    name: '100A Three-Phase Knife Isolator Switchgear & Copper Busbar Panel',
    category: 'Industrial Electrical Engineering',
    type: 'Heavy Switchgear & Busbars',
    price: 135000,
    originalPrice: 165000,
    member: 125000,
    img: 'public/assets/aistudio/IMG-20261212-WA0059_f711180f.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0059_f711180f.jpg',
      'public/assets/aistudio/inverter__2__fe0c8ae0.jpg'
    ],
    desc: 'Heavy-duty 100A three-phase isolation switch installation wired cleanly with brass lugs, copper busbars, and dedicated 30A/63A sub-circuit breakers.',
    sizes: ['100A 3-Phase Panel', '200A Factory Mains Upgrade'],
    colors: [{ name: 'Heavy Copper Busbar', hex: '#B45309' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 84,
    rating: 5.0,
    fabric: '100A Industrial Knife Switch & Copper Busbars',
    fit: 'Factories, Hotels, Workshops & Commercial Plazas',
    care: 'Torque-check feeder lugs every 12 months'
  },

  // 5. SOLAR & INVERTER SYSTEMS
  {
    id: 'dl-sl-01',
    name: 'Residential 3.5kVA – 5kVA Hybrid Solar Inverter & Lithium System',
    category: 'Solar & Inverter Systems',
    type: 'Solar + Lithium Backup',
    price: 1850000,
    originalPrice: 2100000,
    member: 1760000,
    img: 'public/assets/aistudio/inverter__5__a660e573.jpg',
    gallery: [
      'public/assets/aistudio/inverter__5__a660e573.jpg',
      'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
      'public/assets/aistudio/inverter__6__cb94a119.jpg',
      'public/assets/aistudio/IMG-20261212-WA0044_aaa5003b.jpg'
    ],
    desc: 'Clean wall-mounted hybrid solar inverter paired with 25.6V/51.2V LiFePO4 lithium battery storage, DC/AC surge DB box, isolator switch, and fire-safety ball.',
    sizes: ['3.5kVA / 2.5kWh', '5kVA / 5kWh', '5kVA / 10kWh'],
    colors: [{ name: 'Ecolion / Felicity / Codi Spec', hex: '#F28C28' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 274,
    rating: 5.0,
    fabric: 'LiFePO4 Lithium Storage + MPPT Pure Sine Inverter',
    fit: 'Apartments, Duplexes, Clinics & Pharmacies',
    care: '1-year workmanship guarantee + OEM manufacturer warranty'
  },
  {
    id: 'dl-sl-02',
    name: 'Rooftop Solar Panel Array Mounting & Hybrid PV Integration',
    category: 'Solar & Inverter Systems',
    type: 'PV Array & Commissioning',
    price: 1250000,
    originalPrice: 1450000,
    member: 1180000,
    img: 'public/assets/aistudio/solar-panel__2__5c6426bd.jpg',
    gallery: [
      'public/assets/aistudio/solar-panel__2__5c6426bd.jpg',
      'public/assets/aistudio/solar-panel__1__b3df6c50.jpg'
    ],
    desc: 'Aluminum rail rooftop monocrystalline solar panel mounting, MC4 weatherproof cabling, DC surge arrestor, and full inverter commissioning.',
    sizes: ['4-Panel Array', '8-Panel Array', '16-Panel Commercial'],
    colors: [{ name: 'Monocrystalline Half-Cut', hex: '#10243A' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 158,
    rating: 4.9,
    fabric: 'Anodized Aluminum Rails & 6mm Solar PV Cable',
    fit: 'Off-Grid & Hybrid Residential Roofs',
    care: 'Rinse panel glass dust seasonally for peak harvest'
  },
  {
    id: 'dl-sl-03',
    name: 'Dual Felicity Hybrid Inverters & Triple LiFePO4 Tower Bank',
    category: 'Solar & Inverter Systems',
    type: 'Heavy Duty Backup',
    price: 4950000,
    originalPrice: 5450000,
    member: 4700000,
    img: 'public/assets/aistudio/IMG-20261212-WA0068_fee812e8.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0068_fee812e8.jpg',
      'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
      'public/assets/aistudio/IMG-20261212-WA0035_80d42ad4.jpg'
    ],
    desc: 'High-output dual Felicity hybrid inverter architecture wired into triple floor-standing LiFePO4 battery towers, changeover switchboard, and full load balancing.',
    sizes: ['10kVA / 15kWh', '12kVA / 30kWh'],
    colors: [{ name: 'Felicity Solar White', hex: '#FFFFFF' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 94,
    rating: 5.0,
    fabric: 'LiFePO4 Parallel Towers + Changeover DB',
    fit: 'Large Residences, Hotels & Workstations',
    care: 'Includes full load balancing walkthrough'
  },
  {
    id: 'dl-sl-04',
    name: 'Energy Audit, Inverter Repair & Battery Health Diagnostics',
    category: 'Solar & Inverter Systems',
    type: 'Solar Maintenance & Audit',
    price: 25000,
    originalPrice: 35000,
    member: 22000,
    img: 'public/assets/aistudio/inverter__7__0c6eb450.jpg',
    gallery: [
      'public/assets/aistudio/inverter__7__0c6eb450.jpg',
      'public/assets/aistudio/inverter__8__7df3c8ee.jpg',
      'public/assets/aistudio/solar4_dabd6238.jpg',
      'public/assets/aistudio/IMG-20261212-WA0049_3c2f1bbf.jpg'
    ],
    desc: 'Load sizing calculation, solar inverter fault code diagnosis, MOSFET board repair, MPPT firmware calibration, and gel/lithium battery cell balancing.',
    sizes: ['Site Energy Audit', 'Bench Inverter Repair'],
    colors: [{ name: 'Engineering Inspection', hex: '#1B3654' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: false,
    isBestSeller: false,
    featured: false,
    salesCount: 205,
    rating: 4.9,
    fabric: 'Battery Load Analyzer & PV String Testing',
    fit: 'Existing Solar & Inverter Owners',
    care: 'Receive written kW/kWh sizing & upgrade sheet'
  },
  {
    id: 'dl-sl-05',
    name: 'Africell Twin Wall Lithium & Fire-Protected Hybrid Inverter Package',
    category: 'Solar & Inverter Systems',
    type: 'Fire-Safe Lithium System',
    price: 3650000,
    originalPrice: 3980000,
    member: 3480000,
    img: 'public/assets/aistudio/IMG-20261212-WA0043_8abe3e04.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0043_8abe3e04.jpg',
      'public/assets/aistudio/IMG-20261212-WA0039_50083be4.jpg',
      'public/assets/aistudio/IMG-20261212-WA0041_a815cc53.jpg'
    ],
    desc: 'Twin floor-standing Africell lithium battery cabinets paired with high-frequency hybrid inverter, DC/AC breaker trunking, and dual AFO fire-suppression safety balls.',
    sizes: ['5kVA / 10kWh Twin', '8kVA / 15kWh Twin'],
    colors: [{ name: 'Africell Blue & White', hex: '#0369A1' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 78,
    rating: 5.0,
    fabric: 'Dual Africell LiFePO4 + AFO Automatic Fire Balls',
    fit: 'Duplexes, Pharmacies, Labs & Suites',
    care: 'Thermal & BMS communication verification included'
  },
  {
    id: 'dl-sl-06',
    name: 'LuxPowerTek 48V Hybrid Inverter & Lvtopsun 51.2V LiFePO4 Power Wall',
    category: 'Solar & Inverter Systems',
    type: 'Smart Hybrid Energy Wall',
    price: 2950000,
    originalPrice: 3300000,
    member: 2800000,
    img: 'public/assets/aistudio/IMG-20261212-WA0058_bb211c8d.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0058_bb211c8d.jpg',
      'public/assets/aistudio/IMG-20261212-WA0064_267d3892.jpg'
    ],
    desc: 'Precision LuxPowerTek inverter commissioned with Lvtopsun 51.2V LiFePO4 power wall, rotary isolator, and smart Wi-Fi energy monitoring.',
    sizes: ['5kVA / 5.12kWh', '6kVA / 10.24kWh'],
    colors: [{ name: 'LuxPower + Lvtopsun Spec', hex: '#10243A' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 112,
    rating: 5.0,
    fabric: 'LuxPowerTek Hybrid + Lvtopsun 51.2V BMS Storage',
    fit: 'Smart Homes, Studios & Executive Offices',
    care: 'App telemetry setup included at handover'
  },
  {
    id: 'dl-sl-07',
    name: 'Commercial 6-Inverter Multi-Bank Solar & Backup Power Plant Wall',
    category: 'Solar & Inverter Systems',
    type: 'Industrial Multi-Bank Array',
    price: 8900000,
    originalPrice: 9800000,
    member: 8450000,
    img: 'public/assets/aistudio/IMG-20261212-WA0070_74d0477e.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0070_74d0477e.jpg',
      'public/assets/aistudio/inverter__15__b7af1298.jpg'
    ],
    desc: 'Multi-unit commercial inverter wall array integrating synchronized Green Energy and Felicity Solar hybrid banks for continuous heavy-load operation.',
    sizes: ['20kVA Multi-Bank', '30kVA+ Commercial Quote'],
    colors: [{ name: 'Commercial Multi-Bank', hex: '#F28C28' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: false,
    featured: true,
    salesCount: 41,
    rating: 5.0,
    fabric: 'Synchronized Multi-Inverter Copper Busbar Rack',
    fit: 'Factories, Estates, Plazas & Supermarkets',
    care: 'Custom engineering load study prior to installation'
  },
  {
    id: 'dl-sl-08',
    name: 'Starter MPPT Solar Inverter & 200Ah–220Ah Tubular/Gel Package',
    category: 'Solar & Inverter Systems',
    type: 'Starter Backup System',
    price: 495000,
    originalPrice: 560000,
    member: 465000,
    img: 'public/assets/aistudio/IMG-20261212-WA0062_e7fbb034.jpg',
    gallery: [
      'public/assets/aistudio/IMG-20261212-WA0062_e7fbb034.jpg',
      'public/assets/aistudio/IMG-20261212-WA0055_66587cf6.jpg',
      'public/assets/aistudio/solar5_96fae09e.jpg'
    ],
    desc: 'Reliable entry-level 1.5kVA–2.5kVA inverter paired with MPPT solar charge controller and Super Speed 220Ah tubular or RAGGIE 200Ah sealed gel battery.',
    sizes: ['2000W + 200Ah Gel', '2.5kVA + 220Ah Tubular'],
    colors: [{ name: 'MPPT Starter Kit', hex: '#B45309' }],
    availability: 'In Stock & Installed',
    isNewArrival: true,
    isBestSeller: false,
    featured: false,
    salesCount: 186,
    rating: 4.9,
    fabric: 'MPPT Solar Controller + Deep-Cycle 200Ah/220Ah Bank',
    fit: 'Shops, Barbing Salons, POS Hubs & 1-Bed Flats',
    care: 'Keep tubular battery distilled water levels topped quarterly'
  },

  // 6. WATER PUMPS & PRESSURE SYSTEMS
  {
    id: 'dl-pm-01',
    name: 'Surface & Submersible Pumping Machine Rewinding & Seal Overhaul',
    category: 'Water Pumps & Pressure Systems',
    type: 'Pump Repair & Rewinding',
    price: 38000,
    originalPrice: 48000,
    member: 34000,
    img: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
    gallery: [
      'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
      'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg'
    ],
    desc: 'Complete strip-down, impeller cleaning, ceramic mechanical seal replacement, motor rewinding, and pressure gauge testing for domestic and commercial pumps.',
    sizes: ['1HP Surface Pump', '1.5HP–2HP Borehole', 'Twin Booster System'],
    colors: [{ name: 'Industrial Pump Grade', hex: '#0369A1' }],
    availability: 'Workshop & On-Site Pickup',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 289,
    rating: 5.0,
    fabric: 'Ceramic Mechanical Seals & Pure Copper Coils',
    fit: 'Homes, Estates, Car Washes & Borehole Plants',
    care: 'Never run pump dry; install float switch protection'
  },
  {
    id: 'dl-pm-02',
    name: 'Portable Water Pump & Air Compressor Motor Servicing',
    category: 'Water Pumps & Pressure Systems',
    type: 'Pump & Compressor Service',
    price: 30000,
    originalPrice: 38000,
    member: 27000,
    img: 'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg',
    gallery: [
      'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg',
      'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg'
    ],
    desc: 'Fault diagnostics, pressure switch calibration, stator coil checks, and engine/motor overhaul for portable surface pumps and workshop air compressors.',
    sizes: ['Standard Unit Service', 'Full Motor + Valve Rebuild'],
    colors: [{ name: 'Workshop Service', hex: '#F28C28' }],
    availability: 'Workshop Repair',
    isNewArrival: false,
    isBestSeller: false,
    featured: false,
    salesCount: 112,
    rating: 4.8,
    fabric: 'OEM Seals, Pressure Gauges & Copper Windings',
    fit: 'Construction Sites, Farms & Auto Workshops',
    care: 'Drain moisture trap & check suction strainer weekly'
  },

  // 7. GENERATOR REPAIR & SERVICING
  {
    id: 'dl-gn-01',
    name: 'Gas & Petrol Generator Electrical Servicing & Alternator Rewinding',
    category: 'Generator Repair & Servicing',
    type: 'Generator Engineering',
    price: 45000,
    originalPrice: 55000,
    member: 40000,
    img: 'public/assets/aistudio/delaw_1e1f39e6.jpg',
    gallery: [
      'public/assets/aistudio/delaw_1e1f39e6.jpg',
      'public/assets/aistudio/de-law_2daf9216.jpg'
    ],
    desc: 'No-output voltage troubleshooting, alternator copper coil rewinding, AVR replacement, carbon brush servicing, ignition diagnostics, and routine oil/filter service for petrol & gas generators.',
    sizes: ['2.5kVA – 4.5kVA Petrol', '5kVA – 10kVA Gas/Petrol', 'Alternator Rewind Quote'],
    colors: [{ name: 'AVR & Copper Alternator Spec', hex: '#B45309' }],
    availability: 'Workshop & On-Site Pickup',
    isNewArrival: false,
    isBestSeller: true,
    featured: false,
    salesCount: 230,
    rating: 4.9,
    fabric: 'Copper Alternator Winding & Digital AVR',
    fit: 'Residential & Small Business Generators',
    care: 'Check engine oil level and clean air filter every 50 operating hours'
  },

  // 8. APPLIANCE & HEATING REPAIRS
  {
    id: 'dl-ap-01',
    name: 'Electric & Gas Cooker, Microwave & Baking Oven Repair',
    category: 'Appliance & Heating Repairs',
    type: 'Kitchen & Heating Engineering',
    price: 22000,
    originalPrice: 28000,
    member: 19500,
    img: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg',
    gallery: [
      'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg',
      'public/assets/aistudio/IMG-20261212-WA0060_abdd49f2.jpg'
    ],
    desc: 'Heating element replacement, magnetron & high-voltage diode testing, rotary thermostat repair, ignition switches, and safety fuse restoration for electric/gas cookers, microwaves, baking ovens, air fryers, induction cookers & toasters.',
    sizes: ['Bench Diagnostics & Repair', 'Home Kitchen Callout'],
    colors: [{ name: 'Thermal & Magnetron Service', hex: '#334155' }],
    availability: 'Workshop Repair',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 345,
    rating: 4.9,
    fabric: 'High-Temp Heating Elements & Thermal Fuses',
    fit: 'Homes, Bakeries, Restaurants & Catering Kitchens',
    care: 'Use grounded surge-protected socket for induction cookers & ovens'
  },
  {
    id: 'dl-ap-02',
    name: 'Standing, Wall & Ceiling Fan + Electric Iron Coil & Capacitor Repair',
    category: 'Appliance & Heating Repairs',
    type: 'Motor & Heating Appliance Repair',
    price: 10000,
    originalPrice: 14000,
    member: 9000,
    img: 'public/assets/aistudio/machine_repair_5d592acb.webp',
    gallery: [
      'public/assets/aistudio/machine_repair_5d592acb.webp',
      'public/assets/aistudio/washing_repair_9b5d5050.webp'
    ],
    desc: 'Copper stator rewinding for ceiling/standing/wall fans, bush & shaft lubrication, capacitor replacement, and thermostat/thermal-fuse repair for electric pressing irons.',
    sizes: ['Fan Coil Rewind / Repair', 'Electric Iron Service'],
    colors: [{ name: 'Workshop Bench', hex: '#10243A' }],
    availability: 'Workshop Repair',
    isNewArrival: false,
    isBestSeller: false,
    featured: false,
    salesCount: 420,
    rating: 4.8,
    fabric: 'Pure Copper Stator Windings & Thermal Fuses',
    fit: 'Domestic Homes, Offices & Schools',
    care: 'Drop off at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A or request pickup'
  },

  // 9. WASHING MACHINE MAINTENANCE
  {
    id: 'dl-wm-01',
    name: 'Front-Load & Top-Load Washing Machine Repair & Servicing',
    category: 'Washing Machine Maintenance',
    type: 'Appliance Diagnostics',
    price: 28000,
    originalPrice: 35000,
    member: 25000,
    img: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp',
    gallery: [
      'public/assets/aistudio/washing_machine_repair_be9c140c.webp',
      'public/assets/aistudio/planetcare-5cpBWEl6y6c-unsplash_679fce39.jpg',
      'public/assets/aistudio/washing_repair_9b5d5050.webp'
    ],
    desc: 'Full repair of drain pumps, drum bearings, door interlocks, inlet solenoids, spin motor rewinding, and control PCB boards for LG, Samsung, Bosch, Hisense & commercial washers.',
    sizes: ['Domestic Washer Service', 'Commercial Laundromat Bank'],
    colors: [{ name: 'Front & Top Load Units', hex: '#10243A' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: true,
    isBestSeller: true,
    featured: true,
    salesCount: 267,
    rating: 5.0,
    fabric: 'OEM Drain Pumps, Bearings & Control Modules',
    fit: 'Apartments, Hotels & Commercial Laundries',
    care: 'Clean lint & coin pump filter monthly'
  },
  {
    id: 'dl-wm-02',
    name: 'Commercial Laundry Washer & Dryer Motor Maintenance Contract',
    category: 'Washing Machine Maintenance',
    type: 'Commercial Preventive Care',
    price: 75000,
    originalPrice: 95000,
    member: 68000,
    img: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg',
    gallery: [
      'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg',
      'public/assets/aistudio/markus-kammermann-8Mys18pKTfI-unsplash_7ead8df3.jpg'
    ],
    desc: 'Scheduled quarterly servicing for laundromats, hotels, and hospital laundry rooms covering drive motors, heating elements, belts, and drainage valves.',
    sizes: ['Up to 4 Machines', '5–10 Commercial Units'],
    colors: [{ name: 'Commercial Laundry Spec', hex: '#697586' }],
    availability: 'On-Site Dispatch & Workshop',
    isNewArrival: false,
    isBestSeller: false,
    featured: false,
    salesCount: 64,
    rating: 4.9,
    fabric: 'Industrial Belt, Thermal & Motor Maintenance',
    fit: 'Laundromats, Hotels & Guest Houses',
    care: 'Includes priority 24h emergency callout'
  }
];

const DELAW_COLLECTIONS = [
  {
    id: 'motor-rewinding-workshop',
    title: 'Electric Motor Rewinding & Diagnostics',
    subtitle: 'Class-F Copper Rewinding, Voltage Stabilizers & Workshop Testing',
    img: 'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg',
    category: 'Motor Rewinding & Coil Repairs'
  },
  {
    id: 'solar-inverter-power',
    title: 'DELAW Fire-Safe Solar & Lithium Systems',
    subtitle: 'MPPT Inverters, LiFePO4 Batteries & Commercial Power Walls',
    img: 'public/assets/aistudio/IMG-20261212-WA0043_8abe3e04.jpg',
    category: 'Solar & Inverter Systems'
  },
  {
    id: 'architectural-lighting',
    title: 'Architectural POP Ceiling & Linear LED Lighting',
    subtitle: 'Layered Recessed POP Profiles, Cove Strips & Chandeliers',
    img: 'public/assets/aistudio/IMG-20261212-WA0040_66452b7c.jpg',
    category: 'Architectural & POP LED Lighting'
  },
  {
    id: 'appliance-workshop',
    title: 'Commercial Washers, Dryers & Appliances',
    subtitle: 'Laundromat, Kitchen & Residential Diagnostics Across 3 States',
    img: 'public/assets/aistudio/markus-kammermann-8Mys18pKTfI-unsplash_7ead8df3.jpg',
    category: 'Washing Machine Maintenance'
  }
];

function getDelawFullCatalog() {
  const base = Array.isArray(DELAW_PRODUCTS) ? DELAW_PRODUCTS : [];
  const imp = Array.isArray(window.DELAW_IMPORTED_SERVICES) ? window.DELAW_IMPORTED_SERVICES : [];
  const seen = new Set();
  const out = [];
  [...base, ...imp].forEach(item => {
    if (!item || !item.id || seen.has(item.id)) return;
    seen.add(item.id);
    out.push(item);
  });
  return out;
}

window.DELAW_CATEGORIES = DELAW_CATEGORIES;
window.DELAW_PRODUCTS = DELAW_PRODUCTS;
window.DELAW_COLLECTIONS = DELAW_COLLECTIONS;
window.getDelawFullCatalog = getDelawFullCatalog;

// Compatibility aliases so existing scripts keep running seamlessly
window.HORLLARX_CATEGORIES = DELAW_CATEGORIES;
window.HORLLARX_PRODUCTS = DELAW_PRODUCTS;
window.HORLLARX_COLLECTIONS = DELAW_COLLECTIONS;
window.KEDI_PRODUCTS = DELAW_PRODUCTS;
window.getKediFullCatalog = getDelawFullCatalog;
