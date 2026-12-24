/* Hanekom Innovations — product catalogue data
   Originally from the Hanekom Innovations Complete Product Catalogue 2026.

   NO PRICES LIVE IN THIS FILE — and none may be added. The public catalogue
   never publishes prices: every figure is supplied on Hanekom's written
   quotation. Odoo remains the system of record for products and stock.

   Descriptions, categories, images, and the size and colour option sets are
   edited here by hand. Every page reads from this file. */

window.HANEKOM_CATEGORIES = [
  { id: 'workwear',    name: 'Protective Workwear',   blurb: 'Conti suits, worksuits and specialist flame and acid resistant garments.' },
  { id: 'hivis',       name: 'Hi-Vis & Outerwear',    blurb: 'Reflective vests and cold-weather layers for visibility and exposure.' },
  { id: 'hand',        name: 'Hand Protection',       blurb: 'Nitrile grip, cut-resistant and welding gloves.' },
  { id: 'respiratory', name: 'Respiratory Protection',blurb: 'Disposable dust masks, FFP2 and FFP3 respirators.' },
  { id: 'eye',         name: 'Eye & Face Protection', blurb: 'Safety spectacles, goggles and welding shields.' },
  { id: 'head',        name: 'Head Protection',       blurb: 'Hard hats with and without chin-strap retention.' },
  { id: 'hearing',     name: 'Hearing Protection',    blurb: 'Ear muffs rated for noisy industrial environments.' },
  { id: 'foot',        name: 'Safety Footwear',       blurb: 'Safety boots for routine and demanding site duty.' },
  { id: 'gumboots',    name: 'Gumboots',              blurb: 'Water-resistant footwear for wet and wash-down work.' },
  { id: 'body',        name: 'Task-Specific Body',    blurb: 'Leather aprons and spats, snake gaiters, disposable coveralls.' },
  { id: 'height',      name: 'Working at Height',     blurb: 'EN 361 harnesses, positioning and rope-access systems.' },
  { id: 'lanyards',    name: 'Lanyards & Tool Retention', blurb: 'Energy-absorbing lanyards and dropped-object control.' },
  { id: 'srl',         name: 'Self-Retracting Lifelines', blurb: 'EN 360 webbing and wire-rope fall arrest blocks.' }
];

window.HANEKOM_PRODUCTS = [
  /* ---- Protective workwear ---- */
  { code:'P01', name:'Impressions 65/35 Conti Suit', variant:'All Colours', cat:'workwear', brand:'Impressions',
    desc:'Durable everyday two-piece workwear for industrial teams, with colour options for role or company identification.',
    tag:'Workwear | Colour options', spec:'Model / options: confirm on quote', img:'P01' },
  { code:'P03', name:'100% POLYESTER WORKSUIT', variant:'Two-piece', cat:'workwear', brand:'Hanekom',
    desc:'Lightweight two-piece workwear suited to general duties, housekeeping and warm working conditions.',
    tag:'Lightweight workwear', spec:'Model / options: confirm on quote', img:'P03' },
  { code:'P04', name:'Storm Acid Resistant Worksuit', variant:'', cat:'workwear', brand:'Storm',
    desc:'Acid-resistant workwear option for chemical-handling and process environments; confirm the exact supplied model.',
    tag:'Chemical handling', spec:'Representative image — confirm exact item', img:'P04' },
  { code:'P02', name:'D59 Flame & Acid Resistant Worksuit', variant:'', cat:'workwear', brand:'D59',
    desc:'Heavy-duty workwear for tasks where flame and acid-splash hazards require enhanced garment protection.',
    tag:'Specialist workwear', spec:'Model / options: confirm on quote', img:'P02' },

  /* ---- Hi-vis & outerwear ---- */
  { code:'P06', name:'Hi Vis Orange/Navy 2 Tone Executive Vest', variant:'', cat:'hivis', brand:'LEO Workwear',
    desc:'Zip-front two-tone executive hi-vis vest in fluorescent orange and navy with silver reflective bands, a clear chest ID badge window and utility pockets.',
    tag:'High visibility', spec:'Model / options: confirm on quote', img:'P06' },
  { code:'P05', name:'Impression Hi-Viz Lime Reflective Vest', variant:'', cat:'hivis', brand:'Impression',
    desc:'Zip-front hi-viz lime vest with silver reflective shoulder and waist bands and a clear chest ID badge holder.',
    tag:'High visibility', spec:'Model / options: confirm on quote', img:'P05' },
  { code:'P07', name:'WATT Hi Vis Orange Bunny Jacket', variant:'', cat:'hivis', brand:'WATT',
    desc:'Padded orange hi-vis bunny jacket with silver reflective bands, black knit collar, cuffs and hem for cold shifts and exposed outdoor work.',
    tag:'Cold-weather layer', spec:'Model / options: confirm on quote', img:'P07' },

  /* ---- Hand protection ---- */
  { code:'C03', name:'GLO 300 Flexinite Grip Glove', variant:'Foam nitrile palm, blue knitted liner', cat:'hand', brand:'HSE Solutions',
    desc:'Foam nitrile palm-coated grip glove from the hse SOLUTIONS Flexinite range, with a blue knitted liner and ribbed knit cuff for general handling where abrasion resistance, dexterity and secure grip are important. EN388-marked; confirm sizes on quotation.',
    tag:'Nitrile-coated glove', spec:'Model GLO300-10 — EN388-marked; confirm sizes on quote', img:'C03' },
  { code:'C04', name:'GLO 305 Flexinite Cut SP Glove', variant:'Sandy nitrile palm, cut-resistant knit liner', cat:'hand', brand:'HSE Solutions',
    desc:'Sandy nitrile palm-coated cut-resistant glove from the hse SOLUTIONS Flexinite range, with a blue knitted liner and ribbed knit cuff for handling sharp-edged materials while keeping a secure grip. EN388-marked; confirm cut level and sizes on quotation.',
    tag:'Cut-resistant glove', spec:'Model GLOMSP-10 — EN388-marked; confirm cut level and sizes on quote', img:'C04' },
  { code:'P10', name:'Double Palm Flame Retardant Welding Gloves', variant:'', cat:'hand', brand:'Hanekom',
    desc:'Flame-retardant split-leather welding gloves in red with contrast black stitching, built with a reinforced double palm for hot-work handling. The extended gauntlet-style cuff shields the wrist and forearm from sparks and radiant heat. EN 388 and EN 407 markings and a size tag are printed on the cuff; size 10.5 pictured. Confirm ratings, lining and sizes on quotation.',
    tag:'Hand protection', spec:'Split leather, reinforced double palm; EN 388 / EN 407 marked; size 10.5 shown; confirm sizes on quote', img:'P10' },

  /* ---- Respiratory ---- */
  { code:'C01', name:'Karam Disposable Dust Mask', variant:'', cat:'respiratory', brand:'KARAM',
    desc:'Single-use dust mask for basic nuisance-particle control; confirm suitability for the assessed airborne hazard.',
    tag:'Disposable respiratory PPE', spec:'Model / options: confirm on quote', img:'C01' },
  { code:'C10', name:'KARAM FFP3 Mask', variant:'', cat:'respiratory', brand:'KARAM',
    desc:'FFP3 disposable respirator for higher-level particulate filtration where the task requires enhanced protection.',
    tag:'Respiratory PPE', spec:'FFP3 class — confirm fit testing', img:'C10' },
  { code:'C11', name:'KARAM FFP2 Welding Mask', variant:'', cat:'respiratory', brand:'KARAM',
    desc:'FFP2 respirator for welding-related particulate exposure; confirm fit, use limits and PPE compatibility.',
    tag:'Respiratory PPE', spec:'FFP2 class — confirm fit testing', img:'C11' },

  /* ---- Eye & face ---- */
  { code:'C06', name:'ES 001 Karam Clear Sporty Glasses', variant:'', cat:'eye', brand:'KARAM',
    desc:'Clear wraparound-style safety glasses for everyday eye protection in workshops, warehouses and industrial tasks.',
    tag:'Eye protection', spec:'Model / options: confirm on quote', img:'C06' },
  { code:'C05', name:'Dromex Sporty Clear Goggles', variant:'', cat:'eye', brand:'Dromex',
    desc:'Clear sporty goggles for impact and dust protection, with a lightweight profile for routine site use.',
    tag:'Eye protection', spec:'Model / options: confirm on quote', img:'C05' },
  { code:'C07', name:'ES 015 Karam Safety Glasses', variant:'Euro Style', cat:'eye', brand:'KARAM',
    desc:'Euro-style safety glasses offering lightweight eye coverage for visitors, operators and routine site activities.',
    tag:'Eye protection', spec:'Model / options: confirm on quote', img:'C07' },
  { code:'P11', name:'KARAM ES 61 Welding Shield', variant:'', cat:'eye', brand:'KARAM',
    desc:'Handheld welding shield that helps protect the face and eyes; confirm the required lens shade and configuration.',
    tag:'Face protection', spec:'Confirm required lens shade', img:'P11' },

  /* ---- Head ---- */
  { code:'C08', name:'Nikki Hard Hat', variant:'', cat:'head', brand:'Nikki',
    desc:'General-purpose hard hat for overhead-impact protection on construction, maintenance and industrial sites.',
    tag:'Head protection', spec:'Model / options: confirm on quote', img:'C08' },
  { code:'C09', name:'PN542 Karam Hard Hat', variant:'2-point chin strap', cat:'head', brand:'KARAM',
    desc:'KARAM hard hat with a two-point chin strap for improved retention during active or elevated work.',
    tag:'Head protection', spec:'2-point chin strap retention', img:'C09' },

  /* ---- Hearing ---- */
  { code:'P13', name:'Karam EP21 Ear Muff', variant:'27 dB', cat:'hearing', brand:'KARAM',
    desc:'Over-ear hearing protector rated at 27 dB for noisy industrial environments, subject to exposure assessment.',
    tag:'Hearing protection', spec:'27 dB attenuation rating', img:'P13' },

  /* ---- Footwear ---- */
  { code:'P14', name:'Rebel FX2 Safety Boot', variant:'', cat:'foot', brand:'Rebel Safety Gear',
    desc:'Practical safety boot for routine site work, balancing protective coverage with everyday wearability.',
    tag:'Safety footwear', spec:'Model / options: confirm on quote', img:'P14' },
  { code:'P17', name:'Grittgear Mangano Safety Boot', variant:'', cat:'foot', brand:'Grittgear',
    desc:'Robust safety boot for demanding daily site use; confirm sole, toe protection and available sizing.',
    tag:'Safety footwear', spec:'Confirm sole and toe protection', img:'P17' },
  { code:'P15', name:'Tasco Safety Boot', variant:'', cat:'foot', brand:'Tasco',
    desc:'Industrial safety boot option for workshops, construction and general plant duties; confirm the protection specification.',
    tag:'Safety footwear', spec:'Model / options: confirm on quote', img:'P15',
    // the only photograph supplied for this line shows the packaging rather
    // than the boot — flagged rather than substituted with another product
    imgNote:'The supplied photograph shows the packaging, not the boot itself. Ask us for a product photograph before ordering.' },
  { code:'P16', name:'Bova Chelsea Safety Boot', variant:'', cat:'foot', brand:'Bova',
    desc:'Chelsea-style safety boot offering easy slip-on access for supervisors, technicians and mobile site personnel.',
    tag:'Safety footwear', spec:'Model / options: confirm on quote', img:'P16' },

  /* ---- Gumboots ---- */
  { code:'P18', name:'Egoli Gum Boot', variant:'', cat:'gumboots', brand:'Egoli',
    desc:'Economical gumboot for wet, muddy and wash-down environments requiring basic water-resistant footwear.',
    tag:'Water-resistant footwear', spec:'Model / options: confirm on quote', img:'P18' },
  { code:'P19', name:'Stimela Gum Boot', variant:'', cat:'gumboots', brand:'Stimela',
    desc:'Heavy-duty gumboot for industrial and agricultural wet-work; confirm sole and toe-protection options.',
    tag:'Water-resistant footwear', spec:'Confirm sole and toe options', img:'P19' },

  /* ---- Task-specific body ---- */
  { code:'P09', name:'Zam Leather Spat', variant:'', cat:'body', brand:'Zam',
    desc:'Leather lower-leg cover designed to shield footwear and ankles from sparks, spatter and hot debris.',
    tag:'Leather lower-leg protection', spec:'Model / options: confirm on quote', img:'P09' },
  { code:'P08', name:'Zam Leather Apron', variant:'', cat:'body', brand:'Zam',
    desc:'Leather apron providing front-body coverage against sparks, heat and abrasion during welding or grinding.',
    tag:'Leather body protection', spec:'Model / options: confirm on quote', img:'P08' },
  { code:'P12', name:'ASI Snake Gaiter', variant:'', cat:'body', brand:'ASI',
    desc:'Protective gaiter designed to reduce lower-leg exposure in snake-prone field, farming and outdoor work.',
    tag:'Lower-leg protection', spec:'Model / options: confirm on quote', img:'P12' },
  { code:'C02', name:'30203/65 KARAM Disposable Coverall', variant:'65g Microporous Type 5/6', cat:'body', brand:'KARAM',
    desc:'Lightweight 65 g microporous disposable coverall for Type 5/6 particulate and limited liquid-splash protection.',
    tag:'Disposable chemical protection', spec:'Type 5/6 | 65 g microporous', img:'C02' },

  /* ---- Working at height ---- */
  { code:'PN 10(S)+PN 361', id:'PN10S', name:'Full Body Harness with Double Lanyard', variant:'Steel scaffold hooks', cat:'height', brand:'KARAM',
    desc:'Entry-level full-body fall-arrest set with a double lanyard and scaffold hooks for continuous connection.',
    tag:'Harness + lanyard', spec:'EN 361 + EN 355 | 1.7 m | dorsal', img:'PN10S' },
  { code:'PN 21(WB)+PN 361', id:'PN21WB', name:'Waist-Belt Harness with Double Lanyard', variant:'Steel scaffold hooks', cat:'height', brand:'KARAM',
    desc:'Full-body harness with positioning waist belt and twin lanyard for support and mobility at height.',
    tag:'Harness + lanyard + belt', spec:'EN 361 + EN 355 | 1.75 m', img:'PN21WB' },
  { code:'PN 24', id:'PN24', name:'Padded Dorsal and Sternal Full Body Harness', variant:'', cat:'height', brand:'KARAM',
    desc:'Padded harness with dorsal and sternal attachment points for improved comfort during extended fall-arrest work.',
    tag:'Padded fall-arrest harness', spec:'EN 361 | dorsal + sternal | 1.50 kg', img:'PN24' },
  { code:'PN 42(03)', id:'PN4203', name:'Padded Work-Positioning Full Body Harness', variant:'', cat:'height', brand:'KARAM',
    desc:'Padded harness combining fall-arrest and work-positioning functions for maintenance and access tasks.',
    tag:'Fall arrest + positioning', spec:'EN 361 + EN 358 | 2.04 kg', img:'PN4203' },
  { code:'PN 56', id:'PN56', name:'Padded Tower and Rope-Access Harness', variant:'', cat:'height', brand:'KARAM',
    desc:'Four-point padded harness for tower climbing and rope-access work requiring multiple attachment options.',
    tag:'Four-point tower harness', spec:'EN 361 + EN 358 + EN 813 | 2.24 kg', img:'PN56' },
  { code:'MAGNA 2', id:'MAGNA2', name:'Alpha Series Work-Positioning Harness', variant:'', cat:'height', brand:'KARAM',
    desc:'Advanced positioning harness with dorsal, sternal and lateral points for supported hands-free work at height.',
    tag:'Advanced positioning harness', spec:'Dorsal + sternal + lateral | 2.50 kg', img:'MAGNA2' },
  { code:'MAGNA 3', id:'MAGNA3', name:'Alpha Series Rope-Access Harness', variant:'', cat:'height', brand:'KARAM',
    desc:'Advanced rope-access harness combining fall-arrest, positioning and sit-harness functions for technical teams.',
    tag:'Advanced rope-access harness', spec:'EN 361 + EN 358 + EN 813 | 2.30 kg', img:'MAGNA3' },

  /* ---- Lanyards & tool retention ---- */
  { code:'TL 01(N)', id:'TL01', name:'Single Tool Lanyard with Karabiner', variant:'', cat:'lanyards', brand:'KARAM',
    desc:'Adjustable single-leg tool lanyard that helps retain one tool and reduce dropped-object risk at height.',
    tag:'Single tool retention', spec:'85–135 cm | tools up to 10 kg', img:'TL01' },
  { code:'TL 02(N)', id:'TL02', name:'Twin Tool Lanyard with Karabiner', variant:'', cat:'lanyards', brand:'KARAM',
    desc:'Twin-leg tool lanyard for securing two tools or maintaining retention during tool changeover.',
    tag:'Twin tool retention', spec:'Twin leg | tools up to 10 kg', img:'TL02' },
  { code:'PN 361(30)', id:'PN36130', name:'Forked Lanyard with Energy Absorber', variant:'', cat:'lanyards', brand:'KARAM',
    desc:'Forked energy-absorbing lanyard supporting continuous attachment between suitable anchor points.',
    tag:'Energy-absorbing lanyard', spec:'EN 355 | 1.5 m / 1.8 m / 2.0 m', img:'PN36130' },

  /* ---- Self-retracting lifelines ---- */
  { code:'MIC 02', id:'MIC02', name:'2 m Micron Webbing Block', variant:'', cat:'srl', brand:'KARAM',
    desc:'Lightweight two-metre webbing block for compact personal fall arrest and short-range movement.',
    tag:'Compact retractable block', spec:'EN 360 | 2 m webbing | 1.17 kg', img:'MIC02' },
  { code:'TPGS 3.5', id:'TPGS35', name:'3.5 m Wire-Rope Self-Retracting Lifeline', variant:'', cat:'srl', brand:'KARAM',
    desc:'Compact wire-rope self-retracting lifeline for shorter-range fall protection with fast line take-up.',
    tag:'Retractable fall arrester', spec:'EN 360 | 3.5 m | 2.23 kg | ATEX', img:'TPGS35' },
  { code:'TPGS 06', id:'TPGS06', name:'6 m Wire-Rope Self-Retracting Lifeline', variant:'', cat:'srl', brand:'KARAM',
    desc:'Six-metre wire-rope self-retracting lifeline for mobile work zones requiring additional reach.',
    tag:'Retractable fall arrester', spec:'EN 360 | 6 m | 2.88 kg | ATEX', img:'TPGS06' },
  { code:'TPGS 10', id:'TPGS10', name:'10 m Wire-Rope Self-Retracting Lifeline', variant:'', cat:'srl', brand:'KARAM',
    desc:'Ten-metre wire-rope self-retracting lifeline for larger work areas and elevated access routes.',
    tag:'Retractable fall arrester', spec:'EN 360 | 10 m | 4.28 kg | ATEX', img:'TPGS10' },
  { code:'TPGS 15', id:'TPGS15', name:'15 m Wire-Rope Self-Retracting Lifeline', variant:'', cat:'srl', brand:'KARAM',
    desc:'Long-reach fifteen-metre wire-rope self-retracting lifeline for extensive work zones.',
    tag:'Retractable fall arrester', spec:'EN 360 | 15 m | 5.65 kg | ATEX', img:'TPGS15' }
];

/* Starter kits: a first-time buyer arriving with an empty quote list gets a
   plausible head-to-toe selection in one tap rather than a dead end.
   Codes must exist in HANEKOM_PRODUCTS above. */
window.HANEKOM_KITS = [
  { id:'site',   name:'General site kit',
    blurb:'Head-to-toe basics for a visitor, supervisor or new starter.',
    codes:['C08','P06','P14','C03','C06'] },
  { id:'weld',   name:'Welding &amp; hot work kit',
    blurb:'Face, hand and body protection for grinding and hot work.',
    codes:['P11','P10','P08','P09','C11'] },
  { id:'height', name:'Working-at-height kit',
    blurb:'EN 361 fall arrest set with retention and visibility.',
    codes:['PN 10(S)+PN 361','C09','TL 01(N)','P05'] },
  { id:'wet',    name:'Wet-work &amp; utility kit',
    blurb:'Water-resistant and chemical-handling essentials.',
    codes:['P19','P04','P05','C05'] }
];

/* give every product a DOM-safe id and its own page URL.
   The slug carries the brand and product name because that is what buyers
   actually search for — "bova chelsea safety boot zambia". */
/* Expanded 2026 priceless catalogue additions */
window.HANEKOM_CATEGORIES.push(...[{"id": "confined", "name": "Confined-Space Access", "blurb": "Tripods, davit arms and entry systems for planned confined-space work."}, {"id": "rescue", "name": "Rescue & Evacuation", "blurb": "Recovery stretchers, evacuation devices and rescue kits."}, {"id": "anchorage", "name": "Anchorage & Fall Arrest", "blurb": "Temporary lifelines and guided fall-arrest equipment."}]);
window.HANEKOM_PRODUCTS.push(...[{"code": "Hi-Viz Vulkan 2-Tone", "name": "Hi-Viz Vulkan 2-Tone Shirt", "cat": "hivis", "brand": "Vulkan", "desc": "Two-tone hi-vis work shirt in orange over navy with silver reflective bands around the body and sleeves, button-front placket, two button-flap chest pockets and adjustable button cuffs. Comfortable long-sleeve shirt for roadworks, mining and outdoor crews. Confirm fabric, sizes and quantity on quotation.", "tag": "High-visibility shirt", "spec": "Long-sleeve two-tone work shirt; confirm sizes on quote", "img": "EXP-VULKAN"}, {"code": "Javlin Hi-Viz Workshirt", "name": "Hi-Vis Javlin Two Tone Vented Long Sleeve Work Shirt", "cat": "hivis", "brand": "Javlin", "desc": "Two-tone hi-vis long-sleeve work shirt in fluorescent yellow over navy with silver reflective bands around the body and sleeves, navy collar, button-front placket, two button-flap chest pockets and buttoned cuffs. Comfortable vented work shirt for roadworks, mining and outdoor crews. Confirm fabric, sizes and quantity on quotation.", "tag": "High-visibility shirt", "spec": "Long-sleeve two-tone vented work shirt; confirm sizes on quote", "img": "EXP-JAVLIN-HIVIZ"}, {"code": "Pigskin gloves", "name": "Pigskin Leather Gloves", "cat": "hand", "brand": "Dromex", "desc": "Soft pigskin full-grain leather gloves in a natural tan finish, with contrast red-bound cuffs and reinforced palm stitching. Designed for TIG welding and driver-glove handling where heat, sparks and abrasion are a concern. EN388-marked with CE certification; size 10 pictured. Confirm ratings, lining and sizes on quotation.", "tag": "Leather hand protection", "spec": "Dromex GTIG — pigskin full-grain leather, EN388-marked; size 10 shown; confirm sizes on quote", "img": "EXP-PIGSKIN"}, {"code": "PVC gloves", "name": "PVC Industrial Gloves", "cat": "hand", "brand": "Hanekom", "desc": "PVC-coated gloves for wet and oily handling. Confirm chemical compatibility and glove length for the application.", "tag": "PVC hand protection", "spec": "Confirm size, length and chemical compatibility", "img": "EXP-PVC-GLOVES"}, {"code": "KARAM impact gloves", "name": "KARAM High-Impact Safety Gloves", "cat": "hand", "brand": "KARAM", "desc": "Impact gloves with TPR padding, nitrile grip and secure cuffs for demanding industrial handling.", "tag": "Impact hand protection", "spec": "Confirm impact and cut rating for the task", "img": "EXP-IMPACT-GLOVES"}, {"code": "Safeco safety cap", "name": "Safeco Industrial Safety Cap", "cat": "head", "brand": "Safeco", "desc": "Industrial protective headwear for sites with overhead impact hazards; confirm the specified model and approval.", "tag": "Head protection", "spec": "Confirm certification and fit", "img": "EXP-SAFECO-CAP"}, {"code": "KARAM corded ear plugs", "name": "KARAM Disposable Corded Ear Plugs", "cat": "hearing", "brand": "KARAM", "desc": "Soft foam corded ear plugs for industrial hearing protection. Select attenuation using the measured noise exposure.", "tag": "Hearing protection", "spec": "Confirm attenuation rating", "img": "EXP-CORDED-PLUGS"}, {"code": "Thunder T2H", "name": "Honeywell Howard Leight Thunder T2H Earmuff", "cat": "hearing", "brand": "Honeywell", "desc": "Helmet-mounted dielectric earmuff for industrial and electrical work environments. Confirm helmet compatibility and attenuation.", "tag": "Helmet-mounted earmuff", "spec": "Confirm compatible helmet and attenuation", "img": "EXP-THUNDER-T2H"}, {"code": "Stimela steel toe midsole", "name": "Stimela Steel-Toe & Midsole Gumboot", "cat": "gumboots", "brand": "Stimela", "desc": "Heavy-duty gumboot option with steel toe and midsole for wet industrial and agricultural work; confirm exact rating and sizing.", "tag": "Protective gumboot", "spec": "Steel toe and midsole; confirm rating", "img": "EXP-STIMELA-STEEL"}, {"code": "Wayne gumboots", "name": "Wayne White Gumboots", "cat": "gumboots", "brand": "Wayne", "desc": "White gumboots for hygiene-sensitive and wet work. Confirm sole, protective rating and size before ordering.", "tag": "Water-resistant footwear", "spec": "Confirm sole and protection options", "img": "EXP-WAYNE"}, {"code": "Disposable shoe covers", "name": "Disposable Shoe Covers", "cat": "body", "brand": "Hanekom", "desc": "Single-use shoe covers for clean indoor areas and visitor access. Confirm material, pack quantity and slip resistance.", "tag": "Disposable lower-leg protection", "spec": "Confirm pack quantity and material", "img": "EXP-SHOE-COVERS"}, {"code": "DuPont Tyvek coverall", "name": "DuPont Tyvek Disposable Coverall", "cat": "body", "brand": "DuPont", "desc": "Disposable protective coverall for particulate and limited liquid-splash applications; confirm the exact Tyvek model and certification.", "tag": "Disposable body protection", "spec": "Confirm exact model, size and protection type", "img": "EXP-TYVEK"}, {"code": "PN 42(03)(W)", "name": "KARAM Ladies Full-Body Harness", "cat": "height", "brand": "KARAM", "desc": "Women-specific full-body harness from the KARAM ladies range. Confirm attachment points, fit and certification for the work system.", "tag": "Ladies harness", "spec": "Model PN 42(03)(W)", "img": "EXP-PN42W"}, {"code": "PN 44(OR)", "name": "KARAM Specialised Full-Body Harness", "cat": "height", "brand": "KARAM", "desc": "Specialised full-body harness in the KARAM range. Request the model datasheet to confirm fit, attachments and approved use.", "tag": "Specialised harness", "spec": "Model PN 44(OR)", "img": "EXP-PN44OR"}, {"code": "PN 42(SP)(03)", "name": "KARAM Mining Full-Body Harness", "cat": "height", "brand": "KARAM", "desc": "Full-body harness from the KARAM mining range; confirm attachments and compatibility with the site fall-protection plan.", "tag": "Mining harness", "spec": "Model PN 42(SP)(03)", "img": "EXP-PN42SP"}, {"code": "TPGS 25-30", "name": "KARAM Long-Reach Wire-Rope SRL", "cat": "srl", "brand": "KARAM", "desc": "Self-retracting wire-rope fall arrester for longer reach. Length and connectors must be selected for the anchorage and rescue plan.", "tag": "Wire-rope retractable block", "spec": "TPGS 25-30 range; 25 m or 30 m", "img": "EXP-TPGS-LONG"}, {"code": "TPGS SE range", "name": "KARAM Sharp-Edge Wire-Rope SRL", "cat": "srl", "brand": "KARAM", "desc": "Sharp-edge self-retracting lifeline family for selected edge-exposure applications. Confirm the edge rating and complete system before use.", "tag": "Sharp-edge retractable block", "spec": "TPGS 3.5(SE), 5-7(SE), 7.5-10(SE)", "img": "EXP-TPGS-SE"}, {"code": "TPGS 20R-30R", "name": "KARAM Retrieval Retractable Block", "cat": "srl", "brand": "KARAM", "desc": "Retrieval block that can shift between fall-arrest and winch modes for a planned rescue system.", "tag": "Retrieval fall arrester", "spec": "TPGS 20R, 25R or 30R; confirm configuration", "img": "EXP-TPGS-RETRIEVAL"}, {"code": "SLBL 30R", "name": "KARAM Sealed Three-Way Retrieval Block", "cat": "srl", "brand": "KARAM", "desc": "Sealed three-way retrieval block for fall protection and rescue applications; request the model datasheet and system compatibility.", "tag": "Sealed retrieval block", "spec": "Model SLBL 30R", "img": "EXP-SLBL30R"}, {"code": "PN2002(SW)", "name": "KARAM Swivel Mini Webbing Block", "cat": "srl", "brand": "KARAM", "desc": "Compact swivel mini block for short-range personal fall protection, with a 2.5 m webbing line.", "tag": "Compact retractable block", "spec": "Model PN2002(SW); 2.5 m webbing", "img": "EXP-PN2002SW"}, {"code": "PN 174", "name": "KARAM Twin SRL Connector", "cat": "lanyards", "brand": "KARAM", "desc": "Connector designed to combine compatible Micron blocks in single or forked-lanyard arrangements.", "tag": "Fall-protection connector", "spec": "Model PN 174; confirm compatible SRLs", "img": "EXP-PN174"}, {"code": "PN 329(30)", "name": "KARAM 30 mm Webbing Fall-Arrest Lanyard", "cat": "lanyards", "brand": "KARAM", "desc": "Single-leg webbing lanyard from the KARAM fall-arrest range. Confirm length, connectors and energy absorber with the fall-protection plan.", "tag": "Webbing lanyard", "spec": "Model PN 329(30)", "img": "EXP-PN32930"}, {"code": "PN 241", "name": "KARAM Ring-Adjuster Positioning Lanyard", "cat": "lanyards", "brand": "KARAM", "desc": "Work-positioning lanyard with ring-type adjuster for use as part of a compatible height-work system.", "tag": "Positioning lanyard", "spec": "Model PN 241", "img": "EXP-PN241"}, {"code": "PN 242", "name": "KARAM Grip-Adjuster Positioning Lanyard", "cat": "lanyards", "brand": "KARAM", "desc": "Work-positioning lanyard with grip adjuster. Confirm line length, connector selection and compatibility.", "tag": "Positioning lanyard", "spec": "Model PN 242", "img": "EXP-PN242"}, {"code": "PN 245", "name": "KARAM Grip-Adjuster Positioning Lanyard PN 245", "cat": "lanyards", "brand": "KARAM", "desc": "Grip-adjuster work-positioning lanyard variant for compatible anchorage and harness systems.", "tag": "Positioning lanyard", "spec": "Model PN 245", "img": "EXP-PN245"}, {"code": "PN 900", "name": "KARAM K-Pod Davit Arm System", "cat": "confined", "brand": "KARAM", "desc": "Adjustable davit system for confined-space access, with floor and wall mounting options. Confirm mounting and retrieval equipment.", "tag": "Confined-space davit", "spec": "Model PN 900; brackets PN 900(01)/(02)", "img": "EXP-PN900"}, {"code": "DA 01", "name": "KARAM H-Base Davit System", "cat": "confined", "brand": "KARAM", "desc": "H-base davit system for confined-space entry and retrieval; mounting configurations must be selected for the site.", "tag": "Confined-space davit", "spec": "Model DA 01; confirm base and mounting", "img": "EXP-DA01"}, {"code": "PN 800(DP)", "name": "KARAM Tripod with Double Pulley", "cat": "confined", "brand": "KARAM", "desc": "Confined-space tripod with double pulley, available in 7 ft and 10 ft configurations. Confirm winch and retrieval compatibility.", "tag": "Confined-space tripod", "spec": "Model PN 800(DP); 7 ft or 10 ft", "img": "EXP-PN800DP"}, {"code": "SA 17", "name": "KARAM Megapod", "cat": "confined", "brand": "KARAM", "desc": "Heavy-duty tripod system for confined-space access and rescue; confirm the complete configuration for your entry plan.", "tag": "Confined-space tripod", "spec": "Model SA 17", "img": "EXP-SA17"}, {"code": "PN 403", "name": "KARAM Respac Recovery Stretcher", "cat": "rescue", "brand": "KARAM", "desc": "Recovery stretcher for planned rescue and evacuation from difficult access areas. Confirm the complete lifting system.", "tag": "Rescue stretcher", "spec": "Model PN 403", "img": "EXP-PN403"}, {"code": "PN 408 N", "name": "KARAM Evac R", "cat": "rescue", "brand": "KARAM", "desc": "Rescue and evacuation device from the KARAM rope-access range. Request the operating datasheet and compatible system components.", "tag": "Evacuation device", "spec": "Model PN 408 N", "img": "EXP-PN408N"}, {"code": "PN 3001 C", "name": "KARAM Horizon Four-Person Anchorage Line", "cat": "anchorage", "brand": "KARAM", "desc": "Temporary horizontal rope anchorage system for up to four users, with tensioner and crossover anchors. Confirm span and site design.", "tag": "Temporary horizontal lifeline", "spec": "Model PN 3001 C; four-person system", "img": "EXP-PN3001C"}, {"code": "PN 2003", "name": "KARAM Guided Fall-Arrester System", "cat": "anchorage", "brand": "KARAM", "desc": "Guided fall-arrester system on a flexible anchorage line for compatible vertical access applications.", "tag": "Guided fall arrester", "spec": "Model PN 2003; confirm line and connector", "img": "EXP-PN2003"}, {"code": "PN 654", "name": "KARAM Confined-Space Entry Kit", "cat": "rescue", "brand": "KARAM", "desc": "Confined-space entry and egress kit with tripod, harness, retrieval block, winch and accessories. Confirm the supplied bill of materials.", "tag": "Confined-space kit", "spec": "Model PN 654; configuration on quote", "img": "EXP-PN654"}, {"code": "PN 661", "name": "KARAM Hauling and Lowering Rescue Kit", "cat": "rescue", "brand": "KARAM", "desc": "Rescue kit combining a harness, rope, descender, pulleys, connectors and bag. Confirm the supplied bill of materials.", "tag": "Rescue kit", "spec": "Model PN 661; configuration on quote", "img": "EXP-PN661"}]);
/* End expanded catalogue additions */

window.hanekomSlug = function (p) {
  var base = (p.name + ' ' + (p.variant || '') + ' ' + p.code)
    .toLowerCase()
    .replace(/[&/]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return base + '.html';
};
window.HANEKOM_PRODUCTS.forEach(function (p) {
  if (!p.id) p.id = p.code;
  p.url = window.hanekomSlug(p);
});

/* ---------------------------------------------------------------------------
   SIZE AND COLOUR OPTIONS  —  READ THIS BEFORE EDITING

   The 2026 catalogue supplied prices, descriptions and photographs. It did
   NOT list a size range or a colour range for any product; every entry says
   "Model / options: confirm on quote". So the lists below are NOT a statement
   of what Hanekom holds in stock. They are the options a buyer may REQUEST,
   and the quote page says exactly that on screen.

   They use the ranges these garment and footwear types are normally made in
   for the Southern African market — UK sizing for boots, EN 420 numeric
   sizing for gloves, alpha sizing for suits and vests.

   HANEKOM: send your real ranges and this is the only file that changes.
   Delete a value you do not carry, add one you do. Nothing else needs
   touching — the quote page, the product pages and the WhatsApp and email
   messages all read from here.
--------------------------------------------------------------------------- */
window.HANEKOM_OPTION_SETS = {
  bootUK: { key: 'size', label: 'Size (UK)',
    values: ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'] },
  gloveEN: { key: 'size', label: 'Glove size',
    values: ['7 / S', '8 / M', '9 / L', '10 / XL', '11 / 2XL'] },
  garment: { key: 'size', label: 'Size',
    values: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] },
  vest: { key: 'size', label: 'Size',
    values: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'] },
  suitColour: { key: 'colour', label: 'Colour',
    values: ['Navy blue', 'Royal blue', 'Khaki', 'Grey', 'Black',
             'Bottle green', 'Orange', 'Red', 'White'] },
  vestColour: { key: 'colour', label: 'Colour',
    values: ['Lime green', 'Yellow', 'Orange', 'Red', 'Blue', 'Navy blue', 'White'] }
};

/* Which sets apply to which products. Category first, then named exceptions.
   A product that is genuinely one-size — a hard hat, a harness, a lanyard, an
   SRL, eye and respiratory protection — gets no dropdown at all rather than a
   dropdown offering a choice that does not exist. */
(function assignOptions() {
  var S = window.HANEKOM_OPTION_SETS;
  var byCat = {
    foot: ['bootUK'], gumboots: ['bootUK'],
    hand: ['gloveEN'],
    workwear: ['garment'],
    hivis: ['vest']
  };
  var byCode = {
    P01: ['garment', 'suitColour'],   // "All Colours" in the catalogue
    P06: ['vest'],                    // named orange/navy colourway — size only
    P05: ['vest'],                    // already a named colour — size only
    P07: ['garment'],                 // jacket, not a vest
    'Hi-Viz Vulkan 2-Tone': ['garment'],
    'Javlin Hi-Viz Workshirt': ['garment'],
    'DuPont Tyvek coverall': ['garment'],
    C02: ['garment'],                 // disposable coverall
    P08: [], P09: [], P12: []         // apron, spat, gaiter — one size
  };
  window.HANEKOM_PRODUCTS.forEach(function (p) {
    var names = byCode[p.code] || byCat[p.cat] || [];
    p.opts = names.map(function (n) { return S[n]; }).filter(Boolean);
  });
})();

/* ---------------------------------------------------------------------------
   PRODUCT PHOTO VIEWS — which SKUs have more than one catalogue photograph.
   Maintained by hand whenever new product photography is added: each entry
   lists the photo keys that exist in assets/cat as {SKU}-{key}-400.webp and
   {SKU}-{key}-1200.webp, with a human label for the thumbnails and counters.
   A product page automatically grows the interactive multi-view gallery
   (swipe, arrows, rotation, zoom lightbox) once its code has 2+ views.
   Products with a single photograph stay exactly as they are.
--------------------------------------------------------------------------- */
window.HANEKOM_VIEWS = {
  'P01': [
    { key: 'front', label: 'Front view' },
    { key: 'back',  label: 'Back view' },
    { key: 'left', label: 'Left side view' },
    { key: 'right', label: 'Right side view' }
  ],
  'P02': [
    { key: 'front', label: 'Front view' },
    { key: 'back',  label: 'Back view' },
    { key: 'left', label: 'Left side view' },
    { key: 'right', label: 'Right side view' }
  ],
  'P03': [
    { key: 'front', label: 'Front view' },
    { key: 'back',  label: 'Back view' },
    { key: 'left', label: 'Left side view' },
    { key: 'right', label: 'Right side view' }
  ],
  'P04': [
    { key: 'front', label: 'Front view' },
    { key: 'back',  label: 'Back view' },
    { key: 'left', label: 'Left side view' },
    { key: 'right', label: 'Right side view' }
  ],
  'P05': [
    { key: 'front',  label: 'Front view' },
    { key: 'back',   label: 'Back view' },
    { key: 'left',   label: 'Left side view' },
    { key: 'right',  label: 'Right side view' },
    { key: 'detail', label: 'Detail view' }
  ],
  'P06': [
    { key: 'front',  label: 'Front view' },
    { key: 'back',   label: 'Back view' },
    { key: 'left',   label: 'Left side view' },
    { key: 'right',  label: 'Right side view' },
    { key: 'detail', label: 'Detail view' }
  ],
  'P07': [
    { key: 'front',  label: 'Front view' },
    { key: 'back',   label: 'Back view' },
    { key: 'right',  label: 'Right side view' },
    { key: 'detail', label: 'Detail view' }
  ],
  'EXP-VULKAN': [
    { key: 'front',  label: 'Front view' },
    { key: 'back',   label: 'Back view' },
    { key: 'left',   label: 'Left side view' },
    { key: 'detail', label: 'Detail view' }
  ],
  'EXP-JAVLIN-HIVIZ': [
    { key: 'front',  label: 'Front view' },
    { key: 'back',   label: 'Back view' },
    { key: 'left', label: 'Left side view' },
    { key: 'detail', label: 'Detail view' }
  ],
  'C03': [
    { key: 'back',   label: 'Back view' },
    { key: 'palm',   label: 'Palm view' },
    { key: 'pair',   label: 'Pair view' },
    { key: 'detail', label: 'Coating detail' }
  ],
  'C04': [
    { key: 'front',  label: 'Palm view' },
    { key: 'back',   label: 'Back view' },
    { key: 'pair',   label: 'Pair view' },
    { key: 'detail', label: 'Coating detail' }
  ],
  'EXP-PIGSKIN': [
    { key: 'front',  label: 'Palm view' },
    { key: 'pair',   label: 'Pair view' },
    { key: 'back',   label: 'Back view' },
    { key: 'detail', label: 'Marking detail' },
    { key: 'cuff',   label: 'Cuff detail' }
  ],
  'P10': [
    { key: 'front',  label: 'Double palm view' },
    { key: 'pair',   label: 'Pair view' },
    { key: 'detail', label: 'Side profile' },
    { key: 'flat',   label: 'Flat lay' }
  ]
};
