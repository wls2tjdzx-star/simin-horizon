// 사람들: 싸움터 어귀의 작은 마을과, 먼 곳에 홀로 사는 이들. 말을 걸면 이야기를 하고 도와준다. 무사는 따라와 함께 싸운다.
import * as THREE from '../vendor/three.module.min.js';
import { face, HAIR, HATS, beard, hand, jacket, sleeve, skirt, trouser, shoe_, sew } from './people.js';
import { loft, many } from './bestiary.js';
import { clamp, damp, wrap, yawTo, rnd, groundAt, waterAt, toon, outline } from './util.js';
import { createHero } from './hero.js';
import { LANDS } from './lands.js';
import { PLAN } from './wilds.js';

/** job: 하는 일. smith 벼려 준다, cook 먹여 준다, ally 함께 싸운다, sage 가르친다, diver 숨을 틔운다, folk 이야기만 한다. */
const P = (job, name, look, lines) => ({ job, name, look, lines });
export const FOLK = {
  cheon: [
    P('cook', '떡장수 꽃님', { top: '#d98a94', low: '#8c3f52', hair: 'bun' }, ['어서 와요. 장승이 깨어나고부터 손님이 뚝 끊겼어요.', '따끈한 떡 좀 먹고 가요. 배가 든든해야 싸우지.']),
    P('smith', '대장장이 쇠돌', { top: '#7a5a42', low: '#3d3a3c', hair: 'band' }, ['그 무기로 저 돌덩이를 벤다고? 날이 다 나갔네.', '이리 줘 보게. 금방 벼려 주지.']),
    P('ally', '검객 연화', { arm: 'sword', cloth: '#c9d8c4', trim: '#2f5a44' }, ['스승님이 저 장승을 재우다 돌아가셨어요.', '이번엔 혼자 두지 않을래요. 같이 가요.']),
    P('folk', '나무꾼 덕쇠', { top: '#a98d5c', low: '#5c4a35', hair: 'straw' }, ['산꼭대기에 빛나는 게 있던데, 무릎이 아파서 못 올라가겠더라고.']),
    P('folk', '꼬마 달래', { top: '#e2b04a', low: '#a3402f', hair: 'bun', size: 0.66 }, ['장승 아저씨는 원래 착했대요. 잠을 못 자서 화난 거래요.', '아저씨 칼 말고 다른 것도 들 수 있어요? 위에 단추 눌러 봐요!']),
    P('sage', '학 노인', { top: '#e8e6da', low: '#9aa4a8', hair: 'beard' }, ['허허, 이 벼랑까지 올라왔구먼.', '숨 고르는 법을 일러 주지. 무공을 더 자주 쓸 수 있을 게야.']),
    P('diver', '해녀 순덕', { top: '#2f4a56', low: '#22343c', hair: 'scarf' }, ['물속이 얼마나 넓은지 모르지? 바닥에 빛나는 약이 있어.', '숨 오래 참는 법을 알려 줄게.']),
  ],
  yeo: [
    P('cook', '주모 분이', { top: '#c86a3a', low: '#5a3226', hair: 'bun' }, ['단풍이 이리 고운데 저승사자가 돌아다니니, 원.', '국밥 한 그릇 말아 줄게. 다 먹고 가.']),
    P('smith', '대장장이 무쇠', { top: '#5c4a48', low: '#2e2a2c', hair: 'band' }, ['검은 도포를 벤다고? 그럼 날이 서야지.', '날을 다시 세웠네. 이제 귀신도 베일 게야.']),
    P('ally', '명궁 솔이', { arm: 'bow', cloth: '#d8a878', trim: '#6b2f22' }, ['멀리서 보고 있었어. 발놀림이 제법이던데.', '뒤는 내가 봐 줄게. 앞만 봐.']),
    P('folk', '심마니 만복', { top: '#8a7a4a', low: '#4c4030', hair: 'straw' }, ['그놈이 사라지면 뒤를 봐. 꼭 등 뒤에서 나와.']),
    P('folk', '유생 이도령', { top: '#dfe3e6', low: '#6b7f94', hair: 'gat' }, ['단풍 구경을 왔다가 발이 묶였습니다.', '바닥이 붉어지면 비키십시오. 망자의 손이 솟습니다.']),
    P('sage', '도사 청운', { top: '#6f8fae', low: '#33475c', hair: 'beard' }, ['여기서 보면 싸움판이 손바닥만 하지.', '기운을 아끼는 법을 알려 주마.']),
    P('diver', '어부 억수', { top: '#e0d8c0', low: '#54707a', hair: 'straw' }, ['이 섬까지 온 사람은 자네가 처음이야.', '숨 참는 요령? 천천히 뱉는 거지, 이렇게.']),
  ],
  yong: [
    P('cook', '약초꾼 연이', { top: '#7fae9c', low: '#2f5a54', hair: 'bun' }, ['안개를 오래 마시면 몸이 굳어요. 이 차를 드세요.', '호리병에도 담아 드릴게요.']),
    P('smith', '대장장이 강쇠', { top: '#546a72', low: '#28343a', hair: 'band' }, ['비늘이 쇠보다 단단하다지.', '물에 담가 세 번 벼렸네. 이제 뚫릴 게야.']),
    P('ally', '창잡이 바우', { arm: 'spear', cloth: '#a8c0cc', trim: '#23424e' }, ['이무기가 우리 배를 삼켰소.', '이 창으로 갚을 거요. 같이 갑시다.']),
    P('folk', '뱃사공 노들', { top: '#9aa88a', low: '#4a5644', hair: 'straw' }, ['용이 높이 날면 활이나 총이 낫지. 칼로는 약 올라서 원.']),
    P('folk', '꼬마 은비', { top: '#b9d6e0', low: '#4a7a8c', hair: 'bun', size: 0.66 }, ['용이 물속에서 노래하는 거 들었어요. 진짜예요.']),
    P('sage', '백발 선인', { top: '#d6e6e4', low: '#6f9a96', hair: 'beard' }, ['구름이 발밑에 있으니 좋지 않으냐.', '마음이 고요하면 무공이 끊이지 않느니라.']),
    P('diver', '해녀 물질네', { top: '#24464c', low: '#1a3036', hair: 'scarf' }, ['깊은 데 옛 절이 가라앉아 있어. 나도 딱 한 번 봤지.', '이대로만 숨 쉬면 거기까지 갈 수 있어.']),
  ],
  bul: [
    P('cook', '공양주 보살', { top: '#a8a49a', low: '#6b6258', hair: 'scarf' }, ['그 녀석, 처음엔 밥풀만 했답니다.', '주먹밥 드세요. 쇠붙이는 숨기시고요.']),
    P('smith', '대장장이 풍무', { top: '#8c4a30', low: '#33282a', hair: 'band' }, ['내 쇠를 다 먹어 치웠어, 그놈이!', '마지막 남은 숯이네. 자네 무기에 다 쓰지.']),
    P('ally', '요원 K', { arm: 'pistol', cloth: '#3a3f4a', trim: '#16181d' }, ['본부에서 왔습니다. 금속을 먹는 생물이라더군요.', '탄약은 넉넉합니다. 엄호하죠.']),
    P('folk', '광부 석탄이', { top: '#6a5f58', low: '#3a3532', hair: 'helm' }, ['놈이 달려들면 옆으로 피해. 뒤로 피하면 못 피해.']),
    P('folk', '기자 나리', { top: '#d9c9a4', low: '#44506a', hair: 'bun' }, ['특종이에요! 지금 심정이 어떠세요?', '지붕 위에서 찍을 테니 멋지게 부탁해요.']),
    P('sage', '스님 무영', { top: '#8d8f92', low: '#b0703a', hair: 'bald' }, ['쇠를 버리면 불가사리도 순해질 텐데.', '다음 한 수를 서두르는 법을 알려 드리지요.']),
    P('diver', '잠수부 철민', { top: '#d9782a', low: '#2a2e36', hair: 'helm' }, ['바다 밑에서 빛나는 걸 봤는데 산소가 모자랐어요.', '예비 통을 드릴게요. 이제 오래 버틸 겁니다.']),
  ],
  gu: [
    P('cook', '할멈 설화', { top: '#e6e2ea', low: '#6d5a7c', hair: 'bun' }, ['이 눈길에 사람이 다 오네. 혹시 자네도 여우는 아니지?', '팥죽이야. 여우는 팥을 싫어하지.']),
    P('smith', '대장장이 한철', { top: '#56607a', low: '#2a3040', hair: 'band' }, ['얼음 속에서 캔 쇠가 있네.', '달빛에 식혔으니 여우 불도 가를 걸세.']),
    P('ally', '백 중사', { arm: 'rifle', cloth: '#7f8a62', trim: '#3c4530' }, ['눈 속에서 사흘을 기다렸다. 저 여우를.', '화력은 내가 맡는다. 움직여!']),
    P('folk', '나그네 허 서방', { top: '#a7b0c0', low: '#55607a', hair: 'gat' }, ['아까 저기서 고운 아가씨가 길을 묻던데, 꼬리가 있더라고.']),
    P('folk', '꼬마 눈송이', { top: '#c8dcf0', low: '#8a6ab0', hair: 'bun', size: 0.66 }, ['여우가 흩어지면 뒤를 봐요! 꼭 뒤에서 나와요!']),
    P('sage', '달지기 노인', { top: '#cfd2e8', low: '#5a5f8c', hair: 'beard' }, ['달이 지지 않는 까닭을 아느냐? 여우가 물고 있어서지.', '달의 숨을 빌려주마.']),
    P('diver', '얼음 낚시꾼', { top: '#b05a4a', low: '#3a3f52', hair: 'scarf' }, ['얼음물이라 금방 숨이 차지.', '이 기름을 바르면 한참 버텨.']),
  ],
  san: [
    P('cook', '떡장수 꽃분이', { top: '#f0c84a', low: '#8a4a3a', hair: 'bun' }, ['장길손은 원래 착한 거인이었대요. 배가 고파 흙을 먹었을 뿐이죠.', '떡 좀 드세요. 거인 몫은 없지만요.']),
    P('smith', '대장장이 모루', { top: '#6a5644', low: '#33302e', hair: 'band' }, ['산에 박힌 쇠말뚝을 봤나? 사람 짓이야, 저게.', '말뚝도 뽑을 만큼 벼려 줌세.']),
    P('ally', '포수 강돌', { arm: 'rocket', cloth: '#b8a878', trim: '#4a3a26' }, ['산이 움직이는 걸 봤다니까. 아무도 안 믿더군.', '이걸로 발목을 노리겠네. 자네는 올라타게.']),
    P('folk', '지관 어르신', { top: '#dfe3e6', low: '#6b7f94', hair: 'gat' }, ['말뚝은 발목, 어깨, 가슴, 이마에 박혔소. 차례로 뽑아야 하오.', '손바닥으로 땅을 치면 한동안 손이 머무오. 그때 손등에 오르시오.']),
    P('folk', '꼬마 도래', { top: '#e8a0a8', low: '#5a7a4a', hair: 'bun', size: 0.66 }, ['거인 어깨에 정자가 있어요! 나도 올라가 보고 싶다.', '거인이 몸을 털면 뛰어요!']),
    P('sage', '산할아버지', { top: '#eceae4', low: '#7c9a8a', hair: 'beard' }, ['저 산은 숨을 쉬지. 가만히 들어 보게.', '산의 숨을 빌려주마.']),
    P('diver', '해녀 파랑이', { top: '#2f5a7a', low: '#1f3444', hair: 'scarf' }, ['거인이 오줌을 눠서 생긴 바다래. 웃기지?', '숨은 배로 쉬는 거야. 해 봐.']),
  ],
  dok: [
    P('cook', '묵장수 끝순', { top: '#6fae9c', low: '#3a3a5c', hair: 'bun' }, ['도깨비가 메밀묵을 얼마나 좋아하는지, 장사는 잘돼요.', '한 모 드시고 가요. 도깨비 몫은 남겨 두고요.']),
    P('smith', '대장장이 풍길', { top: '#5a4a6a', low: '#2a2636', hair: 'band' }, ['도깨비 방망이를 녹이면 좋은 쇠가 나오지.', '자, 푸른 쇠를 조금 섞었네.']),
    P('ally', '창잡이 노을', { arm: 'spear', cloth: '#b8a8d8', trim: '#3f6a72' }, ['왕이라는 놈이 우리 마을 솥을 다 가져갔어.', '찾으러 가자. 같이 가 줄게.']),
    P('folk', '술꾼 막동', { top: '#a88a6c', low: '#4a4030', hair: 'straw' }, ['밤새 씨름을 했는데 아침에 보니 빗자루더라고. 왼쪽 다리를 걸면 넘어가!']),
    P('folk', '꼬마 반디', { top: '#8fe0c0', low: '#5a4a8c', hair: 'bun', size: 0.66 }, ['버섯은 밟으면 안 돼요. 빛이 꺼진단 말이에요.', '도깨비왕은 감투를 쓰면 안 보여요. 반짝이는 자리를 봐요!']),
    P('sage', '반쪽 도깨비', { top: '#4f7fb0', low: '#2c2440', hair: 'beard' }, ['나는 사람하고 잘 지내는 도깨비야. 놀랐지?', '기운을 덜 쓰는 요령을 알려 줄게.']),
    P('diver', '늪지기 수련', { top: '#3f6a5c', low: '#2a3a44', hair: 'scarf' }, ['늪물은 까맣지만 밑은 맑아요.', '숨을 오래 참게 해 줄게요.']),
  ],
  sa: [
    P('cook', '대추장수 하람', { top: '#e0b060', low: '#8a4a2c', hair: 'scarf' }, ['물 한 모금이 금 한 냥인 곳이에요. 그래도 드릴게요.', '대추야자도 넣었어요. 힘이 날 거예요.']),
    P('smith', '대장장이 모루', { top: '#8a5a3c', low: '#4a3a2c', hair: 'band' }, ['지네 껍데기는 웬만한 날로는 안 들어가.', '마디 사이를 노리게. 날은 세워 줬네.']),
    P('ally', '총잡이 서리', { arm: 'pistol', cloth: '#f0e2bc', trim: '#a83a22' }, ['내 낙타를 삼킨 놈이야. 아직 안 잊었어.', '등은 내가 볼게. 발밑이 떨리면 뛰어.']),
    P('folk', '장사꾼 보따리', { top: '#c86a4a', low: '#6a4a34', hair: 'gat' }, ['모래가 움푹한 곳은 돌아서 가시오. 개미지옥이라오.']),
    P('folk', '길잡이 누리', { top: '#d8c088', low: '#7a6a4a', hair: 'straw' }, ['저 큰 갈비뼈요? 지네가 먹고 남긴 고래래요.', '모래 연기가 줄지어 오면 그게 지네예요.']),
    P('sage', '사막 은자', { top: '#f4ead2', low: '#b89a6c', hair: 'beard' }, ['바람이 언덕을 옮기듯, 힘도 흘려보내는 것이지.', '가만히 숨을 쉬어 보게.']),
    P('diver', '샘지기 미르', { top: '#4f9aa0', low: '#2f5a64', hair: 'scarf' }, ['바다 밑에도 모래 언덕이 있어요.', '숨 참는 법을 알려 드리죠.']),
  ],
  noe: [
    P('cook', '등대지기 아내', { top: '#7a8ab0', low: '#38425c', hair: 'bun' }, ['이 비바람에 어떻게 왔어요. 뜨거운 국부터 드세요.', '바다가 거칠수록 배는 든든해야죠.']),
    P('smith', '대장장이 우레', { top: '#4a5268', low: '#24283a', hair: 'band' }, ['벼락 맞은 쇠가 제일 단단하다네.', '이 날은 하늘이 벼려 준 거나 같아.']),
    P('ally', '활잡이 바람', { arm: 'bow', cloth: '#a8b8d8', trim: '#c8a02c' }, ['저 새를 십 년째 쫓고 있어. 날개를 접을 때가 틈이야.', '화살은 넉넉해. 같이 가자.']),
    P('folk', '등대지기', { top: '#54617c', low: '#2c3448', hair: 'straw' }, ['불을 켜 둬도 배가 안 와. 벼락이 더 밝거든.']),
    P('folk', '쇠모자 유생', { top: '#dfe3e6', low: '#5a6a84', hair: 'gat' }, ['돌기둥 위에는 서지 마십시오. 벼락이 좋아합니다.', '붉은 자리 사이에 늘 빈틈이 하나 있더군요.']),
    P('sage', '구름 도인', { top: '#cfd8ee', low: '#6a78a0', hair: 'beard' }, ['벼락은 막는 게 아니라 흘리는 것일세.', '내공을 아끼는 법을 일러 주지.']),
    P('diver', '해녀 파랑', { top: '#24405c', low: '#1a2a3c', hair: 'scarf' }, ['위가 시끄러우면 물속으로 들어와. 거긴 조용해.', '숨 참는 법, 금방 배워.']),
  ],
};
const TINT = new THREE.Color(), sin = Math.sin, cos = Math.cos;
/** 여러 덩어리를 색칠해 한 덩어리로 굳힌다. */
export function fuse(list) {
  const pos = [], nor = [], col = []; for (const [geo, color, at = [0, 0, 0], rot = [0, 0, 0]] of list) { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1))); TINT.set(color); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(TINT.r, TINT.g, TINT.b); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o;
}
export const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 12, 9).scale(x, y, z), box = (...s) => new THREE.BoxGeometry(...s);

/** 마을 사람 하나: 얼굴과 머리, 하는 일에 맞는 한복과 연장. 다리와 오른팔은 따로 움직인다. */
export function person(p, mat, bang) {
  const L = p.look, H = L.hair, seed = [...p.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7), kid = (L.size ?? 1) < 0.9, girl = H === 'bun' || H === 'scarf', old = H === 'beard' || /할멈|노인|할/.test(p.name), who = girl ? (/할멈|보살/.test(p.name) ? 'granny' : kid ? 'lady' : p.job === 'folk' ? 'lady' : ['dame', 'lady'][seed % 2]) : old ? 'elder' : H === 'bald' ? 'monk' : kid ? 'youth' : H === 'gat' ? 'man' : ['man', 'youth', 'monk', 'youth'][seed % 4];
  const dark = who === 'granny' || old ? '#d9d5cf' : ['#1d191c', '#2a1f1c', '#191a20'][seed % 3], wool = old ? '#e9e6df' : dark, white = '#f4ecd8', top = L.top, low = L.low, deep = `#${new THREE.Color(top).multiplyScalar(0.55).getHexString()}`, tone = p.job === 'diver' || p.job === 'smith' ? '#f0cfb8' : null, F = sew, body = [], add = (l, at, rot) => body.push(...l.map(([g, c, a = [0, 0, 0], q = [0, 0, 0]]) => (at ? [g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromEuler(new THREE.Euler(...q)), new THREE.Vector3(1, 1, 1))), c, at, rot] : [g, c, a, q])));
  // 얼굴과 머리
  const head = [...face(who, { iris: ['#4a2c1c', '#33231c', '#5a3a22'][seed % 3], brow: wool, tone, calm: girl || kid || H === 'gat' ? 1 : 0.4, big: kid ? 1.22 : 1.08 }), ...(H === 'bald' ? [] : girl ? (kid ? HAIR.braid(dark) : H === 'scarf' ? HAIR.bun(dark).slice(0, 12) : HAIR.bun(dark, ['#e6b94a', '#7fd0b0', '#d8dfe6'][seed % 3])) : H === 'beard' || H === 'gat' ? HAIR.knot(wool) : kid ? HAIR.braid(dark, '#3f8fd0') : HAIR[H === 'band' && seed % 2 ? 'knot' : 'short'](dark)), ...(H === 'gat' ? HATS.gat() : H === 'straw' ? HATS.straw() : H === 'scarf' ? HATS.scarf(p.job === 'diver' ? '#2f5a64' : '#f2ece0') : H === 'band' ? HATS.band() : H === 'helm' ? HATS.helm(p.job === 'diver' ? '#d9a23a' : '#e2b23a') : [])];
  if (H === 'beard') head.push(...beard(wool, 0.3)); else if (H === 'gat' || (H === 'band' && p.job === 'smith')) head.push(...beard(wool, H === 'gat' ? 0.12 : 0.1)); add(head, [0, 1.445, 0], [0, 0, 0]);
  // 저고리
  const wide = girl ? 0.86 : p.job === 'smith' ? 1.16 : 1, coat = H === 'gat' || H === 'beard', wet = p.job === 'diver'; add(jacket(top, wet ? low : girl ? deep : white, { w: wide, d: girl ? 0.92 : p.job === 'smith' ? 1.12 : 1, low: girl ? 0.2 : -0.05, tie: wet ? null : girl ? ['#c23a48', '#6a4a9c', '#2f7a6a'][seed % 3] : deep }), [0, 0.88, 0], [0, 0, 0]);
  const legs = []; if (girl && !wet) body.push([skirt(1.2, 0.07, 0.15, kid ? 0.42 : 0.48, { folds: 16, deep: 0.07, belly: 0.75, flat: 0.92 }), (q, n, o) => o.set(q.y < 0.17 ? deep : low)], [loft([[0, 1.14, 0, 0.176, 0.142], [0, 1.23, 0, 0.181, 0.142]], 18, 1), white], shoe_('#e9dfe4', 0.09, 0.07), shoe_('#e9dfe4', 0.09, -0.07)); else { legs.push(...[-1, 1].map((s) => [s, trouser(wet ? low : coat ? white : low, wet ? '#c9a06a' : deep, H === 'helm' ? '#4a3a2c' : '#c9ab72', { fat: wet ? 0.082 : p.job === 'smith' ? 0.12 : 0.105 })])); body.push([loft([[0, 0.98, 0, 0.18 * wide, 0.138], [0, 0.87, 0, 0.19 * wide, 0.145], [0, 0.79, 0, 0.13, 0.11]], 14, 2), wet || !coat ? low : white]); }
  if (coat) body.push([skirt(0.98, 0.2, 0.19, 0.36, { folds: 9, deep: 0.07, gap: 0.5 }), (q, n, o) => o.set(q.y < 0.25 ? deep : top)], [loft([[0, 0.96, 0, 0.196, 0.152], [0, 1.0, 0, 0.198, 0.153]], 18, 1), H === 'gat' ? '#7c2028' : '#8a6a44']); else if (!girl) body.push([skirt(0.95, 0.76, 0.186 * wide, 0.225 * wide, { folds: 7, deep: 0.05, gap: 0.3, rows: 3 }), top], [loft([[0, 0.93, 0, 0.196 * wide, 0.152], [0, 0.975, 0, 0.196 * wide, 0.152]], 18, 1), deep]);
  // 왼팔은 몸에 붙인다
  const fat = coat ? 0.17 : girl ? 0.125 : wet ? 0.066 : 0.1, armOf_ = (s) => [...sleeve(top, wet ? low : girl ? white : deep, { fat, len: p.job === 'smith' ? 0.34 : 0.5 }), ...(p.job === 'smith' ? [[loft([[0, -0.3, 0.02, 0.05], [0, -0.42, 0.016, 0.056], [0, -0.54, 0.016, 0.036]], 9, 2), '#d9a588']] : []), [hand(s, s > 0 && p.job === 'smith' ? 'fist' : 'open'), tone ? '#dba888' : null, [0, -0.505, 0.016]]], sh = 0.205 * wide; add(armOf_(-1), [-sh, 1.375, 0], p.job === 'cook' ? [0.75, 0, -0.1] : H === 'beard' ? [0.62, 0, -0.42] : [0.12, 0, -0.17]);
  // 하는 일
  if (p.job === 'smith') body.push([loft([[0, 1.3, -0.175, 0.1, 0.008], [0, 1.12, -0.182, 0.16, 0.012], [0, 0.88, -0.19, 0.19, 0.016], [0, 0.5, -0.24, 0.2, 0.012]], 10, 3), '#5b4030'], [loft([[0.42, 0.72, -0.5, 0.03], [0.55, 0.74, -0.5, 0.08], [0.72, 0.74, -0.5, 0.15, 0.09], [0.98, 0.74, -0.5, 0.16, 0.1], [1.12, 0.74, -0.5, 0.13, 0.08]], 8, 2), '#565c68'], [loft([[0.8, 0.68, -0.5, 0.15], [0.8, 0.52, -0.5, 0.08], [0.8, 0.36, -0.5, 0.17]], 8, 3), '#454a54'], [loft([[0.8, 0.36, -0.5, 0.26], [0.8, 0.18, -0.5, 0.29], [0.8, 0, -0.5, 0.31]], 10, 2), '#6d4a34'], [loft([[0.55, 0.85, -0.7, 0.03, 0.012], [0.78, 0.86, -0.52, 0.035, 0.012], [1.0, 0.86, -0.34, 0.006]], 6, 2), '#ff9a4a']);
  if (p.job === 'cook') body.push([loft([[0, 1.0, -0.175, 0.15, 0.01], [0, 0.8, -0.24, 0.19, 0.01], [0, 0.45, -0.37, 0.2, 0.01]], 10, 3), white], [loft([[-0.8, 0.72, -0.82, 0.3, 0.035], [0, 0.72, -0.82, 0.32, 0.04], [0.8, 0.72, -0.82, 0.3, 0.035]], 8, 2), '#8a5f3e'], ...[-0.65, 0.65].flatMap((x) => [-1.0, -0.62].map((z) => [loft([[x, 0.7, z, 0.045], [x * 1.05, 0.35, z, 0.032], [x * 1.1, 0, z, 0.04]], 7, 2), '#6d4a34'])), ...[-0.5, -0.12].flatMap((x, i) => [[new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.09, 0.02], [0.16, 0.1], [0.15, 0.1], [0, 0.06]].map((q) => new THREE.Vector2(...q)), 18), '#e8ecec', [x, 0.76, -0.82]], ...[0, 1, 2, 3].map((k) => [loft([[x + sin(k * 1.57) * 0.05 * (k < 3), 0.84, -0.82 + cos(k * 1.57) * 0.05 * (k < 3), 0.045], [x + sin(k * 1.57) * 0.05 * (k < 3), 0.9 + (k > 2) * 0.04, -0.82 + cos(k * 1.57) * 0.05 * (k < 3), 0.02]], 8, 3), [['#f3ead6', '#e9a5a8'], ['#b8d29a', '#f3ead6']][i][k % 2]])]), [new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.19, 0.09], [0.18, 0.17], [0.11, 0.24], [0.13, 0.27], [0, 0.27]].map((q) => new THREE.Vector2(...q)), 18), '#6a3d28', [0.5, 0.76, -0.82]]);
  if (wet) body.push([loft([[0.2, 0.86, -0.02, 0.03], [0.27, 0.72, 0.02, 0.07, 0.03], [0.28, 0.55, 0.02, 0.05, 0.02]], 8, 2), '#c9a06a'], [new THREE.SphereGeometry(0.19, 16, 12), (q, n, o) => o.set(Math.abs(sin(Math.atan2(q.x, q.z) * 3)) > 0.86 ? '#f4ecd8' : '#e07a3a'), [0.62, 0.19, -0.15]], [new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.24, 0.2], [0.26, 0.26], [0.23, 0.26], [0.15, 0.06], [0, 0.05]].map((q) => new THREE.Vector2(...q)), 16), (q, n, o) => o.set(sin(q.y * 150) + sin(Math.atan2(q.x, q.z) * 22) > 0 ? '#b99560' : '#8f6d3e'), [0.64, 0, 0.35]]);
  if (H === 'beard') body.push([loft([[-0.5, 0, -0.3, 0.018], [-0.49, 0.7, -0.29, 0.022], [-0.5, 1.4, -0.28, 0.024], [-0.47, 1.62, -0.3, 0.036], [-0.4, 1.74, -0.3, 0.034], [-0.36, 1.66, -0.3, 0.012]], 7, 4), '#6d4a34'], [loft([[-0.5, 1.45, -0.3, 0.01], [-0.52, 1.36, -0.31, 0.045], [-0.51, 1.29, -0.31, 0.036], [-0.51, 1.2, -0.31, 0.05], [-0.51, 1.12, -0.31, 0.02]], 8, 3), '#c98a3a']);
  if (p.job === 'shop') { const pole = '#6d4a34'; body.push([loft([[0, 1.36, 0.2, 0.16, 0.07], [0, 1.15, 0.29, 0.24, 0.16], [0, 0.95, 0.27, 0.2, 0.13], [0, 0.86, 0.22, 0.08, 0.05]], 12, 3), '#b8463c'], [loft([[0, 1.6, 0.24, 0.1, 0.05], [0, 1.48, 0.28, 0.24, 0.1], [0, 1.36, 0.24, 0.12, 0.06]], 10, 3), '#3f6f8c'], ...[-0.95, 0.95].flatMap((x) => [[loft([[x, 0, -0.95, 0.035], [x, 1.2, -0.95, 0.03], [x, 2.35, -0.95, 0.026]], 7, 2), pole], [loft([[x, 0, 0.15, 0.035], [x, 2.6, 0.15, 0.028]], 7, 2), pole]]), [loft([[-1.0, 0.78, -0.85, 0.32, 0.04], [1.0, 0.78, -0.85, 0.32, 0.04]], 8, 2), '#8a5f3e'], ...many(8, (i) => [loft([[-1.12 + i * 0.32, 2.66, 0.3, 0.165, 0.014], [-1.12 + i * 0.32, 2.56, -0.4, 0.165, 0.014], [-1.12 + i * 0.32, 2.3, -1.15, 0.165, 0.014], [-1.12 + i * 0.32, 2.12, -1.2, 0.15, 0.01]], 6, 3), i % 2 ? '#f0e4c8' : '#b8323a']), ...many(3, (i) => [loft([[-0.75 + i * 0.12, 0.84, -1.05, 0.012], [-0.72 + i * 0.12, 0.86, -0.7, 0.02], [-0.7 + i * 0.12, 0.85, -0.5, 0.012]], 6, 2), ['#dfe9ee', '#c99a3a', '#7fd0b0'][i]]), [new THREE.LatheGeometry([[0, 0.34], [0.02, 0.34], [0.05, 0.27], [0.13, 0.2], [0.15, 0.06], [0.17, 0]].map((q) => new THREE.Vector2(...q)), 16), '#8c939c', [0.35, 0.82, -0.85]], [new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.11, 0.06], [0.05, 0.15], [0.07, 0.21], [0.02, 0.28], [0, 0.28]].map((q) => new THREE.Vector2(...q)), 14), '#c98a3a', [0.72, 0.82, -0.8]], ...many(3, (i) => [loft([[-0.12 + i * 0.13, 0.84, -0.9, 0.05, 0.05], [-0.12 + i * 0.13, 0.84, -0.62, 0.05, 0.05]], 9, 1), ['#c23a48', '#3f8fd0', '#e6b94a'][i]])); }
  const lines = [], g = new THREE.Group(), put = (list, at, into = g) => { const o = new THREE.Group(); o.position.set(...at); into.add(o); const m = new THREE.Mesh(F(list), mat); m.castShadow = true; lines.push(outline(m, 0.011)); o.add(m); return o; };
  put(body, [0, 0, 0]); const step = legs.map(([s, l]) => put(l, [s * 0.098, 0.84, 0])), arm = put([...armOf_(1), ...(p.job === 'smith' ? [[loft([[0.0, -0.565, 0.24, 0.018], [0.0, -0.565, -0.3, 0.018]], 7, 1), '#6d4a34'], [loft([[0, -0.42, -0.32, 0.045, 0.05], [0, -0.55, -0.32, 0.055, 0.06], [0, -0.7, -0.32, 0.06, 0.066]], 8, 1), '#6d747f']] : [])], [sh, 1.375, 0]);
  if (kid) g.scale.setScalar(L.size); const s = new THREE.Sprite(bang); s.position.y = 2.45; s.scale.set(0.42, 0.62, 1); g.add(s); return { g, arm, bang: s, step, lines };
}

/** 마을마다 하나씩 있는 보부상: 옷과 무기를 싸게 판다. */
const PEDLAR = { cheon: ['봉삼', '#c87a3a', '#4a3a5c', 'band'], yeo: ['막동', '#3f6f8c', '#3a3f4c', 'straw'], yong: ['삼월', '#d2703c', '#2f5a64', 'bun'], bul: ['칠성', '#8c3a34', '#3d3a3c', 'band'], gu: ['설매', '#5a7fc0', '#33406a', 'bun'], san: ['억쇠', '#6a8c4a', '#5c4a35', 'straw'], dok: ['점순', '#9a5ab0', '#3a5c4a', 'bun'], sa: ['마루', '#d8b46a', '#7a4a2c', 'straw'], noe: ['번개', '#5a5ac0', '#2c2a4c', 'band'] };
const pedlar = (id) => { const [n, top, low, hair] = PEDLAR[id] ?? PEDLAR.cheon; return { job: 'shop', name: `보부상 ${n}`, look: { top, low, hair }, lines: ['없는 것 빼고 다 있습니다.'] }; };

/** on: { ruins(), swing(h, i, k), shop(npc) } */
export function createFolk(scene, on) {
  const mat = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), bang = (() => { const c = document.createElement('canvas'); c.width = 48; c.height = 72; const x = c.getContext('2d'); x.font = '900 68px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#1c1f24'; x.strokeText('!', 24, 38); x.fillStyle = '#ffd05a'; x.fillText('!', 24, 38); return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })();
  const towns = {}, away = new THREE.Vector3(1e5, -99, 1e5), still = { x: 0, y: 0 }; let here = '', ally = null, rest = 0, spent = new Set();
  /** 물도 벽도 아닌 가까운 빈 자리. */
  const clear = (x, z) => { const list = on.ruins().list.filter((q) => Math.hypot(q.x - x, q.z - z) < 24); for (let r = 0; r < 14; r += 1) for (let a = 0; a < 6.28; a += r ? 0.7 : 7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = groundAt(px, pz); if (waterAt(px, pz) > y + 0.1 || Math.abs(groundAt(px + 1, pz) - y) > 0.6 || Math.abs(groundAt(px, pz + 1) - y) > 0.6 || list.some((q) => Math.hypot(q.x - px, q.z - pz) < q.r + 1.7)) continue; return [px, pz]; } return [x, z]; };
  const base = {}; const found = (id) => {
    const L = LANDS[id], [sx, sz] = PLAN[id].sites[base[id] ?? 0], S = L.sights, at = { cook: [sx - 7, sz + 8], smith: [sx + 7.5, sz + 7], shop: [sx + 0.5, sz + 11], ally: [sx + 5.5, sz - 2], sage: [S.mesa[0] + 2, S.mesa[1] + 3], diver: [S.isle2[0] + 3, S.isle2[1] + 3] }; let k = 0, taken = [];
    return [...FOLK[id], pedlar(id)].map((p) => { const [x0, z0] = at[p.job] ?? [sx + (k ? 11 : -11), sz + 14 + k++ * 2]; let [x, z] = clear(x0, z0); if (taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.6)) [x, z] = clear(x + 3.4, z + 2); taken.push([x, z]); const n = { ...p, land: id, home: { x, z }, x, z, y: 0, yaw: yawTo(p.job === 'sage' || p.job === 'diver' ? -x : sx - x, p.job === 'sage' || p.job === 'diver' ? -z : sz - 4 - z), t: rnd(9), go: null, fear: 0 }; n.rest = n.yaw; if (p.job === 'shop') { n.use = () => on.shop(n); n.hint = () => '가게 열기'; } if (p.job === 'ally') { n.h = createHero(scene, { land() {}, dead() {}, fell() {}, alight() {}, slash: (i) => on.swing(n.h, i, 0.42) }, { ...p.look, look: 'gat', who: ['man', 'youth', 'hero'][p.name.length % 3] }); n.h.wield(p.look.arm); n.h.bang = new THREE.Sprite(bang); n.h.bang.position.y = 2.6; n.h.bang.scale.set(0.42, 0.62, 1); n.h.root.add(n.h.bang); n.h.pos.set(x, groundAt(x, z), z); n.h.yaw = n.yaw; } else { Object.assign(n, person(p, mat, bang)); scene.add(n.g); } return n; });
  };
  const see = (n, v) => { if (n.seen === v) return; n.seen = v; if (n.h) n.h.show(v); else n.g.visible = v; };
  const F = {
    get ally() { return ally; }, get list() { return towns[here] ?? []; }, spent,
    /** 이번 판에 마을 사람들이 모여 사는 곳을 옮긴다. */
    move(id, i) { base[id] = i; const list = towns[id]; if (!list) return; const [sx, sz] = PLAN[id].sites[i], [ox, oz] = list.at ?? PLAN[id].sites[0]; list.at = [sx, sz]; for (const n of list) { if (n.job === 'sage' || n.job === 'diver') continue; const [x, z] = clear(n.home.x - ox + sx, n.home.z - oz + sz); n.home.x = n.x = x; n.home.z = n.z = z; n.go = null; if (n.h && n !== ally) { n.h.reset(); n.h.pos.set(x, groundAt(x, z), z); } } },
    settle(id) { if (here === id) return; for (const n of towns[here] ?? []) if (n !== ally) see(n, false); here = id; if (!towns[id]) { towns[id] = found(id); towns[id].at = PLAN[id].sites[base[id] ?? 0]; } for (const n of towns[id]) if (n !== ally) { n.seen = null; see(n, false); if (n.h) { n.h.reset(); n.h.pos.set(n.home.x, groundAt(n.home.x, n.home.z), n.home.z); n.h.yaw = n.rest; } } },
    /** 새 판: 받은 것도 따라오던 이도 처음으로. */
    fresh() { spent.clear(); if (ally) F.leave(); },
    leave() { const n = ally; ally = null; if (!n) return; n.h.reset(); n.h.pos.set(n.home.x, groundAt(n.home.x, n.home.z), n.home.z); n.h.yaw = n.rest; n.seen = null; see(n, false); },
    join(n) { if (ally) F.leave(); ally = n; rest = 0.5; see(n, true); },
    /** 따라오던 이를 곁으로 옮긴다. */
    beside(hero) { if (!ally) return; ally.h.reset(); ally.h.pos.set(hero.pos.x + 2.5, hero.pos.y, hero.pos.z + 1.5); ally.h.fly = hero.fly; ally.h.ground = !hero.fly; },
    /** 원점이 옮겨 갈 때. 나를 따르는 이만 함께 간다. */
    shift(dx, dz) { if (ally) { ally.h.pos.x += dx; ally.h.pos.z += dz; } },
    /** 말을 걸 수 있는 가장 가까운 이. */
    near(p) { let best = null, far = 4.6; for (const n of F.list) { if (n === ally) continue; const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 0.5; if (d < far) { far = d; best = n; } } return best; },
    key: (n) => `${n.land}.${n.job}`, has: (n) => n.job !== 'folk' && !spent.has(F.key(n)),
    update(dt, t, hero, boss, awake, talking, title) {
      for (const n of F.list) {
        if (n === ally) continue; const d = Math.hypot(n.x - hero.pos.x, n.z - hero.pos.z), v = !title && d < (n.h ? 60 : 95); see(n, v); if (!v) continue; n.t += dt;
        const scared = awake && Math.hypot(boss.pos.x - n.x, boss.pos.z - n.z) < 34; n.fear = damp(n.fear, scared && talking !== n ? 1 : 0, 5, dt); let yaw = n.rest, walk = 0;
        // 이야기꾼들은 어슬렁거린다
        if (n.job === 'folk' && !scared && talking !== n && d > 5) { if (!n.go && n.t > 4) { n.t = 0; const a = rnd(6.28), x = n.home.x + Math.cos(a) * 4, z = n.home.z + Math.sin(a) * 4; if (Math.abs(groundAt(x, z) - n.y) < 1 && waterAt(x, z) < -50 && !on.ruins().list.some((q) => q.alive && Math.hypot(q.x - x, q.z - z) < q.r + 1)) n.go = [x, z]; } if (n.go) { const x = n.go[0] - n.x, z = n.go[1] - n.z, l = Math.hypot(x, z); if (l < 0.2 || n.t > 6) { n.go = null; n.t = 0; n.rest = n.yaw; } else { walk = 1; n.x += (x / l) * 1.3 * dt; n.z += (z / l) * 1.3 * dt; yaw = yawTo(x, z); } } }
        if (d < 9 || talking === n) yaw = yawTo(hero.pos.x - n.x, hero.pos.z - n.z); n.yaw += wrap(yaw - n.yaw) * (1 - Math.exp(-6 * dt)); n.y = groundAt(n.x, n.z);
        if (n.h) { n.h.yaw = n.yaw; n.h.update(dt, still, 0, away, t); n.h.bang.visible = F.has(n); continue; }
        n.g.position.set(n.x, n.y + (walk ? Math.abs(Math.sin(n.t * 7)) * 0.05 : 0), n.z); n.g.rotation.set(n.fear * 0.35, n.yaw, walk ? Math.sin(n.t * 7) * 0.05 : n.fear * Math.sin(t * 38) * 0.03); const s = n.look.size ?? 1; n.g.scale.set(s, s * (1 - n.fear * 0.3) * (1 + Math.sin(t * 2 + n.home.x) * 0.008), s);
        { const v = d < 34; if (n.inked !== v) { n.inked = v; for (const q of n.lines) q.visible = v; } } n.step.forEach((q, i) => { q.rotation.x = walk ? Math.sin(n.t * 7 + i * Math.PI) * 0.55 : 0; }); n.arm.rotation.set(n.fear > 0.3 ? 2.6 : n.job === 'smith' && talking !== n && d > 5 ? 1.2 + Math.max(0, Math.sin(t * 5)) * 1.1 : talking === n ? 1 + Math.sin(t * 6) * 0.35 : d < 14 && F.has(n) ? 2.7 : 0.1, 0, n.fear > 0.3 ? -0.3 : d < 14 && F.has(n) && talking !== n ? 0.35 + Math.sin(t * 9) * 0.35 : 0.25); n.bang.visible = F.has(n) && n.fear < 0.5; n.bang.position.y = 2.45 + Math.sin(t * 3) * 0.06;
      }
      if (!ally) return; const h = ally.h; h.bang.visible = false; see(ally, !title); if (title) return; h.safe = 9; h.hp = 100; h.breath = 1;
      const sn = Math.sin(hero.yaw), cs = Math.cos(hero.yaw), gx = hero.pos.x + cs * 3.2 + sn * 2.4, gz = hero.pos.z - sn * 3.2 + cs * 2.4, x = gx - h.pos.x, z = gz - h.pos.z, l = Math.hypot(x, z) || 1; if (l > 45 || Math.abs(h.pos.y - hero.pos.y) > 45) F.beside(hero);
      const fight = awake && Math.hypot(boss.pos.x - h.pos.x, boss.pos.z - h.pos.z) < 75, m = clamp((l - (fight ? 5 : 1.6)) / 3); h.swift = Math.max(hero.swift, l > 12 ? 1.7 : 1.05); if (hero.fly !== h.fly && (hero.fly || l < 14)) h.soar(); if (l > 9 && h.ground && !fight && hero.dashT > 0) h.dash(0); if (!h.fly && !h.swim && h.ground && hero.pos.y - h.pos.y > 2 && l < 6) h.jump();
      const lift = h.fly ? clamp((hero.pos.y + 0.4 - h.pos.y) / 2, -1, 1) : h.swim ? clamp((hero.pos.y - h.pos.y) / 1.5, -1, 1) : 0; h.update(dt, { x: (x / l) * m, y: (-z / l) * m }, 0, fight ? boss.pos : away, t, h.fly && lift < 0 && hero.fly && h.pos.y < groundAt(h.pos.x, h.pos.z) + 3 ? 0 : lift);
      rest -= dt; if (fight && rest < 0 && !hero.dead) { h.attack(boss.pos); if (rest < -2.2) rest = 1.3; } ally.x = h.pos.x; ally.z = h.pos.z; ally.y = h.pos.y;
    },
  };
  return F;
}
