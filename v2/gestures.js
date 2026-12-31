// Gestos táctiles sobre la imagen.
// Cada gesto se bloquea en un solo eje en cuanto se reconoce, así un movimiento no toca dos parámetros a la vez.
//   v1  un dedo arriba/abajo (negro)  h1  un dedo izquierda/derecha
//   p2  pellizco con dos dedos      p3  pellizco con tres dedos
//   v2  dos dedos arriba/abajo      h2  dos dedos a los lados
//   v3  tres dedos arriba/abajo
//   r2  girar dos dedos: siempre el tono
// Reparto (30-dic-2026, lo dictó el usuario): 1 dedo ↔ = girar el objeto (si es 3D; si no, la cantidad), 1 dedo ↕ = velocidad, 2 dedos ↔ = la luz (de dónde viene, si el preset tiene
// una con sitio; si no, su fuerza), 2 dedos ↕ = lo que más cambia el aspecto de ese preset, pellizco = zoom, 3 dedos ↕ = negro, girar 2 dedos = tono.

import { fxGestures } from './facefx.js';
import { IMPACTO, IMPACTO_FAM } from './impacto.js';   // medido en imágenes: qué mandos cambian más el aspecto de cada preset

// Qué mueve cada gesto en cada familia. inv: invierte el sentido; mul: el pellizco multiplica (zoom, distancia).
const ORBIT = { v1: { k: 'tilt' }, h1: { k: 'rotate' }, p2: { k: 'zoom', mul: 1 }, p3: { k: 'expl' }, v2: { k: 'trail' }, h2: { k: 'sep' } };
const FLAT = { v1: { k: 'contrast' }, h1: { k: 'temp' }, p2: { k: 'kaleido' }, p3: { k: 'chroma' }, v2: { k: 'bloom' }, h2: { k: 'saturation' } };
const FLUID = { v1: { k: 'flowForce' }, h1: { k: 'gravity', inv: 1 }, p2: { k: 'vorticity' }, p3: { k: 'expl' }, v2: { k: 'persist' }, h2: { k: 'swirl' } };
const FAM = {
  'Mesa': { v1: { k: 'fb' }, h1: { k: 'fbRot' }, p2: { k: 'fbZoom' }, p3: { k: 'warp' }, v2: { k: 'tbar' }, h2: { k: 'fbHue' } },
  'Mesa 2': { v1: { k: 'w1amt' }, h1: { k: 'w1rot' }, p2: { k: 'w1zoom' }, p3: { k: 'm2mos' }, v2: { k: 'm2t' }, h2: { k: 'w1hue' } },
  'Vectors': { v1: { k: 'vAmp' }, h1: { k: 'vRot' }, p2: { k: 'vScale', inv: 1 }, p3: { k: 'vCount' }, v2: { k: 'vSpeed' }, h2: { k: 'vBright' } },
  'Cuerpo': { v1: { k: 'bLift' }, h1: { k: 'bYaw' }, p2: { k: 'bDepth' }, p3: { k: 'bFlock' }, v2: { k: 'bDelay' }, h2: { k: 'bSize' } },
  'Flor 3D': { v1: { k: 'fPitch' }, h1: { k: 'fYaw' }, p2: { k: 'fZoom', mul: 1 }, p3: { k: 'fTwist' }, v2: { k: 'fMorph' }, h2: { k: 'fRays' } },
  'Estratos': { v1: { k: 'sPitch' }, h1: { k: 'sYaw' }, p2: { k: 'sFov', mul: 1, inv: 1 }, p3: { k: 'sAmp' }, v2: { k: 'sLEl' }, h2: { k: 'sLAz' } },
  'Flujo de color': { v1: { k: 'cfAmp' }, h1: { k: 'cfAngle' }, p2: { k: 'cfBands', inv: 1 }, p3: { k: 'cfFreq' }, v2: { k: 'cfFlow' }, h2: { k: 'cfSwirl' } },
  'Mosaico LED': { v1: { k: 'mzBright' }, h1: { k: 'mzFlow' }, p2: { k: 'mzUnits', inv: 1 }, p3: { k: 'mzWarp' }, v2: { k: 'mzRate' }, h2: { k: 'mzSpark' } },
  'Rostro 3D': { v1: { k: 'faPitch' }, h1: { k: 'faYaw' }, p2: { k: 'faDistC', mul: 1, inv: 1 }, p3: { k: 'faAmp' }, v2: { k: 'faLines' }, h2: { k: 'faGlow' } },
  'Crecer': { v1: { k: 'grGrav' }, h1: { k: 'grAngle' }, p2: { k: 'grZoom', mul: 1 }, p3: { k: 'grBranch' }, v2: { k: 'grSpeed' }, h2: { k: 'grCurl' } },
  'Cara 3D': { v1: { k: 'hdTilt' }, h1: { k: 'hdYaw' }, p2: { k: 'hdZoom', mul: 1 }, p3: { k: 'hdPuff' }, v2: { k: 'hdSpin' }, h2: { k: 'hdLAz' } },
  'Mundos': { v1: { k: 'black', inv: 1 }, h1: { k: 'wLight' }, p2: { k: 'wGrid', mul: 1 }, p3: { k: 'wCharScale' }, v2: { k: 'wSpeed' }, h2: { k: 'wAmb' } },
  'Create': { v1: { k: 'black', inv: 1 }, h1: { k: 'wLight' }, p2: { k: 'wGrid', mul: 1 }, p3: { k: 'wCharScale' }, v2: { k: 'wSpeed' }, h2: { k: 'wGlow' } },
  'Espectro': { h1: { k: 'sxExtrude' }, p2: { k: 'sxHeight', mul: 1 }, p3: { k: 'sxStripes' }, v2: { k: 'sxRise' }, h2: { k: 'sxGlow' } },
  // un dedo, libre en las dos direcciones: el mezclador de 4 esquinas sobre la propia imagen; 2 y 3 dedos, según el preset (syGest)
  'Sintetizador': { xy1: { act: 'mix' }, p2: { k: 'syZoom', mul: 1 }, p3: { k: 'syLines', mul: 1 }, v2: { k: 'black', inv: 1 }, h2: { k: 'syMoDf' } },
  // un dedo, libre: atrae (o repele) las partículas en 3D; pellizco = distancia de la cámara
  'Esqueletos': { p2: { k: 'skThick', mul: 1 }, p3: { k: 'skNode' }, v2: { k: 'skGlow' }, h2: { k: 'skTrail' } },
  'Partículas 3D': { xy1: { act: 'p3' }, p2: { k: 'p3Dist', mul: 1, inv: 1 }, p3: { k: 'p3Size' }, v2: { k: 'p3Turb' }, h2: { k: 'p3Yaw' } },
  'Partículas3': { v1: { k: 'q3Pitch' }, h1: { k: 'q3Yaw' }, p2: { k: 'q3Dist', mul: 1, inv: 1 }, p3: { k: 'q3Size', mul: 1 }, v2: { k: 'q3Pitch' }, h2: { k: 'q3Form' } },
  'Manos': { h1: { k: 'mnHue' }, p2: { k: 'mnCube', mul: 1 }, p3: { k: 'mnThick', mul: 1 }, v2: { k: 'mnRel' }, h2: { k: 'mnLines' } },
  'Filamentos': { h1: { k: 'flHue' }, p2: { k: 'flZoom', mul: 1 }, p3: { k: 'flLine', mul: 1 }, v2: { k: 'flSwirl' }, h2: { k: 'flSpin' } },
  'Vector 3D': { v1: { k: 'v3Elev' }, h1: { k: 'v3Yaw' }, p2: { k: 'v3Zoom', mul: 1 }, p3: { k: 'v3Expl' }, v2: { k: 'v3Elev' }, h2: { k: 'v3Yaw' } },
  'Circuito': { v1: { k: 'crLo', inv: 1 }, h1: { k: 'crDiag' }, p2: { k: 'crCells', mul: 1, inv: 1 }, p3: { k: 'crGlow' }, v2: { k: 'crTrail' }, h2: { k: 'crBoil' } },
  'Cuerpo 3D': { p2: { k: 'gZoom', mul: 1 } }, 'Cabina': { p2: { k: 'cbTam', mul: 1 }, p3: { k: 'cbHor' } }, 'Ídolo': { p2: { k: 'ioZoom', mul: 1 } }, 'Doble': { p2: { k: 'dlTam', mul: 1 }, p3: { k: 'dlSep' } }, 'Trazos': { p2: { k: 'tzEsc', mul: 1 } }, 'Anémonas': { p2: { k: 'anEsc', mul: 1 } }, 'Cordillera': { p2: { k: 'coZoom', mul: 1 } }, 'Recinto': { p2: { act: 'visor' }, xy1: { act: 'visor' }, p3: { k: 'reSep', mul: 1 } }, 'IA': { p2: { k: 'iaM1', mul: 1 } }, 'Pálpito': { p2: { k: 'ppZoom', mul: 1 } }, 'Materia': { p2: { k: 'mtZoom', mul: 1 }, p3: { k: 'mtTam', mul: 1 } }, 'Esculturas': { xy1: { act: 'p3' }, p2: { k: 'euZoom', mul: 1 }, p3: { k: 'euTam', mul: 1 } }, 'Pixel 2': { p2: { k: 'p2Zoom', mul: 1 } }, 'Nuevos': { p2: { k: 'nvEsc', mul: 1 } }, 'Multicámara': { p2: { k: 'mcEmpuje', mul: 1 } }, 'Apariciones': { p2: { k: 'apTam', mul: 1 } }, 'Foto 3D': { p2: { k: 'foTam', mul: 1 } }, 'Rayos X': { p2: { k: 'rxScale', mul: 1 } }, 'Anillos': { p2: { k: 'rgScale', mul: 1 }, p3: { k: 'rgDot', mul: 1 } }, 'Lugares': { p2: { k: 'dioFov', mul: 1, inv: 1 } },
  'Long Movie': { v1: { k: 'lmMosh' }, h1: { act: 'scrub' }, p2: { k: 'lmBlock' }, p3: { k: 'lmPaint' }, v2: { k: 'lmKey' }, h2: { k: 'lmGrade' } },
};
const TECHO = { v1: { k: 'ttPitch' }, h1: { k: 'ttYaw' }, p2: { k: 'ttZoom', mul: 1 }, p3: { k: 'ttSize', mul: 1 }, v2: { k: 'ttHalo' }, h2: { k: 'ttHue' } };
const PHYS = {
  memb: { v1: { k: 'meSwirl' }, h1: { k: 'meAniso' }, p2: { k: 'meScale', mul: 1 }, p3: { k: 'meRiver' }, v2: { k: 'meSpeed' }, h2: { k: 'meGlow' } },
  pits: { v1: { k: 'piLEl' }, h1: { k: 'piLAz' }, p2: { k: 'piScale', mul: 1 }, p3: { k: 'piDepth' }, v2: { k: 'piSpeed' }, h2: { k: 'piShadow' } },
  coral: { v1: { k: 'coTilt' }, h1: { k: 'coTwist' }, p2: { k: 'coRing' }, p3: { k: 'coPetals' }, v2: { k: 'coSpeed' }, h2: { k: 'coMorph' } },
  springs: { v1: { k: 'spTilt' }, h1: { k: 'spRot' }, p2: { k: 'spZoom', mul: 1 }, p3: { k: 'spLen' }, v2: { k: 'spWander' }, h2: { k: 'spGather' } },
  fur: { v1: { k: 'fuTilt' }, h1: { k: 'fuSwirl' }, p2: { k: 'fuGap' }, p3: { k: 'fuCharge' }, v2: { k: 'fuTurb' }, h2: { k: 'fuFlow' } },
  cloth: { v1: { k: 'clAmp' }, h1: { k: 'clWarp' }, p2: { k: 'clScale', mul: 1, inv: 1 }, p3: { k: 'clCrease' }, v2: { k: 'clSpeed' }, h2: { k: 'clLight' } },
};
const FLAT_VIEWS = ['camera', 'depth', 'skel'];
// velocidad principal de cada familia (girar dos dedos)
const SPEED = { 'Ídolo': 'ioRitmo', 'Doble': 'dlVel', 'Cuerpo 3D': 'cuLuzV', 'Nube 3D': 'orbitSpeed', 'Mesa': 'foldSpeed', 'Mesa 2': 'm2oSync', 'Vectors': 'vSpeed', 'Cuerpo': 'bDrift', 'Flor 3D': 'fNSpeed', 'Estratos': 'sEvo', 'Long Movie': 'lmSpeed',
  'Cabina': 'cbVel', 'Cara 3D': 'hdSpin', 'Crecer': 'grSpeed', 'Rostro 3D': 'faSpeed', 'Mosaico LED': 'mzFlow', 'Flujo de color': 'cfFlow', 'Circuito': 'crBoil', 'Create': 'wSpeed', 'Mundos': 'wSpeed', 'Espectro': 'sxRise', 'Sintetizador': 'sySpeed', 'Partículas 3D': 'p3Speed', 'Vector 3D': 'v3Spin', 'Filamentos': 'flFlow', 'Manos': 'mnLuzV', 'Partículas3': 'q3Speed', 'Esqueletos': 'skTrail', 'Rayos X': 'rxDis', 'Foto 3D': 'foVel', 'Apariciones': 'apVel', 'Multicámara': 'mcDur', 'Nuevos': 'nvVel', 'Pixel 2': 'p2Vel', 'Pálpito': ['ppVel', 'ppVuelta'], 'Materia': 'mtVel', 'Esculturas': 'euVel', 'IA': 'iaVel', 'Anémonas': 'anVel', 'Cordillera': 'coVel', 'Recinto': 'reVel', 'Trazos': 'tzVel', 'Lugares': 'dioMove', 'Anillos': 'rgSpin' };
// cantidad de cada familia (un dedo arriba/abajo): partículas, líneas, anillos… lo que más llena la imagen. Se usa el primero que actúe
// en el preset abierto.
const COUNT = { 'Doble': ['dlMul', 'dlDenA', 'dlSue', 'dlAire', 'dlRet', 'dlHumo', 'dlRod', 'dlEco'], 'Cuerpo 3D': ['cuBolas', 'cuSuelta', 'cuTarde', 'cuEcos'], 'Nube 3D': ['density', 'cell', 'edge', 'wave'], 'Mesa': ['foldFreq', 'edges', 'emboss'], 'Mesa 2': ['m2oFreq', 'w1amt', 'm2mos'], 'Vectors': ['vCount', 'vNodes', 'vSteps'], 'Cuerpo': ['bCount', 'bDens', 'bGhosts', 'bDepth'], 'Flor 3D': ['fRings'],
  'Estratos': ['sLevels'], 'Long Movie': ['lmLines', 'lmPaint'], 'Cara 3D': ['fpPartN', 'fxLines', 'hdWireN', 'hdBands', 'fxAmt', 'hdPuff', 'hdDepth'], 'Crecer': ['grBranch'], 'Rostro 3D': ['faLines'], 'Mosaico LED': ['mzUnits'], 'Flujo de color': ['cfRows', 'cfBands'],
  'Circuito': ['crDensity'], 'Create': ['wActivity'], 'Mundos': ['wActivity'], 'Espectro': ['sxPeaks'], 'Sintetizador': ['syLines'], 'Esqueletos': ['skNode'], 'Partículas 3D': ['p3Count'], 'Partículas3': ['q3N'], 'Manos': ['mnLines', 'mnThick'],
  'Cabina': ['cbN', 'cbBaldosa'], 'Filamentos': ['flPens'], 'Vector 3D': ['v3Rows', 'v3Spk', 'v3Wave'], 'Rayos X': ['rxFrag'], 'Motion Detect': ['auN', 'esN'], 'Foto 3D': ['foN'], 'Apariciones': ['apN'], 'Multicámara': ['mcFr', 'mcEco'], 'Nuevos': ['nvN'], 'Pixel 2': ['p2N', 'p2Lleno', 'p2Caj'], 'Pálpito': ['ppOnda', 'ppZoom'], 'Materia': ['mtSue'], 'Esculturas': ['euHumo'], 'IA': ['iaM1'], 'Anémonas': ['anN'], 'Cordillera': ['coN'], 'Ídolo': ['ioLab', 'ioHalo'], 'Recinto': ['reN'], 'Trazos': ['tzN'], 'Lugares': ['dioLife', 'skNode'], 'Anillos': ['rgCount', 'rgRings'] };
// familias sin medir todavía, o donde manda el criterio: los mandos de aspecto, por orden
const ASPECTO = { 'Cabina': ['cbGrueso', 'cbRef', 'cbHor', 'cbHalo', 'cbGiro', 'cbBruma', 'cbMonte', 'cbNeon', 'cbNiebla', 'cbCelda', 'cbFiltroF'], 'Ídolo': ['ioCris', 'ioEsc', 'ioCalles', 'ioFilo', 'ioSat', 'ioTono'], 'Doble': ['dlDenE', 'dlDenC', 'dlDenV', 'dlDenL', 'dlLuzA', 'dlCam', 'dlAbre', 'dlCari', 'dlContra', 'dlDet'], 'Cuerpo 3D': ['cuEcos', 'cuOnda', 'cuHincha', 'cuAlza', 'cuPaso', 'cuCirc', 'cuGrueso', 'cuLinea', 'cuTono', 'cuLuz', 'cuHalo', 'cuBrillo', 'cuRaro'], 'Nuevos': ['nvForma', 'nvDet', 'nvEsc', 'nvHalo'], 'Pixel 2': ['p2Gran', 'p2Goteo', 'p2Lin', 'p2Inter', 'p2Grosor', 'p2Roto', 'p2Macizo', 'p2Abre', 'p2Hondo'], 'Pálpito': ['ppVuelta', 'ppNeon', 'ppRel', 'ppRas', 'ppSom', 'ppLuz'], 'Materia': ['mtVie', 'mtTam', 'mtLuz', 'mtRem'], 'Esculturas': ['euSoplo', 'euRas', 'euErizo', 'euFuera'], 'IA': ['iaM2', 'iaM3', 'iaM4', 'iaM1'], 'Recinto': ['reGrueso', 'reLargo', 'reHondo', 'reAgua'], 'Cordillera': ['coRel', 'coMar', 'coPais', 'coFluido', 'coSono'], 'Anémonas': ['anLargo', 'anRizo', 'anFuerza', 'anCrespo'], 'Trazos': ['tzCorte', 'tzEscalera', 'tzRgb', 'tzEsc'], 'Multicámara': ['mcEmpuje', 'mcGolpe', 'mcInc', 'mcDoble'], 'Apariciones': ['apPelo', 'apDesl', 'apRel', 'apFund'], 'Foto 3D': ['foLleno', 'foRel', 'foDes', 'foTam', 'foEmpaste', 'foBarniz', 'foLuzR', 'foOro'], 'Motion Detect': ['auLinea', 'auRemo', 'esDefo', 'esFoco', 'esTam'], 'Partículas3': ['q3Form', 'q3Break', 'q3Var', 'q3Len', 'q3Trail'], 'Manos': ['mnRel', 'mnArm', 'mnLw', 'mnCube', 'mnLuz'], 'Vector 3D': ['v3Wave', 'v3Expl', 'v3Step', 'v3Edge'],
  'Filamentos': ['flCurl', 'flSwirl', 'flScale', 'flNest'], 'Rayos X': ['rxLines', 'rxScale', 'rxEdge', 'rxDust'], 'Esqueletos': ['skThick', 'skGlow', 'skCool'], 'Lugares': ['dioRelief', 'dioNight', 'dioParty', 'dioRes'], 'Anillos': ['rgTwist', 'rgWob', 'rgSplit', 'rgThick'], 'Partículas 3D': ['p3Stretch', 'p3Turb', 'p3Damp', 'p3Grav'], 'Mesa': ['emboss', 'solar', 'warp', 'fold'], 'Mundos': ['wScan', 'wGlow', 'wAmb'], 'Create': ['wGlow', 'wScan'] };
// la luz de cada familia (dos dedos ↔): primero los que dicen de dónde viene, luego los de su fuerza. Se usa el primero que actúe; si ninguno, la luz que barre la imagen, que vale en todas
const LUZ = { 'Cara 3D': ['hdLAz'], 'Doble': ['dlLuzA', 'dlLuz', 'dlBri'], 'Vector 3D': ['v3LAz'], 'Estratos': ['sLAz'], 'Esculturas': ['euLAz'], 'Cuerpo 3D': ['cuLuzA', 'cuBrillo'], 'Ídolo': ['ioLuzA', 'ioBri'], 'Física': ['piLAz', 'clLight', 'coLight', 'meGlow', 'spBright', 'phGain'], 'Materia': ['mtLuz'], 'Mundos': ['wLight'], 'Create': ['wLight'], 'Lugares': ['dioShade'], 'Foto 3D': ['foEsc'], 'Apariciones': ['apExp'], 'Cordillera': ['coSol'], 'Crecer': ['grLuz'], 'Rostro 3D': ['faLuz'],
  'Flor 3D': ['fLuz'], 'Filamentos': ['flLuz', 'ttHalo'], 'Circuito': ['crLuz'], 'Espectro': ['sxLuz'], 'Sintetizador': ['syLuz'], 'Mosaico LED': ['mzLuz'], 'Flujo de color': ['cfLuz'], 'Vectors': ['vLuz', 'vBright'], 'Anillos': ['rgLuz'], 'Manos': ['mnLuz'], 'Esqueletos': ['skGlow'], 'Pálpito': ['ppLuz'], 'Recinto': ['reFlujo'], 'Anémonas': ['anLuz'], 'Cabina': ['cbSolX', 'cbBri'], 'Motion Detect': ['esLuz', 'auBri'], 'Rayos X': ['rxGlow'], 'Pixel 2': ['p2Bri'], 'Nuevos': ['nvBri'], 'Partículas 3D': ['p3Bright'], 'Partículas3': ['q3Luz'] };
export const LUZ_SITIO = new Set(['hdLAz', 'dlLuzA', 'v3LAz', 'sLAz', 'euLAz', 'cuLuzA', 'ioLuzA', 'piLAz']);   // los que son un ángulo: dan la vuelta entera
// mandos de la Nube 3D: en las demás familias no hacen nada
const DE_NUBE = new Set(['orbitSpeed', 'density', 'trail', 'sep', 'zoom', 'expl', 'cell', 'wave', 'edge', 'rotate', 'tilt', 'jitter', 'swirl']);
// giro de la cámara (mantener un dedo y arrastrar) en las familias con escena en 3D
// un solo mando (null en el otro) si el efecto solo gira en un sentido; p3: además el dedo empuja
const CAMARA = { 'Ídolo': ['gYaw', 'gPit'], 'Doble': ['gYaw', 'gPit'], 'Cordillera': ['gYaw', 'gPit'], 'Cuerpo 3D': ['gYaw', 'gPit'], 'Nuevos': ['gYaw', 'gPit'], 'Pixel 2': ['gYaw', null], 'Crecer': ['gYaw', 'gPit'], 'Foto 3D': ['gYaw', 'gPit'], 'Apariciones': ['gYaw', 'gPit'], 'Lugares': ['gYaw', 'gPit'], 'Filamentos': ['gYaw', 'flTilt'], 'Partículas 3D': ['p3Yaw', 'p3Elev'], 'Materia': ['mtYaw', 'mtPit'], 'Esculturas': ['euAz', 'euEl', 1], 'Cuerpo': ['bYaw', null], 'Nube 3D': ['rotate', 'tilt'], 'Flor 3D': ['fYaw', 'fPitch'], 'Estratos': ['sYaw', 'sPitch'], 'Cara 3D': ['hdYaw', 'hdTilt'], 'Rostro 3D': ['faYaw', 'faPitch'], 'Partículas3': ['q3Yaw', 'q3Pitch'], 'Vector 3D': ['v3Yaw', 'v3Elev'] };
const PHYS_CAM = { springs: ['spRot', 'spTilt'], coral: [null, 'coTilt'], fur: [null, 'fuTilt'] };
const PHYS_COUNT = { memb: 'meCenters', pits: 'piScale', coral: 'coPetals', springs: 'spNodes', fur: 'fuGap', cloth: 'clScale' };
const PHYS_SPEED = { memb: 'meSpeed', pits: 'piSpeed', coral: 'coSpeed', springs: 'spWander', fur: 'fuSpeed', cloth: 'clSpeed' };

// fam: familia del preset; P: el preset; video: 'montage' | 'file' | null según lo que se está reproduciendo; vale(k): ¿ese mando actúa aquí?
export function gestureSpec(fam, P, video, actua = () => true) {
  if (P.view === 'rings') fam = 'Anillos'; const nube = fam === 'Nube 3D', vale = k => (nube || !DE_NUBE.has(k)) && actua(k);
  const flat = FLAT_VIEWS.includes(P.view) || (P.view || '').startsWith('ar-'), flu = P.view === 'fluid', fis = fam === 'Física', techo = P.view === 'techo', ph = P.phMode || 'memb';
  let m = techo ? TECHO : fis ? PHYS[ph] || PHYS.memb : fam === 'Cara 3D' && P.hdFx ? fxGestures(P.hdFx) || FAM[fam] : FAM[fam];
  if (fam === 'Foto 3D' && Math.round(P.foMode ?? 4) >= 5) m = { p2: { k: 'foZoom', mul: 1 } };   // vela y kintsugi
  if (fam === 'Cabina' && Math.round(P.cbModo || 0) === 3) m = { p2: { k: 'cbFoco', mul: 1 }, p3: { k: 'cbHor' } };   // el horizonte retro
  if (fam === 'Motion Detect') m = { p2: { k: P.view === 'aura' ? 'auTam' : 'esRad', mul: 1 } }; if (!m) m = flu ? FLUID : flat ? FLAT : ORBIT; m = { ...m };
  if (fam === 'Sintetizador' && P.syGest) for (const [s, k] of Object.entries(P.syGest)) m[s] = { k, ...(s === 'p3' && /syLines|syZoom|syFbZoom/.test(k) ? { mul: 1 } : {}) };
  const uno = (...L) => L.flat(9).find(k => k && vale(k)), used = new Set(['black', 'hue', 'crLo', 'mnHue', 'ttHue', 'flHue', ...(fam === 'Esqueletos' ? [] : ['skNode', 'skThick'])]), toma = k => { if (k) used.add(k); return k; };
  // pellizcos: el zoom y otro mando de la familia
  for (const g of ['p2', 'p3']) if (m[g] && m[g].k) { if (!vale(m[g].k) || used.has(m[g].k)) delete m[g]; else used.add(m[g].k); }
  // la velocidad y la cantidad; si el pellizco usaba una de las dos, se queda sin ella
  const spd = toma(uno(techo ? 'ttSpeed' : fis ? PHYS_SPEED[ph] : [m.r2 && m.r2.k, SPEED[fam], fam === 'Cuerpo' ? ['bDrift', 'bDelay', 'bFlock'] : null, fam === 'Motion Detect' ? ['auVel', 'esVel'] : null, fam === 'Cara 3D' ? ['hdSway', 'hdLMv', 'fxSpeed'] : null, 'orbitSpeed'])) || 'barreV';
  const cnt = toma(uno(techo ? 'ttDens' : fis ? PHYS_COUNT[ph] : flu ? 'density' : COUNT[fam] || [], 'density', 'kaleido')) || 'contrast';
  if (m.p3 && (m.p3.k === cnt || m.p3.k === spd)) delete m.p3; if (m.p2 && m.p2.k === spd) delete m.p2; const zc = m.p2 && m.p2.k === cnt;   // zc: la cantidad es el propio zoom y se queda en el pellizco
  // los mandos que más cambian el aspecto, por orden (medidos); si faltan, los de la familia
  const cam = (techo ? ['ttYaw', 'ttPitch'] : fis ? PHYS_CAM[ph] : fam === 'Vectors' && /erode|veins/.test(P.vmode || '') ? ['gYaw', 'gPit'] : fam === 'Pixel 2' && Math.round(P.p2Modo || 0) === 4 ? ['gYaw', 'gPit'] : CAMARA[fam]) || [], pool = [IMPACTO[P.name], techo ? ['ttHalo', 'ttVar', 'ttBead'] : ASPECTO[fam], fis || techo ? [] : IMPACTO_FAM[fam], [m.v2, m.h2, m.v1, m.h1].map(x => x && x.k), 'contrast', 'saturation', 'bloom'].flat().filter(k => k && !cam.includes(k));
  const otro = () => { const k = pool.find(k => !used.has(k) && vale(k)); return toma(k); };
  const fijo = new Set([...used].filter(k => k !== cnt)), a = otro(), b = otro();
  // top: los primeros del menú de deslizar (cantidad, velocidad y los dos de aspecto). lados: lo que mueve inclinar el teléfono del mando si no hay nada que girar
  m.top = [cnt, spd, a, b]; m.lados = [b, a];
  const cx = cam[0] && vale(cam[0]) ? cam[0] : null, luz = [...(LUZ[fam] || []), 'barre'].find(k => vale(k) && k !== spd && !fijo.has(k)); if (cx) fijo.delete(cnt); else fijo.add(cnt); if (luz) fijo.add(luz);
  const mas = [...pool, a, b, cnt].find(k => k && !fijo.has(k) && vale(k)); delete m.v2; delete m.h2;
  const un = cx || !zc ? cnt : [b, a, ...pool].find(k => k && !fijo.has(k) && k !== mas && vale(k)); m.h1 = cx ? { act: 'cam', x: cx, y: null } : { k: un || cnt }; m.v1 = { k: spd }; if (luz) m.h2 = { k: luz, luz: 1 }; if (mas) m.v2 = { k: mas };
  // mantener el dedo y moverlo gira el elemento 3D (el mezclador del Sintetizador es el único que manda en su lugar)
  { const x = cam[0] && vale(cam[0]) ? cam[0] : null, y = cam[1] && vale(cam[1]) ? cam[1] : null; if ((x || y) && !(m.xy1 && m.xy1.act === 'mix')) m.xy1 = { act: 'cam', x, y, p3: cam[2] }; }
  m.v3 = fam === 'Circuito' ? { k: 'crLo', inv: 1 } : { k: 'black', inv: 1 }; m.r2 = { k: 'hue', wrap: 1 }; delete m.r3; m.t2 = 'reset';
  // efectos que tratan el vídeo (Mesa, Mesa 2, cámara plana, Long Movie): un dedo a los lados rebobina y avanza,
  // y el toque con dos dedos pausa; los generativos conservan sus parámetros aunque la entrada sea un vídeo
  const onVideo = fam === 'Long Movie' ? video === 'montage' : !!video && (fam === 'Mesa' || fam === 'Mesa 2' || flat);
  if (onVideo) { m.h1 = { act: 'scrub' }; m.t2 = 'play'; }
  return m;
}
export const GESTURE_NAMES = { r2: 'Girar 2 dedos', xy1: 'Mantener y arrastrar', v1: '1 dedo ↕', h1: '1 dedo ↔', p2: 'Pellizco 2 dedos', p3: 'Pellizco 3 dedos', v2: '2 dedos ↕', v3: '3 dedos ↕', r3: 'Girar 3 dedos', h2: '2 dedos ↔', t2: 'Toque con 2 dedos', t1: 'Toque', hold: 'Mantener pulsado' };

// Reconocedor: emite on({ type, g, d }) con
//   start/move/end  g = v1|h1|p2|p3|v2|h2|r3, d = desplazamiento (fracción de pantalla), escala o ángulo acumulado
//   tap             n = dedos del toque          hold  un dedo quieto 0,55 s
export const HOLD = 550;   // ms con el dedo quieto para que moverlo gire en vez de abrir el menú
// un dedo que tiembla al tocar no es un gesto: hay que alejarse 16 px, o 8 si ya lleva un momento apoyado
export const arranca = (d, ms) => d > 16 || d > 8 && ms > 110;
export class Gestures {
  constructor(el, on) {
    this.el = el; this.on = on; this.pts = new Map(); this.g = null; this.wait = false; this.enabled = true; this.free1 = () => false; this.freeHold = () => false; this.uno = () => false; this.lado = () => 1;
    this.t0 = 0; this.maxN = 0; this.far = 0; this.held = false; this.holdT = 0;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', e => this.up(e, true));
    el.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this.on({ type: 'wheel', s: Math.exp(-e.deltaY * 0.0015) }); }, { passive: false });
  }
  borde(p) { return Math.min(p.x, p.y, innerWidth - p.x, innerHeight - p.y) < 34; }   // la mano que sujeta el móvil
  size() { const r = this.el.getBoundingClientRect(); return [Math.max(1, r.width), Math.max(1, r.height)]; }
  stats() {
    const a = [...this.pts.values()], n = a.length; let cx = 0, cy = 0;
    for (const p of a) { cx += p.x; cy += p.y; } cx /= n; cy /= n;
    let d = 0; for (const p of a) d += Math.hypot(p.x - cx, p.y - cy); d /= n;
    return { n, cx, cy, d: Math.max(d, 1) };
  }
  rebase() {
    const s = this.stats(); this.b = s; this.rot = 0;
    for (const p of this.pts.values()) { p.x0 = p.x; p.y0 = p.y; p.a = Math.atan2(p.y - s.cy, p.x - s.cx); }
  }
  finish(cancel) { if (this.g) { this.on({ type: 'end', g: this.g, d: this.d, dx: this.px[0], dy: this.px[1], cancel }); this.g = null; } }
  down(e) {
    if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try { this.el.setPointerCapture(e.pointerId); } catch {}
    // el primer dedo de verdad: si queda alguno anterior es que se perdió su final (cambio de aplicación, mando desconectado…) y taparía a todos los siguientes
    const now = performance.now(), falso = e.pointerId >= 9000; if (e.isPrimary && this.pts.size) { for (const [id, p] of this.pts) if (id >= 9000 === falso || now - p.v > 2500) this.pts.delete(id); if (!this.pts.size) { clearTimeout(this.holdT); this.finish(true); } }
    // con el menú de deslizar abierto solo manda un dedo: la mano que sujeta el móvil (sobre todo tumbado) apoya los suyos en la pantalla y antes cortaba el ajuste o lo volvía un gesto de dos dedos
    const solo = this.pts.size && this.uno(); if (solo === 2 || solo && [...this.pts.values()].every(p => now - p.t > 500 || this.borde(p))) { if (this.g) return; clearTimeout(this.holdT); this.pts.clear(); }
    if (!this.pts.size) { this.t0 = (e.timeStamp || now) - (e.antes || 0); this.maxN = 0; this.far = 0; this.wait = false; this.held = false; }
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, v: now, t: now });
    this.maxN = Math.max(this.maxN, this.pts.size);
    if (this.g && this.pts.size > 1) this.finish();   // añadir un dedo cambia de gesto sin saltos
    this.rebase();
    clearTimeout(this.holdT);
    // e.antes: el mando a distancia ya ha contado parte de la espera
    if (this.pts.size === 1) { const f = () => { if (this.pts.size === 1 && !this.g && this.far < 12) { this.held = true; this.on({ type: 'hold' }); } }; if ((e.antes || 0) >= HOLD) f(); else this.holdT = setTimeout(f, HOLD - (e.antes || 0)); }
  }
  move(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY; p.v = performance.now(); this.far = Math.max(this.far, Math.hypot(p.x - p.X, p.y - p.Y));   // cuánto se aleja, no cuánto tiembla
    if (this.wait) return;
    const s = this.stats(), b = this.b, [W, H] = this.size();
    if (s.n !== b.n) return;
    // giro acumulado de los dedos alrededor de su centro (sin saltos al pasar por ±180°)
    if (s.n >= 2) { let da = 0; for (const q of this.pts.values()) { const a = Math.atan2(q.y - s.cy, q.x - s.cx); let x = a - q.a; x = Math.atan2(Math.sin(x), Math.cos(x)); da += x; q.a = a; } this.rot += da / s.n; }
    const dx = s.cx - b.cx, dy = s.cy - b.cy, sc = s.d / b.d;
    if (!this.g) {
      let g = null;
      if (s.n === 1 && arranca(Math.hypot(dx, dy), (e.timeStamp || performance.now()) - this.t0)) g = this.free1() || (this.held && this.freeHold()) ? 'xy1' : Math.abs(dy) > Math.abs(dx) * this.lado() ? 'v1' : 'h1';
      else if (s.n >= 2) { // cuánto se ha movido cada dedo, en píxeles, por desplazarse, abrirse o girar: gana el que destaca claramente sobre los otros dos
        const tr = Math.hypot(dx, dy), es = Math.abs(s.d - b.d), gi = Math.abs(this.rot) * b.d, [m, o] = [tr, es, gi].sort((x, y) => y - x); if (m < 13 || m < o * 1.6) return;
        if (m === es) g = s.n === 2 ? 'p2' : s.n === 3 ? 'p3' : null; else if (m === gi) g = s.n === 2 ? 'r2' : null; else g = Math.abs(dy) > Math.abs(dx) ? (s.n === 2 ? 'v2' : s.n === 3 ? 'v3' : null) : s.n === 2 ? 'h2' : null; }
      if (!g) return;
      clearTimeout(this.holdT); this.g = g; this.rebase(); this.px = [0, 0]; this.d = g[0] === 'p' ? 1 : 0;
      this.on({ type: 'start', g }); return;
    }
    const g = this.g;
    this.d = g === 'xy1' ? [dx / W, dy / H] : g === 'v1' || g === 'v2' || g === 'v3' ? -dy / H : g === 'h1' || g === 'h2' ? dx / W : g === 'r3' || g === 'r2' ? this.rot : sc;
    this.px = [dx, dy]; this.on({ type: 'move', g, d: this.d, dx, dy });
  }
  up(e, cancel) {
    if (!this.pts.has(e.pointerId)) return;
    this.pts.delete(e.pointerId); clearTimeout(this.holdT);
    const wasG = !!this.g || this.wait;
    if (this.g) this.finish(cancel);
    if (this.pts.size) { this.rebase(); if (wasG) this.wait = true; return; }   // tras un gesto de varios dedos, espera a soltar todos
    if (this.held && (e.timeStamp || performance.now()) - this.t0 >= HOLD) { this.on({ type: 'holdend' }); return; }
    // el tiempo se mide con la hora del propio toque: si los visuales van cargados y el aviso llega tarde, sigue siendo un toque
    const T = e.timeStamp || performance.now(); if (!wasG && !cancel && this.far < 16 && T - this.t0 < HOLD) this.on({ type: 'tap', n: this.maxN, x: e.clientX, y: e.clientY, t: T });
  }
}
