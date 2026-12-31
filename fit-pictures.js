/* Line drawings: one per fit check answer, the tie steps, and the beard line.
   Data only: script.js builds the SVG. Each picture is a list of [kind, path] in a 96 x 96 box. Kinds:
   body (the wearer), cloth (the garment), edge (an inner seam or fold), under
   (the wearer beneath the cloth), dot (a point on the body), cuff, belt, wide and
   narrow (the ends of a tie), beard, fingers, and
   mark (the thing to look at). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ProperFitPictures = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Shoulder: front view, neck at left, arm at right. The dashed line is the
     wearer under the cloth, and the dot is the bone. */
  const NECK = ['body', 'M8 4H28V22Q18 30 8 30Z'];
  const UNDER = ['under', 'M28 14Q30 21 42 25L56 29Q68 33 69 46L71 92'];
  const BONE = ['dot', 'M56 30a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z'];

  /* Jacket front, seen straight on. */
  const LAPELS = ['edge', 'M36 10L48 48L60 10M36 10L30 24L40 28M60 10L66 24L56 28M48 48V88'];
  const BUTTON = ['dot', 'M45.5 52a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z'];

  /* Hand hanging down, used for both kinds of sleeve. */
  const HAND = ['body', 'M36 40H60V62Q62 80 54 88Q48 92 42 88Q34 80 36 62Z'];
  const THUMB = ['body', 'M36 60Q28 66 29 76Q31 80 34 76L37 70'];

  /* Shoe, side view, toe to the right. */
  const SHOE = ['body', 'M24 70H48Q54 78 70 80Q84 82 84 90H24Z'];

  const HEAD = ['body', 'M34 4V34Q34 46 48 48Q62 46 62 34V4Z'];
  const COLLAR = ['cuff', 'M18 14L30 2H66L78 14L64 30L48 14L32 30Z'];
  const SHIRT_FRONT = ['edge', 'M48 14V88M38 10L48 18L58 10'];

  return {
    shoulders: {
      wide: [NECK, ['cloth', 'M28 16L78 25Q90 28 86 41Q78 49 84 60L88 92H8V28Q22 26 28 16Z'], ['edge', 'M54 92V64'], UNDER, BONE, ['mark', 'M79 25Q66 42 54 64']],
      right: [NECK, ['cloth', 'M28 16L58 26Q72 30 74 46L78 92H8V28Q22 26 28 16Z'], ['edge', 'M54 92V64'], ['mark', 'M60 27Q52 44 54 64'], BONE],
      narrow: [NECK, ['cloth', 'M28 16L42 21Q50 17 62 24Q74 29 75 46L78 92H8V28Q22 26 28 16Z'], ['edge', 'M54 92V64'], UNDER, BONE, ['mark', 'M42 21Q38 44 54 64']],
    },
    body: {
      loose: [['cloth', 'M36 10L14 18L12 88H84L82 18L60 10Z'], LAPELS, ['mark', 'M20 34Q24 56 18 82M27 40Q30 60 26 84M76 34Q72 56 78 82M69 40Q66 60 70 84'], BUTTON],
      right: [['cloth', 'M36 10L16 18L25 52L20 88H76L71 52L80 18L60 10Z'], LAPELS, BUTTON],
      tight: [['cloth', 'M36 10L18 18L27 52L20 88H76L69 52L78 18L60 10Z'], LAPELS, ['mark', 'M45 50L30 40M45 54L30 66M51 50L66 40M51 54L66 66'], BUTTON],
    },
    sleeves: {
      long: [HAND, THUMB, ['cloth', 'M30 4H66L64 66H32Z'], ['mark', 'M32 66H64']],
      right: [HAND, THUMB, ['cuff', 'M34 40H62V52H34Z'], ['cloth', 'M30 4H66L64 45H32Z'], ['mark', 'M34 52H62']],
      short: [HAND, THUMB, ['cuff', 'M34 20H62V52H34Z'], ['cloth', 'M30 4H66L64 24H32Z'], ['mark', 'M70 26V50M66 26H74M66 50H74']],
    },
    waist: {
      loose: [['body', 'M28 4Q34 24 26 48V60H70V48Q62 24 68 4Z'], ['cloth', 'M16 42H80V50L82 92H52L48 66L44 92H14L16 50Z'], ['edge', 'M16 50H80M48 50V66'], ['mark', 'M6 26V40M2 36L6 41L10 36M90 26V40M86 36L90 41L94 36']],
      right: [['body', 'M28 4Q34 24 28 40H68Q62 24 68 4Z'], ['cloth', 'M27 32H69L74 92H52L48 60L44 92H22Z'], ['edge', 'M27 40H69M48 40V60'], ['mark', 'M27 32H69']],
      tight: [['body', 'M28 4Q30 14 20 24Q18 32 28 36H68Q78 32 76 24Q66 14 68 4Z'], ['cloth', 'M28 34H44L46 58L48 60L50 58L52 34H68L74 92H52L48 64L44 92H22Z'], ['mark', 'M44 34L47 56M52 34L49 56'], ['edge', 'M26 42H45M51 42H70']],
    },
    length: {
      long: [SHOE, ['cloth', 'M22 4H50L52 58Q60 64 56 70Q62 76 58 82H20Q14 76 20 70Q14 64 21 58Z'], ['mark', 'M20 60Q36 68 54 60M19 71Q36 79 57 71']],
      right: [SHOE, ['cloth', 'M22 4H50L53 74L20 80Z'], ['mark', 'M34 64Q44 68 51 63']],
      short: [['body', 'M28 40H46V72H28Z'], SHOE, ['cloth', 'M22 4H50L51 50H21Z'], ['mark', 'M60 52V68M56 52H64M56 68H64']],
    },
    collar: {
      tight: [['body', 'M30 4V30Q22 34 24 42H72Q74 34 66 30V4Z'], ['cloth', 'M10 92V58L32 40L48 52L64 40L86 58V92Z'], ['cuff', 'M32 34L48 44L64 34L70 56L54 60L48 48L42 60L26 56Z'], ['mark', 'M30 30Q38 36 46 37M66 30Q58 36 50 37']],
      right: [['body', 'M34 4V44H62V4Z'], ['cloth', 'M10 92V58L32 42L48 54L64 42L86 58V92Z'], ['cuff', 'M32 32L48 46L64 32L70 56L55 62L48 48L41 62L26 56Z'], ['mark', 'M32 32L48 46L64 32']],
      loose: [['body', 'M37 4V50H59V4Z'], ['cloth', 'M10 92V60L26 46L48 66L70 46L86 60V92Z'], ['cuff', 'M24 34L48 58L72 34L78 60L58 72L48 62L38 72L18 60Z'], ['mark', 'M26 26H36M60 26H70M30 22L26 26L30 30M66 22L70 26L66 30']],
    },
    shirtBody: {
      loose: [['cloth', 'M38 10L18 18L16 50Q2 72 22 80H74Q94 72 80 50L78 18L58 10Z'], SHIRT_FRONT, ['mark', 'M20 58Q14 70 26 78M30 56Q26 70 34 79M76 58Q82 70 70 78M66 56Q70 70 62 79'], ['belt', 'M24 80H72V90H24Z']],
      right: [['cloth', 'M38 10L18 18L26 52L25 80H71L70 52L78 18L58 10Z'], SHIRT_FRONT, ['belt', 'M24 80H72V90H24Z']],
      tight: [['cloth', 'M38 10L20 18L27 50L26 80H70L69 50L76 18L58 10Z'], SHIRT_FRONT, ['mark', 'M48 30Q41 37 48 44Q55 37 48 30ZM48 48Q40 56 48 64Q56 56 48 48ZM40 37L30 33M56 37L66 33M39 56H29M57 56H67'], ['belt', 'M24 80H72V90H24Z']],
    },
    shirtSleeves: {
      long: [HAND, THUMB, ['cloth', 'M30 4H66V54H30Z'], ['cuff', 'M30 52H66V72H30Z'], ['mark', 'M30 72H66']],
      right: [HAND, THUMB, ['cloth', 'M30 4H66V36H30Z'], ['cuff', 'M32 34H64V54H32Z'], ['mark', 'M32 54H64']],
      short: [['body', 'M37 20H59V44H37Z'], HAND, THUMB, ['cloth', 'M30 4H66V12H30Z'], ['cuff', 'M32 10H64V28H32Z'], ['mark', 'M72 30V50M68 30H76M68 50H76']],
    },
    /* The four-in-hand, as the wearer sees it in a mirror. "wide" is the end
       that does all the moving; "narrow" never moves. */
    tie: {
      drape: [COLLAR, ['narrow', 'M26 6H35L45 40V62L41 67L37 62V42Z'], ['wide', 'M70 6H61L52 40L49 80L57 92L65 80L60 42Z']],
      over: [COLLAR, ['narrow', 'M26 6H35L55 42V64L51 69L47 64V46Z'], ['wide', 'M70 6H61L42 36L14 58L12 74L28 72L56 46Z'], ['mark', 'M70 58Q56 72 38 78M44 71L37 78L46 82']],
      behind: [COLLAR, ['wide', 'M34 48L76 44L90 54L78 64L34 60Z'], ['narrow', 'M26 6H35L55 42V72L51 77L47 72V46Z'], ['wide', 'M70 6H61L42 36L30 46Q26 54 34 60L56 46Z'], ['mark', 'M22 76H70M62 70L70 76L62 82']],
      across: [COLLAR, ['narrow', 'M44 48H54V78L49 84L44 78Z'], ['narrow', 'M26 6H35L52 36L44 44Z'], ['wide', 'M70 6H61L44 36L54 44Z'], ['wide', 'M64 36Q70 44 64 52L24 58L8 50L22 38Z'], ['mark', 'M78 68H28M36 62L28 68L36 74']],
      up: [COLLAR, ['narrow', 'M44 50H54V80L49 86L44 80Z'], ['narrow', 'M26 6H35L50 36L42 44Z'], ['wide', 'M70 6H61L46 36L54 44Z'], ['wide', 'M42 40L36 16L48 4L60 16L56 40Z'], ['wide', 'M36 36H62L58 54H40Z'], ['mark', 'M76 60V22M69 30L76 22L83 30']],
      down: [COLLAR, ['narrow', 'M26 6H35L48 22L41 28Z'], ['narrow', 'M70 6H61L48 22L55 28Z'], ['wide', 'M43 38H53L62 80L48 94L34 80Z'], ['wide', 'M38 20H58L54 39H42Z'], ['mark', 'M76 24V62M69 54L76 62L83 54']],
    },
    beard: {
line: [
        ['body', 'M10 4V92H48Q49 84 51 80Q57 76 51 71Q49 64 50 56L72 53Q82 51 81 42L79 37L83 33L80 29L83 25L80 21L89 18L82 4Z'],
        ['edge', 'M26 14Q34 10 34 20Q33 28 27 28M27 28L30 34'],
        ['beard', 'M34 12H42Q43 28 56 28L79 24L81 29L78 31L81 34L79 38L81 43Q82 51 72 53L50 56L36 48Q32 40 34 12Z'],
        ['fingers', 'M95 58H58Q53 58 53 62Q53 66 58 66H95M95 67H58Q53 67 53 71Q53 75 58 75H95'],
        ['mark', 'M34 48L52 57H66'],
      ],
    },
  };
});
