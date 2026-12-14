/**
 * DE LAW Electrical & Rewinding Engineering Services — Technical Service Specifications Database
 * Provides insulation grades, scope deliverables, diagnostic standards, warranty terms,
 * and technical cautions for shop-single.html and quick-view modals.
 */
(function (window) {
    'use strict';

    const CATEGORY_DEFAULTS = {
        'Motor Rewinding & Coil Repairs': {
            pack: 'Complete Stator / Armature Rewinding & Dynamic Test',
            dosage: 'Standard workshop bench turnaround: 24–72 hours depending on kW/HP motor rating.',
            ingredients: ['Class F / Class H High-Purity Enameled Copper Winding Wire', 'Nomex Slot Liners, Wedges & Tropicalized Insulating Varnish', 'Precision Bearing Inspection & Dynamic Rotor Balance Check'],
            benefits: ['Restores rated efficiency, torque, and safe thermal operating margin', 'Megger insulation resistance test (>=100 MΩ) & no-load amperage verification', 'Backed by DE LAW engineering workmanship warranty'],
            precautions: 'Ensure supply voltage symmetry and proper thermal overload relay calibration before re-commissioning.'
        },
        'Electrical Installations & Wiring': {
            pack: 'Certified Surface / Conduit Wiring & Circuit Commissioning',
            dosage: 'Site inspection, load audit, and phase-balanced installation scheduled within 24–48 hours.',
            ingredients: ['Flame-Retardant Pure Copper PVC Cables & Heavy-Duty Conduits', 'RCBO/MCB Breaker Distribution Board & Earthing Rod Array', 'Rotary Changeover Switches & Surge Protection Devices'],
            benefits: ['Zero loose-joint arcing hazards and tidy PVC trunked cable routing', 'Continuity, earth loop impedance, and polarity verification testing', 'Full residential, commercial, and office compliance'],
            precautions: 'Never bypass rated circuit breakers or mix copper/aluminum conductors without bi-metallic lugs.'
        },
        'Industrial Electrical Engineering': {
            pack: 'Industrial Control Panel, Contactor & Motor Starter System',
            dosage: 'Custom panel assembly, factory load simulation, and on-site commissioning across Ekiti, Lagos & Ogun.',
            ingredients: ['DOL & Star-Delta Contactors, Overload Relays & Timers', 'AVR Voltage Stabilizers & Digital Phase-Failure Monitors', 'Industrial Isolators & Labeled DIN-Rail Busbar Enclosures'],
            benefits: ['Protects expensive three-phase motors and compressors from phase loss & surge', 'Reduces downtime with clearly numbered ferrule wiring schematics', 'Built for factories, bakeries, cold rooms, and water plants'],
            precautions: 'Lock out and tag out (LOTO) main incoming feeders prior to panel servicing.'
        },
        'Solar & Inverter Systems': {
            pack: 'Turnkey Solar PV, Hybrid Inverter & Lithium Storage Commissioning',
            dosage: '1-day residential installation or 2–3 day commercial multi-inverter commissioning.',
            ingredients: ['High-Efficiency Monocrystalline Solar Panels & Galvanized Roof Mounts', 'Pure Sine Wave Hybrid MPPT Inverters & LiFePO4 Lithium Batteries', 'DC/AC Surge Arrestors, PV Isolators & Automatic Fire Safety Protection'],
            benefits: ['Whisper-quiet 24/7 clean backup power tailored to your daily load profile', 'Remote BMS & inverter diagnostics support worldwide', 'Clean trunked finishing matching DE LAW commissioned installations'],
            precautions: 'Isolate DC PV strings before disconnecting battery banks; verify battery polarity with a calibrated multimeter.'
        },
        'Water Pumps & Pressure Systems': {
            pack: 'Surface / Submersible Pump Motor Overhaul & Pressure Commissioning',
            dosage: 'Same-day pressure fault diagnosis and workshop pump motor seal/coil service.',
            ingredients: ['Mechanical Shaft Seals, Impellers & Sealed SKF-Grade Bearings', 'Submersible Moisture-Proof Winding & Start/Run Capacitors', 'Flanged Manifolds, Check Valves & Calibrated Pressure Gauges'],
            benefits: ['Eliminates low discharge head, thermal tripping, and seal leakage', 'Air compressor & booster pump motor maintenance included', 'Tested on bench pressure loop before handover'],
            precautions: 'Never run centrifugal or submersible water pumps dry; check non-return valves regularly.'
        },
        'Generator Repair & Servicing': {
            pack: 'Gas & Petrol Generator Servicing, Alternator Rewinding & AVR Calibration',
            dosage: 'Full preventive service or alternator rewind completed rapidly in workshop or on-site.',
            ingredients: ['Alternator Stator/Rotor Copper Rewind & AVR Voltage Regulator', 'Spark Plug, Carburetor/Gas Regulator Tune-Up & Oil/Filter Service', 'Load-Bank Frequency (50Hz) & Output Voltage Stabilization'],
            benefits: ['Stable 220V–240V output safe for sensitive inverters and home appliances', 'Reliable pull/electric start and reduced fuel consumption', 'Emergency call-out across Sango Ota, Ogun, Lagos & Ekiti'],
            precautions: 'Always operate petrol or gas generators in ventilated outdoor spaces and schedule 100-hour oil changes.'
        },
        'Appliance & Heating Repairs': {
            pack: 'Kitchen Heating, Fan Motor & Domestic Appliance Precision Repair',
            dosage: 'Fast 24-hour workshop turnaround at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State.',
            ingredients: ['OEM Magnetrons, Thermostats, Heating Elements & Thermal Fuses', 'Precision Fan Motor Coil Replacement & Capacitor Upgrades', 'Induction PCB Power Stage & Rotary Switch Restoration'],
            benefits: ['Covers electric/gas cookers, microwaves, baking ovens, air fryers, induction cookers & toasters', 'Wall, ceiling & standing fans plus electric irons restored safely', 'Earth-leakage & insulation testing prior to customer pickup'],
            precautions: 'Unplug appliances before cleaning; use a surge protector for digital induction cookers and microwaves.'
        },
        'Washing Machine Maintenance': {
            pack: 'Front-Load & Top-Load Washer Drain Pump, Drum Bearing & PCB Servicing',
            dosage: 'On-site fault diagnosis or full workshop drum/motor overhaul.',
            ingredients: ['Drain Pump Motor, Spider Arm Shaft & Water Inlet Solenoid Valves', 'Drum Suspension Shock Absorbers, Door Latch & Gasket Seals', 'Inverter Drive Board Diagnostics & Descaling Treatment'],
            benefits: ['Resolves spin noise, E-code errors, drainage blockages, and unbalanced loads', 'Prevents floor flooding and extends motor/inverter lifespan', 'Genuine replacement parts with post-repair spin test'],
            precautions: 'Avoid overloading drum capacity and clean lint/coin trap filters monthly.'
        }
    };

    window.KediProductDetailsDB = {
        get(product) {
            if (!product) return CATEGORY_DEFAULTS['Motor Rewinding & Coil Repairs'];
            const base = CATEGORY_DEFAULTS[product.category] || CATEGORY_DEFAULTS['Motor Rewinding & Coil Repairs'];
            const sizes = Array.isArray(product.sizes) ? product.sizes : ['Standard Bench', 'Express Priority', 'On-Site Visit'];
            const colors = Array.isArray(product.colors)
                ? product.colors.map(c => c.name || c)
                : ['Certified DE LAW Standard'];

            return {
                pack: product.type || base.pack,
                dosage: product.care || base.dosage,
                ingredients: [
                    product.fabric || base.ingredients[0],
                    ...base.ingredients.slice(1)
                ],
                benefits: [
                    product.fit ? `Service Grade & Spec: ${product.fit}` : base.benefits[0],
                    `Service Options: ${sizes.join(', ')}`,
                    `Coverage & Finish: ${colors.join(', ')}`,
                    ...base.benefits.slice(1)
                ],
                precautions: base.precautions,
                sizes,
                colors: product.colors || [{ name: 'Workshop Certified', hex: '#10243A' }],
                availability: product.availability || 'Available for Booking'
            };
        }
    };
    window.HorllarxDetailsDB = window.KediProductDetailsDB;
    window.DelawDetailsDB = window.KediProductDetailsDB;
})(window);
