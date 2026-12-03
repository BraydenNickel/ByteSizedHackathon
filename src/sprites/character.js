// ART OWNER: 10 wide x 16 tall frames. Edit freely; rows may differ in length.
// Poses: idle, walk, happy, hurt. Add frames to any pose array to animate it.

const HEAD = [
  "...hhhh...",
  "..hhhhhh..",
  "..hssssh..",
  "..sesses..",
  "..ssssss..",
  "...smms...",
  "....ss....",
]

const HEAD_HURT = [
  "...hhhh...",
  "..hhhhhh..",
  "..hssssh..",
  "..sxssxs..",
  "..ssssss..",
  "...ssss...",
  "...smms...",
]

const BODY = [
  "..cccccc..",
  ".cccccccc.",
  ".sccccccs.",
  ".sccccccs.",
  "..cccccc..",
  "..pppppp..",
]

const ARMS_UP = [
  "s.cccccc.s",
  "scccccccs.",
  ".cccccccc.",
  "..cccccc..",
  "..cccccc..",
  "..pppppp..",
]

const LEGS_STAND = ["..pp..pp..", "..pp..pp..", "..kk..kk.."]
const LEGS_STEP_A = [".pp....pp.", ".pp....pp.", ".kk....kk."]
const LEGS_STEP_B = ["...pppp...", "...pppp...", "...kkkk..."]

export const PERSON = {
  fps: 6,
  idle: [
    [...HEAD, ...BODY, ...LEGS_STAND],
    [...HEAD.slice(0, 5), "...smms...", "....ss....", ...BODY, ...LEGS_STAND],
  ],
  walk: [
    [...HEAD, ...BODY, ...LEGS_STEP_A],
    [...HEAD, ...BODY, ...LEGS_STEP_B],
  ],
  happy: [
    [...HEAD, ...ARMS_UP, ...LEGS_STAND],
    [...HEAD, ...BODY, ...LEGS_STAND],
  ],
  hurt: [[...HEAD_HURT, ...BODY, ...LEGS_STAND]],
}

export const SOUL = {
  fps: 4,
  idle: [
    [
      "..SSSS..",
      ".SSSSSS.",
      "SSeSSeSS",
      "SSSSSSSS",
      "SSSSSSSS",
      "STSSSSTS",
      "S.TSST.S",
      "...TT...",
    ],
    [
      "..SSSS..",
      ".SSSSSS.",
      "SSeSSeSS",
      "SSSSSSSS",
      "SSSSSSSS",
      "SSTSSTSS",
      ".S.TT.S.",
      "..T..T..",
    ],
  ],
}
