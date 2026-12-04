// ART OWNER: the person, one sprite per life stage. Frames are 10–11 wide.
// Sprites are drawn feet-down, so:
//   - removing a body row  → head bobs down 1px (breathing)
//   - adding blank rows at the BOTTOM → the sprite jumps up
// Poses: idle, walk, happy, hurt.

const BLANK = ".........."

// ---- heads ----------------------------------------------------------------
const head = (hair, eyes = "..sesses..", mouth = "...smms...") => [...hair, "..hssssh..", eyes, "..ssssss..", mouth, "....ss...."]

const YOUNG_HAIR = ["..rrrrr...", ".rrrrrrrr."] // backwards cap
const ADULT_HAIR = ["...hhhh...", "..hhhhhh.."]
const MIDLIFE_HAIR = ["....hh....", "..hh..hh.."] // receding
const ELDER_HAIR = ["..........", "..h.hh.h.."]

const EYES_OPEN = "..sesses.."
const EYES_BLINK = "..ssssss.."
const EYES_HURT = "..sxssxs.."
const GLASSES = "..wewwew.."
const SMILE = "...smms..."
const GRIN = "..smmmms.."
const FROWN = "...ssss..."

// ---- bodies ---------------------------------------------------------------
const YOUNG_BODY = ["..cccccc..", ".sccccccs.", ".sccccccs.", "..pppppp.."]
const ADULT_BODY = ["..cccccc..", ".cccccccc.", ".sccccccs.", ".sccccccs.", "..cccccc..", "..pppppp.."]
const ELDER_BODY = ["...cccccc.", "..ccccccc.", ".sccccccsd", ".sccccccsd", "..cccccc.d", "..pppppp.d"]

const ARMS_UP_YOUNG = ["s.cccccc.s", "scccccccs.", "..cccccc..", "..pppppp.."]
const ARMS_UP_ADULT = ["s.cccccc.s", "scccccccs.", ".cccccccc.", "..cccccc..", "..cccccc..", "..pppppp.."]

// ---- legs -----------------------------------------------------------------
const LEGS = {
  stand: ["..pp..pp..", "..pp..pp..", "..kk..kk.."],
  stepA: [".pp....pp.", ".pp....pp.", ".kk....kk."],
  stepB: ["...pppp...", "...pppp...", "...kkkk..."],
}
const SHORT_LEGS = {
  stand: ["..pp..pp..", "..kk..kk.."],
  stepA: [".pp....pp.", ".kk....kk."],
  stepB: ["...pppp...", "...kkkk..."],
}
const ELDER_LEGS = {
  stand: ["..pp..pp.d", "..pp..pp.d", "..kk..kk.d"],
  stepA: [".pp....ppd", ".pp....ppd", ".kk....kkd"],
  stepB: ["...pppp..d", "...pppp..d", "...kkkk..d"],
}

const jump = (frame, rows) => [...frame, ...Array(rows).fill(BLANK)]
const nudge = (frame) => frame.map((row) => "." + row)
const bob = (body) => body.slice(1) // one row shorter → head drops 1px

function makeStage({ hair, eyes = EYES_OPEN, body, armsUp = body, legs }) {
  const stand = [...head(hair, eyes), ...body, ...legs.stand]
  const blink = [...head(hair, eyes === GLASSES ? GLASSES : EYES_BLINK), ...body, ...legs.stand]
  const breathe = [...head(hair, eyes), ...bob(body), ...legs.stand]
  const cheer = [...head(hair, eyes, GRIN), ...armsUp, ...legs.stand]
  const hurt = [...head(hair, EYES_HURT, FROWN), ...body, ...legs.stand]

  return {
    fps: 5,
    idle: [stand, stand, breathe, stand, blink, stand, breathe],
    walk: [
      [...head(hair, eyes), ...body, ...legs.stepA],
      [...head(hair, eyes), ...bob(body), ...legs.stand],
      [...head(hair, eyes), ...body, ...legs.stepB],
      [...head(hair, eyes), ...bob(body), ...legs.stand],
    ],
    happy: [jump(cheer, 2), jump(cheer, 4), jump(cheer, 2), cheer],
    hurt: [hurt, nudge(hurt), hurt, nudge(hurt)],
  }
}

export const PERSON_YOUNG = makeStage({ hair: YOUNG_HAIR, body: YOUNG_BODY, armsUp: ARMS_UP_YOUNG, legs: SHORT_LEGS })
export const PERSON_ADULT = makeStage({ hair: ADULT_HAIR, body: ADULT_BODY, armsUp: ARMS_UP_ADULT, legs: LEGS })
export const PERSON_MIDLIFE = makeStage({ hair: MIDLIFE_HAIR, eyes: GLASSES, body: ADULT_BODY, armsUp: ARMS_UP_ADULT, legs: LEGS })
export const PERSON_ELDER = makeStage({ hair: ELDER_HAIR, eyes: GLASSES, body: ELDER_BODY, legs: ELDER_LEGS })

// Kept for anything still referencing the old single sprite.
export const PERSON = PERSON_ADULT

export const SOUL = {
  fps: 6,
  idle: [
    ["..SSSS..", ".SSSSSS.", "SSeSSeSS", "SSSSSSSS", "SSSmmSSS", "STSSSSTS", "S.TSST.S", "...TT..."],
    ["..SSSS..", ".SSSSSS.", "SSeSSeSS", "SSSSSSSS", "SSSmmSSS", "SSTSSTSS", ".S.TT.S.", "..T..T.."],
    ["..SSSS..", ".SSSSSS.", "SSeSSeSS", "SSSSSSSS", "SSSmmSSS", "STSSSSTS", "S.TSST.S", "..T..T.."],
  ],
}

export const BABY = {
  fps: 3,
  idle: [
    ["...hh...", "..ssss..", ".seesse.", ".ssmmss.", "..wwww..", ".wwwwww.", ".wwwwww.", "..w..w.."],
    ["...hh...", "..ssss..", ".sssss..", ".ssmmss.", "..wwww..", ".wwwwww.", ".wwwwww.", "..w..w.."],
  ],
}
