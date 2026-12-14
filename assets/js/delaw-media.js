/**
 * DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES
 * Classified Engineering Media Registry & Dynamic DOM Sync Engine
 * Contact: 08167404788 | delawjoseph0@gmail.com | Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State
 */
(function (window, document) {
  'use strict';

  const STORAGE_KEY = 'delaw_media_registry_v2';
  const ASSIGNMENTS_KEY = 'delaw_section_slots_v2';

  const LOGOS = {
    light: 'public/assets/aistudio/logo_4fbc1c26.jpg',
    dark: 'public/assets/aistudio/de-logo_18245a87.jpg',
    favicon: 'public/assets/aistudio/logo_4fbc1c26.jpg',
    flyerMain: 'public/assets/aistudio/delaw_1e1f39e6.jpg',
    flyerSolarAlt: 'public/assets/aistudio/de-law_2daf9216.jpg',
    flyerSolarTech: 'public/assets/aistudio/De_law_2f1d2483.jpg',
    flyerCoilBench: 'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
    flyerHorizontalTools: 'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg',
    plaqueWood: 'public/assets/aistudio/IMG-20261212-WA0048_287b572b.jpg',
    ceoBanner: 'public/assets/aistudio/IMG-20261212-WA0065_fc6ec61a.jpg'
  };

  const CATEGORIES = [
    'All Media',
    'Electric Motor Rewinding',
    'Electric Motors',
    'Motor Repair & Maintenance',
    'Architectural & POP LED Lighting',
    'Electrical Installations',
    'Industrial Electrical Engineering',
    'Electrical Panels & Distribution Boards',
    'Generators & Alternators',
    'Water Pumps & Pump Motors',
    'Solar & Inverter Systems',
    'Home & Commercial Appliances',
    'Electrical Tools & Equipment',
    'Engineering Workshop',
    'Completed Engineering Projects',
    'Technicians & Engineering Operations',
    'Company Flyers & Branding',
    'Uncategorised / Needs Review'
  ];

  // Canonical 88-asset deduplicated library (71 images + 16 videos + 1 quarantined review item; zero duplicate hashes)
  const DEFAULT_MEDIA = [
    {
      id: 'dl-hero-panel-motor',
      title: 'Engineer Wiring Industrial Control Panel & Pump Motors',
      category: 'Industrial Electrical Engineering',
      type: 'image',
      src: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
      alt: 'DE LAW electrical engineer in protective helmet and insulated gloves wiring an industrial motor control box beside pump motors',
      description: 'Live industrial control box wiring and vertical multi-stage electric pump motor commissioning.',
      sectionSlot: 'hero',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 1
    },
    {
      id: 'dl-about-ceo-banner',
      title: 'DE LAW Lead Engineer & Founder Hard-Hat Operations Banner',
      category: 'Technicians & Engineering Operations',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0065_fc6ec61a.jpg',
      alt: 'DE LAW Electrical & Rewinding Engineering Services CEO wearing protective hard hat and electrician toolbelt',
      description: 'Official DE LAW founder engineering credential banner covering motors, solar systems, wiring, and industrial repairs.',
      sectionSlot: 'about',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 2
    },
    {
      id: 'dl-why-commercial-rack',
      title: 'Triple Commercial Inverters & 4-Column LiFePO4 Battery Bank',
      category: 'Completed Engineering Projects',
      type: 'image',
      src: 'public/assets/aistudio/inverter__1__9a0427b6.jpg',
      alt: 'Three commercial SRNE solar hybrid inverters wired above a four-column rack-mounted LiFePO4 battery bank',
      description: 'Commercial-scale hybrid power installation with Gainstar distribution boxes and modular lithium racks.',
      sectionSlot: 'why',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 3
    },
    {
      id: 'dl-contact-wood-plaque',
      title: 'DE LAW Electrical & Rewinding Carved Timber Brand Plaque',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0048_287b572b.jpg',
      alt: 'Embossed gold-on-timber DE LAW Electrical & Rewinding Engineering Services plaque listing core services and 08167404788',
      description: 'Official workshop wall plaque displaying DE LAW specialties across rewinding, solar, wiring, and repairs.',
      sectionSlot: 'contact',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 4
    },
    {
      id: 'dl-tech-sumry-inspector',
      title: 'Field Technician Servicing Sumry Inverter & Digital Monitor',
      category: 'Technicians & Engineering Operations',
      type: 'image',
      src: 'public/assets/aistudio/inverter__11__e72c40cc.jpg',
      alt: 'DE LAW lead electrical engineer holding insulated pliers beside installed Sumry hybrid inverter and digital panel',
      description: 'Field technician inspecting hybrid inverter connections and digital system monitoring panel.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 5
    },
    {
      id: 'dl-db-deye-changeover',
      title: 'Deye Inverter, Battery & Trunked Changeover Distribution Board',
      category: 'Electrical Panels & Distribution Boards',
      type: 'image',
      src: 'public/assets/aistudio/inverter__12__2b892944.jpg',
      alt: 'Cleanly trunked Deye hybrid inverter, wall battery, circuit breaker distribution board, and rotary changeover switch',
      description: 'Precision PVC trunked electrical installation with rotary changeover switch and protective breaker box.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 6
    },
    {
      id: 'dl-db-100a-isolator',
      title: '100A Three-Phase Knife Isolator Switch & Copper Busbar Panel',
      category: 'Electrical Panels & Distribution Boards',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0059_f711180f.jpg',
      alt: 'Heavy-duty 100A three-phase knife isolator switch wired cleanly with 30A breaker fuses and copper busbars',
      description: 'Heavy commercial 100A three-phase isolation switchgear wired with precision armored feeders and protective breakers.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 7
    },
    {
      id: 'dl-db-itel-changeover',
      title: 'Itel Hybrid Inverter With Labeled Changeover & NEPA Bypass DB',
      category: 'Electrical Panels & Distribution Boards',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0053_e3129490.jpg',
      alt: 'Wall-mounted itel hybrid inverter paired with labeled orange CHANGEOVER SWITCH, DB box, and NEPA bypass isolator',
      description: 'Full residential power board featuring clearly labeled changeover switch, breaker protection, and mains bypass.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 8
    },
    {
      id: 'dl-pump-twin-motors',
      title: 'Twin Centrifugal Pump Motors & Pressure Gauge Assembly',
      category: 'Water Pumps & Pump Motors',
      type: 'image',
      src: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
      alt: 'Twin industrial centrifugal electric water pump motors fitted with pressure gauges and flanged steel manifolds',
      description: 'Heavy-duty twin booster water pump motors with mechanical pressure gauges and isolation valves.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 9
    },
    {
      id: 'dl-pump-vertical-plant',
      title: 'Industrial Vertical Electric Motor & Conduit Installation',
      category: 'Electric Motors',
      type: 'image',
      src: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
      alt: 'Industrial vertical flanged electric motor wired with flexible electrical conduit and twin pressure gauges',
      description: 'Plant-room vertical pump motor wiring, pressure monitoring instrumentation, and mechanical coupling.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 10
    },
    {
      id: 'dl-pump-portable',
      title: 'Portable Engine-Driven Surface Water Pump Unit',
      category: 'Water Pumps & Pump Motors',
      type: 'image',
      src: 'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg',
      alt: 'Portable yellow engine-driven surface water pump unit serviced in workshop',
      description: 'Field-ready portable surface water pumping unit servicing and overhaul.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 11
    },
    {
      id: 'dl-video-felicity-twin',
      title: 'Twin Felicity Solar Hybrid Inverters & Changeover Switchboard (Video)',
      category: 'Completed Engineering Projects',
      type: 'video',
      src: 'public/assets/aistudio/solar_bb4a925c.mp4',
      poster: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
      alt: 'Video walkthrough of dual Felicity Solar inverters, twin LiFePO4 battery towers, and labeled breaker panel',
      description: 'Commissioned twin-inverter power backup station with labeled AC/DC protection and generator changeover.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 12
    },
    {
      id: 'dl-video-diagnostics',
      title: 'Inverter Voltage Diagnostics & Automatic Transfer Switch (Video)',
      category: 'Electrical Panels & Distribution Boards',
      type: 'video',
      src: 'public/assets/aistudio/solar2_2f9c93a1.mp4',
      poster: 'public/assets/aistudio/IMG-20261212-WA0039_50083be4.jpg',
      alt: 'Live video diagnostics of Haisic inverter output, Posmith automatic transfer switch, and digital surge protector',
      description: 'Testing automatic transfer switch (ATS) changeover and digital voltage protection telemetry.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 13
    },
    // --- ARCHITECTURAL & POP LED LIGHTING (10 Unique New Photos) ---
    {
      id: 'dl-pop-linear-dual',
      title: 'Dual Recessed POP Linear Strip LED & Warm Cove Ceiling Lighting',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0045_3944d64d.jpg',
      alt: 'Dual square recessed POP ceiling wired with cool white linear LED profiles and warm gold perimeter cove strips',
      description: 'Layered residential POP ceiling electrical rough-in and low-voltage linear LED driver installation.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 14
    },
    {
      id: 'dl-pop-geometric-pendant',
      title: 'Stepped Grey POP Ceiling, Square Recessed LED & Geometric Chandelier',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0050_b0f0c4b6.jpg',
      alt: 'Stepped grey POP ceiling featuring recessed square LED tracks and triple geometric pendant chandelier fixture',
      description: 'Modern apartment POP ceiling illumination with dedicated multi-zone switching and suspended chandelier.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 15
    },
    {
      id: 'dl-pop-double-frame',
      title: 'Double-Frame Linear LED & Warm Gold Cove Ceiling Wiring',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0040_66452b7c.jpg',
      alt: 'Precision double-frame POP ceiling with crisp white recessed linear LEDs and concealed warm gold cove lighting',
      description: 'Clean twin-zone architectural POP lighting circuit wired with concealed transformers and spot downlights.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 16
    },
    {
      id: 'dl-pop-crystal-chandelier',
      title: 'Double-Square POP LED Ceiling, Spotlights & Crystal Chandelier',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0066_77e2ef40.jpg',
      alt: 'Twin architectural POP frames illuminated with linear LED strips, recessed downlights, and centerpiece crystal chandelier',
      description: 'Luxury living room ceiling installation combining indirect cove LEDs, pin spots, and chandelier circuiting.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 17
    },
    {
      id: 'dl-pop-lounge-globe',
      title: 'Living Room Square POP Ceiling, Warm LED Cove & Globe Chandelier',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0054_2054a50b.jpg',
      alt: 'Completed lounge POP ceiling with warm recessed cove LED perimeter and modern multi-globe glass chandelier',
      description: 'Residential lounge ambient ceiling lighting installation and wall switch dimmer wiring.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 18
    },
    {
      id: 'dl-pop-hallway-lshape',
      title: 'Hallway Architectural L-Shape Linear LED & Cove Illumination',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0042_49a430f9.jpg',
      alt: 'Long corridor POP ceiling lit by continuous L-shape linear LED channels and warm amber perimeter strips',
      description: 'Corridor and commercial lobby continuous linear LED profile integration.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 19
    },
    {
      id: 'dl-pop-master-ac',
      title: 'Master Lounge Stepped Linear LED Ceiling & Dual AC Power Points',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0046_1__1_0224d63a.jpg',
      alt: 'Spacious open lounge with stepped geometric linear LED POP ceiling and dual split air conditioner points',
      description: 'Full apartment electrical finishing combining heavy 20A AC dedicated lines and architectural POP LEDs.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 20
    },
    {
      id: 'dl-light-tv-marble',
      title: 'Fluted Timber & Marble TV Console Wall Backlit LED Strip Wiring',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0047_a059266d.jpg',
      alt: 'Fluted wood paneling and marble TV console wall accented with warm concealed vertical and horizontal LED strips',
      description: 'Custom cabinetry and media-wall ambient backlight wiring with concealed socket outlets.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 21
    },
    {
      id: 'dl-light-boutique-track',
      title: 'Boutique Vanity Mirror Backlight, Shelf LEDs & Track Spotlights',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0056_6b154685.jpg',
      alt: 'Commercial studio featuring backlit circular mirrors, illuminated display shelves, and ceiling track spotlights',
      description: 'Commercial salon/retail lighting fit-out with track rails, cabinet strip drivers, and backlit vanity stations.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 22
    },
    {
      id: 'dl-light-kitchen-hob',
      title: 'Kitchen Under-Cabinet Recessed LED Downlights & Cooker Wiring',
      category: 'Architectural & POP LED Lighting',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0060_abdd49f2.jpg',
      alt: 'Modern kitchen backsplash and gas hob workspace illuminated by warm under-cabinet recessed LED pucks',
      description: 'Low-glare under-cabinet kitchen task lighting and dedicated cooker/extractor electrical rough-in.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 23
    },
    // --- COMPLETED PROJECTS (Including Unique New Multi-Bank & Living Room Projects) ---
    {
      id: 'dl-proj-six-inverter-wall',
      title: 'Commercial 6-Inverter Multi-Bank Hybrid Power Station',
      category: 'Completed Engineering Projects',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0070_74d0477e.jpg',
      alt: 'Commercial plant wall holding three orange Green Energy hybrid inverters and three Felicity Solar inverters wired in parallel',
      description: 'Six-unit multi-bank commercial solar inverter wall engineered for continuous high-load factory/facility uptime.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 24
    },
    {
      id: 'dl-proj-living-feature-wall',
      title: 'Turnkey Living Room Media Wall, Floor Strip LED & AC Commissioning',
      category: 'Completed Engineering Projects',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0051_618cda3e.jpg',
      alt: 'Finished modern living room showcasing lit ceiling cove, TV feature wall LEDs, recessed floor skirting lights, and split AC',
      description: 'Complete interior electrical handover integrating feature-wall accent lights, skirting strips, and split HVAC supply.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 25
    },
    // --- SOLAR & INVERTER SYSTEMS (14 New Unique Photos + 15 Original Unique Photos) ---
    {
      id: 'dl-inv-dual-felicity-triple',
      title: 'Dual Felicity Solar Inverters & Triple LiFePO4 Battery Tower Bank',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0068_fee812e8.jpg',
      alt: 'Twin wall-mounted Felicity Solar hybrid inverters feeding three vertical LiFePO4 battery towers with AC/DC protection boxes',
      description: 'Heavy residential and executive office dual-inverter backup station with triple floor-standing lithium towers.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 26
    },
    {
      id: 'dl-inv-africell-twin-fire',
      title: 'Africell Twin Wall Lithium Batteries, Inverter & Fire Suppression Balls',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0043_8abe3e04.jpg',
      alt: 'Twin floor-standing Africell lithium batteries wired neatly into a wall inverter flanked by automatic fire-suppression balls',
      description: 'Twin Africell lithium energy storage system protected with dual AFO automatic fire-suppression safety balls.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 27
    },
    {
      id: 'dl-inv-luxpower-lvtopsun',
      title: 'LuxPowerTek Hybrid Inverter & Lvtopsun 51.2V LiFePO4 Power Wall',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0058_bb211c8d.jpg',
      alt: 'Wall-mounted LuxPowerTek hybrid inverter wired to a Lvtopsun 51.2V LiFePO4 floor power wall and surge DB',
      description: 'High-efficiency 48V/51.2V LuxPowerTek hybrid setup paired with clean Lvtopsun lithium storage.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 28
    },
    {
      id: 'dl-inv-ipower-dual',
      title: 'Dual iPower Inverters, Heavy Isolator & Upright Battery Cabinet',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0035_80d42ad4.jpg',
      alt: 'Two wall-mounted iPower hybrid inverters wired via heavy isolator switchgear to a floor-standing lithium cabinet',
      description: 'Redundant dual iPower inverter installation with industrial isolation switch and protective DB.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 29
    },
    {
      id: 'dl-inv-euronet-twin',
      title: 'Euronet Hybrid Inverter, Blue Protection DB & Twin Lithium Cabinets',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0039_50083be4.jpg',
      alt: 'Euronet solar inverter above twin Euronet lithium storage cabinets with blue-door surge protection DB',
      description: 'Clean Euronet inverter + twin lithium battery storage room with blue-door breaker distribution box.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 30
    },
    {
      id: 'dl-inv-felicity-fireball',
      title: 'Felicity Solar Wall Inverter, Wall Lithium Battery & Fire Safety Ball',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0052_e5950434.jpg',
      alt: 'Felicity Solar wall hybrid inverter beside slim wall-mounted Felicity lithium battery and fire-suppression ball',
      description: 'Space-saving wall-hung Felicity inverter & battery pairing finished with trunking and automatic fire protection.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 31
    },
    {
      id: 'dl-inv-felicity-cworth-mobile',
      title: 'Felicity Solar Inverter & Cworth Energy Wheeled Mobile Battery Cabinet',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0041_a815cc53.jpg',
      alt: 'Felicity Solar inverter mounted above a mobile wheeled Cworth Energy lithium storage cabinet',
      description: 'Hybrid residential backup combining Felicity solar conversion with Cworth rolling LiFePO4 storage.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 32
    },
    {
      id: 'dl-inv-codi-must',
      title: 'Codi Energy Hybrid Inverter, MCB Box & MUST Wall Lithium Battery',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0044_aaa5003b.jpg',
      alt: 'Codi Energy wall hybrid inverter wired with tidy MCB DB and MUST wall-mounted lithium battery',
      description: 'Compact home hybrid backup combining codi ENERGY MPPT conversion and MUST LiFePO4 wall pack.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 33
    },
    {
      id: 'dl-inv-itel-digital-db',
      title: 'Itel Hybrid Inverter & Digital Voltage-Current Display DB Box',
      category: 'Electrical Installations',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0036_2e413c06.jpg',
      alt: 'Itel wall inverter showing 98% charge connected through a top digital 226V/13A distribution breaker box',
      description: 'Neatly trunked itel inverter commissioning featuring live digital voltage & amp-draw readout DB.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 34
    },
    {
      id: 'dl-inv-cworth-pair',
      title: 'Cworth Energy 12.8V 1kWh LiFePO4 & Upright Battery Cabinet Stock',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0049_3c2f1bbf.jpg',
      alt: 'Cworth Energy 12.8V 1kWh LiFePO4 battery stacked on upright Cworth lithium cabinet with circular SOC meter',
      description: 'Supplied Cworth Energy compact and upright LiFePO4 battery units inspected prior to site deployment.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 35
    },
    {
      id: 'dl-inv-sako-mopower',
      title: 'SAKO 3000W Hybrid Inverter, Charge Controller & Mopower Unit',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0064_267d3892.jpg',
      alt: 'SAKO 3000W hybrid solar inverter wired beside compact solar charge controller and Mopower backup enclosure',
      description: '3000W pure sine wave SAKO hybrid installation for apartments, cold-room fans, and shop workstations.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 36
    },
    {
      id: 'dl-inv-superspeed-220ah',
      title: 'MPPT Charge Controller, Compact Inverter & 220Ah Tubular Battery',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0062_e7fbb034.jpg',
      alt: 'MPPT solar charge controller, wall inverter, and tall Super Speed 12V 220Ah tubular battery installation',
      description: 'Economical deep-cycle Super Speed 220Ah tubular battery and MPPT controller setup for home backup.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 37
    },
    {
      id: 'dl-inv-jarrett-raggie',
      title: 'Jarrett 2000W Inverter, RAGGIE MPPT & RAGGIE 12V 200Ah Gel Battery',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0055_66587cf6.jpg',
      alt: 'Jarrett 2000W inverter paired with RAGGIE solar controller and RAGGIE 12V 200Ah sealed gel battery',
      description: 'Starter 2000W shop & residential inverter package with sealed 200Ah gel deep-cycle storage.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 38
    },
    {
      id: 'dl-inv-felicity-home',
      title: 'Felicity Solar Inverter & Wall-Mounted Lithium Battery System',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
      alt: 'Felicity Solar hybrid inverter paired with wall-mounted LiFePO4 battery, breaker DB box, and automatic fire safety ball',
      description: 'Clean residential inverter & lithium battery installation with fire suppression ball and AC protection.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 39
    },
    {
      id: 'dl-inv-ecolion-hz',
      title: 'Ecolion Hybrid Inverter & Hzsolar 25.6V 100Ah Lithium Battery',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__5__a660e573.jpg',
      alt: 'Wall-mounted Ecolion inverter, Hzsolar 25.6V 100Ah lithium battery, isolator switch, and digital voltage protection box',
      description: '24V residential hybrid inverter setup with dedicated isolator, surge DB box, and fire safety ball.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 40
    },
    {
      id: 'dl-inv-lucan-apower',
      title: 'Lucan Inverter & APower Battery Bank Installation',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__6__cb94a119.jpg',
      alt: 'Lucan solar inverter connected to APower wall battery and tidy PVC trunked distribution box',
      description: 'Neatly cabled residential backup system with breaker protection.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 41
    },
    {
      id: 'dl-inv-sumry-hz',
      title: 'Sumry Green Inverter & Hzsolar Lithium Setup',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__7__0c6eb450.jpg',
      alt: 'Green Sumry hybrid solar inverter paired with Hzsolar lithium battery and distribution board',
      description: 'Compact home hybrid inverter installation with AC protection distribution board.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 42
    },
    {
      id: 'dl-inv-itel-roof',
      title: 'Roof Solar Panel Array & Itel Inverter Protection Box',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/solar-panel__2__5c6426bd.jpg',
      alt: 'Monocrystalline roof-mounted solar panel paired with wall-mounted Itel inverter and blue surge protection box',
      description: 'Complete rooftop PV mounting and indoor inverter & surge protection commissioning.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 43
    },
    {
      id: 'dl-inv-itel-wall',
      title: 'Itel Hybrid Inverter & Dual Surge Guard Installation',
      category: 'Electrical Installations',
      type: 'image',
      src: 'public/assets/aistudio/inverter__19__fb494a39.jpg',
      alt: 'Itel wall inverter with digital meter, heavy isolator switch, and distribution breaker box',
      description: 'Precision wall-mounted inverter wiring and circuit protection assembly.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 44
    },
    {
      id: 'dl-inv-bestcom-1',
      title: 'Bestcom Hybrid Inverter & Wall Storage Installation',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__13__a973ec06.jpg',
      alt: 'Bestcom hybrid solar inverter with lithium battery and wall protection panel',
      description: 'Residential solar-hybrid installation with clean PVC cable management.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 45
    },
    {
      id: 'dl-inv-ecolion-5kwh',
      title: 'Ecolion 5kWh Lithium Battery & Inverter Assembly',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__14__eb1088e0.jpg',
      alt: 'Ecolion 5kWh lithium battery cabinet paired with wall-mounted hybrid solar inverter',
      description: 'High-capacity 5kWh lithium energy storage installation.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 46
    },
    {
      id: 'dl-inv-bank-commercial',
      title: 'Multi-Unit Inverter & Lithium Wall Bank Installation',
      category: 'Completed Engineering Projects',
      type: 'image',
      src: 'public/assets/aistudio/inverter__15__b7af1298.jpg',
      alt: 'Commercial indoor multi-inverter and modular lithium storage battery bank installation',
      description: 'Scalable office & commercial backup power deployment.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 47
    },
    {
      id: 'dl-inv-grovolt',
      title: 'Hybrid Solar Inverter, DC Isolator & Breaker Panel',
      category: 'Electrical Panels & Distribution Boards',
      type: 'image',
      src: 'public/assets/aistudio/inverter__2__fe0c8ae0.jpg',
      alt: 'Wall-mounted hybrid inverter connected through heavy-duty rotary isolators and circuit breaker panel',
      description: 'Full AC/DC isolation switchgear and tidy PVC trunked wiring.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 48
    },
    {
      id: 'dl-solar-yard-stock',
      title: 'Commercial Solar Panel Supply & Array Inventory',
      category: 'Electrical Tools & Equipment',
      type: 'image',
      src: 'public/assets/aistudio/solar-panel__1__b3df6c50.jpg',
      alt: 'Stacked monocrystalline solar photovoltaic panels prepared for site installations',
      description: 'High-efficiency monocrystalline solar PV modules ready for Lagos, Ogun & Ekiti projects.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 49
    },
    {
      id: 'dl-inv-powerzen-stack',
      title: 'PowerZen Hybrid MPPT Inverters (1500W – 6500W)',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__4__1f0b6220.jpg',
      alt: 'Stacked PowerZen Hybrid MPPT solar inverter units from 1500W to 6500W capacity',
      description: 'Pure sine wave MPPT solar inverter series stocked for supply and installation.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 50
    },
    {
      id: 'dl-inv-luxwatt-3kwh',
      title: 'Luxwatt 25.6V 3kWh LiFePO4 Lithium Battery Unit',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__8__7df3c8ee.jpg',
      alt: 'Luxwatt LiFePO4 25.6V 3kWh deep-cycle lithium iron phosphate battery module',
      description: 'Long-cycle LiFePO4 lithium battery pack with integrated BMS.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 51
    },
    {
      id: 'dl-inv-africell-42kva',
      title: 'Africell AFHD-4.2KVA-PL Pure Sine Wave Hybrid Inverter',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__9__8b824caa.jpg',
      alt: 'Africell AFHD-4.2KVA-PL hybrid solar inverter with LCD diagnostics screen',
      description: '4.2KVA pure sine wave hybrid inverter installed and bench-tested.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 52
    },
    {
      id: 'dl-inv-yohako-terminals',
      title: 'Hybrid Inverter DC Breaker & Terminal Assembly',
      category: 'Electrical Panels & Distribution Boards',
      type: 'image',
      src: 'public/assets/aistudio/inverter__10__2d567975.jpg',
      alt: 'Yohako hybrid inverter chassis with integrated DC miniature circuit breakers and PV terminals',
      description: 'Internal DC breaker protection and PV string termination check.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 53
    },
    {
      id: 'dl-inv-gel-batteries',
      title: 'Felicity Solar Gel Battery Bank Series',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__22__01f715f9.jpg',
      alt: 'Stacked Felicity Solar deep-cycle Gel Battery cartons ready for deployment',
      description: 'Deep-cycle gel storage batteries for residential and shop backup systems.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 54
    },
    {
      id: 'dl-inv-powerwall-stock',
      title: 'Entelechy Wall-Mount LiFePO4 PowerWall Units',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/inverter__3__f09befa2.jpg',
      alt: 'Warehouse stock of Entelechy PowerWall lithium energy storage units',
      description: 'Wall-mounted high-capacity lithium energy storage units.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 55
    },
    {
      id: 'dl-solar-vami',
      title: 'Vami Mobile Lithium Energy Storage Cabinet',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/solar1_45f263de.jpg',
      alt: 'Wheeled Vami all-in-one lithium energy storage system with LCD telemetry display',
      description: 'Portable wheeled high-output energy storage station.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 56
    },
    {
      id: 'dl-solar-felicity-unit',
      title: 'Felicity Solar Inverter Hardware Supply',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/solar3_f0c4400a.jpg',
      alt: 'Felicity Solar hybrid inverter unit resting on packaging crate prior to mounting',
      description: 'New hybrid solar inverter ready for client installation and commissioning.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 57
    },
    {
      id: 'dl-solar-cworth-12v',
      title: 'Cworth Energy 12V 100Ah LiFePO4 Battery Unit',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/solar4_dabd6238.jpg',
      alt: 'Cworth Energy 12V 100Ah LiFePO4 battery module and protective crate',
      description: 'Compact 12V 100Ah lithium battery for 1kVA–1.5kVA backup systems.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 58
    },
    {
      id: 'dl-solar-panel-pack',
      title: 'Lithium Battery Pack & Solar Module Kit',
      category: 'Solar & Inverter Systems',
      type: 'image',
      src: 'public/assets/aistudio/solar5_96fae09e.jpg',
      alt: 'Deep-cycle lithium battery unit positioned beside monocrystalline solar panel',
      description: 'Starter solar charging kit with deep-cycle battery bank.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 59
    },
    // --- HOME & COMMERCIAL APPLIANCES ---
    {
      id: 'dl-washer-tech-repair',
      title: 'Washing Machine Fault Diagnostics & Drum Service',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp',
      alt: 'Technician kneeling beside front-load washing machine with open toolbox performing maintenance',
      description: 'On-site front-load & top-load washing machine motor, drain pump, and PCB repair.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 60
    },
    {
      id: 'dl-washer-commercial-row',
      title: 'Commercial Laundromat Washer Bank Maintenance',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg',
      alt: 'Row of commercial stainless steel front-load washing machines in a laundry facility',
      description: 'Industrial & commercial laundry motor servicing, bearing replacement, and wiring checks.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 61
    },
    {
      id: 'dl-washer-laundry-bank',
      title: 'Stacked Commercial Washers & Thermal Dryers',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/markus-kammermann-8Mys18pKTfI-unsplash_7ead8df3.jpg',
      alt: 'Bank of commercial washing machines and dryers inspected for heating and motor operation',
      description: 'Heating element calibration, thermal fuse replacement, and commercial dryer servicing.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 62
    },
    {
      id: 'dl-washer-residential',
      title: 'Home Washing Machine Installation & Balancing',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/planetcare-5cpBWEl6y6c-unsplash_679fce39.jpg',
      alt: 'Installed domestic front-loading washing machine ready for operation',
      description: 'Residential washer servicing, inlet valve repair, and spin motor balancing.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 63
    },
    {
      id: 'dl-appliances-ovens',
      title: 'Microwave Ovens, Baking Ovens & Countertop Heating Appliances',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg',
      alt: 'Wall display of electric toaster ovens, microwaves, baking ovens, and heating appliances',
      description: 'Repair & thermostat servicing for microwave ovens, baking ovens, air fryers, induction cookers & toasters.',
      sectionSlot: 'gallery',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 64
    },
    {
      id: 'dl-washer-icon-1',
      title: 'Washing Machine Service Graphic',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/washing_repair_9b5d5050.webp',
      alt: 'Front-load washing machine illustration with service seal and filter components',
      description: 'Appliance maintenance visual card for seal, filter, and drum servicing.',
      sectionSlot: 'service-card',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 65
    },
    {
      id: 'dl-washer-icon-2',
      title: 'Appliance Diagnostics Graphic',
      category: 'Home & Commercial Appliances',
      type: 'image',
      src: 'public/assets/aistudio/machine_repair_5d592acb.webp',
      alt: 'Washing machine illustration flanked by technician wrench and screwdriver',
      description: 'Mechanical & electrical diagnostic graphic for domestic appliances.',
      sectionSlot: 'service-card',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 66
    },
    // --- COMPANY FLYERS, SIGNAGE & OFFICIAL LOGOS ---
    {
      id: 'dl-flyer-coil-bench',
      title: 'DE LAW Green & Gold Services Flyer (Engineer & Equipment)',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
      alt: 'DE LAW green and gold engineering flyer featuring engineer soldering coil assembly alongside 6 equipment insets',
      description: 'Official flyer detailing generator repair, water pumps, stator coil rewinding, stabilizers, AC & home appliances.',
      sectionSlot: 'flyer',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 67
    },
    {
      id: 'dl-flyer-horizontal-tools',
      title: 'DE LAW Blue & White Tools, Multimeter & Appliances Flyer',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg',
      alt: 'DE LAW horizontal service specification flyer showcasing digital multimeter, hand tools, washer, pump, and service menu',
      description: 'Service directory graphic displaying diagnostic multimeter, toolkit, appliances, and multi-state coverage.',
      sectionSlot: 'flyer',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 68
    },
    {
      id: 'dl-flyer-main',
      title: 'DE LAW Official Engineering Services Flyer',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/delaw_1e1f39e6.jpg',
      alt: 'DE LAW Electrical & Rewinding Engineering Services flyer showcasing all electrical, motor rewinding, generator, pump, appliance, and solar services',
      description: 'Official DE LAW service specification banner operating across Ekiti, Lagos & Ogun State (08167404788).',
      sectionSlot: 'flyer',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 69
    },
    {
      id: 'dl-flyer-solar-hq',
      title: 'DELAW Solar Engineering Sango Ota Workshop Flyer',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/de-law_2daf9216.jpg',
      alt: 'DELAW Solar Engineering & Energy Service official flyer featuring head engineer portrait and phone 08167404788',
      description: 'Official solar engineering flyer featuring head engineer portrait and Ogun State workshop service dispatch.',
      sectionSlot: 'flyer',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 70
    },
    {
      id: 'dl-flyer-solar-alt',
      title: 'DELAW Solar & Energy Global Service Flyer',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/De_law_2f1d2483.jpg',
      alt: 'DELAW Solar Engineering field services flyer with technician and solar panel background',
      description: 'Solar panel installation, inverter systems, maintenance & energy consultation flyer.',
      sectionSlot: 'flyer',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 71
    },
    {
      id: 'dl-logo-light',
      title: 'DE LAW Official Logo (Light Background)',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/logo_4fbc1c26.jpg',
      alt: 'DE LAW Electrical & Rewinding Engineering Services official emblem on white background',
      description: 'Primary light-background logo for navigation headers, quotations, invoices, and email templates.',
      sectionSlot: 'logo-light',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 72
    },
    {
      id: 'dl-logo-dark',
      title: 'DE LAW Official Logo (Dark Background)',
      category: 'Company Flyers & Branding',
      type: 'image',
      src: 'public/assets/aistudio/de-logo_18245a87.jpg',
      alt: 'DE LAW Electrical & Rewinding Engineering Services official emblem on dark timber finish',
      description: 'Dark-background official logo variant for dark banners and showcase headers.',
      sectionSlot: 'logo-dark',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 73
    },
    // --- FLAGGED FOR ADMIN REVIEW QUEUE ---
    {
      id: 'dl-review-fuel-dispenser',
      title: 'Roadside Fuel Dispenser Unit (Flagged: Not Electric Motor/Pump)',
      category: 'Uncategorised / Needs Review',
      type: 'image',
      src: 'public/assets/aistudio/pumping_machhine__4__050e3e92.jpg',
      alt: 'Roadside Lanka Diesel fuel dispenser unit flagged for admin category verification',
      description: 'Uploaded under pumping_machhine (4).jpg but depicts a commercial diesel dispenser rather than an electric water pump. Held unpublished until admin confirms or archives.',
      sectionSlot: 'review-queue',
      published: false,
      reviewStatus: 'needs_review',
      sortOrder: 90
    },
    // --- NEW FIELD & WORKSHOP ENGINEERING VIDEOS (14 UNIQUE CLIPS) ---
    {
      id: 'dl-video-pop-rgb-cove',
      title: 'RGB POP Ceiling Cove, Ring Chandelier & Backlit Media Wall (Video)',
      category: 'Architectural & POP LED Lighting',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0082_23575be8.mp4',
      poster: '',
      alt: 'Video tour of RGB POP ceiling cove strips, illuminated TV media console wall, and modern ring chandelier installation',
      description: 'Live testing of multi-color POP ceiling cove lighting, floating media console LED strips, and LED ring chandelier.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 74
    },
    {
      id: 'dl-video-pop-luxury-tour',
      title: 'POP Linear Wall Profiles, Chandeliers & X-Beam Sconce Tour (Video)',
      category: 'Architectural & POP LED Lighting',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0075_b99fc742.mp4',
      poster: '',
      alt: 'Completed interior architectural lighting walkthrough featuring vertical linear POP LED strips and luxury chandeliers',
      description: 'Finished residential living room architectural lighting combining vertical wall LEDs, chandeliers, and outdoor sconces.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 75
    },
    {
      id: 'dl-video-conduit-roughin',
      title: 'Building Conduit Chasing & Switch-Box Rough-In Wiring (Video)',
      category: 'Electrical Installations',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0094_dc3ffd07.mp4',
      poster: '',
      alt: 'Active construction site block-wall chasing and recessed electrical switch box rough-in wiring',
      description: 'First-fix block-wall conduit routing and recessed socket/switch box installation across apartment rooms.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 76
    },
    {
      id: 'dl-video-stator-rewinding',
      title: 'Electric Motor Copper Stator Coil Rewinding Bench Inspection (Video)',
      category: 'Electric Motor Rewinding',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0074_e566c218.mp4',
      poster: '',
      alt: 'Engineer inspecting newly rewound enamelled copper motor stator windings and slot insulation',
      description: 'Hands-on workshop inspection of laced enamelled copper stator windings and phase lead terminations.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 77
    },
    {
      id: 'dl-video-delaw-promo',
      title: 'DE LAW Electrical & Rewinding Services Overview Reel (Video)',
      category: 'Company Flyers & Branding',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0072_f4c353fa.mp4',
      poster: '',
      alt: 'Official DE LAW Electrical & Rewinding Engineering Services video overview displaying services and 08167404788',
      description: 'Service highlights covering coil rewinding, pumping machines, generators, stabilizers, wiring, and appliances.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 78
    },
    {
      id: 'dl-video-rooftop-team',
      title: 'Field Team Carrying & Staging Rooftop Monocrystalline Solar Panels (Video)',
      category: 'Solar & Inverter Systems',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0078_76ba64eb.mp4',
      poster: '',
      alt: 'DE LAW solar crew carrying monocrystalline photovoltaic panels alongside installed rooftop array',
      description: 'Multi-panel commercial and residential rooftop solar array rigging and module staging on site.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 79
    },
    {
      id: 'dl-video-sumry-engineer',
      title: 'DE LAW Engineer Commissioning Sumry Inverter & Protection DB (Video)',
      category: 'Technicians & Engineering Operations',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0076_e4eec9c1.mp4',
      poster: '',
      alt: 'DE LAW field technician with pliers standing beside commissioned Sumry hybrid inverter and breaker box',
      description: 'Live inverter terminal inspection, trunking check, and breaker protection verification on client site.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 80
    },
    {
      id: 'dl-video-rooftop-mounting',
      title: 'Rooftop Engineer Positioning & Securing Solar PV Module (Video)',
      category: 'Technicians & Engineering Operations',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0079_c60cfc48.mp4',
      poster: '',
      alt: 'Technician in safety coveralls and gloves mounting solar photovoltaic panel on pitched roof',
      description: 'Precision rooftop alignment and mechanical fastening of high-output solar PV panels.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 81
    },
    {
      id: 'dl-video-energytech-wall',
      title: 'Energy Tech Solar Hybrid Inverter, DB Box & LiFePO4 Wall Pack (Video)',
      category: 'Solar & Inverter Systems',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0085_71faa633.mp4',
      poster: '',
      alt: 'Walkthrough of wall-mounted Energy Tech Solar inverter, PVC trunked DB, and LiFePO4 lithium battery pack',
      description: 'Compact wall-mounted hybrid inverter and LiFePO4 battery assembly wired inside neat PVC trunking.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 82
    },
    {
      id: 'dl-video-lvtopsun-nexus',
      title: 'Lvtopsun Hybrid Inverter & Twin Nexus Floor Lithium Batteries (Video)',
      category: 'Completed Engineering Projects',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0073_e2bc9356.mp4',
      poster: '',
      alt: 'Lvtopsun inverter wired above twin Nexus 15kWh floor-standing batteries, dual DB boxes, and AFO fire ball',
      description: 'High-capacity residential backup setup with dual floor-standing lithium cabinets and fire suppression safety ball.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 83
    },
    {
      id: 'dl-video-bread-africell',
      title: 'BREAD 11kW Inverter, Africell LiFePO4 Battery & AFO Fire Ball (Video)',
      category: 'Completed Engineering Projects',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0071_f1fe03d8.mp4',
      poster: '',
      alt: 'BREAD BIS11000-48L inverter paired with Africell lithium battery, digital surge DB, and AFO fire suppression ball',
      description: '11kW hybrid inverter system with digital voltage protection DB and mounted AFO fire-extinguishing ball.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 84
    },
    {
      id: 'dl-video-courtyard-dual',
      title: 'Courtyard Hybrid Inverter, Twin Wheeled Batteries & Roof Array (Video)',
      category: 'Completed Engineering Projects',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0077_f6b75b9c.mp4',
      poster: '',
      alt: 'Outdoor courtyard hybrid inverter with twin wheeled lithium cabinets cutting to rooftop solar PV array',
      description: 'Twin-battery backup station and pitched-roof solar panel array installed for all-day residential load.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 85
    },
    {
      id: 'dl-video-solar-vs-grid',
      title: 'Solar Power vs Paid Grid Electricity Savings Explainer (Video)',
      category: 'Solar & Inverter Systems',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0093_31e7f323.mp4',
      poster: '',
      alt: 'Short engineering comparison animation illustrating uninterrupted solar power savings over rising electricity bills',
      description: 'Visual comparison explaining why properly sized rooftop solar & inverter storage cuts monthly utility spend.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 86
    },
    {
      id: 'dl-video-felicity-orange',
      title: 'Felicity Solar Inverter, Battery Tower & AC/DC Protection Box (Video)',
      category: 'Electrical Panels & Distribution Boards',
      type: 'video',
      src: 'public/assets/aistudio/VID-20261212-WA0081_725873cf.mp4',
      poster: '',
      alt: 'Felicitysolar wall hybrid inverter wired cleanly through orange/blue AC/DC breakers to floor battery cabinet',
      description: 'Clean Felicitysolar inverter & floor lithium cabinet installation with dedicated surge arrestors and DC isolators.',
      sectionSlot: 'video-showcase',
      published: true,
      reviewStatus: 'approved',
      sortOrder: 87
    }
  ];

  function loadMediaList() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) {
        // Merge any newly added default items cleanly without creating duplicate srcs
        const knownSrcs = new Set(saved.map(m => m && m.src).filter(Boolean));
        const knownIds = new Set(saved.map(m => m && m.id).filter(Boolean));
        const merged = saved.map(item => Object.assign({}, item));
        DEFAULT_MEDIA.forEach(def => {
          if (!knownIds.has(def.id) && !knownSrcs.has(def.src)) {
            merged.push(Object.assign({}, def));
          }
        });
        return merged;
      }
    } catch (_) { /* ignore */ }
    return DEFAULT_MEDIA.map(item => Object.assign({}, item));
  }

  function saveMediaList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('delawMediaUpdated', { detail: { count: list.length } }));
    } catch (_) { /* ignore */ }
  }

  function loadSectionSlots() {
    const defaults = {
      hero: 'dl-hero-panel-motor',
      about: 'dl-about-ceo-banner',
      why: 'dl-why-commercial-rack',
      contact: 'dl-contact-wood-plaque',
      'logo-light': 'dl-logo-light',
      'logo-dark': 'dl-logo-dark'
    };
    try {
      const saved = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY) || 'null');
      if (saved && typeof saved === 'object') return Object.assign({}, defaults, saved);
    } catch (_) { /* ignore */ }
    return defaults;
  }

  function saveSectionSlots(slots) {
    try {
      localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(slots));
      window.dispatchEvent(new CustomEvent('delawMediaUpdated', { detail: { slots } }));
    } catch (_) { /* ignore */ }
  }

  function getItemById(id) {
    return loadMediaList().find(m => m.id === id) || null;
  }

  function getSlotMedia(slotKey) {
    const slots = loadSectionSlots();
    const list = loadMediaList();
    const id = slots[slotKey];
    const bySlotId = list.find(m => m.id === id && m.published !== false);
    if (bySlotId) return bySlotId;
    const bySlotField = list.find(m => m.sectionSlot === slotKey && m.published !== false);
    if (bySlotField) return bySlotField;
    return DEFAULT_MEDIA.find(m => m.sectionSlot === slotKey) || DEFAULT_MEDIA[0];
  }

  function getPublishedGallery(category) {
    const seenSrc = new Set();
    return loadMediaList()
      .filter(m => m.published !== false && m.reviewStatus !== 'needs_review' && m.reviewStatus !== 'duplicate')
      .filter(m => !category || category === 'All Media' || m.category === category)
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
      .filter(m => {
        if (!m.src || seenSrc.has(m.src)) return false;
        seenSrc.add(m.src);
        return true;
      });
  }

  function hydrateDomSlots() {
    document.querySelectorAll('[data-delaw-slot]').forEach(el => {
      const slot = el.getAttribute('data-delaw-slot');
      const media = getSlotMedia(slot);
      if (!media || !media.src) return;
      if (el.tagName === 'IMG') {
        el.src = media.src;
        if (media.alt) el.alt = media.alt;
      } else {
        el.style.backgroundImage = `url('${media.src}')`;
      }
    });
  }

  async function syncFromSupabase() {
    if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return;
    try {
      const sb = await window.HFHSupabase.getClient();
      if (!sb) return;
      const { data, error } = await sb
        .from('engineering_media')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error || !Array.isArray(data) || !data.length) return;
      const mapped = data.map(row => ({
        id: row.id,
        title: row.title,
        category: row.category,
        type: row.media_type || 'image',
        src: row.file_url,
        poster: row.poster_url || '',
        alt: row.alt_text || row.title,
        description: row.description || '',
        sectionSlot: row.section_slot || 'gallery',
        published: row.is_published !== false,
        reviewStatus: row.review_status || 'approved',
        sortOrder: Number(row.sort_order) || 99
      }));
      // Ensure local cataloged assets missing from DB are still available locally
      const dbSrcs = new Set(mapped.map(m => m.src));
      const dbIds = new Set(mapped.map(m => m.id));
      DEFAULT_MEDIA.forEach(def => {
        if (!dbIds.has(def.id) && !dbSrcs.has(def.src)) {
          mapped.push(Object.assign({}, def));
        }
      });
      saveMediaList(mapped);
      const nextSlots = {};
      mapped.forEach(m => {
        if (['hero', 'about', 'why', 'contact', 'logo-light', 'logo-dark'].includes(m.sectionSlot) && m.published) {
          nextSlots[m.sectionSlot] = m.id;
        }
      });
      if (Object.keys(nextSlots).length) {
        saveSectionSlots(Object.assign(loadSectionSlots(), nextSlots));
      }
      hydrateDomSlots();
    } catch (_) {
      // Safe fallback to verified local catalog when offline or before migration runs
    }
  }

  window.DelawMedia = {
    LOGOS,
    CATEGORIES,
    DEFAULT_MEDIA,
    loadMediaList,
    saveMediaList,
    loadSectionSlots,
    saveSectionSlots,
    getItemById,
    getSlotMedia,
    getPublishedGallery,
    hydrateDomSlots,
    syncFromSupabase
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      hydrateDomSlots();
      syncFromSupabase();
    });
  } else {
    hydrateDomSlots();
    syncFromSupabase();
  }
})(window, document);
