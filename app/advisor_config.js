/* Pocasset — AI Caddie Shot Advisor RULES (v6: course rules only; the golfer's clubs and preferences are in their private profile).
   Distances are the owner's estimated playing distances (yards). Carry vs total is NOT confirmed yet, so the advisor
   never claims a shot carries a hazard. A single number = one distance; [low, high] = a range; null = unknown (never invented).
   Swings: quarter, half, three_quarter, controlled (between ¾ and full), full.
   v5.8.0 (4 Dec 2026, test): club preferences migrated from the Falmouth Osprey profile (platform v0.9.1); the provisional
   'W' 110-yd wedge is excluded (owner); Pocasset hole strategies (Holes 2 and 6) kept unchanged. */
window.ADVISOR_CONFIG = {
  version: 1,
  holes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],   // owner approved all 18 (20 Nov 2026)
  distances_confirmed_as: 'estimated playing distance (carry vs total not confirmed)',

  /* v6 alpha.3 (BL-141, owner 11-12 Dec 2026): NO golfer data in public files. Clubs, distances, preferences and the
     owner's hole strategy now come from the golfer's private profile (golfer-profile@1, app/v6profile.js). Earlier
     versions of this file are in git history and in the frozen v5.16.0 production folder (unchanged). */
  clubs: [],
  preferences: {},
  hole_strategy: {},

  /* Advisor rules (Claude's working thresholds, not owner data — adjust freely). */
  rules: {
    reach_tolerance_yd: 5,          // a club "reaches" if its high end is within this of the target
    tee_radius_yd: 8,               // inside a mapped tee box, or within this of its centre, counts as "on the tee"
    corridor_yd: 40,                // hazards considered: ahead, within ±40 yd of the line (same rule as the hazard table)
    hazard_lookahead_yd: 30,        // ignore hazards more than this beyond the target
    water_short_margin_yd: 10,      // a range ending closer than this short of water is flagged
    water_carry_margin_yd: 15,      // a range starting closer than this past water's far edge is flagged (carry unconfirmed)
    layup_buffer_yd: 10,            // a layup must end at least this short of the water's near edge
    full_leave_max_yd: 120,         // "leaves a full swing" only for full distances up to this
    full_leave_tolerance_yd: 5,
    alt_max_shorter_yd: 25,         // a hazard-avoiding alternative may be at most this much shorter than the target
    // v5.8.0 straight-line model (platform v0.6–0.9, same values as Falmouth Osprey)
    layup_max_leave_yd: 60, corridor_half_yd: 15, rough_allowance_yd: 10, dogleg_cut_yd: 10, meaningful_gap_yd: 10,
    side_tolerance_pct: 7, side_tolerance_min_yd: 8
  },

  /* Landing area and risk limits (STRAT-01, owner 25 Dec 2026). The same for every course, hole, golfer and club.
     STARTING ASSUMPTIONS, not validated on the course and not golfer data. Spreads are one standard deviation as a share of the
     distance; limits are the most shots out of 100 that may finish in mapped water / sand. */
  landing: {
    distance_spread: 0.06, side_spread: 0.055, widen_if_inconsistent: 1.25,
    roll: { Driver: 0.08, Wood: 0.06, Hybrid: 0.05, Iron: 0.03, other: 0.01 },      // share of the typical distance that is roll
    limits: { safe: { water: 2, sand: 10 }, balanced: { water: 5, sand: 15 }, aggressive: { water: 10, sand: 25 } },
    aim_max_deg: 12, aim_min_yd: 5, aim_max_extra_miss: 10, aim_max_share_left: 0.5,   // another aim: 5 yd or more to the side, at most this many extra fairway/green misses out of 100, and at least half of the trouble gone
    preferred_leave_max_cost_yd: 35,              // give up at most this much length to leave the golfer's preferred distance
    test_holes: { pocasset: [2] }                 // where the step is switched on (owner: one example first); not a strategy
  }
};
