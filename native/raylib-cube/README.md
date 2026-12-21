# raylib · 정육면체 돌리기 (네이티브 C)

raylib 은 웹 게임에 끼워 넣는 라이브러리가 아니라 「나만의 엔진」을 처음부터 짜는 도구라서, 게임과 따로 이 예제만 둡니다.

```bash
git clone --depth 1 https://github.com/raysan5/raylib.git
cmake -S raylib -B raylib/build -DBUILD_EXAMPLES=OFF -DCMAKE_BUILD_TYPE=Release
cmake --build raylib/build -j8
# 리눅스 (X11 · GL 개발 헤더 필요: libxrandr-dev libxinerama-dev libxcursor-dev libxi-dev libgl-dev)
gcc cube.c -O2 -Iraylib/src raylib/build/raylib/libraylib.a -lGL -lm -lpthread -ldl -lrt -lX11 -o cube
./cube   # 60 번째 프레임에 raylib.png 를 저장하고 90 프레임 뒤 닫힘
```

결과 화면: `docs/shots/raylib.png`
