# 만든 것들 · 출처와 라이선스

월하검(月下劍)의 코드, 절차 생성 그림(하늘·구름·산·바닥·이펙트), 음악과 효과음(WebAudio 합성)은 이 저장소에서 직접 만들었습니다.
아래는 가져다 쓴 것들입니다.

## 코드 라이브러리

| 이름 | 쓰는 곳 | 라이선스 |
|---|---|---|
| [Phaser 3.90.0](https://github.com/phaserjs/phaser) | 게임 엔진 (`lib/phaser.min.js`) | MIT, © 2024 Richard Davey, Phaser Studio Inc. (`lib/PHASER-LICENSE.md`) |
| [FastNoiseLite 1.1.1](https://github.com/Auburn/FastNoiseLite) | 하늘·구름·산·바닥·여우불 절차 생성 (`lib/FastNoiseLite.js`, 파일 머리의 저작권 표시 그대로 유지) | MIT, © 2023 Jordan Peck |
| [three.js 0.170.0](https://github.com/mrdoob/three.js) | 3D 모델 → 도트 렌더 도구 (`tools/pipeline`, 게임에는 들어가지 않음) | MIT, three.js authors (`tools/pipeline/THREE-LICENSE`) |

## 글꼴

- **Galmuri11 / Galmuri11 Bold** — © 2019–2025 Lee Minseo (quiple), [SIL Open Font License 1.1](assets/Galmuri-OFL.md). 게임에 쓰는 글자만 남겨 woff2로 줄였습니다(서브셋). 원본: <https://github.com/quiple/galmuri>

## 3D 모델 (도트 스프라이트로 다시 렌더)

모든 모델은 툰 셰이딩으로 렌더한 뒤 크기 축소, 색 수 줄이기, 색 보정(원경은 밤빛으로 흐리게), 1px 외곽선을 더해 바꿨습니다.
원본 GLB는 `tools/pipeline/fetch_models.sh`로 받을 수 있습니다.

- Andon Floor Lantern by Polyfork (https://polyfork.dev/asset/andon-floor-lantern-b1b7ea), CC BY 4.0
- Buddhist Temple Hall by Polyfork (https://polyfork.dev/asset/buddhist-temple-hall-f0aa09), CC BY 4.0
- Cherry Blossom Tree by Polyfork (https://polyfork.dev/asset/cherry-blossom-tree-3f7ab7), CC BY 4.0
- Red Fox by Polyfork (https://polyfork.dev/asset/red-fox-5c3bc0), CC BY 4.0
- Small Shrine Hall by Polyfork (https://polyfork.dev/asset/small-shrine-hall-cb8b25), CC BY 4.0
- Temple Bell Tower by Polyfork (https://polyfork.dev/asset/temple-bell-tower-745387), CC BY 4.0
- Tiered Pagoda by Polyfork (https://polyfork.dev/asset/tiered-pagoda-f4ade0), CC BY 4.0
- Torii Gate by Polyfork (https://polyfork.dev/asset/torii-gate-402f30), CC BY 4.0
- asset_XqN3xcmNEvTrfCQPF6mrBEZj ("Five-tier pagoda", title by Patch) by Scenario (Scenario, https://huggingface.co/datasets/scenario-labs/3d-collection/blob/55b4c002b4c1529fc48da3dff98516c3069bfa3f/assets/scenario_asset_XqN3xcmNEvTrfCQPF6mrBEZj/output.glb), licensed Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). AI-generated with Scenario 3D (gpt6-astra) image-to-3D. Changed by Patch: pivot moved to the bottom centre, credit and license added to the file metadata, simplified LODs added.
- "Mannequin medium" by Kay Lousberg (KayKit, https://kaylousberg.itch.io/kaykit-character-animations), licensed CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/). Changed by Patch: re-packed GLB, pivot moved to the bottom centre, credit added to the file, scaled ×0.75 to real-world size (calibrated on its medium mannequin (2.2 units, 1.65 m), on KayKit's character scale), 132 animation clips added from KayKit Character Animations (same rig, matched by bone name).
  — 예전 임시 주인공·보스 그림에 썼고, 지금 게임 화면에는 쓰지 않습니다.

## 주인공·보스 (Meshy)

- 도포 입은 검객, 구미호 여제, 도깨비 장수 두두리, 저승 검귀 흑립 — 이 프로젝트를 위해 Meshy(meshy.ai)로 글에서 3D를 만들고(meshy-7.5 모양 + meshy-n1 색), 자동 리깅과 애니메이션(전투 자세·삼연격·모아베기·점프·피격·쓰러짐·달리기 / 대기·주문 영창·모아 영창·피격·쓰러짐 / 내려치기·땅 찍기·도약 / 연격·모아베기·찌르기)을 붙인 뒤 three.js로 도트 렌더했습니다. 칼과 도깨비 방망이는 렌더할 때 오른손 뼈에 붙인 직접 만든 모델입니다. 결과물은 Meshy 유료 요금제 사용자의 것입니다.

## 졸개

- 청도깨비 졸개 — Animated ogre with 6 clips by Patch, made with anymove (mesh and motion generated with AI), CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/). https://github.com/patch-gg/anymove
  피부색을 청록으로 바꾸고, 쇠 방망이를 오른손에 붙여 도트로 다시 렌더했습니다 (대기·걷기·내려치기·땅 찍기·피격).

CC BY 4.0 전문: <https://creativecommons.org/licenses/by/4.0/>  ·  CC0 1.0: <https://creativecommons.org/publicdomain/zero/1.0/>
원작자들은 이 게임을 보증하지 않습니다.
