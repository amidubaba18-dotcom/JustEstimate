/**
 * Default catalog shipped with EstimatePro so artisans (especially plumbers)
 * can start building estimates immediately. Users can edit, delete, or add
 * their own products on top of this list.
 *
 * Prices are indicative GHS retail prices. Categories and units must match
 * the values used by the rest of the app (see constants/plumbingCategories.js).
 */
export const DEFAULT_PRODUCTS = [
    // ── Pipes & Tubing ──
    { name: 'PVC Pipe 20mm (1m)', price: 25, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PVC Pipe 25mm (1m)', price: 32, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PVC Pipe 50mm (1m)', price: 68, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PVC Pipe 75mm (1m)', price: 115, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PVC Pipe 110mm (1m)', price: 150, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PPR Pipe 20mm (3m)', price: 45, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PPR Pipe 25mm (3m)', price: 58, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'PPR Pipe 32mm (3m)', price: 85, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'Galvanised Pipe 15mm (1m)', price: 55, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'Galvanised Pipe 20mm (1m)', price: 70, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'Copper Pipe 15mm (1m)', price: 90, unit: 'length', category: 'Pipes & Tubing' },
    { name: 'Flexible Braided Hose 1/2" (60cm)', price: 40, unit: 'piece', category: 'Pipes & Tubing' },

    // ── Fittings ──
    { name: 'PVC Elbow 20mm', price: 3.5, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Elbow 25mm', price: 4.5, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Elbow 50mm', price: 9.5, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Tee 20mm', price: 5, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Tee 25mm', price: 6.5, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Coupling 20mm', price: 3, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Coupling 50mm', price: 8, unit: 'piece', category: 'Fittings' },
    { name: 'PVC End Cap 20mm', price: 2, unit: 'piece', category: 'Fittings' },
    { name: 'PVC Reducer 25mm to 20mm', price: 6, unit: 'piece', category: 'Fittings' },
    { name: 'PPR Elbow 20mm', price: 6, unit: 'piece', category: 'Fittings' },
    { name: 'PPR Tee 25mm', price: 9, unit: 'piece', category: 'Fittings' },
    { name: 'Brass Coupling 15mm', price: 12, unit: 'piece', category: 'Fittings' },
    { name: 'Brass Union Joint 20mm', price: 15, unit: 'piece', category: 'Fittings' },
    { name: 'PTFE Thread Tape (roll)', price: 5, unit: 'roll', category: 'Fittings' },

    // ── Valves & Taps ──
    { name: 'Brass Gate Valve 15mm', price: 55, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Brass Gate Valve 20mm', price: 70, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Brass Ball Valve 15mm', price: 48, unit: 'piece', category: 'Valves & Taps' },
    { name: 'PVC Ball Valve 25mm', price: 42, unit: 'piece', category: 'Valves & Taps' },
    { name: 'PVC Ball Valve 50mm', price: 85, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Stop Cock 15mm', price: 38, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Kitchen Mixer Tap', price: 350, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Basin Mixer Tap', price: 280, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Long Nose Bib Tap 1/2"', price: 65, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Pillar Basin Tap', price: 55, unit: 'piece', category: 'Valves & Taps' },
    { name: 'Shower Control Valve', price: 180, unit: 'piece', category: 'Valves & Taps' },

    // ── Fixtures ──
    { name: 'Toilet Bowl 12L', price: 850, unit: 'piece', category: 'Fixtures' },
    { name: 'Toilet Seat Cover', price: 120, unit: 'piece', category: 'Fixtures' },
    { name: 'Square Wash Basin', price: 280, unit: 'piece', category: 'Fixtures' },
    { name: 'Wall-Hung Basin', price: 320, unit: 'piece', category: 'Fixtures' },
    { name: 'Kitchen Sink (Single Bowl)', price: 380, unit: 'piece', category: 'Fixtures' },
    { name: 'Kitchen Sink (Double Bowl)', price: 560, unit: 'piece', category: 'Fixtures' },
    { name: 'Wall-Mounted Urinal', price: 300, unit: 'piece', category: 'Fixtures' },
    { name: 'Floor Drain 50mm', price: 25, unit: 'piece', category: 'Fixtures' },

    // ── Pumps & Heaters ──
    { name: 'Submersible Pump 1.5HP', price: 1800, unit: 'piece', category: 'Pumps & Heaters' },
    { name: 'Booster Pump 0.5HP', price: 950, unit: 'piece', category: 'Pumps & Heaters' },
    { name: 'Pressure Tank 24L', price: 1450, unit: 'piece', category: 'Pumps & Heaters' },
    { name: 'Electric Water Heater 40L', price: 1450, unit: 'piece', category: 'Pumps & Heaters' },
    { name: 'Instant Shower Heater 3kW', price: 380, unit: 'piece', category: 'Pumps & Heaters' },
    { name: 'Pressure Switch', price: 95, unit: 'piece', category: 'Pumps & Heaters' },

    // ── Drainage ──
    { name: 'PVC Soil Pipe 110mm (3m)', price: 190, unit: 'length', category: 'Drainage' },
    { name: 'PVC Waste Pipe 40mm (3m)', price: 65, unit: 'length', category: 'Drainage' },
    { name: 'PVC P-Trap 40mm', price: 28, unit: 'piece', category: 'Drainage' },
    { name: 'PVC P-Trap 50mm', price: 35, unit: 'piece', category: 'Drainage' },
    { name: 'Basin P-Trap', price: 45, unit: 'piece', category: 'Drainage' },
    { name: 'Gully Trap 110mm', price: 140, unit: 'piece', category: 'Drainage' },
    { name: 'PVC Inspection Cap 110mm', price: 30, unit: 'piece', category: 'Drainage' },
    { name: 'Heavy Duty Drainage Grating', price: 90, unit: 'piece', category: 'Drainage' },

    // ── Tools & Supplies ──
    { name: 'Pipe Wrench 12"', price: 120, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Pipe Wrench 18"', price: 240, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Adjustable Spanner 10"', price: 95, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'PVC Pipe Cutter', price: 85, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Basin Wrench', price: 150, unit: 'piece', category: 'Tools & Supplies' },
    { name: "Plumber's Torch Kit", price: 220, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Hacksaw Frame', price: 80, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Threading Die 20mm', price: 130, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Silicone Sealant (tube)', price: 32, unit: 'piece', category: 'Tools & Supplies' },
    { name: "Plumber's Putty", price: 25, unit: 'piece', category: 'Tools & Supplies' },
    { name: 'Rubber Washers (pack of 10)', price: 12, unit: 'box', category: 'Tools & Supplies' },
    { name: 'Solder Wire (roll)', price: 28, unit: 'roll', category: 'Tools & Supplies' },
    { name: 'Pipe Insulation Foam (3m)', price: 45, unit: 'length', category: 'Tools & Supplies' },
]