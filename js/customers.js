/* PIGEON, PLEASE! — The 12 Handcrafted Customers & PHP Math Definitions */

const CustomersData = [
  // ==========================================
  // DAY 1: WOODEN CUBBY WALL
  // ==========================================
  {
    day: 1,
    clientIndex: 1,
    id: "bea",
    name: "Grandma Bea",
    reqType: "ACCEPT",
    dialogue: "My 6 sweet carrier pigeons need to rest across these 3 borough cubbies. Please, no more than 2 per cubby or they'll ruffle each other's feathers!",
    reqText: "6 pigeons across 3 cubbies, max 2 per cubby.",
    mathHint: "PHP: 6 birds / 3 cubbies = exactly 2 per cubby! It's perfectly solvable.",
    rules: { birds: 6, cubbies: 3, maxPerCubby: 2 },
    violationOptions: [],
    proofOptions: []
  },
  {
    day: 1,
    clientIndex: 2,
    id: "pompous",
    name: "Lord Pompous",
    reqType: "DENIED",
    dialogue: "I have 7 champion racing pigeons to dispatch into 3 cubbies! But ensure no cubby has more than 2 birds—I will NOT have them cramped!",
    reqText: "7 prize pigeons across 3 cubbies, max 2 per cubby!",
    mathHint: "By PHP, 7 birds into 3 cubbies means at least ceil(7/3) = 3 birds must share one cubby. That violates the 'max 2' limit!",
    rules: { birds: 7, cubbies: 3, maxPerCubby: 2 },
    violationOptions: [
      { id: "v_php_generalized", text: "Too many birds for too few cubbies (Generalized PHP)", correct: true },
      { id: "v_total_capacity", text: "Total pigeon capacity exceeded" },
      { id: "v_odd_parity", text: "Odd-even parity mismatch" }
    ],
    proofOptions: [
      { id: "p_php_7_3", text: "7 birds into 3 cubbies forces ≥ 3 in one cubby, exceeding the max limit of 2.", correct: true },
      { id: "p_prime", text: "7 is a prime number and 3 is an odd number.", correct: false },
      { id: "p_cubbies_small", text: "3 cubbies can only hold up to 3 birds total.", correct: false }
    ],
    chalkData: {
      explanation: "CEIL(7 / 3) = 3! At least one cubby MUST hold at least 3 birds. Trying to pack 2-2-2 leaves 1 leftover pigeon with nowhere to go!",
      drawType: "cubbies_7_3"
    }
  },
  {
    day: 1,
    clientIndex: 3,
    id: "poet",
    name: "Dramatic Poet",
    reqType: "DENIED",
    dialogue: "I have 10 love-letter birds for 3 post boxes! But no box may contain more than 3 birds, lest the public deem me overly passionate!",
    reqText: "10 love-letter birds across 3 borough cubbies, max 3 per cubby.",
    mathHint: "By PHP, 10 birds into 3 cubbies forces at least ceil(10/3) = 4 in one cubby, which exceeds the max limit of 3!",
    rules: { birds: 10, cubbies: 3, maxPerCubby: 3 },
    violationOptions: [
      { id: "v_ceil_overcrowd", text: "Generalized Pigeonhole Overcrowding (ceil(N/k) > limit)", correct: true },
      { id: "v_unbalanced", text: "Uneven distribution infraction" },
      { id: "v_space", text: "Inadequate per-cubby space allocation" }
    ],
    proofOptions: [
      { id: "p_10_3", text: "10 birds into 3 cubbies forces ≥ 4 in one cubby, exceeding the max limit of 3.", correct: true },
      { id: "p_poet_limit", text: "Love letters require 10 distinct recipients.", correct: false },
      { id: "p_max_3", text: "3 cubbies can only ever hold up to 3 birds total.", correct: false }
    ],
    chalkData: {
      explanation: "CEIL(10 / 3) = 4! 3 cubbies with max 3 birds can hold at most 3 × 3 = 9 birds. The 10th bird forces some cubby to have 4!",
      drawType: "cubbies_10_3"
    }
  },

  // ==========================================
  // DAY 2: MYSTERY MAILBAG & ZIP LEDGER
  // ==========================================
  {
    day: 2,
    clientIndex: 1,
    id: "tailor",
    name: "Nervous Tailor",
    reqType: "ACCEPT",
    dialogue: "I'm drawing 7 colored scarves from this mystery mailbag containing Red, Blue, and Gold scarves. I must GUARANTEE at least 3 of the same color for a royal suit!",
    reqText: "Blind-drawing 7 scarves from 3 colors (Red, Blue, Gold). Does it GUARANTEE at least 3 of the same color?",
    mathHint: "PHP: Worst case with 3 colors is 2 Red + 2 Blue + 2 Gold = 6 scarves. The 7th draw MUST make a trio! Guaranteed.",
    rules: { items: 7, categories: 3, type: "scarves", targetMatch: 3 }
  },
  {
    day: 2,
    clientIndex: 2,
    id: "gambler",
    name: "Shady Gambler",
    reqType: "DENIED",
    dialogue: "I'm blind-drawing 5 distinct zip tags from 1 to 10 from this bag. I bet my tip that it GUARANTEES two tags summing to 11! Accept my order!",
    reqText: "Blind-drawing 5 distinct zip tags from 1–10. Does it GUARANTEE two tags sum to 11?",
    mathHint: "There are 5 complement pairs summing to 11: {1,10}, {2,9}, {3,8}, {4,7}, {5,6}. 5 draws could yield {1,2,3,4,5} — no pair sums to 11! NOT guaranteed.",
    rules: { items: 5, rangeMax: 10, targetSum: 11, type: "tags" },
    violationOptions: [
      { id: "v_bag_5", text: "Pigeonhole capacity not met: 5 items < 6 needed to guarantee pair", correct: true },
      { id: "v_gambling_ban", text: "Unsanctioned gambling logic" },
      { id: "v_sum_out", text: "Sum logic out of bounds" }
    ],
    proofOptions: [
      { id: "p_bag_5", text: "Drawing only 5 distinct tags can yield {1, 2, 3, 4, 5}, which has 0 pairs summing to 11. 6 draws are required.", correct: true },
      { id: "p_11_prime", text: "11 is a prime number and 5 is odd.", correct: false },
      { id: "p_pigeons_dont_math", text: "Pigeons cannot calculate integer sums.", correct: false }
    ],
    chalkData: {
      explanation: "Pairs summing to 11: {1,10}, {2,9}, {3,8}, {4,7}, {5,6} (5 holes). To guarantee 2 items fall into 1 pair, you need > 5 items (6 draws). 5 draws can be {1,2,3,4,5} — no match!",
      drawType: "sum_11_fail"
    }
  },
  {
    day: 2,
    clientIndex: 3,
    id: "auditor",
    name: "Royal Auditor",
    reqType: "ACCEPT",
    dialogue: "Official audit! Drawing 6 distinct zip tags from 1 to 10 from the sorting bag. This GUARANTEES at least two tags sum to 11, yes?",
    reqText: "Blind-drawing 6 distinct zip tags from 1–10. Does it GUARANTEE two tags sum to 11?",
    mathHint: "5 pigeonholes (pairs): {1,10}, {2,9}, {3,8}, {4,7}, {5,6}. Drawing 6 tags forces 2 into the same pair! Guaranteed.",
    rules: { items: 6, rangeMax: 10, targetSum: 11, type: "tags" }
  },

  // ==========================================
  // DAY 3: ROOFTOP LEDGE BLUEPRINT
  // ==========================================
  {
    day: 3,
    clientIndex: 1,
    id: "baker",
    name: "Rooftop Baker",
    reqType: "ACCEPT",
    dialogue: "Just 3 territorial pigeons on my 2m × 2m bakery roof ledge. All strictly farther than √2 m (~1.41m) apart, so they don't peck my dough!",
    reqText: "Perch 3 territorial pigeons on the 2×2 roof, all strictly farther than √2 m apart.",
    mathHint: "3 birds can easily be placed in 3 corners of the 2x2 roof. Distance = 2m > 1.41m. Solvable!",
    rules: { birds: 3, roofSize: 2, minDistance: Math.SQRT2 }
  },
  {
    day: 3,
    clientIndex: 2,
    id: "architect",
    name: "Fussy Architect",
    reqType: "ACCEPT",
    dialogue: "Perch 4 territorial pigeons on my 2m × 2m blueprint roof ledge, with all pairs strictly farther than √2 m apart. Precise placements only!",
    reqText: "Perch 4 territorial pigeons on the 2×2 roof, all strictly farther than √2 m apart.",
    mathHint: "Place 4 birds in the 4 corners of the 2x2 roof! Distance between adjacent corners is 2.0m > 1.41m. Perfectly solvable!",
    rules: { birds: 4, roofSize: 2, minDistance: Math.SQRT2 }
  },
  {
    day: 3,
    clientIndex: 3,
    id: "mobboss",
    name: "Pigeon Mob Boss",
    reqType: "DENIED",
    dialogue: "Listen here, kid. Put 5 of my territorial birds on that 2m × 2m roof ledge. Every single pair must be strictly farther than √2 m (~1.41m) apart. Do it!",
    reqText: "Perch 5 territorial pigeons on the 2×2 roof, all strictly farther than √2 m apart!",
    mathHint: "By Geometric PHP, dividing the 2x2 roof into four 1x1 sub-squares means 5 birds into 4 quadrants forces >= 2 in one 1x1 quadrant. Max distance in 1x1 is diagonal = sqrt(2). Impossible!",
    rules: { birds: 5, roofSize: 2, minDistance: Math.SQRT2 },
    violationOptions: [
      { id: "v_geo_php", text: "Geometric Pigeonhole Principle: 5 birds in four 1×1 quadrants", correct: true },
      { id: "v_roof_weight", text: "Structural load capacity exceeded" },
      { id: "v_mob_extortion", text: "Territorial boundary treaty violation" }
    ],
    proofOptions: [
      { id: "p_geo_quadrants", text: "Dividing the 2×2 roof into four 1×1 quadrants, 5 birds in 4 quadrants forces ≥ 2 birds in one 1×1 quadrant, where max distance is ≤ √2 (~1.41m).", correct: true },
      { id: "p_center_crowd", text: "5 birds always crowd the center point.", correct: false },
      { id: "p_flight_limit", text: "Pigeons require at least 3m of personal space.", correct: false }
    ],
    chalkData: {
      explanation: "Divide the 2×2 roof into four 1×1 quadrants. 5 birds in 4 quadrants forces at least 2 birds in the same 1×1 quadrant. In any 1×1 square, the maximum possible distance is the diagonal: √2 ≈ 1.414m. Thus, distance CANNOT be strictly > √2!",
      drawType: "roof_5_birds"
    }
  },

  // ==========================================
  // DAY 4: THE TELEGRAPH WIRE
  // ==========================================
  {
    day: 4,
    clientIndex: 1,
    id: "gossip",
    name: "Gossip Columnist",
    reqType: "ACCEPT",
    dialogue: "I need 5 pigeons wired as mutual Besties (Blue) or Rivals (Red). But avoid any 3-bird Red turf war AND any 3-bird Blue clique!",
    reqText: "Wire all pairs among 5 pigeons as Red (Rivals) or Blue (Besties) with NO 3-bird Red turf war and NO 3-bird Blue clique!",
    mathHint: "Solvable: Color the outer pentagon of the 5 birds Red, and the inner 5-star Blue (or vice-versa)! No monochromatic triangles exist.",
    rules: { pigeons: 5, noMonoTriangle: true }
  },
  {
    day: 4,
    clientIndex: 2,
    id: "socialite",
    name: "Eccentric Socialite",
    reqType: "DENIED",
    dialogue: "Wire friendships among these 5 birds so EVERY single bird has a DIFFERENT number of friends! Diversity, darling!",
    reqText: "Wire friendships among 5 pigeons so EVERY single bird has a DIFFERENT number of friends!",
    mathHint: "In a 5-pigeon network, possible degrees are 0 to 4. But a bird with 0 friends and a bird with 4 friends cannot coexist! Thus only 4 possible degree values for 5 birds. PHP forces a duplicate!",
    rules: { pigeons: 5, distinctDegrees: true },
    violationOptions: [
      { id: "v_degree_php", text: "Degree Pigeonhole Principle: 0 and 4 friends cannot coexist", correct: true },
      { id: "v_friendship_odd", text: "Friendship quota deficiency" },
      { id: "v_graph_cycle", text: "Odd number of total friendship wires" }
    ],
    proofOptions: [
      { id: "p_degree_php", text: "In a 5-pigeon group, a bird with 0 friends cannot coexist with a bird with 4 friends. Thus only 4 possible friend counts exist for 5 birds, forcing at least 2 birds to have identical friend counts.", correct: true },
      { id: "p_5_friends_limit", text: "You cannot have 5 friends if you only know 4 pigeons.", correct: false },
      { id: "p_handshake", text: "The sum of degrees must be an odd number.", correct: false }
    ],
    chalkData: {
      explanation: "With 5 birds, possible friend counts are {0, 1, 2, 3, 4}. But if one bird has 4 friends (connected to everyone), NO bird can have 0 friends (isolated)! Thus, only 4 possible friend counts exist ({1,2,3,4} or {0,1,2,3}). 5 birds in 4 categories forces at least 2 with the SAME number!",
      drawType: "degrees_5"
    }
  },
  {
    day: 4,
    clientIndex: 3,
    id: "postmaster",
    name: "Grand Postmaster General",
    reqType: "DENIED",
    dialogue: "Wire every pair among 6 dispatch birds as Red (Rivals) or Blue (Besties). I demand ZERO all-Red triangles and ZERO all-Blue triangles!",
    reqText: "Wire all pairs among 6 pigeons as Red or Blue with NO all-Red triangle and NO all-Blue triangle!",
    mathHint: "By Ramsey Theory R(3,3) = 6, any 2-coloring of the complete graph K_6 must contain a monochromatic triangle! Impossible!",
    rules: { pigeons: 6, noMonoTriangle: true },
    violationOptions: [
      { id: "v_ramsey", text: "Ramsey's Theorem / Pigeonhole Theorem: R(3,3) = 6 guarantees a monochromatic triangle", correct: true },
      { id: "v_post_overload", text: "Postal high-command degree overload" },
      { id: "v_hex_contradiction", text: "Hexagonal wire loop contradiction" }
    ],
    proofOptions: [
      { id: "p_ramsey_6", text: "By Ramsey Theory R(3,3) = 6, any Red/Blue coloring of connections among 6 pigeons GUARANTEES at least one 3-bird monochromatic triangle (3 mutual besties or 3 mutual rivals).", correct: true },
      { id: "p_hex_6", text: "6 birds in a circle always form a hexagon with 6 outer segments.", correct: false },
      { id: "p_postmaster_rule", text: "A postmaster cannot oversee 6 birds simultaneously.", correct: false }
    ],
    chalkData: {
      explanation: "RAMSEY THEOREM R(3,3) = 6! Pick 1 bird. It has 5 wires to other birds. By PHP, at least ceil(5/2) = 3 wires must be the same color (say Blue to birds B,C,D). If any pair among B,C,D is Blue, they form a Blue triangle! If NONE are Blue, B,C,D are all Red to each other, forming a Red triangle! Monochromatic triangle is mathematically INEVITABLE!",
      drawType: "ramsey_6"
    }
  }
];
