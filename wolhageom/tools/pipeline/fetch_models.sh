#!/usr/bin/env bash
# 배경·캐릭터 원본 3D 모델(GLB)을 받는다. 게임 실행에는 필요 없고, 도트 스프라이트를 다시 렌더할 때만 쓴다.
# 파일은 patch 에셋 저장소에서 내용 해시(sha256)로 받으므로 내용이 바뀌지 않는다. 라이선스는 ../../CREDITS.md 참고.
set -e; cd "$(dirname "$0")"; mkdir -p models
curl -fsSL -o models/andonFloorLantern.glb https://assets.patchusercontent.com/sha256/1b5b5623bf67e343cbde052a80037efd9365c8c65f4c99fb14d29cf2b40c3389/andonFloorLantern.glb
curl -fsSL -o models/buddhistTempleHall.glb https://assets.patchusercontent.com/sha256/7330c7072c9dabfa435a221d22b78dcd3f088349a531b69c1e0d2bab204b9bd7/buddhistTempleHall.glb
curl -fsSL -o models/cherryBlossomTree.glb https://assets.patchusercontent.com/sha256/6239c465247fb8f26d0aa3964fefcd72f50fe747119777ebeb115b2907a8405a/cherryBlossomTree.glb
curl -fsSL -o models/fiveTierPagoda.glb https://assets.patchusercontent.com/sha256/4d479fd36339f51a843714e2e6e8f40b14544908ab9c937a152a03f19d606c58/fiveTierPagoda.glb
curl -fsSL -o models/mannequinMedium.glb https://assets.patchusercontent.com/sha256/84e6c98b7cfee28bf7ec18c401984169453d955e690303a2cb7401ceaf4bbfd0/mannequinMedium.glb
curl -fsSL -o models/redFox.glb https://assets.patchusercontent.com/sha256/efde3e7ad294e094554fa65290d23fddb4ebb8c4724a0aa5244be5eb43b3b0e8/redFox.glb
curl -fsSL -o models/smallShrineHall.glb https://assets.patchusercontent.com/sha256/7fce1b24ac0890a9d5fe99faf4358d0d7d52568fea3f730cff3c13c9b55ca1d1/smallShrineHall.glb
curl -fsSL -o models/templeBellTower.glb https://assets.patchusercontent.com/sha256/6aa55c3320d39a384dffbd3c4318de8b9f41ee5142da232ac0fa4b17d6d78940/templeBellTower.glb
curl -fsSL -o models/tieredPagoda.glb https://assets.patchusercontent.com/sha256/e5216f537e7aee62b4602aa172638701afa69001ca3660aa5a1cf412ee9c3952/tieredPagoda.glb
curl -fsSL -o models/toriiGate.glb https://assets.patchusercontent.com/sha256/ebc9ce650172b6fa59c44d79ff9afed50edab9478ba4ea9521cc31ba7f85720b/toriiGate.glb
sha256sum -c <<EOF2
1b5b5623bf67e343cbde052a80037efd9365c8c65f4c99fb14d29cf2b40c3389  models/andonFloorLantern.glb
7330c7072c9dabfa435a221d22b78dcd3f088349a531b69c1e0d2bab204b9bd7  models/buddhistTempleHall.glb
6239c465247fb8f26d0aa3964fefcd72f50fe747119777ebeb115b2907a8405a  models/cherryBlossomTree.glb
4d479fd36339f51a843714e2e6e8f40b14544908ab9c937a152a03f19d606c58  models/fiveTierPagoda.glb
84e6c98b7cfee28bf7ec18c401984169453d955e690303a2cb7401ceaf4bbfd0  models/mannequinMedium.glb
efde3e7ad294e094554fa65290d23fddb4ebb8c4724a0aa5244be5eb43b3b0e8  models/redFox.glb
7fce1b24ac0890a9d5fe99faf4358d0d7d52568fea3f730cff3c13c9b55ca1d1  models/smallShrineHall.glb
6aa55c3320d39a384dffbd3c4318de8b9f41ee5142da232ac0fa4b17d6d78940  models/templeBellTower.glb
e5216f537e7aee62b4602aa172638701afa69001ca3660aa5a1cf412ee9c3952  models/tieredPagoda.glb
ebc9ce650172b6fa59c44d79ff9afed50edab9478ba4ea9521cc31ba7f85720b  models/toriiGate.glb
EOF2
