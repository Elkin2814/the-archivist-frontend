/**
 * Nombres del juego en español e inglés: poderes de líder, unidades, edificios y mejoras.
 *
 * El inglés es el de la Metadata oficial de Halo Wars 2 (la API solo entrega inglés). El español es traducción propia:
 * si algún nombre no coincide con el que sale en el juego, se corrige aquí y cambia en toda la web.
 *
 * Los eventos nombran cada nivel de un poder por separado ("UnscLotusMines1_MP", "UnscLotusMines2_MP"): el nivel se quita
 * para buscar el nombre y se vuelve a poner en romanos si es el II o el III. Es la misma regla que PowerKeys en el backend.
 */

// familia: 'español|inglés'
const POWERS = {
  // Cutter
  unscodstdrop: 'Escuadrón ODST|ODST Drop',
  unscbombingrun: 'Misiles Archer|Archer Missiles',
  unscpelicangunship: 'Asalto Pelican|Close Air Support',
  unsccyclopsdrop: 'Cyclops de asalto|Cyclops Drop',
  unscorbitalbattlegroup: 'Grupo de asalto ODST|ODST Assault Group',
  cutterbattlehardened: 'Curtidos en batalla|Battle Hardened',
  unscraidtech: 'Incursión del UNSC|UNSC Raid',
  // Isabel
  unscmacblast: 'Descarga MAC|MAC Blast',
  unscmacblastemp: 'Descarga MAC PEM|MAC Blast EMP',
  unscholodecoy: 'Señuelo holográfico|Holographic Decoy',
  unscghostinthemachine: 'Fantasma en la máquina|Ghost in the Machine',
  unscheavymetal: 'Heavy Metal|Heavy Metal',
  unscvehicletech: 'Ensamblaje acelerado|Acc. Assembly',
  // Anders
  unscarkdefense: 'Defensa del Arca|Ark Defense',
  unscarkcleansing: 'Red de Centinelas|Sentinel Network',
  unsclurebeacon: 'Baliza de Centinelas|Sentinel Beacon',
  unscretrieversentinel: 'Centinela Retriever|Retriever Sentinel',
  unscaggressorsentinel: 'Centinela protector|Protector Sentinel',
  unscsentinelsynergy: 'Sinergia con Centinelas|Sentinel Synergy',
  unscresearchanddevelopment: 'Investigación y desarrollo|R&D',
  // Forge
  unscscatterbomb: 'Bomba de dispersión|Scatter Bomb',
  unscvehicledrop: 'Entrega de vehículos|Vehicle Drop',
  unscforgepelicantransport: 'Transporte Pelican|Pelican Transport',
  unsccivtransport: 'Transporte Pelican|Pelican Transport',
  unscgrizzlybattalion: 'Batallón Grizzly|Grizzly Battalion',
  unscrollingeconomy: 'Economía en marcha|Rolling Economy',
  unscvehicleadrenaline: 'Línea roja|Redline',
  unscvehiclerecycle: 'Recuperación en combate|Combat Salvage',
  unscscorpiontech: 'La mejor ofensiva|The Best Offense',
  // Kinsano
  unschelldrop: 'Descenso infernal|Hell Drop',
  unscnapalmmissiles: 'Misiles de napalm|Napalm Missiles',
  unscflamehogdrop: 'Warthogs lanzallamas|Flame Warthog Drop',
  unscunstablecon: 'Carga infernal|Hellcharge',
  unscimmolation: 'Infierno|Inferno',
  unscfirestormbattlegroup: 'Grupo Tormenta de fuego|Firestorm Battle Group',
  // Johnson
  unscbunkerdrop: 'Entrega de búnker|Bunker Drop',
  unscsiegeturretdrop: 'Entrega de torreta de asedio|Siege Turret Drop',
  johnsonempblast: 'Descarga MAC PEM|EMP MAC Blast',
  johnsonmechbuff: 'Sobrecarga de mecas|Mech Overcharge',
  johnsonmapawareness: 'Sensores remotos|Remote Sensors',
  unscturretshields: 'Escudos de torreta|Turret Shields',
  unsccheapturtle: 'Atrincherados|Digging In',
  unscfreebuild: 'Atrincherados a fondo|Digging In Deep',
  // Jerome
  jerome_victorymine: 'Mina de la victoria|Victory Mine',
  jerome_barrage: 'Salva persistente|Enduring Salvo',
  jerome_victoryturret: 'Torreta de la victoria|Victory Turret',
  jerome_omegateam: 'Equipo Omega|Omega Team',
  jerome_fieldpromotion: 'Ascenso en combate|Field Promotion',
  jerome_lowpopinspire: 'Hora de héroes|Time for Heroes',
  jerome_advancedoptics: 'Entrenamiento de reconocimiento|Recon Training',
  jerome_battleapc: 'Mastodon|Mastodon',
  unscheroism: 'Moral Spartan|Spartan Morale',
  unscjeromemechdrop: 'Entrega de Mantis|Mantis Drop',
  // Serina
  serina_iceblock: 'Barrera de hielo|Ice Barrier',
  serina_cryoblast: 'Bomba criogénica|Cryo Bomb',
  serina_cryomine: 'Detonador criogénico|Cryogenic Detonator',
  serina_seismiccharge: 'Explosión sísmica|Seismic Blast',
  serina_cryostorm: 'Tormenta glacial|Glacial Storm',
  serina_frostdrop: 'Entrega criogénica|Cryo Drop',
  serina_frostdefence: 'Defensa glacial|Frost Defence',
  serina_frosttech: 'Avances criotecnológicos|Cryotech Advances',
  serina_pegasus: 'Frostraven|Frostraven',
  // UNSC compartidos
  unsclotusmines: 'Mina Lotus|Lotus Mine',
  unscmeddrones: 'Drones de restauración|Restoration Drones',
  unscturretdrop: 'Entrega de torreta|Turret Drop',
  unscbloodlust: 'Fragor de la batalla|Heat of Battle',
  // Atriox
  covplasmamines: 'Minas de plasma|Plasma Mines',
  covstructuralshielding: 'Baluarte de Atriox|Atriox\'s Bulwark',
  covplanetarycleansing: 'Erradicación|Eradication',
  covdyingbreath: 'Último aliento|Dying Breath',
  covinvulnerability: 'Inquebrantable|Unbreakable',
  covresourcecontrol: 'Contramedidas|Counter Measures',
  covspiritgunship: 'Asalto Spirit|Spirit Assault',
  // Decimus
  covgravityvortex: 'Vórtice de relámpagos|Vortex Lightning',
  covbuffleech: 'Sifón|Siphon',
  covbuffrage: 'Furia|Fury',
  covboundlessleech: 'Sifón ilimitado|Boundless Siphon',
  covboundlessrage: 'Furia ilimitada|Boundless Fury',
  covdecimusdrop: 'Descenso de Decimus|Decimus Drop',
  covbloodlust: 'Frenesí asesino|Killing Frenzy',
  // Maestro de Naves
  covteleport: 'Teletransporte|Teleport',
  covdisplacement: 'Desplazamiento|Displacement',
  covslipstreamrift: 'Portal táctico|Tactical Gateway',
  covinvisiblearmy: 'Camuflaje masivo|Mass Cloaking',
  covadvancedcloaking: 'Camuflaje avanzado|Advanced Cloaking',
  covspiritsupport: 'Apoyo Spirit|Spirit Support',
  covextraction: 'Extracción|Extraction',
  covscoutmine: 'Mina exploradora|Scout Mine',
  // Colonia
  lekgolopincerbeam: 'Marca del Cazador|Hunter\'s Brand',
  lekgoloswarmheal: 'Enjambre de Ingenieros|Engineer Swarm',
  lekgolowalls: 'Barrera viviente|Living Barrier',
  lekgolowormbuff: 'Simbiontes de vehículo|Vehicle Symbiotes',
  lekgoloeverlasting: 'Reparación en combate|Combat Repair',
  covhunterspiritassault: 'Descenso de Colonia|Colony Drop',
  covmassassault: 'Hueste devastadora|Devastating Host',
  covskitterer: 'Skitterer|Skitterer',
  // Inquisidor
  arbiterconduitofrage: 'Conducto de ira|Conduit of Rage',
  arbiterrageincarnate: 'Ira encarnada|Rage Incarnate',
  arbiterplasmabolt: 'Rayo de plasma|Plasma Bolt',
  arbiterstasis: 'Estasis|Stasis',
  arbitermassstasis: 'Estasis masiva|Mass Stasis',
  arbiterstasismine: 'Mina de estasis|Stasis Mine',
  arbiterspiriteliteteam: 'Asalto Élite en Spirit|Elite Spirit Assault',
  arbitercdreduction: 'Oleada de poder|Power Surge',
  arbiterphantom: 'Phantom|Phantom',
  // Yapyap
  grunt_ambushmine: 'Fiesta sorpresa|Surprise Party',
  grunt_ceasefire: 'Por favor, no me dispares|Please Don\'t Shoot Me',
  grunt_shadedrop: 'Entrega de Shade|Shade Drop',
  grunt_shieldtower: 'Gruntdomo|Gruntdome',
  grunt_spiritassault: 'Grunts del cielo|Grunts from Above',
  grunt_methanebombing: 'Fiesta de metano|Methane Party',
  grunt_methanewagon: 'Vagón de metano|Methane Wagon',
  grunt_infantryrecycle: '¡Vuelvan ahí afuera!|Get Back Out There',
  grunt_lowdeathxp: 'Chantaje emocional|Guilt Trip',
  grunthustlespeed: 'Prisa Grunt (Goblin)|Grunt Hustle (Goblin)',
  // Pavium
  unbrk_overcharge: 'Sobrecalentamiento|Burnout',
  unbrk_scatterbeam: 'Lluvia de fuego|Rain of Fire',
  unbrk_healingarea: 'Voluntad persistente|Enduring Will',
  unbrk_ultramines: 'Ultraminas|Ultra Mines',
  unbrk_orbitaleye: 'Designador orbital|Orbital Designator',
  unbrk_lichassault: 'Vanguardia del Lich|Lich Vanguard',
  unbrk_lichrushbeacon: 'Baliza del Lich|Lich Beacon',
  unbrk_invulnerablestr: 'Resistencia de Pavium|Pavium\'s Stand',
  unbrk_megaturret: 'Megatorreta|Mega Turret',
  unbrk_fullrecycle: 'Recuperación total|Full Salvage',
  unbrk_wraithapc: 'Wraith Invader|Wraith Invader',
  hookmegaturret: 'Apuntado manual|Manual Targeting',
  // Voridus
  corruptedmines: 'Mina infundida|Infused Mine',
  corruptedvortex: 'Estela de infusión|Infusion Wake',
  corruptedbrutedrop: 'Descenso de granaderos|Grenadier Drop',
  corruptedhealing: 'Frenesí vigorizante|Invigorating Frenzy',
  corruptedcataclysm: 'Cataclismo|Cataclysm',
  corruptedspiritassault: 'Asalto de la manada|Voridus Pack Assault',
  corruptedpull: 'Vorágine|Maelstrom',
  corruptedpillage: 'Botín de combate|Combat Spoils',
  corruptedpoolbuff: 'Tecnología de infusión|Infusion Tech',
  // Desterrados compartidos
  covcleansingbeampath: 'Rayo vitrificador|Glassing Beam',
  covlucrativeexpansion: 'Fortificaciones|Fortifications',
  covraidtech: 'Incursión Desterrada|Banished Raid',
  // Blitz (cartas sin equivalente exacto en Guerra)
  rmadrenalineglobal: 'Adrenalina|Adrenaline',
  rmblasthammer: 'Martillo explosivo|Blast Hammer',
  rmcloakunits: 'Camuflar unidades|Cloak Units',
  rmscorchmines: 'Minas abrasadoras|Scorch Mines',
  rmshrapnelmines: 'Minas de metralla|Shrapnel Mines',
  rmsiphonpool: 'Pozo de sifón|Siphon Pool',
  rmwatchtower: 'Torre de vigilancia|Watchtower',
  jerome_omegateam_august: 'August-099 (Omega)|August-099 (Omega)',
  jerome_omegateam_leon: 'Leon-011 (Omega)|Leon-011 (Omega)',
  jerome_omegateam_robert: 'Robert-025 (Omega)|Robert-025 (Omega)',
  // Generales
  _repair: 'Reparar|Repair',
  _rallypoint: 'Punto de reunión|Rally Point',
}

// Otra clave para el mismo poder: efectos con otro nombre interno y cartas de Blitz ("rm...").
const ALIASES = {
  arbiterconduitofrage_proc: 'arbiterconduitofrage',
  arbiterrageincarnate_proc: 'arbiterrageincarnate',
  decimuscleansingbeam: 'covcleansingbeampath',
  rmadvancedoptics: 'jerome_advancedoptics',
  rmarbiterarbiterstasis: 'arbiterstasis',
  rmarkdefense: 'unscarkdefense',
  rmbarrage: 'jerome_barrage',
  rmboundlessrage: 'covboundlessrage',
  rmcleansingbeam: 'covcleansingbeampath',
  rmcombatsalvage: 'unscvehiclerecycle',
  rmcryoblast: 'serina_cryoblast',
  rmcryomine: 'serina_cryomine',
  rmcryostorm: 'serina_cryostorm',
  rmempblast: 'johnsonempblast',
  rmgravityvortex: 'covgravityvortex',
  rmvortex: 'covgravityvortex',
  rmiceblock: 'serina_iceblock',
  rminvisiblearmy: 'covinvisiblearmy',
  rmmechbuff: 'johnsonmechbuff',
  rmmegaturretdrop: 'unbrk_megaturret',
  rmpelicantransport: 'unscforgepelicantransport',
  rmplanetarycleansing: 'covplanetarycleansing',
  rmseismiccharge: 'serina_seismiccharge',
  rmsiegedrop: 'unscsiegeturretdrop',
  rmspiritgunship: 'covspiritgunship',
  rmstructuralshielding: 'covstructuralshielding',
  rmteleport: 'covteleport',
  rmvictoryturret: 'jerome_victoryturret',
  rmwormbuff: 'lekgolowormbuff',
}

/** Efectos que dispara el juego (pulsos, bonificaciones) y que el jugador no lanza. Igual que PowerKeys.INTERNAL. */
const INTERNAL = new Set([
  'unsclurebeaconproc', 'jerome_victorymine_inspiration', 'jerome_salvo_inspiration', 'grunthustleheal',
  'grunthustleinvulnerability', 'covambushgrunts', 'covresourcecontrolprocmines', 'covextractionheal',
  'unbrk_lichassaultbase', 'unbrk_lichcall', 'stasisprojectileeffect', 'massstasisprojectileeffect', 'corruptbomb',
  'serina_cryostorm_extended', 'lekgolowormbuffult', 'unstableconcoctionproc', 'rmunstableconcoctionproc',
  'rmstasisprojectileeffect', 'johnsonempblast1procbuff', 'johnsonempblast2procbuff', 'hookrepair', 'covcpgn04lasersstrong',
  'covcpgn04suppliesdrop', 'skullboombuffproc', 'skullfirestarterbuffproc', 'skullboxdrop', 'rmsupplydrop',
])

// Qué hace cada poder: decide su ícono, porque la API oficial no trae ninguna imagen de poder (0 de 273). Lo que no está
// aquí es una mejora pasiva o un refuerzo ('buff').
const TYPES = {
  damage: ['unscbombingrun', 'unscpelicangunship', 'unscmacblast', 'unscmacblastemp', 'unscarkcleansing', 'unscscatterbomb',
    'unscnapalmmissiles', 'unscunstablecon', 'unscimmolation', 'johnsonempblast', 'jerome_barrage', 'serina_cryoblast', 'serina_cryostorm',
    'serina_seismiccharge', 'covplanetarycleansing', 'covgravityvortex', 'covcleansingbeampath', 'covspiritgunship', 'arbiterplasmabolt',
    'grunt_methanebombing', 'lekgolopincerbeam', 'unbrk_scatterbeam', 'unbrk_orbitaleye', 'corruptedvortex', 'corruptedcataclysm', 'corruptedpull'],
  mine: ['unsclotusmines', 'jerome_victorymine', 'serina_cryomine', 'covplasmamines', 'covscoutmine', 'arbiterstasismine', 'grunt_ambushmine',
    'unbrk_ultramines', 'corruptedmines', 'rmscorchmines', 'rmshrapnelmines'],
  drop: ['unscodstdrop', 'unsccyclopsdrop', 'unscorbitalbattlegroup', 'unscvehicledrop', 'unscgrizzlybattalion', 'unscforgepelicantransport',
    'unsccivtransport', 'unschelldrop', 'unscflamehogdrop', 'unscfirestormbattlegroup', 'jerome_omegateam', 'unscjeromemechdrop', 'serina_frostdrop',
    'covdecimusdrop', 'covhunterspiritassault', 'covmassassault', 'covteleport', 'covslipstreamrift', 'arbiterspiriteliteteam', 'grunt_spiritassault',
    'grunt_infantryrecycle', 'unbrk_lichassault', 'unbrk_lichrushbeacon', 'corruptedbrutedrop', 'corruptedspiritassault', 'unscretrieversentinel',
    'jerome_omegateam_august', 'jerome_omegateam_leon', 'jerome_omegateam_robert'],
  defense: ['unscturretdrop', 'unscsiegeturretdrop', 'unscbunkerdrop', 'jerome_victoryturret', 'serina_iceblock', 'grunt_shadedrop', 'grunt_shieldtower',
    'lekgolowalls', 'covstructuralshielding', 'covinvulnerability', 'unscarkdefense', 'unbrk_megaturret', 'unbrk_invulnerablestr', 'rmwatchtower',
    'unscturretshields', 'grunt_ceasefire'],
  heal: ['unscmeddrones', 'lekgoloswarmheal', 'unbrk_healingarea', 'corruptedhealing', 'unscvehiclerecycle', 'covspiritsupport', 'covdyingbreath',
    'lekgoloeverlasting', '_repair'],
  stealth: ['covinvisiblearmy', 'covadvancedcloaking', 'rmcloakunits', 'unscholodecoy', 'arbiterstasis', 'arbitermassstasis', 'unscghostinthemachine',
    'covdisplacement', 'johnsonmapawareness', 'jerome_advancedoptics'],
}
const TYPE_OF = new Map(Object.entries(TYPES).flatMap(([type, list]) => list.map((family) => [family, type])))

// Unidades, edificios y mejoras: nombre oficial en mayúsculas → español. Los nombres propios que no cambian no se listan.
const OBJECTS = {
  // Unidades
  'ATRIOX\'S CHOSEN': 'Elegidos de Atriox', 'BRUTE GRENADIERS': 'Brutes granaderos', 'CANNON FODDER': 'Carne de cañón',
  'COMMANDER JEROME': 'Comandante Jerome', 'COMMAND MANTIS': 'Mantis de mando', 'CONDOR GUNSHIP': 'Cóndor artillado',
  'CONTROLLER SENTINEL': 'Centinela controlador', 'AGGRESSOR SENTINEL': 'Centinela agresor', 'PROTECTOR SENTINEL': 'Centinela protector',
  'RETRIEVER SENTINEL': 'Centinela Retriever', 'CRYO TROOPERS': 'Tropas criogénicas', 'ELITE ENFORCERS': 'Élites ejecutores',
  'ELITE RANGERS': 'Élites Ranger', 'ENGINEER': 'Ingeniero', 'FLAME WARTHOG': 'Warthog lanzallamas', 'FORGE\'S WARTHOG': 'Warthog de Forge',
  'GRUNT GOBLIN': 'Goblin Grunt', 'GRUNT RIDERS': 'Grunts jinetes', 'GRUNT SQUAD': 'Escuadrón Grunt', 'HEAVY GRUNTS': 'Grunts pesados',
  'SUICIDE GRUNTS': 'Grunts suicidas', 'HONOR GUARD': 'Guardia de honor', 'HUNTER CAPTAIN': 'Capitán Cazador', 'HUNTERS': 'Cazadores',
  'INFILTRATOR': 'Infiltrador', 'INFUSED ENGINEER': 'Ingeniero infundido', 'JUMP PACK BRUTES': 'Brutes con propulsor',
  'KINSANO\'S CYCLOPS': 'Cyclops de Kinsano', 'METHANE WAGON': 'Vagón de metano', 'ONI OPERATIVE': 'Agente de la ONI',
  'SNIPER': 'Francotirador', 'THE ARBITER': 'El Inquisidor', 'WARLORD': 'Señor de la guerra', 'VOLATILE SCARAB': 'Scarab volátil',
  // Edificios
  'ADV. GENERATOR': 'Generador avanzado', 'AIRPAD': 'Plataforma aérea', 'ARMORY': 'Armería', 'AUG. EXTRACTOR': 'Extractor aumentado',
  'AUG. HARVESTER': 'Recolector aumentado', 'BARRACKS': 'Barracones', 'BUNKER': 'Búnker', 'CITADEL': 'Ciudadela', 'CLOAKING GENERATOR': 'Generador de camuflaje',
  'COMBAT STATION': 'Estación de combate', 'COMMAND CENTER': 'Centro de mando', 'FIREBASE': 'Base de fuego', 'FORTRESS': 'Fortaleza',
  'FOUNDRY': 'Fundición', 'GARAGE': 'Garaje', 'GENERATOR': 'Generador', 'HARVESTER': 'Recolector', 'HEADQUARTERS': 'Cuartel general',
  'HEAVY SUPPLY PAD': 'Plataforma de suministros pesada', 'SUPER SUPPLY PAD': 'Superplataforma de suministros', 'SUPPLY PAD': 'Plataforma de suministros',
  'MEGA TURRET': 'Megatorreta', 'MINIBASE': 'Minibase', 'ONE-SLOT MINIBASE': 'Minibase de 1 espacio', 'TWO-SLOT MINIBASE': 'Minibase de 2 espacios',
  'THREE-SLOT MINIBASE': 'Minibase de 3 espacios', 'OUTPOST': 'Avanzada', 'POWER EXTRACTOR': 'Extractor de energía', 'RAID CAMP': 'Campamento de asalto',
  'SENSOR TOWER': 'Torre de sensores', 'SHIELD GENERATOR': 'Generador de escudos', 'SIEGE TURRET': 'Torreta de asedio', 'STRONGHOLD': 'Bastión',
  'SUPER EXTRACTOR': 'Superextractor', 'SUPER HARVESTER': 'Superrecolector', 'TURRET': 'Torreta', 'WAR COUNCIL': 'Consejo de guerra', 'WATCHTOWER': 'Torre de vigilancia',
  'ANTI-AIR TURRET': 'Torreta antiaérea', 'ANTI-INFANTRY TURRET': 'Torreta antiinfantería', 'ANTI-VEHICLE TURRET': 'Torreta antivehículos',
  'SHADE TURRET': 'Torreta Shade', 'VICTORY TURRET': 'Torreta de la victoria', 'DROP TURRET': 'Torreta de entrega', 'SPIKE TURRET': 'Torreta de púas',
  'FORERUNNER TURRET': 'Torreta Forerunner', 'ICE BARRIER': 'Barrera de hielo', 'SHIELD BARRIER': 'Barrera de escudo', 'FENCE': 'Barricada', 'ELECTRIC TRAP': 'Trampa eléctrica',
  'FLOOR BLADES': 'Cuchillas de suelo', 'LOTUS MINEFIELD': 'Campo de minas Lotus', 'UNSTABLE BARRELS': 'Barriles inestables', 'GRUNTDOME': 'Gruntdomo',
  'BANISHED SUPPLY SILO': 'Silo de suministros Desterrado', 'POWER SILO': 'Silo de energía', 'TELEPORTER': 'Teletransportador', 'COLOSSUS PAD': 'Plataforma de Colossus',
  'CONTROL TOWER A': 'Torre de control A', 'CONTROL TOWER B': 'Torre de control B', 'CONTROL TOWER C': 'Torre de control C',
  'CONTROL TOWER D': 'Torre de control D', 'CONTROL TOWER E': 'Torre de control E', 'TURRET SITE': 'Sitio de torreta', 'MINIBASE SITE': 'Sitio de minibase',
  'DISRUPTION EMITTER': 'Emisor de interferencia',
  // Mejoras de base y economía
  'UPGRADE TO COMBAT STATION': 'Mejorar a estación de combate', 'UPGRADE TO COMMAND CENTER': 'Mejorar a centro de mando', 'UPGRADE TO HEADQUARTERS': 'Mejorar a cuartel general',
  'UPGRADE TO STRONGHOLD': 'Mejorar a bastión', 'UPGRADE TO CITADEL': 'Mejorar a ciudadela', 'UPGRADE TO FORTRESS': 'Mejorar a fortaleza',
  'UPGRADE TO ADV. GENERATOR': 'Mejorar a generador avanzado', 'UPGRADE TO SUPER GENERATOR': 'Mejorar a supergenerador',
  'UPGRADE TO HEAVY SUPPLY PAD': 'Mejorar a plataforma de suministros pesada', 'UPGRADE TO SUPER SUPPLY PAD': 'Mejorar a superplataforma de suministros',
  'UPGRADE TO AUG. EXTRACTOR': 'Mejorar a extractor aumentado', 'UPGRADE TO SUPER EXTRACTOR': 'Mejorar a superextractor',
  'UPGRADE TO AUG. HARVESTER': 'Mejorar a recolector aumentado', 'UPGRADE TO SUPER HARVESTER': 'Mejorar a superrecolector',
  'FORTIFY BASE UPGRADE': 'Fortificar bases', 'INFANTRY UPGRADE': 'Mejora de infantería', 'VEHICLE UPGRADE': 'Mejora de vehículos', 'AIR UPGRADE': 'Mejora aérea',
  'ADV. LOGISTICS': 'Logística avanzada', 'REINFORCEMENTS': 'Refuerzos', 'RESERVES': 'Reservas',
  // Mejoras de unidades
  'ACTIVE CAMO': 'Camuflaje activo', 'ADD ANTI-AIR UPGRADE': 'Añadir antiaérea', 'ADD ANTI-INFANTRY UPGRADE': 'Añadir antiinfantería', 'ADD ANTI-VEHICLE UPGRADE': 'Añadir antivehículos',
  'ADVANCED DESIGNATOR': 'Designador avanzado', 'ANKLEBITERS': 'Muerdetobillos', 'ANVIL ROUND': 'Proyectil Yunque', 'ARBITER\'S CHAMPION': 'Campeón del Inquisidor',
  'ARBITER\'S REPRISAL': 'Represalia del Inquisidor', 'BARRICADE': 'Barricada', 'BEACON SHIELD': 'Escudo baliza', 'BEAM CANNON': 'Cañón de haz', 'BUNKER BARRICADE': 'Barricada búnker',
  'CANISTER SHELL': 'Proyectil de metralla', 'CARRIER OVERDRIVE': 'Transporte acelerado', 'COMBAT TECH': 'Técnico de combate', 'COMPOUND DETONATORS': 'Detonadores compuestos',
  'CONDUIT INCARNATE': 'Conducto encarnado', 'CRYO BURST': 'Ráfaga criogénica', 'DARK SKIES': 'Cielos oscuros', 'DEFENSE GRID': 'Red defensiva', 'DEFENSIVE AURA': 'Aura defensiva',
  'DESIGNATOR SHELLS': 'Proyectiles designadores', 'DISPERSION NOZZLES': 'Boquillas de dispersión', 'DRAGON TANKS': 'Tanques Dragón', 'DRONE ESCORT': 'Escolta de drones',
  'ENHANCED SHIELD BARRIER': 'Barrera de escudo mejorada', 'FLAMEWALL': 'Muro de fuego', 'FOCUSED BEAMS': 'Haces concentrados', 'FORTIFIED BARRICADE': 'Barricada fortificada',
  'GAUSS CANNON': 'Cañón Gauss', 'GAUSS CHAINGUN': 'Ametralladora Gauss', 'GAUSS OVERCHARGE': 'Sobrecarga Gauss', 'GOLIATH\'S RAGE': 'Ira del Goliath', 'GRENADE THROW': 'Lanzar granada',
  'GRUNT HUSTLE': 'Prisa Grunt', 'ULTRAHUSTLE': 'Ultraprisa', 'GUNBOAT CAPACITY': 'Capacidad de cañonera', 'HAMMER PULL': 'Atracción del martillo', 'HAMMER STUN': 'Aturdir con martillo',
  'HARD-TARGET DETONATORS': 'Detonadores antiblindaje', 'HEAVY CRYO BURST': 'Ráfaga criogénica pesada', 'HEAVY CRYO CANNON': 'Cañón criogénico pesado', 'HEAVY CRYO PROJECTOR': 'Proyector criogénico pesado',
  'HEAVY CRYOSPRAYER': 'Criorrociador pesado', 'HEAVY MACHINE GUN': 'Ametralladora pesada', 'HIGH-TORQUE JOINT': 'Articulación reforzada', 'HIJACK': 'Secuestrar', 'IMPROVED INSPIRE': 'Inspiración mejorada',
  'TAUNT': 'Provocar', 'IMPROVED TAUNT': 'Provocación mejorada', 'INCENDIARY GRENADES': 'Granadas incendiarias', 'INFANTRY CAPACITY': 'Capacidad de infantería', 'INFUSED GRENADES': 'Granadas infundidas',
  'INFUSED HAMMER': 'Martillo infundido', 'INFUSED STEALTH': 'Sigilo infundido', 'KNOCK KNOCK!': '¡Toc, toc!', 'LASER BARRAGE': 'Descarga láser', 'LINGERING DEATH': 'Muerte persistente',
  'MEGA TURRET SHIELD': 'Escudo de megatorreta', 'MERCENARY RAGE': 'Ira mercenaria', 'MERCENARY WRATH': 'Cólera mercenaria', 'MINI-FRAG LAUNCHER': 'Lanzagranadas ligero', 'MISSILE BARRAGE': 'Descarga de misiles',
  'MY PLUS ONE': 'Mi acompañante', 'NEURAL IMPLANT': 'Implante neural', 'NEW "RECRUITS"': 'Nuevos «reclutas»', 'PACK BROTHER': 'Hermano de manada', 'PARTY\'S OVER': 'Se acabó la fiesta',
  'PLASMA ROUNDS': 'Munición de plasma', 'PLASMA TORPEDO': 'Torpedo de plasma', 'PUNCH HARDER, YOU!': '¡Pega más fuerte!', 'REFER A FRIEND': 'Trae a un amigo', 'REFLECTING SHIELD': 'Escudo reflector',
  'REFLECTION BARRIER': 'Barrera reflectora', 'REGEN BARRICADE': 'Barricada regenerativa', 'RIFLED BARREL': 'Cañón estriado', 'ROCKET LAUNCHER': 'Lanzacohetes', 'SCORCH MORTAR': 'Mortero abrasador',
  'SCORCH ROUNDS': 'Munición abrasadora', 'SHARDSTORM LAUNCHER': 'Lanzador de esquirlas', 'SHOCK ROUNDS': 'Munición de choque', 'SHRAPNEL MINES': 'Minas de metralla', 'SHRAPNEL ROUNDS': 'Munición de metralla',
  'SIPHON': 'Sifón', 'SIPHON OVERCHARGE': 'Sobrecarga de sifón', 'SMART MISSILE': 'Misil inteligente', 'SPARTAN LASER': 'Láser Spartan', 'SQUAD RESERVES': 'Reservas de escuadrón',
  'STABILIZING GENERATOR': 'Generador estabilizador', 'STANCHION SNIPER SYSTEM': 'Sistema de precisión Stanchion', 'STOMP': 'Pisotón', 'SUPPORT DRONE': 'Dron de apoyo', 'SWIFT FURY': 'Furia veloz',
  'THE GOOD STUFF': 'De la buena', 'THICK HIDE': 'Piel gruesa', 'UNSEEN BLADE': 'Hoja invisible', 'UNSTABLE BARREL STACK': 'Pila de barriles inestables', 'VEHICLE SHIELDING': 'Escudo de vehículo',
  'VOLATILE FURY': 'Furia volátil', 'WINGMEN': 'Escolta aérea',
}

// Siglas y marcas que no se pasan a minúsculas al bajar los nombres oficiales, que vienen en mayúsculas.
const KEEP = new Set(['ODST', 'ODSTS', 'MAC', 'EMP', 'UNSC', 'ONI', 'I', 'II', 'III', 'IV', 'R&D', 'SGT.', 'A', 'B', 'C', 'D', 'E'])

/** Quita el nivel de un poder: 'UnscLotusMines2_MP' → { family: 'unsclotusmines', level: 2 }. */
export function powerFamily(powerKey) {
  const key = String(powerKey ?? '').trim().toLowerCase().replace(/_mp$/, '')
  const match = key.match(/^(.*?[^\d])_?(\d+)$/)
  if (!match) return { family: key, level: 1 }
  return { family: match[1].replace(/_$/, ''), level: Number(match[2]) }
}

/** True si es un efecto del juego y no un poder que alguien haya lanzado. */
export const isInternalPower = (powerKey) => INTERNAL.has(powerFamily(powerKey).family)

const ROMAN = { 2: ' II', 3: ' III' }

/** Familia tal como está en el catálogo, o null si el poder no está. */
function known(family) {
  if (POWERS[family]) return family
  if (ALIASES[family]) return ALIASES[family]
  // Cartas de Blitz: 'rmodstdrop' o 'rm_unbrk_ultramines' son las mismas que en Guerra con otro prefijo.
  if (!family.startsWith('rm')) return null
  const rest = family.replace(/^rm_?/, '')
  return [rest, `unsc${rest}`, `cov${rest}`].find((key) => POWERS[key]) ?? null
}

/** 'damage' | 'mine' | 'drop' | 'defense' | 'heal' | 'stealth' | 'buff' */
export function powerType(powerKey) {
  return TYPE_OF.get(known(powerFamily(powerKey).family)) ?? 'buff'
}

/** Nombre de un poder en el idioma pedido. `official` es el de la Metadata (inglés), por si el poder no está en la lista. */
export function powerName(powerKey, lang, official) {
  const { family, level } = powerFamily(powerKey)
  const entry = POWERS[known(family)]
  if (entry) return entry.split('|')[lang === 'en' ? 1 : 0] + (ROMAN[level] ?? '')
  if (official) return titleCase(official)
  return String(powerKey)
    .replace(/_?mp$/i, '').replace(/\d+$/, '').replace(/^(Unsc|Cov)(?=[A-Z])/, '').replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2').trim()
}

/** Nombre de una unidad, un edificio o una mejora a partir del oficial en inglés ('GRUNT SQUAD' → 'Escuadrón Grunt'). */
export function objectName(official, lang) {
  if (!official) return ''
  const upper = official.toUpperCase()
  if (lang !== 'en') {
    if (OBJECTS[upper]) return OBJECTS[upper]
    const numbered = upper.match(/^(.*) (I{1,3})$/)
    if (numbered && OBJECTS[numbered[1]]) return `${OBJECTS[numbered[1]]} ${numbered[2]}`
  }
  // Los que ya vienen con minúsculas (armados por el backend) se dejan como están.
  return official === upper ? titleCase(official) : official
}

function titleCase(text) {
  return text.split(/\s+/).filter(Boolean)
    .map((word) => {
      if (word === 'SGT.') return 'Sgt.'
      if (KEEP.has(word) || /\d/.test(word) && word.length <= 3) return word
      return word.toLowerCase().replace(/(^|[-("«])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())
    })
    .join(' ')
}

/**
 * Detalle de una partida con los nombres en el idioma de la web y sin los efectos internos, que ensuciaban la lista de
 * poderes y la línea de tiempo.
 */
export function localizeDetail(detail, lang) {
  if (!detail?.names) return detail
  const kinds = new Map()
  const events = detail.events.filter((e) => {
    const power = e.kind === 'POWER_CAST' || e.kind === 'POWER_UNLOCKED'
    if (e.id) kinds.set(e.id, power)
    return !(e.kind === 'POWER_CAST' && isInternalPower(e.id))
  })
  const names = {}
  for (const [id, official] of Object.entries(detail.names)) {
    names[id] = kinds.get(id) ? powerName(id, lang, official) : objectName(official, lang)
  }
  return { ...detail, names, events }
}
