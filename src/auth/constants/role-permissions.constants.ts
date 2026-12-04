import { ALL_SPECIALIZED_ROLES_METADATA } from './rbac.constants';

export type CoreErpModuleKey =
  | 'dashboard'
  | 'users'
  | 'super-admin'
  | 'executive'
  | 'quality'
  | 'inventory'
  | 'finance'
  | 'hr'
  | 'procurement'
  | 'sales'
  | 'logistics'
  | 'gate-security';

export type SpecializedSectorKey =
  | 'STEEL'
  | 'GLASS'
  | 'CHEMICAL'
  | 'PAINT'
  | 'RUBBER'
  | 'PIPES'
  | 'AUTOMOBILE'
  | 'ELECTRONICAL'
  | 'ELECTRIC_EQUIPMENT'
  | 'CABLE_WIRE'
  | 'TEXTILES'
  | 'JEWELLERY'
  | 'LEATHER'
  | 'FURNITURE'
  | 'DAIRY';

export type SpecializedOpsModuleKey =
  // Steel & Heavy Metals
  | 'ops:steel:weighbridge'
  | 'ops:steel:metallurgy'
  | 'ops:steel:jobwork'
  | 'ops:steel:ehs'
  // Glass & Ceramic
  | 'ops:glass:batch_house'
  | 'ops:glass:kiln_furnace'
  | 'ops:glass:mould_tooling'
  | 'ops:glass:thermal_quality'
  | 'ops:glass:cullet_recovery'
  // Chemical
  | 'ops:chemical:rd_formula'
  | 'ops:chemical:ehs_hazmat'
  | 'ops:chemical:qa_lab'
  | 'ops:chemical:reactor_batch'
  | 'ops:chemical:dangerous_goods'
  // Paint & Coatings
  | 'ops:paint:color_shade'
  | 'ops:paint:dispersion_mill'
  | 'ops:paint:rheology_qc'
  | 'ops:paint:base_tinting'
  | 'ops:paint:packaging_voc'
  // Rubber & Tyre
  | 'ops:rubber:compounding'
  | 'ops:rubber:extrusion'
  | 'ops:rubber:tyre_building'
  | 'ops:rubber:curing'
  | 'ops:rubber:uniformity'
  // Pipes
  | 'ops:pipes:extrusion_line'
  | 'ops:pipes:ultrasonic_qc'
  | 'ops:pipes:hydrostatic_burst'
  | 'ops:pipes:belling_socket'
  | 'ops:pipes:dry_blend'
  // Automobiles
  | 'ops:automobile:kanban_jis'
  | 'ops:automobile:press_biw'
  | 'ops:automobile:tcf_assembly'
  | 'ops:automobile:ed_paint_shop'
  | 'ops:automobile:eol_vin'
  // Electronical
  | 'ops:electronical:smt_assembly'
  | 'ops:electronical:electrical_testing'
  | 'ops:electronical:firmware_flashing'
  | 'ops:electronical:ebom_lifecycle'
  | 'ops:electronical:esd_cleanroom'
  // Electric Equipment
  | 'ops:electric_equipment:coil_winding'
  | 'ops:electric_equipment:core_lamination'
  | 'ops:electric_equipment:vpi_insulation'
  | 'ops:electric_equipment:hv_testing'
  | 'ops:electric_equipment:busbar_enclosure'
  // Cable & Wire
  | 'ops:cable_wire:wire_drawing'
  | 'ops:cable_wire:bunching_stranding'
  | 'ops:cable_wire:insulation_sheathing'
  | 'ops:cable_wire:armouring_bedding'
  | 'ops:cable_wire:spark_testing'
  // Textiles
  | 'ops:textiles:spinning_yarn'
  | 'ops:textiles:weaving_knitting'
  | 'ops:textiles:dyeing_process'
  | 'ops:textiles:garmenting_finishing'
  | 'ops:textiles:fabric_quality'
  // Jewellery
  | 'ops:jewellery:bullion_vault'
  | 'ops:jewellery:cad_cam'
  | 'ops:jewellery:casting_melting'
  | 'ops:jewellery:karigar_jobwork'
  | 'ops:jewellery:hallmarking_qc'
  // Leather
  | 'ops:leather:hide_wetblue'
  | 'ops:leather:retanning_dyeing'
  | 'ops:leather:splitting_shaving'
  | 'ops:leather:finishing_embossing'
  | 'ops:leather:area_qc'
  // Furniture
  | 'ops:furniture:kiln_drying'
  | 'ops:furniture:cnc_nesting'
  | 'ops:furniture:upholstery_foam'
  | 'ops:furniture:sanding_finishing'
  | 'ops:furniture:kd_packaging'
  // Dairy Products
  | 'ops:dairy:milk_reception'
  | 'ops:dairy:pasteurization'
  | 'ops:dairy:fermentation'
  | 'ops:dairy:dairy_qa_mbrt'
  | 'ops:dairy:cold_chain';

export type ErpModuleKey = CoreErpModuleKey | SpecializedOpsModuleKey;

export interface ErpModuleDefinition {
  key: ErpModuleKey;
  label: string;
  route: string;
  section: 'Core Administration' | 'Department Operations' | 'Specialized Operations Hub';
  description: string;
  sector?: SpecializedSectorKey;
  sectorLabel?: string;
  tabKey?: string;
  defaultRole?: string;
  associatedDepartment?: string;
}

export interface SpecializedOpsDefinition {
  key: SpecializedOpsModuleKey;
  sector: SpecializedSectorKey;
  sectorLabel: string;
  tabKey: string;
  role: string;
  associatedDepartment: 'PRODUCTION' | 'QUALITY' | 'INVENTORY' | 'SECURITY' | 'PACKING' | 'MACHINE_MAINTENANCE';
  label: string;
  shortLabel: string;
  description: string;
}

export const SPECIALIZED_OPS_DEFINITIONS: SpecializedOpsDefinition[] = [
  // 1. STEEL & HEAVY METALS (4)
  {
    key: 'ops:steel:weighbridge',
    sector: 'STEEL',
    sectorLabel: 'Steel & Heavy Metals',
    tabKey: 'weighbridge',
    role: 'WEIGHBRIDGE_LOGISTICS_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'Weighbridge & Logistics',
    shortLabel: 'Weighbridge',
    description: 'Electronic weighbridge tare/gross weight slips and truck approvals',
  },
  {
    key: 'ops:steel:metallurgy',
    sector: 'STEEL',
    sectorLabel: 'Steel & Heavy Metals',
    tabKey: 'metallurgy',
    role: 'METALLURGY_LAB_INCHARGE',
    associatedDepartment: 'QUALITY',
    label: 'Metallurgy Lab & MTC',
    shortLabel: 'Metallurgy Lab',
    description: 'Spectrometer heat tests and Material Test Certificate (MTC) sign-off',
  },
  {
    key: 'ops:steel:jobwork',
    sector: 'STEEL',
    sectorLabel: 'Steel & Heavy Metals',
    tabKey: 'jobwork',
    role: 'SUBCONTRACTING_JOBWORK_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Subcontracting & Job Work',
    shortLabel: 'Job Work',
    description: 'Job-work challans, external processing & scrap loss reconciliation',
  },
  {
    key: 'ops:steel:ehs',
    sector: 'STEEL',
    sectorLabel: 'Steel & Heavy Metals',
    tabKey: 'ehs',
    role: 'EHS_SAFETY_MANAGER',
    associatedDepartment: 'SECURITY',
    label: 'EHS & Safety Permits',
    shortLabel: 'EHS Safety',
    description: 'Shop-floor safety incidents and electronic Hot Work Permits',
  },

  // 2. GLASS & CERAMIC (5)
  {
    key: 'ops:glass:batch_house',
    sector: 'GLASS',
    sectorLabel: 'Glass & Ceramic',
    tabKey: 'batch_house',
    role: 'BATCH_HOUSE_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Batch House & Silos',
    shortLabel: 'Batch House',
    description: 'Glass raw mix recipes, hopper dosing & silo levels',
  },
  {
    key: 'ops:glass:kiln_furnace',
    sector: 'GLASS',
    sectorLabel: 'Glass & Ceramic',
    tabKey: 'kiln_furnace',
    role: 'KILN_FURNACE_MANAGER',
    associatedDepartment: 'MACHINE_MAINTENANCE',
    label: 'Kiln & Furnace Operations',
    shortLabel: 'Kiln / Furnace',
    description: 'Melting/annealing furnace telemetry and gas consumption per ton',
  },
  {
    key: 'ops:glass:mould_tooling',
    sector: 'GLASS',
    sectorLabel: 'Glass & Ceramic',
    tabKey: 'mould_tooling',
    role: 'MOULD_TOOLING_MANAGER',
    associatedDepartment: 'MACHINE_MAINTENANCE',
    label: 'Mould & Tooling Shop',
    shortLabel: 'Mould Tooling',
    description: 'Mould shot lifecycle, cavity polishing & refurbishment',
  },
  {
    key: 'ops:glass:thermal_quality',
    sector: 'GLASS',
    sectorLabel: 'Glass & Ceramic',
    tabKey: 'thermal_quality',
    role: 'THERMAL_QUALITY_INCHARGE',
    associatedDepartment: 'QUALITY',
    label: 'Thermal Quality QC',
    shortLabel: 'Thermal QC',
    description: 'Optical defect inspection, thermal shock & polarimeter checks',
  },
  {
    key: 'ops:glass:cullet_recovery',
    sector: 'GLASS',
    sectorLabel: 'Glass & Ceramic',
    tabKey: 'cullet_recovery',
    role: 'CULLET_RECOVERY_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Cullet Recovery',
    shortLabel: 'Cullet Recovery',
    description: 'Hot/cold rejection cullet recycling and mass balance',
  },

  // 3. CHEMICALS (5)
  {
    key: 'ops:chemical:rd_formula',
    sector: 'CHEMICAL',
    sectorLabel: 'Process & Chemical',
    tabKey: 'rd_formula',
    role: 'RD_FORMULA_CHEMIST_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'R&D Formula & Stoichiometry',
    shortLabel: 'R&D Formula',
    description: 'Chemical formulation master, theoretical yield & SDS',
  },
  {
    key: 'ops:chemical:ehs_hazmat',
    sector: 'CHEMICAL',
    sectorLabel: 'Process & Chemical',
    tabKey: 'ehs_hazmat',
    role: 'EHS_HAZMAT_MANAGER',
    associatedDepartment: 'SECURITY',
    label: 'EHS & Hazmat Safety',
    shortLabel: 'EHS Hazmat',
    description: 'Hazardous waste manifests, PPE compliance & permits',
  },
  {
    key: 'ops:chemical:qa_lab',
    sector: 'CHEMICAL',
    sectorLabel: 'Process & Chemical',
    tabKey: 'qa_lab',
    role: 'QA_ANALYTICAL_LAB_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'QA Analytical Lab & CoA',
    shortLabel: 'QA Lab',
    description: 'Assay purity tests, dispatch gate locks & Certificate of Analysis',
  },
  {
    key: 'ops:chemical:reactor_batch',
    sector: 'CHEMICAL',
    sectorLabel: 'Process & Chemical',
    tabKey: 'reactor_batch',
    role: 'REACTOR_BATCH_PRODUCTION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Reactor Batch Cycles',
    shortLabel: 'Reactor Batch',
    description: '7-stage batch reactor progression and utility duty logs',
  },
  {
    key: 'ops:chemical:dangerous_goods',
    sector: 'CHEMICAL',
    sectorLabel: 'Process & Chemical',
    tabKey: 'dangerous_goods',
    role: 'HAZARDOUS_LOGISTICS_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'Dangerous Goods Logistics',
    shortLabel: 'Hazmat Dispatch',
    description: 'UN numbers, Tremcard issuance & Hazmat transit permits',
  },

  // 4. PAINT & COATINGS (5)
  {
    key: 'ops:paint:color_shade',
    sector: 'PAINT',
    sectorLabel: 'Paint & Coatings',
    tabKey: 'color_shade',
    role: 'COLOR_LAB_SHADE_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Color Lab & Shade Master',
    shortLabel: 'Color Lab',
    description: 'CIELAB Delta E evaluation and master shade card approvals',
  },
  {
    key: 'ops:paint:dispersion_mill',
    sector: 'PAINT',
    sectorLabel: 'Paint & Coatings',
    tabKey: 'dispersion_mill',
    role: 'PIGMENT_RESIN_DISPERSION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Pigment & Resin Dispersion',
    shortLabel: 'Dispersion Mill',
    description: 'Bead/sand mill grinding batches & loading sequence telemetry',
  },
  {
    key: 'ops:paint:rheology_qc',
    sector: 'PAINT',
    sectorLabel: 'Paint & Coatings',
    tabKey: 'rheology_qc',
    role: 'QUALITY_RHEOLOGY_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Quality & Rheology Lab',
    shortLabel: 'Rheology QC',
    description: 'Krebs viscosity, Hegman fineness & paint batch CoA release',
  },
  {
    key: 'ops:paint:base_tinting',
    sector: 'PAINT',
    sectorLabel: 'Paint & Coatings',
    tabKey: 'base_tinting',
    role: 'BASE_STOCK_TINTING_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'Base Stock & Tinting',
    shortLabel: 'Base Tinting',
    description: 'Bulk base tanks & automated colorant dispenser reconciliation',
  },
  {
    key: 'ops:paint:packaging_voc',
    sector: 'PAINT',
    sectorLabel: 'Paint & Coatings',
    tabKey: 'packaging_voc',
    role: 'FLAMMABLE_PACKAGING_COMPLIANCE_MANAGER',
    associatedDepartment: 'PACKING',
    label: 'Flammable Packaging & VOC',
    shortLabel: 'Paint Packaging',
    description: 'Canning compliance, static grounding & VOC checks',
  },

  // 5. RUBBER & TYRE (5)
  {
    key: 'ops:rubber:compounding',
    sector: 'RUBBER',
    sectorLabel: 'Rubber & Tyre',
    tabKey: 'compounding',
    role: 'RUBBER_COMPOUNDING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Rubber Compounding',
    shortLabel: 'Compounding',
    description: 'Banbury mixing, Mooney viscosity & carbon black dispersion',
  },
  {
    key: 'ops:rubber:extrusion',
    sector: 'RUBBER',
    sectorLabel: 'Rubber & Tyre',
    tabKey: 'extrusion',
    role: 'EXTRUSION_CALENDERING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Extrusion & Calendering',
    shortLabel: 'Extrusion',
    description: 'Tread/sidewall extrusion dies & steel cord calender tension',
  },
  {
    key: 'ops:rubber:tyre_building',
    sector: 'RUBBER',
    sectorLabel: 'Rubber & Tyre',
    tabKey: 'tyre_building',
    role: 'TYRE_BUILDING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Green Tyre Building',
    shortLabel: 'Tyre Building',
    description: 'Carcass, belt & tread assembly WIP and BOM traceability',
  },
  {
    key: 'ops:rubber:curing',
    sector: 'RUBBER',
    sectorLabel: 'Rubber & Tyre',
    tabKey: 'curing',
    role: 'CURING_VULCANIZATION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Curing & Vulcanization',
    shortLabel: 'Curing Press',
    description: 'Press temperature/pressure PLC logs & bladder shot life',
  },
  {
    key: 'ops:rubber:uniformity',
    sector: 'RUBBER',
    sectorLabel: 'Rubber & Tyre',
    tabKey: 'uniformity',
    role: 'TYRE_TESTING_UNIFORMITY_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Tyre Testing & Uniformity',
    shortLabel: 'Tyre QC',
    description: 'Dynamic balance, RFV/LFV uniformity & DOT serialization',
  },

  // 6. PIPES (5)
  {
    key: 'ops:pipes:extrusion_line',
    sector: 'PIPES',
    sectorLabel: 'Pipes & Polymer Tubes',
    tabKey: 'extrusion_line',
    role: 'EXTRUSION_LINE_OPERATIONS_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Extrusion Line Operations',
    shortLabel: 'Pipe Extrusion',
    description: 'Multi-zone barrel temp, screw RPM & haul-off telemetry',
  },
  {
    key: 'ops:pipes:ultrasonic_qc',
    sector: 'PIPES',
    sectorLabel: 'Pipes & Polymer Tubes',
    tabKey: 'ultrasonic_qc',
    role: 'WALL_THICKNESS_QUALITY_INCHARGE',
    associatedDepartment: 'QUALITY',
    label: 'Wall Thickness Ultrasonic QC',
    shortLabel: 'Ultrasonic QC',
    description: 'Laser/ultrasonic wall gauge & tolerance gate lock',
  },
  {
    key: 'ops:pipes:hydrostatic_burst',
    sector: 'PIPES',
    sectorLabel: 'Pipes & Polymer Tubes',
    tabKey: 'hydrostatic_burst',
    role: 'HYDROSTATIC_BURST_TESTING_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Hydrostatic Burst Testing',
    shortLabel: 'Burst Test',
    description: 'Long-term hydrostatic pressure resistance certifications',
  },
  {
    key: 'ops:pipes:belling_socket',
    sector: 'PIPES',
    sectorLabel: 'Pipes & Polymer Tubes',
    tabKey: 'belling_socket',
    role: 'SOCKETING_BELLING_JOINTING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Socketing & Belling',
    shortLabel: 'Belling Line',
    description: 'Pipe socketing oven profiles & rubber ring jointing',
  },
  {
    key: 'ops:pipes:dry_blend',
    sector: 'PIPES',
    sectorLabel: 'Pipes & Polymer Tubes',
    tabKey: 'dry_blend',
    role: 'PVC_DRY_BLEND_REGRIND_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'PVC Dry Blend & Regrind',
    shortLabel: 'Dry Blend',
    description: 'Resin-stabilizer dry blending and regrind ratio balancing',
  },

  // 7. AUTOMOBILES (5)
  {
    key: 'ops:automobile:kanban_jis',
    sector: 'AUTOMOBILE',
    sectorLabel: 'Automobiles',
    tabKey: 'kanban_jis',
    role: 'JIT_JIS_SUPPLY_CHAIN_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'JIT / JIS Supply Chain',
    shortLabel: 'JIT Kanban',
    description: 'Just-in-sequence supplier Kanban calls & line-side feeds',
  },
  {
    key: 'ops:automobile:press_biw',
    sector: 'AUTOMOBILE',
    sectorLabel: 'Automobiles',
    tabKey: 'press_biw',
    role: 'PRESS_SHOP_BIW_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Press Shop & BIW Stamping',
    shortLabel: 'Press & BIW',
    description: 'Stamping press tonnage, BIW weld cells & die changeover logs',
  },
  {
    key: 'ops:automobile:tcf_assembly',
    sector: 'AUTOMOBILE',
    sectorLabel: 'Automobiles',
    tabKey: 'tcf_assembly',
    role: 'VEHICLE_ASSEMBLY_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Vehicle TCF Assembly',
    shortLabel: 'Vehicle Assembly',
    description: 'Trim-Chassis-Final line takt time & station torque tracking',
  },
  {
    key: 'ops:automobile:ed_paint_shop',
    sector: 'AUTOMOBILE',
    sectorLabel: 'Automobiles',
    tabKey: 'ed_paint_shop',
    role: 'PAINT_SHOP_ANTI_CORROSION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'ED Paint Shop & Anti-Corrosion',
    shortLabel: 'ED Paint Shop',
    description: 'Phosphate pre-treatment, ED coat film build & oven cure',
  },
  {
    key: 'ops:automobile:eol_vin',
    sector: 'AUTOMOBILE',
    sectorLabel: 'Automobiles',
    tabKey: 'eol_vin',
    role: 'EOL_TESTING_VIN_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'EOL Testing & VIN Gate Pass',
    shortLabel: 'EOL & VIN',
    description: 'Dynamometer, ADAS checks & VIN vehicle gate pass',
  },

  // 8. ELECTRONICAL (5)
  {
    key: 'ops:electronical:smt_assembly',
    sector: 'ELECTRONICAL',
    sectorLabel: 'Electronical',
    tabKey: 'smt_assembly',
    role: 'SMT_PCB_ASSEMBLY_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'SMT & PCB Assembly',
    shortLabel: 'SMT Assembly',
    description: 'Pick-and-place feeder setup, 10-zone reflow & AOI yield',
  },
  {
    key: 'ops:electronical:electrical_testing',
    sector: 'ELECTRONICAL',
    sectorLabel: 'Electronical',
    tabKey: 'electrical_testing',
    role: 'ELECTRICAL_TESTING_CALIBRATION_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Electrical Testing & Calibration',
    shortLabel: 'ICT / FCT Test',
    description: 'ICT/FCT test benches & instrument calibration lockouts',
  },
  {
    key: 'ops:electronical:firmware_flashing',
    sector: 'ELECTRONICAL',
    sectorLabel: 'Electronical',
    tabKey: 'firmware_flashing',
    role: 'FIRMWARE_FLASHING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Firmware Flashing & Serialization',
    shortLabel: 'Firmware Flash',
    description: '1-to-1 MCU firmware checksum programming & MAC/IMEI logs',
  },
  {
    key: 'ops:electronical:ebom_lifecycle',
    sector: 'ELECTRONICAL',
    sectorLabel: 'Electronical',
    tabKey: 'ebom_lifecycle',
    role: 'COMPONENT_OBSOLESCENCE_EBOM_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'EBOM & Component Lifecycle',
    shortLabel: 'EBOM Lifecycle',
    description: 'EOL component alerts & AVL alternate part approvals',
  },
  {
    key: 'ops:electronical:esd_cleanroom',
    sector: 'ELECTRONICAL',
    sectorLabel: 'Electronical',
    tabKey: 'esd_cleanroom',
    role: 'ESD_CLEANROOM_COMPLIANCE_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'ESD & Cleanroom Compliance',
    shortLabel: 'ESD Cleanroom',
    description: 'ANSI/ESD S20.20 wrist-strap audits & ISO cleanroom telemetry',
  },

  // 9. ELECTRIC EQUIPMENT (5)
  {
    key: 'ops:electric_equipment:coil_winding',
    sector: 'ELECTRIC_EQUIPMENT',
    sectorLabel: 'Electric Equipment',
    tabKey: 'coil_winding',
    role: 'WINDING_COIL_FABRICATION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Coil Winding & Fabrication',
    shortLabel: 'Coil Winding',
    description: 'Copper/aluminium conductor weight, turns count & resistance',
  },
  {
    key: 'ops:electric_equipment:core_lamination',
    sector: 'ELECTRIC_EQUIPMENT',
    sectorLabel: 'Electric Equipment',
    tabKey: 'core_lamination',
    role: 'CORE_ASSEMBLY_LAMINATION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'CRGO Core Lamination',
    shortLabel: 'Core Assembly',
    description: 'Step-lap CRGO stacking, core clamping & burr checks',
  },
  {
    key: 'ops:electric_equipment:vpi_insulation',
    sector: 'ELECTRIC_EQUIPMENT',
    sectorLabel: 'Electric Equipment',
    tabKey: 'vpi_insulation',
    role: 'VPI_INSULATION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'VPI Vacuum Insulation',
    shortLabel: 'VPI Insulation',
    description: 'Vacuum pressure impregnation resin cycles & bake curing',
  },
  {
    key: 'ops:electric_equipment:hv_testing',
    sector: 'ELECTRIC_EQUIPMENT',
    sectorLabel: 'Electric Equipment',
    tabKey: 'hv_testing',
    role: 'HV_ROUTINE_TESTING_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'HV Routine Testing',
    shortLabel: 'HV Testing',
    description: 'Breakdown voltage, turns ratio & tan-delta routine tests',
  },
  {
    key: 'ops:electric_equipment:busbar_enclosure',
    sector: 'ELECTRIC_EQUIPMENT',
    sectorLabel: 'Electric Equipment',
    tabKey: 'busbar_enclosure',
    role: 'BUSBAR_FABRICATION_ENCLOSURE_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Busbar & Enclosure IP',
    shortLabel: 'Busbar & IP',
    description: 'Switchgear copper busbar bending & IP54/IP65 ingress checks',
  },

  // 10. CABLE & WIRE (5)
  {
    key: 'ops:cable_wire:wire_drawing',
    sector: 'CABLE_WIRE',
    sectorLabel: 'Cable & Wire',
    tabKey: 'wire_drawing',
    role: 'WIRE_DRAWING_ANNEALING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Wire Drawing & Annealing',
    shortLabel: 'Wire Drawing',
    description: 'Rod breakdown dies, continuous annealer current & elongation',
  },
  {
    key: 'ops:cable_wire:bunching_stranding',
    sector: 'CABLE_WIRE',
    sectorLabel: 'Cable & Wire',
    tabKey: 'bunching_stranding',
    role: 'BUNCHING_STRANDING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Bunching & Stranding',
    shortLabel: 'Stranding',
    description: 'Lay length pitch, stranding direction & drum pay-off',
  },
  {
    key: 'ops:cable_wire:insulation_sheathing',
    sector: 'CABLE_WIRE',
    sectorLabel: 'Cable & Wire',
    tabKey: 'insulation_sheathing',
    role: 'INSULATION_SHEATHING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Insulation & Sheathing',
    shortLabel: 'Sheathing',
    description: 'PVC/XLPE extrusion, laser OD eccentricity & capacitance',
  },
  {
    key: 'ops:cable_wire:armouring_bedding',
    sector: 'CABLE_WIRE',
    sectorLabel: 'Cable & Wire',
    tabKey: 'armouring_bedding',
    role: 'ARMOURING_BEDDING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Armouring & Bedding',
    shortLabel: 'Armouring',
    description: 'GI strip/wire coverage & inner bedding thickness logs',
  },
  {
    key: 'ops:cable_wire:spark_testing',
    sector: 'CABLE_WIRE',
    sectorLabel: 'Cable & Wire',
    tabKey: 'spark_testing',
    role: 'HV_SPARK_TESTING_QA_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'HV Spark Testing QA',
    shortLabel: 'Spark Test',
    description: 'High-voltage pinhole spark faults & conductor DC resistance',
  },

  // 11. TEXTILES (5)
  {
    key: 'ops:textiles:spinning_yarn',
    sector: 'TEXTILES',
    sectorLabel: 'Textiles & Garmenting',
    tabKey: 'spinning_yarn',
    role: 'SPINNING_YARN_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Spinning & Yarn Recipes',
    shortLabel: 'Spinning Yarn',
    description: 'Ring frame RPM, Lea strength CSP & comber noil %',
  },
  {
    key: 'ops:textiles:weaving_knitting',
    sector: 'TEXTILES',
    sectorLabel: 'Textiles & Garmenting',
    tabKey: 'weaving_knitting',
    role: 'WEAVING_KNITTING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Weaving & Knitting Looms',
    shortLabel: 'Weaving Looms',
    description: 'Loom efficiency, warp/weft stops & greige roll tracking',
  },
  {
    key: 'ops:textiles:dyeing_process',
    sector: 'TEXTILES',
    sectorLabel: 'Textiles & Garmenting',
    tabKey: 'dyeing_process',
    role: 'DYEING_PROCESS_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Dyeing & Shade Matching',
    shortLabel: 'Dyeing Process',
    description: 'Jet dyeing liquor ratio, recipes & CIELAB shade sign-off',
  },
  {
    key: 'ops:textiles:garmenting_finishing',
    sector: 'TEXTILES',
    sectorLabel: 'Textiles & Garmenting',
    tabKey: 'garmenting_finishing',
    role: 'GARMENTING_FINISHING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Garmenting & Finishing',
    shortLabel: 'Garmenting',
    description: 'CAD marker nesting utilization, sewing lines & steam finishing',
  },
  {
    key: 'ops:textiles:fabric_quality',
    sector: 'TEXTILES',
    sectorLabel: 'Textiles & Garmenting',
    tabKey: 'fabric_quality',
    role: 'FABRIC_QUALITY_INSPECTION_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Fabric 4-Point Quality QC',
    shortLabel: 'Fabric QC',
    description: 'ASTM D5430 4-point inspection points & CoA issuance',
  },

  // 12. JEWELLERY (5)
  {
    key: 'ops:jewellery:bullion_vault',
    sector: 'JEWELLERY',
    sectorLabel: 'Jewellery & Precious Metals',
    tabKey: 'bullion_vault',
    role: 'BULLION_VAULT_SECURITY_MANAGER',
    associatedDepartment: 'SECURITY',
    label: 'Bullion Vault & Custody',
    shortLabel: 'Bullion Vault',
    description: 'Fine gold/silver bullion ledger & dual-custody vault reconciliation',
  },
  {
    key: 'ops:jewellery:cad_cam',
    sector: 'JEWELLERY',
    sectorLabel: 'Jewellery & Precious Metals',
    tabKey: 'cad_cam',
    role: 'CAD_CAM_PROTOTYPING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'CAD/CAM & Wax Prototyping',
    shortLabel: 'CAD / CAM',
    description: '3D STL designs, wax tree weight & master rubber moulds',
  },
  {
    key: 'ops:jewellery:casting_melting',
    sector: 'JEWELLERY',
    sectorLabel: 'Jewellery & Precious Metals',
    tabKey: 'casting_melting',
    role: 'CASTING_MELTING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Induction Melting & Casting',
    shortLabel: 'Casting',
    description: 'Stoichiometric karatage alloy alloying & sprues recovery',
  },
  {
    key: 'ops:jewellery:karigar_jobwork',
    sector: 'JEWELLERY',
    sectorLabel: 'Jewellery & Precious Metals',
    tabKey: 'karigar_jobwork',
    role: 'GOLDSMITH_KARIGAR_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Karigar Job Work & Ghath',
    shortLabel: 'Karigar Work',
    description: 'Goldsmith issue/receipt, stone setting & ghath loss',
  },
  {
    key: 'ops:jewellery:hallmarking_qc',
    sector: 'JEWELLERY',
    sectorLabel: 'Jewellery & Precious Metals',
    tabKey: 'hallmarking_qc',
    role: 'GEMSTONE_HALLMARKING_QC_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'BIS Hallmarking & Gemstone QC',
    shortLabel: 'Hallmark QC',
    description: 'XRF purity assay, 6-digit HUID laser stamping & certificates',
  },

  // 13. LEATHER (5)
  {
    key: 'ops:leather:hide_wetblue',
    sector: 'LEATHER',
    sectorLabel: 'Leather & Tannery',
    tabKey: 'hide_wetblue',
    role: 'HIDE_WETBLUE_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Hide & Wet-Blue Drums',
    shortLabel: 'Wet-Blue',
    description: 'Liming/pickling drum recipes, chrome basicity & boil shrinkage',
  },
  {
    key: 'ops:leather:retanning_dyeing',
    sector: 'LEATHER',
    sectorLabel: 'Leather & Tannery',
    tabKey: 'retanning_dyeing',
    role: 'RETANNING_DYEING_CRUST_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Retanning & Dyeing Crust',
    shortLabel: 'Crust Dyeing',
    description: 'Drum retanning, fatliquoring, shade match & vacuum drying',
  },
  {
    key: 'ops:leather:splitting_shaving',
    sector: 'LEATHER',
    sectorLabel: 'Leather & Tannery',
    tabKey: 'splitting_shaving',
    role: 'SPLITTING_SHAVING_CALIBRATION_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Splitting & Shaving',
    shortLabel: 'Splitting',
    description: 'Bandknife calibration & 5-point hide thickness uniformity',
  },
  {
    key: 'ops:leather:finishing_embossing',
    sector: 'LEATHER',
    sectorLabel: 'Leather & Tannery',
    tabKey: 'finishing_embossing',
    role: 'FINISHING_BUFFING_EMBOSSING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Finishing & Embossing',
    shortLabel: 'Leather Finish',
    description: 'Spray pigment booths, hydraulic plate grain & Veslic rubs',
  },
  {
    key: 'ops:leather:area_qc',
    sector: 'LEATHER',
    sectorLabel: 'Leather & Tannery',
    tabKey: 'area_qc',
    role: 'LEATHER_QC_AREA_MEASUREMENT_MANAGER',
    associatedDepartment: 'QUALITY',
    label: 'Area Measurement & QC',
    shortLabel: 'Area & QC',
    description: 'Optical sq.ft leather grading & CoA certification',
  },

  // 14. FURNITURE (5)
  {
    key: 'ops:furniture:kiln_drying',
    sector: 'FURNITURE',
    sectorLabel: 'Furniture & Wood',
    tabKey: 'kiln_drying',
    role: 'TIMBER_SEASONING_KILN_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Timber Seasoning & Kilns',
    shortLabel: 'Timber Kiln',
    description: 'Wood kiln moisture cycles (EMC 6-8%) & shrinkage logs',
  },
  {
    key: 'ops:furniture:cnc_nesting',
    sector: 'FURNITURE',
    sectorLabel: 'Furniture & Wood',
    tabKey: 'cnc_nesting',
    role: 'DIMENSION_MILL_CNC_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Dimension Mill & CNC Nesting',
    shortLabel: 'CNC Nesting',
    description: 'Panel yield %, edge-banding PUR glue temp & tolerances',
  },
  {
    key: 'ops:furniture:upholstery_foam',
    sector: 'FURNITURE',
    sectorLabel: 'Furniture & Wood',
    tabKey: 'upholstery_foam',
    role: 'UPHOLSTERY_FOAM_CUTTING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Upholstery & Foam Cutting',
    shortLabel: 'Upholstery',
    description: 'Foam density cutting, seam pull strength & FR compliance',
  },
  {
    key: 'ops:furniture:sanding_finishing',
    sector: 'FURNITURE',
    sectorLabel: 'Furniture & Wood',
    tabKey: 'sanding_finishing',
    role: 'SANDING_FINISHING_POLISHING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Sanding, Lacquer & Polish',
    shortLabel: 'Wood Finishing',
    description: 'P80-P320 grit sanding, PU/UV spray gloss & adhesion QC',
  },
  {
    key: 'ops:furniture:kd_packaging',
    sector: 'FURNITURE',
    sectorLabel: 'Furniture & Wood',
    tabKey: 'kd_packaging',
    role: 'KD_PACKAGING_HARDWARE_KITTING_MANAGER',
    associatedDepartment: 'PACKING',
    label: 'KD Hardware Kitting & Packing',
    shortLabel: 'KD Packaging',
    description: 'Flat-pack hardware blisters, ISTA drop test & release',
  },

  // 15. DAIRY PRODUCTS (5)
  {
    key: 'ops:dairy:milk_reception',
    sector: 'DAIRY',
    sectorLabel: 'Dairy Products',
    tabKey: 'milk_reception',
    role: 'MILK_COLLECTION_RECEPTION_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'Milk Reception & Chilling Silos',
    shortLabel: 'Milk Reception',
    description: 'Tanker weighbridge, Fat/SNF analyzer & 2-4°C silo intake',
  },
  {
    key: 'ops:dairy:pasteurization',
    sector: 'DAIRY',
    sectorLabel: 'Dairy Products',
    tabKey: 'pasteurization',
    role: 'PASTEURIZATION_PROCESSING_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'HTST Pasteurization & Separation',
    shortLabel: 'Pasteurization',
    description: '72-75°C HTST hold logs, FDV divert & homogenization pressure',
  },
  {
    key: 'ops:dairy:fermentation',
    sector: 'DAIRY',
    sectorLabel: 'Dairy Products',
    tabKey: 'fermentation',
    role: 'FERMENTATION_CULTURE_MANAGER',
    associatedDepartment: 'PRODUCTION',
    label: 'Fermentation & Culture Vats',
    shortLabel: 'Fermentation',
    description: 'DVS starter cultures, curd pH drop curve & syneresis control',
  },
  {
    key: 'ops:dairy:dairy_qa_mbrt',
    sector: 'DAIRY',
    sectorLabel: 'Dairy Products',
    tabKey: 'dairy_qa_mbrt',
    role: 'QA_MBRT_ANTIBIOTIC_INCHARGE',
    associatedDepartment: 'QUALITY',
    label: 'Dairy QA & MBRT / Antibiotic',
    shortLabel: 'Dairy QA',
    description: 'MBRT decolorization, antibiotic residue tests & packing gate lock',
  },
  {
    key: 'ops:dairy:cold_chain',
    sector: 'DAIRY',
    sectorLabel: 'Dairy Products',
    tabKey: 'cold_chain',
    role: 'COLD_CHAIN_EXPIRY_MANAGER',
    associatedDepartment: 'INVENTORY',
    label: 'Cold-Chain & FEFO Expiry',
    shortLabel: 'Cold-Chain',
    description: '2-4°C reefer truck telemetry & FEFO batch dispatch release',
  },
];

export const CORE_MODULE_DEFINITIONS: ErpModuleDefinition[] = [
  {
    key: 'dashboard',
    label: 'Plant Dashboard',
    route: '/dashboard',
    section: 'Core Administration',
    description: 'Plant overview KPIs and tenant summary',
  },
  {
    key: 'users',
    label: 'Workforce & Roles',
    route: '/dashboard/users',
    section: 'Core Administration',
    description: 'Employee directory, onboarding, and role assignment',
  },
  {
    key: 'super-admin',
    label: 'Super Admin Portal',
    route: '/dashboard/super-admin',
    section: 'Core Administration',
    description: 'Rate governance, pricing, approvals, and enterprise controls',
  },
  {
    key: 'executive',
    label: 'Executive Portal',
    route: '/dashboard/executive',
    section: 'Core Administration',
    description: 'Executive KPIs and draft approval proposals',
  },
  {
    key: 'quality',
    label: 'Quality Department',
    route: '/dashboard/quality',
    section: 'Department Operations',
    description: 'QA/QC lot checks, inspection reports, and lab records',
  },
  {
    key: 'inventory',
    label: 'Inventory Department',
    route: '/dashboard/inventory',
    section: 'Department Operations',
    description: 'Warehouse storage, transfers, and stock thresholds',
  },
  {
    key: 'finance',
    label: 'Finance Department',
    route: '/dashboard/finance',
    section: 'Department Operations',
    description: 'P&L statements, cash/bank ledgers, payroll release, and tax records',
  },
  {
    key: 'hr',
    label: 'HR Department',
    route: '/dashboard/hr',
    section: 'Department Operations',
    description: 'Recruitment, attendance, compliance, safety, and employee relations',
  },
  {
    key: 'procurement',
    label: 'Procurement Dept',
    route: '/dashboard/procurement',
    section: 'Department Operations',
    description: 'Sourcing, purchase orders, material inward, and rate requests',
  },
  {
    key: 'sales',
    label: 'Sales Department',
    route: '/dashboard/sales',
    section: 'Department Operations',
    description: 'Leads, quotations, sales orders, dispatch, and billing',
  },
  {
    key: 'logistics',
    label: 'Logistics Department',
    route: '/dashboard/logistics',
    section: 'Department Operations',
    description: 'Inbound/outbound fleet dispatch, freight audit, and statutory docs',
  },
  {
    key: 'gate-security',
    label: 'Gate Security',
    route: '/dashboard/gate-security',
    section: 'Department Operations',
    description: 'Vehicle entries, visitor logs, gate material checks, and patrols',
  },
];

export const SPECIALIZED_MODULE_DEFINITIONS: ErpModuleDefinition[] =
  SPECIALIZED_OPS_DEFINITIONS.map((op) => ({
    key: op.key,
    label: op.label,
    route: `/dashboard/roles?sector=${op.sector}&tab=${op.tabKey}`,
    section: 'Specialized Operations Hub',
    description: op.description,
    sector: op.sector,
    sectorLabel: op.sectorLabel,
    tabKey: op.tabKey,
    defaultRole: op.role,
    associatedDepartment: op.associatedDepartment,
  }));

export const MODULE_DEFINITIONS: ErpModuleDefinition[] = [
  ...CORE_MODULE_DEFINITIONS,
  ...SPECIALIZED_MODULE_DEFINITIONS,
];

export const CORE_MODULE_KEYS: CoreErpModuleKey[] = CORE_MODULE_DEFINITIONS.map(
  (m) => m.key as CoreErpModuleKey,
);
export const ALL_SPECIALIZED_OPS_KEYS: SpecializedOpsModuleKey[] =
  SPECIALIZED_OPS_DEFINITIONS.map((m) => m.key);
export const ALL_MODULE_KEYS: ErpModuleKey[] = MODULE_DEFINITIONS.map((m) => m.key);
export const VALID_MODULE_KEY_SET = new Set<string>(ALL_MODULE_KEYS);

const SPECIALIZED_OPS_BY_ROLE = new Map<string, SpecializedOpsDefinition>(
  SPECIALIZED_OPS_DEFINITIONS.map((item) => [item.role.toUpperCase(), item]),
);

const OPS_KEYS_BY_DEPT = (dept: string): SpecializedOpsModuleKey[] =>
  SPECIALIZED_OPS_DEFINITIONS.filter(
    (item) => item.associatedDepartment.toUpperCase() === dept.toUpperCase(),
  ).map((item) => item.key);

export const STANDARD_BASE_ROLES: string[] = [
  'SUPER_ADMIN',
  'EXECUTIVE',
  'CEO',
  'MD',
  'OWNER',
  'QUALITY',
  'INVENTORY',
  'FINANCE',
  'HR',
  'PROCUREMENT',
  'SALES',
  'LOGISTICS',
  'GATE_SECURITY',
  'PRODUCTION',
  'PACKING',
  'SECURITY',
  'MACHINE_MAINTENANCE',
];

export const STANDARD_SUB_ROLES: string[] = [
  'QUALITY_MANAGER',
  'QUALITY_ASSISTANT_MANAGER',
  'QUALITY_ASSOCIATE_MANAGER',
  'INVENTORY_MANAGER',
  'INVENTORY_ASSISTANT_MANAGER',
  'INVENTORY_ASSOCIATE_MANAGER',
  'FINANCE_MANAGER',
  'FINANCE_ASSISTANT_MANAGER',
  'FINANCE_ASSOCIATE_MANAGER',
  'HR_MANAGER',
  'HR_ASSISTANT_MANAGER',
  'HR_ASSOCIATE_MANAGER',
  'PROCUREMENT_MANAGER',
  'PROCUREMENT_ASSISTANT_MANAGER',
  'PROCUREMENT_ASSOCIATE_MANAGER',
  'PURCHASING_SOURCING_MANAGER',
  'PURCHASING_SOURCING_ASSISTANT_MANAGER',
  'PURCHASING_SOURCING_ASSOCIATE_MANAGER',
  'SALES_MANAGER',
  'SALES_ASSISTANT_MANAGER',
  'SALES_ASSOCIATE_MANAGER',
  'LOGISTICS_MANAGER',
  'LOGISTICS_ASSISTANT_MANAGER',
  'LOGISTICS_ASSOCIATE_MANAGER',
  'GATE_SECURITY_MANAGER',
  'GATE_SECURITY_ASSISTANT_MANAGER',
  'GATE_SECURITY_ASSOCIATE_MANAGER',
  'SECURITY_MANAGER',
  'SECURITY_ASSISTANT_MANAGER',
  'SECURITY_ASSOCIATE_MANAGER',
  'PRODUCTION_MANAGER',
  'PRODUCTION_ASSISTANT_MANAGER',
  'PRODUCTION_ASSOCIATE_MANAGER',
  'PACKING_MANAGER',
  'PACKING_ASSISTANT_MANAGER',
  'PACKING_ASSOCIATE_MANAGER',
  'MACHINE_MAINTENANCE_MANAGER',
  'MACHINE_MAINTENANCE_ASSISTANT_MANAGER',
  'MACHINE_MAINTENANCE_ASSOCIATE_MANAGER',
];

const LEADERSHIP_DEFAULT_MODULES: ErpModuleKey[] = [
  'dashboard',
  'executive',
  'users',
  'quality',
  'inventory',
  'finance',
  'hr',
  'procurement',
  'sales',
  'logistics',
  'gate-security',
  ...ALL_SPECIALIZED_OPS_KEYS,
];

const BASE_ROLE_DEFAULTS: Record<string, ErpModuleKey[]> = {
  SUPER_ADMIN: [...ALL_MODULE_KEYS],
  CEO: [...LEADERSHIP_DEFAULT_MODULES],
  MD: [...LEADERSHIP_DEFAULT_MODULES],
  OWNER: [...LEADERSHIP_DEFAULT_MODULES],
  EXECUTIVE: [...LEADERSHIP_DEFAULT_MODULES],
  QUALITY: ['dashboard', 'quality', ...OPS_KEYS_BY_DEPT('QUALITY')],
  INVENTORY: ['dashboard', 'inventory', ...OPS_KEYS_BY_DEPT('INVENTORY')],
  FINANCE: ['dashboard', 'finance'],
  HR: ['dashboard', 'hr', 'users'],
  PROCUREMENT: ['dashboard', 'procurement'],
  PURCHASING_SOURCING: ['dashboard', 'procurement'],
  SALES: ['dashboard', 'sales'],
  LOGISTICS: ['dashboard', 'logistics'],
  GATE_SECURITY: ['dashboard', 'gate-security'],
  SECURITY: ['dashboard', 'gate-security', ...OPS_KEYS_BY_DEPT('SECURITY')],
  PRODUCTION: ['dashboard', ...OPS_KEYS_BY_DEPT('PRODUCTION')],
  PACKING: ['dashboard', ...OPS_KEYS_BY_DEPT('PACKING')],
  MACHINE_MAINTENANCE: ['dashboard', ...OPS_KEYS_BY_DEPT('MACHINE_MAINTENANCE')],
};

const SPECIALIZED_ROLE_SET = new Set<string>(
  ALL_SPECIALIZED_ROLES_METADATA.map((r) => String(r.role).toUpperCase()),
);

export function resolveSpecializedSector(subCategory?: string | null): SpecializedSectorKey | null {
  const normalized = String(subCategory || '')
    .trim()
    .toLowerCase();
  if (!normalized) return null;

  if (normalized.includes('dairy') || normalized.includes('milk') || normalized.includes('cheese') || normalized.includes('butter') || normalized.includes('curd') || normalized.includes('yogurt') || normalized.includes('ice cream')) {
    return 'DAIRY';
  }
  if (normalized.includes('furniture') || normalized.includes('wood') || normalized.includes('timber') || normalized.includes('carpentry') || normalized.includes('cabinet')) {
    return 'FURNITURE';
  }
  if (normalized.includes('leather') || normalized.includes('tannery') || normalized.includes('tanning') || normalized.includes('hide') || normalized.includes('skin')) {
    return 'LEATHER';
  }
  if (normalized.includes('jewel') || normalized.includes('jewelry') || normalized.includes('jewellery') || normalized.includes('gold') || normalized.includes('diamond') || normalized.includes('bullion')) {
    return 'JEWELLERY';
  }
  if (normalized.includes('textile') || normalized.includes('apparel') || normalized.includes('garment') || normalized.includes('fabric') || normalized.includes('yarn')) {
    return 'TEXTILES';
  }
  if (normalized.includes('cable') || normalized.includes('wire')) {
    return 'CABLE_WIRE';
  }
  if (normalized.includes('electric') || normalized.includes('equipment') || normalized.includes('transformer') || normalized.includes('switchgear')) {
    return 'ELECTRIC_EQUIPMENT';
  }
  if (normalized.includes('electron')) {
    return 'ELECTRONICAL';
  }
  if (normalized.includes('auto') || normalized.includes('vehicle')) {
    return 'AUTOMOBILE';
  }
  if (normalized === 'pipes' || normalized.includes('pipe')) {
    return 'PIPES';
  }
  if (normalized.includes('rubber') || normalized.includes('tyre') || normalized.includes('tire')) {
    return 'RUBBER';
  }
  if (normalized === 'paint' || normalized.includes('paint') || normalized.includes('coating')) {
    return 'PAINT';
  }
  if (normalized === 'chemicals' || normalized.includes('chemical')) {
    return 'CHEMICAL';
  }
  if (normalized.includes('glass') || normalized.includes('ceramic')) {
    return 'GLASS';
  }
  if (normalized.includes('steel') || normalized.includes('heavy metal')) {
    return 'STEEL';
  }
  return null;
}

export function getBaseRoleGroup(role: string): string | null {
  const upper = String(role || '').trim().toUpperCase();
  if (!upper) return null;

  // Individual specialized roles must NOT inherit a shared department catch-all group
  if (SPECIALIZED_ROLE_SET.has(upper) || SPECIALIZED_OPS_BY_ROLE.has(upper)) {
    return null;
  }

  if (['SUPER_ADMIN', 'CEO', 'MD', 'OWNER', 'EXECUTIVE'].includes(upper)) {
    return upper;
  }
  if (upper.startsWith('QUALITY')) return 'QUALITY';
  if (upper.startsWith('INVENTORY')) return 'INVENTORY';
  if (upper.startsWith('FINANCE')) return 'FINANCE';
  if (upper === 'HR' || upper.startsWith('HR_')) return 'HR';
  if (upper.startsWith('PROCUREMENT') || upper.startsWith('PURCHASING_SOURCING')) {
    return 'PROCUREMENT';
  }
  if (upper.startsWith('SALES')) return 'SALES';
  if (upper.startsWith('LOGISTICS')) return 'LOGISTICS';
  if (upper.startsWith('GATE_SECURITY') || upper.startsWith('SECURITY')) {
    return upper.startsWith('GATE_SECURITY') ? 'GATE_SECURITY' : 'SECURITY';
  }
  if (upper.startsWith('PRODUCTION')) return 'PRODUCTION';
  if (upper.startsWith('PACKING')) return 'PACKING';
  if (upper.startsWith('MACHINE_MAINTENANCE')) return 'MACHINE_MAINTENANCE';

  return null;
}

export function getDefaultAllowedModulesForRole(
  role: string,
  department?: string,
): ErpModuleKey[] {
  const upperRole = String(role || '').trim().toUpperCase();

  // Exact granular 1-to-1 specialized role match first
  const specializedOp = SPECIALIZED_OPS_BY_ROLE.get(upperRole);
  if (specializedOp) {
    return ['dashboard', specializedOp.key];
  }

  if (BASE_ROLE_DEFAULTS[upperRole]) {
    return [...BASE_ROLE_DEFAULTS[upperRole]];
  }

  const baseGroup = getBaseRoleGroup(upperRole);
  if (baseGroup && BASE_ROLE_DEFAULTS[baseGroup]) {
    return [...BASE_ROLE_DEFAULTS[baseGroup]];
  }

  if (department) {
    const upperDept = String(department).trim().toUpperCase();
    const deptGroup = getBaseRoleGroup(upperDept);
    if (deptGroup && BASE_ROLE_DEFAULTS[deptGroup]) {
      return [...BASE_ROLE_DEFAULTS[deptGroup]];
    }
  }

  return ['dashboard'];
}

export function sanitizeModuleKeys(modules: string[]): ErpModuleKey[] {
  const unique = new Set<ErpModuleKey>();
  for (const m of modules || []) {
    const key = String(m || '').trim() as ErpModuleKey;
    if (VALID_MODULE_KEY_SET.has(key)) {
      unique.add(key);
    }
  }
  return Array.from(unique);
}

/**
 * Upgrade legacy saved DB arrays containing the deprecated 'roles' catch-all
 * into role-specific granular 'ops:*' permissions without leaking unrelated modules.
 */
export function normalizeSavedModulesForRole(
  role: string,
  rawModules: string[],
): ErpModuleKey[] {
  const sanitized = sanitizeModuleKeys(rawModules);
  const hadLegacyRolesKey = (rawModules || []).some(
    (m) => String(m || '').trim() === 'roles',
  );
  const hasAnyGranularOps = sanitized.some((k) => k.startsWith('ops:'));

  if (hadLegacyRolesKey && !hasAnyGranularOps) {
    const defaults = getDefaultAllowedModulesForRole(role);
    const defaultOps = defaults.filter((k) => k.startsWith('ops:'));
    return Array.from(new Set<ErpModuleKey>([...sanitized, ...defaultOps]));
  }

  return sanitized;
}
