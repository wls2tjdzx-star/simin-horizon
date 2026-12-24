// 무기 여섯 가지: 옛것 셋(검, 창, 활)과 요즘 것 셋(쌍권총, 기관총, 로켓포). 무기마다 기본 공격과 무공이 다르다.
import * as THREE from '../vendor/three.module.min.js';
import { ARTS, svg } from './arts.js';
import { enrich } from './secrets.js';
import { deepen } from './arcana.js';
import { toon, shape } from './util.js';

const a = (id, name, line, qi, cd, icon) => ({ id, name, line, qi, cd, icon: svg(icon) });
/** hold: 'cut' 휘두름, 'thrust' 찌름, 'aim' 겨눔. pace: 한 번에 걸리는 시간. early: 남은 시간이 이만큼일 때 나간다. walk: 공격하며 걷는 빠르기. */
export const ARMS = [
  { id: 'sword', name: '검', hit: '검기', line: '가까이도 멀리도 고르게 벤다', hold: 'cut', pace: [0.32, 0.32, 0.44], early: 0.2, walk: 0.4, icon: svg('M20 4 9 15M7 13l4 4M8.500 15.500 4 20M20 4l-1 5M20 4l-5 1'), arts: ARTS },
  { id: 'spear', name: '창', hit: '찌르기', line: '짧게 닿지만 가장 아프다', hold: 'thrust', pace: [0.34, 0.34, 0.46], early: 0.2, walk: 0.5, icon: svg('M4 20 15 9M15 9l-1-3.500L21 3l-2.500 7zM12 9l3 3'), arts: {
    palm: [a('pierce', '일섬창', '창을 앞세워 꿰뚫고 들어간다', 24, 5, 'M2 8h7M2 16h7|M6 12h13M15 7l6 5-6 5'), a('whirl', '회전창', '창을 돌려 둘레를 베고 다 튕겨 낸다', 28, 7, 'M4 20 20 4M20 10a8.500 8.500 0 0 1-8 10.500M4 14A8.500 8.500 0 0 1 12 3.500')],
    bolt: [a('javelin', '뇌창', '던진 창이 박히고 벼락이 따라간다', 36, 9, 'M3 21 13 11M16 3l-4 7h5l-3 8|M4 15v5h5'), a('fangs', '용아', '땅에서 창날이 줄지어 솟는다', 36, 10, 'M3 20 5.500 11 8 20M9.500 20 12 5l2.500 15M16 20l2.500-9 2.500 9|M2 20.500h20')],
    array: [a('skyfall', '낙룡창', '높이 솟았다가 내리꽂는다', 48, 15, 'M12 2v15M7 12l5 6 5-6|M3 21.500c5-2 13-2 18 0'), a('hundred', '백렬창', '눈 깜짝할 새 열여섯 번 찌른다', 50, 15, 'M3 6h14M14 3.500 17 6l-3 2.500M5 12h15M17 9.500l3 2.500-3 2.500M3 18h14M14 15.500l3 2.500-3 2.500')],
  } },
  { id: 'bow', name: '활', hit: '화살', line: '멀리서 곧게 날아가고 느리다', hold: 'aim', pose: 'draw', pace: [0.5, 0.5, 0.62], early: 0.26, walk: 0.6, icon: svg('M6 3c12 2 13 16 0 18M6 3v18M3 12h17M17 9l3.500 3-3.500 3'), arts: {
    palm: [a('fan', '오연사', '화살 다섯을 부챗살로 쏜다', 24, 4, 'M4 12h15M4 12l13-7M4 12l13 7M16 9.500l3 2.500-3 2.500'), a('petard', '폭렬시', '화약을 매단 화살이 크게 터진다', 28, 6, 'M3 21 12 12|M16 8a4 4 0 1 0 .1 0M16 1.500v2M21.500 3l-1.500 1.500M23 9h-2')],
    bolt: [a('hail', '화살비', '하늘에서 화살이 쏟아진다', 38, 10, 'M5 3v9M3 9.500 5 12l2-2.500M12 6v11M10 14.500l2 2.500 2-2.500M19 3v9M17 9.500l2 2.500 2-2.500|M3 21h18'), a('frost', '빙결시', '맞은 상대가 얼어 느려진다', 34, 10, 'M12 2v20M3.500 7l17 10M20.500 7l-17 10')],
    array: [a('sunshot', '관일시', '힘껏 당겨 해를 꿰는 한 발', 50, 15, 'M2 12h12M11 8.500 14.500 12 11 15.500|M19 7.500a4.500 4.500 0 1 0 .1 0M19 2.500v2M19 19.500v2'), a('swarm', '추혼시', '화살 열둘이 상대를 쫓아간다', 48, 16, 'M3 5c7 0 7 6 16 6M3 12h16M3 19c7 0 7-6 16-6M16 8.500l4 3.500-4 3.500')],
  } },
  { id: 'pistol', name: '쌍권총', hit: '사격', line: '움직이면서 빠르게 쏜다', hold: 'aim', pose: 'twin', pace: [0.17, 0.17, 0.17], early: 9, walk: 0.85, icon: svg('M3 7h17v4.500h-9L9.500 18H5l1.500-6.500H3zM11 11.500c0 2 2 2.500 3 0'), arts: {
    palm: [a('spray', '난사', '두 자루를 한꺼번에 쏟아붓는다', 24, 5, 'M3 12h6M13 6l7-3M13 10l8-1.500M13 14l8 1.500M13 18l7 3|M9 9v6'), a('slide', '뒷걸음', '뒤로 빠지며 여덟 발을 쏜다', 20, 4, 'M21 12H8M11.500 8 7.500 12l4 4|M3 6v12')],
    bolt: [a('flashbang', '섬광탄', '눈이 부셔 자세가 무너지고 느려진다', 32, 10, 'M9 10h6v10H9zM10 10V6h4v4|M12 1.500v2M5 4l1.500 1.500M19 4l-1.500 1.500'), a('ricochet', '도탄', '여섯 발이 튕기며 두 번씩 맞힌다', 32, 8, 'M3 4l7 14 5-10 4 8M15.500 14.500l4 2 1.500-4')],
    array: [a('duel', '결투', '세상이 느려지고 여섯 발이 꽂힌다', 48, 15, 'M12 4a8 8 0 1 0 .1 0M12 1v6M12 17v6M1 12h6M17 12h6'), a('drone', '드론', '작은 드론이 따라다니며 쏜다', 45, 18, 'M8 10h8v5H8zM8 10 4.500 7M16 10l3.500-3M2 6.500h5M17 6.500h5M12 15v3')],
  } },
  { id: 'rifle', name: '기관총', hit: '연사', line: '누르고 있으면 끝없이 나간다', hold: 'aim', pose: 'rifle', pace: [0.1, 0.1, 0.1], early: 9, walk: 0.6, icon: svg('M2 9h13v4H9l-1 5H5l.5-5H2zM15 10.500h7M11 13l1.500 5h2L13 13'), arts: {
    palm: [a('nade', '유탄', '총 아래에서 유탄이 날아간다', 24, 4, 'M8 11a5 5 0 1 0 .1 0M8 11V8h4|M14 6c3-2 6-1 8 1'), a('buck', '산탄', '가까울수록 크게 터지는 한 방', 26, 5, 'M2 12h6M11 12h3M11 8l3-1.500M11 16l3 1.500M17 12h4M17 5.500 20.500 4M17 18.500l3.500 1.500M17 9l4-1M17 15l4 1')],
    bolt: [a('turret', '포탑', '포탑을 세워 두면 알아서 쏜다', 38, 14, 'M6 9h9v5H6zM15 10.500h7M10 14v3M10 17l-5 4M10 17l5 4'), a('medic', '구급', '둘레에 있으면 체력이 찬다', 34, 16, 'M3 7h18v13H3zM9 7V4h6v3M12 10v7M8.500 13.500h7')],
    array: [a('minigun', '맹사격', '세 초 동안 모조리 쏟아붓는다', 50, 15, 'M2 8h9v8H2zM11 9.500h10M11 12h10M11 14.500h10M6 16v4'), a('airstrike', '폭격', '전투기가 지나가며 폭탄을 뿌린다', 55, 18, 'M12 2l2 7 8 4v2l-8-1.500-.5 5 2.500 2H8l2.500-2-.5-5L2 15v-2l8-4z')],
  } },
  { id: 'rocket', name: '로켓포', hit: '포격', line: '느리지만 둘레까지 부순다', hold: 'aim', pose: 'tube', pace: [1.05, 1.05, 1.05], early: 0.95, walk: 0.55, icon: svg('M3 15 15 3l5 5L8 20zM15 3l6-1-1 6M8 12.500l-1.500 6|M3 21l2-2'), arts: {
    palm: [a('hop', '분사', '발밑을 터뜨려 하늘로 솟는다', 22, 5, 'M12 16V3M7 8l5-5 5 5|M5 20c2-3 4-1 7-3 3 2 5 0 7 3'), a('salvo', '다연발', '작은 미사일 다섯이 쫓아간다', 30, 7, 'M3 6h11l4 2-4 2H3M3 14h11l4 2-4 2H3|M20 11h2M20 5h2M20 19h2')],
    bolt: [a('mines', '지뢰', '상대 둘레에 넷을 뿌린다', 34, 9, 'M4 17c0-6 16-6 16 0zM12 12.500V9M7 13l-2-2.500M17 13l2-2.500M2 20h20'), a('napalm', '화염탄', '떨어진 자리가 다섯 초 동안 탄다', 38, 11, 'M12 21c-4 0-6-2.500-6-5.500 0-4 4-5.500 3.500-11 4 2 5 5 4.500 7 1-.5 1.500-1 1.500-2 2 2 2.500 4 2.500 6 0 3-2 5.500-6 5.500z')],
    array: [a('satellite', '위성포', '하늘에서 굵은 빛이 내리꽂힌다', 55, 18, 'M12 10v12M9 10v9M15 10v9|M9 3h6v4H9zM2 3h5v4H2zM17 3h5v4h-5z'), a('bunker', '대폭탄', '집채만 한 폭탄이 떨어진다', 55, 18, 'M8 8h8v8l-4 6-4-6zM8 8 6 3M16 8l2-5M12 8V3')],
  } },
];
enrich(ARMS); deepen(ARMS);
export const armOf = (id) => ARMS.find((q) => q.id === id) ?? ARMS[0];

/** 무기의 생김새. 총은 총구가 -y, 위가 -z를 보고, 창과 활은 +y로 선다. (주인공이 그때그때 수평을 맞춘다) */
export function forge(id, { eR, eL, torso }) {
  const put = (into) => { const g = new THREE.Group(); into.add(g); return g; }, dark = toon('#2b2e36'), iron = toon('#6d747f'), wood = toon('#7a4a2c'), red = toon('#b3322a'), steel = toon('#dfe9ee', { emissive: '#4d6a78' }), gold = toon('#c99a3a'), olive = toon('#59663f'), L = 0.01;
  const box = (g, m, s, at, rot) => shape(new THREE.BoxGeometry(...s), m, g, { at, rot, line: L }), rod = (g, m, r, len, at, n = 8) => shape(new THREE.CylinderGeometry(r, r, len, n), m, g, { at, line: L });
  if (id === 'spear') {
    const g = put(eR); g.position.y = -0.31; rod(g, wood, 0.021, 2.3, [0, 0.35, 0]); shape(new THREE.ConeGeometry(0.075, 0.46, 4).scale(1, 1, 0.35), steel, g, { at: [0, 1.73, 0], line: L }); shape(new THREE.ConeGeometry(0.1, 0.2, 9).rotateX(Math.PI), red, g, { at: [0, 1.42, 0], line: L }); shape(new THREE.SphereGeometry(0.035, 7, 5), gold, g, { at: [0, -0.82, 0], line: L });
    const tip = put(g), mid = put(g); tip.position.y = 1.95; mid.position.y = 1.2; return { parts: [{ g, side: 'R', kind: 'pole' }], tip, mid };
  }
  if (id === 'bow') {
    const g = put(eL); g.position.y = -0.31; shape(new THREE.TorusGeometry(0.62, 0.02, 6, 22, 2.3).rotateZ(-1.15 + Math.PI / 2).rotateY(Math.PI / 2).rotateX(-Math.PI / 2), wood, g, { at: [0, 0, 0.5], line: L }); rod(g, red, 0.032, 0.17, [0, 0, -0.12]); rod(g, steel, 0.005, 1.14, [0, 0, 0.24], 4); const q = put(torso); q.position.set(0.1, 0.36, 0.2); q.rotation.z = -0.4; rod(q, wood, 0.07, 0.5, [0, 0, 0]); for (let i = 0; i < 4; i++) rod(q, steel, 0.008, 0.2, [(i % 2) * 0.05 - 0.025, 0.32, (i >> 1) * 0.05 - 0.025], 4);
    return { parts: [{ g, side: 'L', kind: 'stand' }, { g: q }] };
  }
  if (id === 'pistol') return { parts: [[eR, 'R'], [eL, 'L']].map(([e, side]) => { const g = put(e); g.position.y = -0.31; box(g, dark, [0.045, 0.3, 0.06], [0, -0.13, -0.05]); box(g, iron, [0.04, 0.3, 0.025], [0, -0.13, -0.09]); box(g, wood, [0.04, 0.07, 0.15], [0, 0.01, 0.03], [0.25, 0, 0]); return { g, side, kind: 'gun' }; }) };
  if (id === 'rifle') { const g = put(eR); g.position.y = -0.31; box(g, dark, [0.08, 0.62, 0.13], [0, -0.12, -0.05]); box(g, wood, [0.06, 0.34, 0.12], [0, 0.34, 0]); rod(g, iron, 0.026, 0.62, [0, -0.72, -0.07]); rod(g, dark, 0.045, 0.3, [0, -0.52, -0.07]); box(g, olive, [0.11, 0.17, 0.2], [0, -0.1, 0.12]); box(g, dark, [0.03, 0.14, 0.05], [0, -0.05, -0.15]); return { parts: [{ g, side: 'R', kind: 'gun' }] }; }
  if (id === 'rocket') { const g = put(torso); g.position.set(0.27, 0.68, -0.12); rod(g, olive, 0.105, 1.35, [0, 0, 0], 12); rod(g, dark, 0.135, 0.13, [0, -0.68, 0], 12); rod(g, dark, 0.13, 0.16, [0, 0.66, 0], 12); shape(new THREE.ConeGeometry(0.09, 0.26, 10).rotateX(Math.PI), red, g, { at: [0, -0.84, 0], line: L }); box(g, dark, [0.04, 0.08, 0.18], [0, -0.12, 0.15]); box(g, iron, [0.05, 0.14, 0.09], [-0.09, -0.2, -0.13]); return { parts: [{ g, side: 'T', kind: 'gun' }] }; }
  return { parts: [] };
}
