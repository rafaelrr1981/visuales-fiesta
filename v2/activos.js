// VISUALES 2 · qué mandos actúan de verdad en cada preset. El panel, el menú de deslizar y el selector de audio solo enseñan los que
// cambian algo con el efecto, el modo y los valores que hay puestos: un mando que depende de otro (el zoom de la realimentación, por
// ejemplo) aparece cuando ese otro deja de estar a cero. Un parámetro sin regla aquí se enseña siempre.
import { fxUses } from './facefx.js';
const S = s => new Set(s.split(' ')), on = (P, k, d = 0) => Math.abs(P[k] ?? d) > 0.001, R = v => Math.round(v || 0);
// Nube 3D: mandos que usa cada vista
const CAM = 'zoom rotate tilt orbitAmp orbitSpeed fov trail', NUBE = { cloud: S('cut sep wave waveFreq jitter density size realMix detail bright exposure fog sparkle expl swirl edge scan ' + CAM), lines: S('cut sep wave waveFreq jitter density realMix detail bright exposure expl scan edgeGlow ' + CAM),
  voxel: S('cut sep wave waveFreq jitter density realMix bright exposure expl cell scan ' + CAM), particles: S('cut size realMix bright exposure sparkle flowForce vorticity persist life follow gravity expl swirl scan ' + CAM), fluid: S('cut realMix bright exposure flowForce vorticity persist expl'), depth: S(''), camera: S(''),
  sculpt: S('cut sep wave waveFreq jitter detail bright exposure sparkle'), kinect: S('cut sep wave waveFreq jitter detail bright exposure sparkle expl'), dash: S('cut sep wave waveFreq jitter realMix bright exposure sparkle expl cell'), liquid: S('cut wave waveFreq jitter bright exposure sparkle swirl cell'),
  dots: S('cut wave waveFreq jitter bright exposure sparkle cell'), code: S('cut wave waveFreq jitter bright exposure sparkle swirl cell'), ar: S('size density bright wave waveFreq expl gravity') };
const NUBEK = S('sep zoom rotate tilt orbitAmp orbitSpeed fov wave waveFreq jitter density size realMix detail bright exposure fog sparkle flowForce vorticity persist life follow gravity trail expl swirl edge cell scan edgeGlow cut');
const VEC = { field: S('vLuz vLuzV vCount vNodes vSteps vSeed vSpeed vAmp vCam vBright vColor vDots vDotSize vArrows'), flow: S('vLuz vLuzV vSeed vCount vSteps vSpeed vAmp vScale vCam vBright'), spaced: S('vLuz vLuzV vSeed vCount vSpeed vAmp vScale vCam vBright'), ribbons: S('vLuz vLuzV vCount vSpeed vAmp vScale vCam vBright vDots vDotSize'), cells: S('vLuz vLuzV vScale vCam vSeed vBright vSpeed vGrow'), erode: S('vCount vAmp vScale vSeed vDotSize vBright vSpeed vGrow vRot'), veins: S('vLuz vLuzV vCount vNodes vSeed vDotSize vBright vSpeed vGrow vRot') };
const AVES = 'bCut bCount bRelease bReturn bFlock bLift bSil bColor ', BODY = { slit: S('bCut bDepth bRot bYaw bDens bSize bColor bDelay'), ghosts: S('bCut bGhosts bSpacing bDecay bDrift bTint bBg'), flock: S(AVES + 'bBird'), swarm: S(AVES + 'bSize') };
// un mando que solo actúa si otro no está a cero (o se cumple la condición)
const PADRE = { lqSrc: 'lq', lqHold: 'lq', lqForce: 'lq', lqSwirl: 'lq', lqPaint: 'lq', lqKick: 'lq', mhDepth: 'mh', mhSrc: 'mh', mhBreak: 'mh', mhKick: 'mh', mhOrbit: 'mh', mhDens: 'mh', mhSize: 'mh', mnLuzV: 'mnLuz', rgLuzV: 'rgLuz', v3LuzV: 'v3Luz', flLuzV: 'flLuz', faLuzV: 'faLuz', mzLuzV: 'mzLuz', cfLuzV: 'cfLuz', sLuzV: 'sLuz', fLuzV: 'fLuz', vLuzV: 'vLuz', crLuzV: 'crLuz', grLuzV: 'grLuz', fxLuzV: 'fxLuz', sxLuzV: 'sxLuz', syLuzV: 'syLuz', barreV: 'barre', orbitSpeed: 'orbitAmp', waveFreq: 'wave', hatchV: 'hatch', fbZoom: 'fb', fbRot: 'fb', fbHue: 'fb', bgDens: 'bgNoise', lines: 'scanl', beam: 'scanl', maskType: 'mask', evoPer: 'evo',
  w1del: 'w1amt', w1zoom: 'w1amt', w1rot: 'w1amt', w1x: 'w1amt', w1y: 'w1amt', w1hue: 'w1amt', w1sat: 'w1amt', w1bri: 'w1amt', w2del: 'w2amt', w2zoom: 'w2amt', w2rot: 'w2amt', w2x: 'w2amt', w2y: 'w2amt', w2hue: 'w2amt', w2sat: 'w2amt', w2bri: 'w2amt',
  sBlockS: 'sBlock', sCrackW: 'sCrack', sGrainF: 'sGrain', sFocus: 'sAper', sAniso: 'sAper', cfDarkF: 'cfDark', cfWaveCol: 'cfWave', cfRing: 'cfWave', crIsoSm: 'crIso', crRootLen: 'crRoots', crBranch: 'crRoots', crGlowR: 'crGlow',
  mzClus: 'mzTiles', mzTB: 'mzTiles', mzTRate: 'mzTiles', mzTStag: 'mzTiles', mzThick: 'mzFil', mzWarp: 'mzFil', mzCrawl: 'mzFil', mzStreak: 'mzSpark', faWaveF: 'faWave', faWaveS: 'faWave', faFall: 'faCurt', lmBlock: 'lmMosh', lmDrop: 'lmMosh',
  syWarpSc: 'syWarp', syNs: 'syAn', syMoDf: 'syMo', syMoAng: 'syMo', syScanF: 'syScan', syFbMode: 'syFb', syFbZoom: 'syFb', syFbRot: 'syFb', syFbX: 'syFb', syFbY: 'syFb', syFbHue: 'syFb', syRdF: 'syRd', syRdK: 'syRd', syRdSp: 'syRd',
  v3WaveN: 'v3Wave', v3SpkH: 'v3Spk', v3SpkR: 'v3Spk', v3SpkZ: 'v3Spk', mnSpin: 'mnCube', q3Focus: 'q3Dof', p3Focus: 'p3Dof', p3BloomR: 'p3Bloom', p3oFlowR: 'p3oFlow', p3oRGB: 'p3oFlow', skCoolSens: 'skCool', rgWSize: 'rgWhite', rgWSpeed: 'rgWhite', rgWRate: 'rgWhite', rgWRep: 'rgWhite', rgHole: 'rgWRep', rgLobA: 'rgLobes',
  hdLMN: 'hdLM', hdLMT: 'hdLM', hdWireN: 'hdWire', hdGlassMv: 'hdGlass', hdGlassSp: 'hdGlass', hdGlassH: 'hdGlass', fNFreq: 'fNoise', fNSpeed: 'fNoise' };
const JUEGO = { skPoses: S('1 7 8 9 15'), skPoseT: S('1 7 8 15'), skFreezes: S('2 15') };   // 0 libre · 1 pose · 2 congelados · 3 limbo … (MODE_IDS de batalla.js)
const REGLA = {
  // Cara 3D con Long Movie: la secuencia de planos manda sobre el giro, el zoom y la altura
  hdSpin: P => !on(P, 'hdLM'), hdSwing: P => !on(P, 'hdLM'), hdYaw: P => !on(P, 'hdLM'), hdTilt: P => !on(P, 'hdLM'), hdRoll: P => !on(P, 'hdLM'), hdZoom: P => !on(P, 'hdLM'), hdY: P => !on(P, 'hdLM'),
  // Mesa 2: 1 cortinilla, 2 luma key, 3 chroma key; fuente B 2 = oscilador
  m2soft: P => R(P.m2mode) === 1, m2border: P => R(P.m2mode) === 1, m2kthr: P => R(P.m2mode) === 2, m2ksoft: P => R(P.m2mode) === 2 || R(P.m2mode) === 3, m2ksim: P => R(P.m2mode) === 3, wthr: P => (on(P, 'w1amt') || on(P, 'w2amt')) && (R(P.wmode) === 1 || R(P.wmode) === 2),
  foldFreq: P => on(P, 'fold') || on(P, 'rainbow'), foldSpeed: P => on(P, 'fold') || on(P, 'rainbow'), foldX: P => on(P, 'fold') || on(P, 'rainbow'), foldY: P => on(P, 'fold') || on(P, 'rainbow'), rSpace: P => on(P, 'raster') || on(P, 'hatch') || on(P, 'htone'), rAmp: P => on(P, 'raster') || on(P, 'hatch'),
  fDepth: P => R(P.fShape) === 4, fCut: P => R(P.fShape) === 4, fMorph: P => R(P.fShape) !== 4, fPSize: P => R(P.fRender) === 3, fFiber: P => R(P.fRender) === 1 || R(P.fRender) === 2, sCamMix: P => R(P.sSrc) > 0,
  p3Turb: P => R(P.p3Mode) !== 7, p3NScale: P => !(R(P.p3Mode) > 0 && R(P.p3Mode) < 5) && R(P.p3Mode) !== 7, p3Damp: P => ![1, 2, 3, 4, 8].includes(R(P.p3Mode)), p3Grav: P => [0, 7, 9].includes(R(P.p3Mode)), p3Spin: P => [5, 8].includes(R(P.p3Mode)), p3Emit: P => R(P.p3Mode) === 0, p3Radius: P => R(P.p3Mode) === 6, p3MorphT: P => R(P.p3Mode) === 6 && !!P.p3Auto,
  p3Life: P => ![5, 6, 8].includes(R(P.p3Mode)), p3Stretch: P => R(P.p3Render) === 1, p3Kick: P => [0, 6, 7, 9].includes(R(P.p3Mode)), p3Dist: P => R(P.p3Mode) !== 8, p3Elev: P => R(P.p3Mode) !== 8, p3Orbit: P => R(P.p3Mode) !== 8, p3Yaw: P => R(P.p3Mode) !== 8,
  flSym: P => R(P.flView) === 1, flTilt: P => R(P.flView) === 2, mnLines: P => R(P.mnStyle) !== 1, mnRel: P => R(P.mnStyle) !== 1,
  skDim: P => R(P.skBg ?? 1) < 2, skRound: P => !!P.skGame && ![1, 2, 7, 8, 9].includes(R(P.skMode)), skSens: P => !!P.skGame, skFx: P => !!P.skGame, skPoses: P => !!P.skGame && JUEGO.skPoses.has(String(R(P.skMode))), skPoseT: P => !!P.skGame && JUEGO.skPoseT.has(String(R(P.skMode))), skFreezes: P => !!P.skGame && JUEGO.skFreezes.has(String(R(P.skMode))),
};
// Cara 3D sin efecto de vídeo: luz y color según el acabado
const ESC = S('hdScanN hdScanA hdCycle hdFans hdFanSz hdHoles hdPits hdGrade hdGradeSp hdBoxes hdFringe hdHigh');
function cara(k, P) { const m = P.hdMode || 'foto', tono = ['liso', 'grad', 'iris', 'bands'].includes(m);
  if (P.hdFx && P.hdFx !== 'coche') { const U = fxUses(P.hdFx);
    if (/^(hdLight|hdAmb|hdSpec|hdGloss|hdRim|hdRelight|hdPhoto|hdBands|hdWire|hdWireN|hdBust|hdKick)$/.test(k) || /^hdGlass/.test(k) || ESC.has(k)) return false; if (/^fx/.test(k)) return U.has(k);
    if (/^fp(Flow|Swirl|Fade)$/.test(k)) return on(P, 'fpFluid') || P.hdFx === 'mesh'; if (/^fpPart(N|Sz|Life|Sp)$/.test(k)) return on(P, 'fpPart') || P.hdFx === 'mesh'; if (k === 'fpRGB' || k === 'fpBlocks') return on(P, 'fpGlitch') || P.hdFx === 'mesh'; return true; }
  if (/^f[xp][A-Z]/.test(k)) return false; if (ESC.has(k)) return m === 'scan' && (!/^(hdFanSz|hdHoles)$/.test(k) || on(P, 'hdFans', 0.25) || on(P, 'hdHigh')); if (k === 'hdBust') return m === 'busto'; if (k === 'hdBands') return m === 'bands'; if (k === 'hdPhoto') return tono; if (k === 'hdRim') return tono || m === 'busto';
  if (k === 'hdRelight') return m === 'foto' || m === 'scan' || on(P, 'hdPhoto'); if (k === 'hdSat') return !tono || on(P, 'hdPhoto'); return true; }
export function activa(k, P, mesa) {
  const v = P.view || 'cloud'; if (/^ap[A-Z]/.test(k)) { if (v !== 'apar') return false; const s = (P.apSolido || 0) > 0.5, c = R(P.apPal); return k === 'apFund' || k === 'apBorde' || k === 'apMult' ? !s : k === 'apCerco' ? c > 1 : k === 'apGrano' ? c > 1 && c !== 4 : k === 'apCorte' ? R(P.apSrc) === 0 : k === 'apLado' ? on(P, 'apBlur') : true; } if (/^fo[A-Z]/.test(k) && k !== 'foldX') { if (v !== 'foto') return false; const m = R(P.foMode), ff = R(P.foSrc) === 0; return k === 'foCols' ? m === 0 || m === 4 : k === 'foCambio' ? ff && (m === 1 || m === 2) : k === 'foMomento' ? !ff && m !== 1 && m !== 2 : k === 'foLleno' ? m !== 4 : k === 'foRompe' ? m > 0 : true; } if (/^au[A-Z]/.test(k)) return v === 'aura'; if (/^es[A-Z]/.test(k)) return v === 'esfera';
  if (/^(hd|fx|fp)[A-Z]/.test(k) && v === 'head' && !cara(k, P)) return false;
  if (NUBEK.has(k) && !(k === 'lines')) { const N = v.startsWith('ar-') ? NUBE.ar : NUBE[v]; if (N && !N.has(k)) return false; }
  if (mesa && mesa.has(k) && !P.mesa) return false;
  if (/^n[A-Z]/.test(k) && v === 'camera' && P.mesa2) { if (!P.ntsc) return false; if (k === 'nEdge' && !R(P.nTape ?? 2)) return false; }
  if (/^m2o[A-Z]/.test(k) && R(P.m2src) !== 2) return false; if (v === 'vec' && /^v[A-Z]/.test(k)) return (VEC[P.vmode || 'field'] || VEC.field).has(k); if (v === 'body' && /^b[A-Z]/.test(k)) return (BODY[P.bmode || 'slit'] || BODY.slit).has(k);
  const r = REGLA[k]; if (r && !r(P)) return false; const p = PADRE[k]; return !p || on(P, p, DEF[p]);
}
let DEF = {}; export const activosDef = d => { DEF = d; };
