#include "raylib.h"
#include "rlgl.h"
int main(void) {
    InitWindow(640, 420, "raylib - rotating cube");
    Camera3D cam = { .position = {4, 4, 4}, .target = {0, 0, 0}, .up = {0, 1, 0}, .fovy = 45, .projection = CAMERA_PERSPECTIVE };
    SetTargetFPS(60);
    float a = 0; int frame = 0;
    while (!WindowShouldClose() && frame < 90) {
        a += 1.5f; frame++;
        BeginDrawing();
        ClearBackground((Color){17, 24, 32, 255});
        BeginMode3D(cam);
        rlPushMatrix(); rlRotatef(a, 0, 1, 0);
        DrawCube((Vector3){0, 0, 0}, 2, 2, 2, (Color){201, 166, 107, 255});
        DrawCubeWires((Vector3){0, 0, 0}, 2, 2, 2, WHITE);
        rlPopMatrix();
        DrawGrid(10, 1);
        EndMode3D();
        DrawText(TextFormat("raylib cube  frame %d", frame), 10, 10, 20, RAYWHITE);
        EndDrawing();
        if (frame == 60) TakeScreenshot("raylib.png");
    }
    CloseWindow();
    return 0;
}
