/* Pocasset V3 — AI Caddie Shot Advisor settings. EDIT THIS FILE to change clubs, distances or preferences.
   Distances are the owner's estimated playing distances (yards). Carry vs total is NOT confirmed yet, so the advisor
   never claims a shot carries a hazard. A single number = one distance; [low, high] = a range; null = unknown (never invented).
   Swings: quarter, half, three_quarter, controlled (between ¾ and full), full.
   v5.8.0 (4 Dec 2026, test): club preferences migrated from the Falmouth Osprey profile (platform v0.9.1); the provisional
   'W' 110-yd wedge is excluded (owner); Pocasset hole strategies (Holes 2 and 6) kept unchanged. */
window.ADVISOR_CONFIG = {
  version: 1,
  holes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],   // owner approved all 18 (20 Nov 2026)
  distances_confirmed_as: 'estimated playing distance (carry vs total not confirmed)',

  clubs: [
    { name: 'Driver',    full: [220, 230], tee_only: true },   // tee_only: assumption, not the owner's rule — set false to allow Driver off the fairway
    { name: '5-Hybrid',  full: [190, 200] },
    { name: '7-Hybrid',  full: [160, 170] },
    { name: '6-Iron',    full: 150 },
    { name: '7-Iron',    full: 140 },
    { name: '8-Iron',    full: 130 },
    { name: '9-Iron',    full: 120 },
    { name: '48° Wedge', quarter: [15, 25], half: [40, 50], three_quarter: [65, 75], full: 100 },
    { name: '52° Wedge', quarter: [10, 20], half: [30, 40], three_quarter: [50, 65], controlled: 80, full: 90 },   // controlled 80: owner profile 30 Nov 2026
    { name: '56° Wedge', quarter: [5, 10],  half: [15, 20], three_quarter: 35,       full: 70 }   // full 70: owner 24 Nov 2026
  ],

  /* The owner's stated preferences. No dispersion numbers or reliability percentages are stored (none were given). */
  preferences: {
    more_reliable: [
      { instead_of: 'Driver', use: '5-Hybrid', swing: 'full', off_tee_favoured: true,
        note: 'Your note: more reliable than driver' },
      { instead_of: '6-Iron', use: '8-Iron', swing: 'full', off_tee_favoured: false,
        note: 'Your note: less dispersion than 6-iron' }
    ],
    favoured: ['8-Iron'],           // owner, 30 Nov 2026: one of her favourite and most reliable clubs
    balance: 'sensible balance between distance and safety',
    auto_driver_on_par4: false,     // never star Driver just because it is a par 4
    auto_closest_club: false,       // Play Smart is never simply the club closest to the pin
    /* Owner, 24 Nov 2026: below 90 yd (her last full-swing club, 52° = 90) show TIGHT LIE and ROUGH instead of
       Attack / Play Smart. Tight lie: the 52° when one of its swings covers the distance, else the closest club.
       Rough: the closest club and swing. When a ¾ and a full swing both cover the distance, take the ¾. */
    short_game: { below_yd: 90, tight_lie_club: '52° Wedge', prefer_three_quarter_over_full: true,
                  tight_lie_avoid: ['56° Wedge'], prefer_partial_over_full: true },   // owner profile 30 Nov 2026: avoid 56° off a tight lie; ¾ / controlled before full
    /* Owner, 2 Dec 2026: for approaches over 150 yd always show a distinct PLAY SMART lay-up; 8-Iron highly preferred;
       5-Hybrid and 7-Hybrid preferred; avoid 6-Iron unless necessary. Personal rule, not a default. */
    approach_layup: { enabled: true, min_distance_yd: 150, highly_preferred: ['8-Iron'], preferred: ['5-Hybrid', '7-Hybrid'],
                      avoid_unless_necessary: ['6-Iron'] }
  },

  /* The owner's per-hole strategy (20 Nov 2026). Applies to approach / second shots (and the tee on par 3s).
     go_for_green_within_yd: go for the green from this far (to the green CENTRE) or closer; farther back, lay up short
     of the trouble in front of the green (water crossing the line, or front bunkers). always_lay_up: always lay up. */
  hole_strategy: {
    2: { go_for_green_within_yd: 130, note: 'Your rule: lay up beyond 130' },
    6: { go_for_green_within_yd: 130, note: 'Your rule: lay up off the tee on Hole 6' }   // tee shot (all tees > 130): lay up; inside 130: go
  },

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
  }
};
