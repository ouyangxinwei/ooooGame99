// Status: L2 — C++ structure sketch; not compiled in an Unreal project.
// Source: game/rules/state.js at e957a057c41c16bbb87a4fc941238cab0d615395
#pragma once

#include "CoreMinimal.h"
#include "Dom/JsonObject.h"

// Mirrors the eight top-level state partitions in the current JS GameState.
// A future UE implementation may replace these JSON objects with typed structs.
struct FGameStateData
{
    TSharedPtr<FJsonObject> Progress;
    TSharedPtr<FJsonObject> Player;
    TSharedPtr<FJsonObject> Flags;
    TSharedPtr<FJsonObject> Events;
    TSharedPtr<FJsonObject> World;
    TSharedPtr<FJsonObject> Puzzles;
    TSharedPtr<FJsonObject> Autopilot;
    TSharedPtr<FJsonObject> Rng;
};
