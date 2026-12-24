// Status: L2 — C# structure draft; not compiled or run.
 // Source: game/rules/state.js at 3102fb4d628934aabd07728760fca33c6c77d145
using System.Collections.Generic;

/// <summary>Mirrors the eight top-level partitions in the current JavaScript GameState.</summary>
public sealed class GameStateData
{
    public Dictionary<string, object> Progress { get; set; } = new();
    public Dictionary<string, object> Player { get; set; } = new();
    public Dictionary<string, object> Flags { get; set; } = new();
    public Dictionary<string, object> Events { get; set; } = new();
    public Dictionary<string, object> World { get; set; } = new();
    public Dictionary<string, object> Puzzles { get; set; } = new();
    public Dictionary<string, object> Autopilot { get; set; } = new();
    public Dictionary<string, object> Rng { get; set; } = new();
}
