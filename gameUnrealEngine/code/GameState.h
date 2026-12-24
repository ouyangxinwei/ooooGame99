// Status: L2 — C++ structure sketch; not compiled in an Unreal project.
// Source: game/rules/state.js at 3102fb4d628934aabd07728760fca33c6c77d145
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
