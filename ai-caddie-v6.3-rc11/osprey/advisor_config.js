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

  /* Landing area (STRAT-01, owner 25 and 26 Dec 2026). The same for every course, hole, golfer and club.
     STARTING ASSUMPTIONS, not validated on the course and not golfer data. Spreads are one standard deviation as a share of the distance. */
  landing: {
    /* Shot spread by handicap (owner 26 Dec 2026). Only how widely shots scatter around the golfer's own distance: the distance itself
       is never changed, and playing style is not used here. [handicap, distance spread, side spread of a driver]; straight lines between
       the rows. Source: Broadie, Science and Golf V (2008), about 40,000 shots: drives scatter 5.4, 6.4 and 8.1 degrees for average
       scores near 77, 90 and 105; approaches of 100 to 150 yd finish 8.7, 12 and 17.3 % away. The increase with handicap follows those
       figures; the level is about two thirds of them (an assumption), because they also hold aim choices, pin position and wind. The
       handicap given to each score group is an assumption too. Not measured on this course's golfers. */
    spread: {
      by_handicap: [[0, 0.045, 0.056], [5, 0.05, 0.062], [15, 0.068, 0.074], [30, 0.095, 0.094], [36, 0.105, 0.102]],
      side_by_club: { Driver: 1, Wood: 0.9, Hybrid: 0.8, other: 0.7 },      // shorter clubs start straighter
      ability: { beginner: 30, developing: 22, experienced: 15, low: 5 },    // only when no handicap was entered: the profile's own ability answer
      unknown: [0.06, 0.055]                                                 // neither was entered: the earlier setting, for every club
    },
    widen_if_inconsistent: 1.25,
    roll: { Driver: 0.08, Wood: 0.06, Hybrid: 0.05, Iron: 0.03, other: 0.01 },      // share of the typical distance that is roll
    // what a finish is worth, in strokes still to play (rough estimates): on the green, or off it plus so much per yard left; then the extra for rough, for ground outside the playing corridor, for sand and for water (a penalty)
    value: { green: 1.65, green_per_yard: 0.04, green_max: 2.4, fairway: 2.4, per_yard: 0.0045, per_yard_for_drive: 230, rough: 0.15, outside: 0.2, sand: 0.4, water: 1.2, water_over: 0.03, full_shot_by_handicap: 0.02, full_shot_from_yd: 60 },   // water_over: extra for each shot out of 100 above the style's water limit
    // playing style: how much trouble counts, and how many shots out of 100 may finish in water before each further one counts extra
    levels: { safe: { trouble: 1.5, water: 2 }, balanced: { trouble: 1, water: 5 }, aggressive: { trouble: 0.7, water: 10 } },
    attack_level: { safe: 'balanced', balanced: 'aggressive', aggressive: 'aggressive' },   // the ATTACK card is judged one style bolder than the golfer's own (owner 26 Dec 2026: intelligently aggressive, not reckless)
    /* Over the water limit only as an exception: when no shot in the table stays within it, or when the best one that does costs at
       least this much more (strokes, with every shot over the limit already charged extra by water_over). The card then says so, with the reason. */
    over_limit_gain: 0.15,
    aim_max_deg: 12, aim_step_deg: 1.5, aim_min_yd: 5, clubs_compared: 3,
    aim_min_gain: 0.03, aim_min_gain_flag: 0.08, club_min_gain: 0.06,     // strokes: another line, another line when the golfer aims at a flag, another club
    aim_free_drop: 3, aim_free_drop_flag: 5,                            // shots out of 100: a line with this much less sand and water is taken when it costs nothing
    note_from: 1,                                // shots out of 100 in sand or water from which the card says so, also when the shot does not change
    preferred_leave_bonus: 0.03, preferred_leave_bonus_laying_up: 0.1,   // the favourite approach distance decides between near-equal shots; it counts more once water already asks for a lay-up
    beyond_comfort_cost: 0.1,                    // leaving more than the golfer's own maximum approach distance
    test_holes: { pocasset: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] }   // where the step is switched on (6.3.0-rc.11 on, Pocasset only); not a strategy
  }
};
