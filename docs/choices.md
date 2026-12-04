# Life Choices: master list (DRAFT for the content teammate)

This is the list of every choice the player can make, the scene each one plays, and what it does. **The numbers are first guesses**, to be balanced once the list is final. Add, cut or rename freely, but keep the format so the lists can be turned into `src/data/` code.

## How a year works
1. The character walks down the **road of life** to the next year marker (age 12 → 100).
2. The player is offered **3 choices** drawn from the pool for their age. Some choices need a skill, and some only appear once you have one.
3. They pick **one**. A short **montage scene** plays, showing success or failure. Then the age goes up by **one year**.
4. **Hidden effects:** a choice shows `???` until you've lived it in any life. After that its effects and odds are revealed.

## Stats

| Icon | Stat | Range | Notes |
|---|---|---|---|
| ♥ | Health | 0–100 | 0 means death (not an ending) |
| $ | Money | any (debt allowed) | **$1,000,000 = Millionaire ending** |
| ☺ | Happiness | 0–100 | Affects the score; below 10 the character looks sad in scenes |
| ✦ | Charisma | 0–100 | Raises the odds on social choices; some choices add extra connections based on it |
| 🍀 | Luck | 0–100 | Raises the odds on every chance roll; mostly hidden |
| ⚖ | Morality | −100 to +100 | **−50 or below = Bad ending** |
| 👥 | Connections | count | **50 = Beloved ending** |
| 🎂 | Age | 12–100 | **Reaching 100 = Centenarian ending** |

**Odds:** success chance = base% + luck/4 + (skill bonus +25% if the choice uses a skill you have) + (charisma/4 on social ✦ choices).

## Skills (kept across all lives)
You learn a skill by doing its training choice **2 times in one life**. Once learned, it's yours in every future life. Skills unlock new choices and add +25% to related odds.

| Skill | Learned by | Unlocks |
|---|---|---|
| 🔧 Mechanic | `fix-bikes` | auto-shop job, own garage, restoring classic cars |
| ⚽ Athlete | `join-football` | pro tryout, coaching, marathon bonus |
| 📚 Scholar | `study-hard` / `college` | startup bonus, investing bonus, memoir |
| 🎸 Musician | `garage-band` | playing gigs, the "Rock star" lucky break |
| 🎮 Gamer | `game-all-night` | streaming career |
| 💬 Smooth Talker | `make-friends` ×2 or `networking` | +charisma odds, doubles 👥 from parties and dinners |
| 🍳 Chef | `cook-for-family` | open a restaurant |

---

## Legend for the tables
`+5♥ −200$ +2👥 +1✦ +3⚖` and so on. **S** = what happens on success, **F** = what happens on failure. *Odds* is the base chance. No odds means it always succeeds.
**Scene** = where it happens · what the montage shows (S / F). Each row is one scene to draw or animate.

---

## Teen (12–17)

| id | Choice | Scene | Effects | Odds | Skill |
|---|---|---|---|---|---|
| `study-hard` | Study hard | School · desk lamp, books piling up / falls asleep on books | S: +1☺ ·  F: −3☺ | 85% | trains 📚 |
| `join-football` | Join the football team | Field · scores a goal, team cheers / gets tackled, ice pack | S: +5♥ +2👥 +1✦ · F: −8♥ | 75% | trains ⚽ |
| `fix-bikes` | Fix bikes in the garage | Garage · bike wheel spinning, sparks / chain snaps | S: +50$ · F: −2♥ | 80% | trains 🔧 |
| `make-friends` | Sit with the new kid | Cafeteria · two kids laughing / awkward silence | S: +2👥 +3⚖ +1✦ · F: −2☺ | 70% ✦ | trains 💬 |
| `garage-band` | Start a garage band | Garage · speakers thump, neighbors dance / power cut | S: +2✦ +2👥 · F: −3☺ | 70% | trains 🎸 |
| `game-all-night` | Game all night | Bedroom · screen glow, "VICTORY" / mom unplugs it | S: +6☺ −3♥ · F: −4☺ | 80% | trains 🎮 |
| `lemonade` | Run a lemonade stand | Street · line of customers / rain floods the stand | S: +80$ +1✦ · F: −3☺ | 60% 🍀 | — |
| `volunteer-shelter` | Volunteer at the animal shelter | Shelter · puppies pile on you | +8⚖ +1👥 +4☺ | — | — |
| `bully` | Pick on a classmate | Hallway · locker shove, crowd laughs / principal's office | S: +1✦ −10⚖ −1👥 · F: −12⚖ −5☺ | 70% | — |
| `shoplift` | Shoplift candy | Store · sneaks out / alarm blares, caught | S: +20$ −8⚖ · F: −8⚖ −10☺ | 50% 🍀 | — |
| `skip-school` | Skip school | Park · lying in the grass / truant officer | S: +5☺ −3⚖ · F: −5☺ −3⚖ | 60% 🍀 | — |
| `wish-fountain` | Make a wish at the fountain | Plaza · coin sparkles into the water | +2🍀 | — | — |
| `cook-for-family` | Cook dinner for the family | Kitchen · family applauds / smoke alarm | S: +3☺ +1👥 · F: −2☺ | 70% | trains 🍳 |

## Young adult (18–29)

| id | Choice | Scene | Effects | Odds | Skill |
|---|---|---|---|---|---|
| `college` | Go to college | University · graduation cap toss / failing grade slip | S: −20000$ +2✦ · F: −20000$ −8☺ | 80% (+📚) | trains 📚 |
| `first-job` | Take an entry-level job | Office · cubicle, coffee steam | +25000$ −2☺ | — | — |
| `auto-shop` | Work at an auto shop | Garage · under a car, thumbs up | +40000$ +1✦ +1👥 | — | needs 🔧 |
| `pro-tryout` | Try out for a pro team | Stadium · crowd roar, contract signing / benched | S: +200000$ +5✦ +5👥 · F: −8☺ | 30% (+⚽) 🍀 | needs ⚽ |
| `party-hard` | Party every weekend | Club · strobe lights, dancing / hangover, empty wallet | S: +8☺ +3👥 −5♥ −2000$ · F: −8♥ −3000$ | 70% ✦ | — |
| `backpack-world` | Backpack around the world | Airport → beach montage | +10☺ +2✦ +3👥 −8000$ | — | — |
| `startup` | Launch a startup | Garage office · "WE'RE LIVE" banner / "CLOSED" sign | S: +500000$ +3👥 · F: −30000$ −10☺ | 20% (+📚) 🍀 | — |
| `online-scam` | Run an online scam | Dark bedroom · money counter / police at the door | S: +50000$ −20⚖ · F: −20000$ −15⚖ −20☺ | 55% 🍀 | — |
| `first-date` | Go on a date | Restaurant · candles, laughter / spilled drink | S: +8☺ +1👥 +1✦ · F: −3☺ | 60% ✦ | — |
| `gym-regular` | Become a gym regular | Gym · lifting, mirror flex | +6♥ +1✦ | — | — |
| `buy-crypto` | Buy crypto | Phone screen · chart to the moon / chart crashes | S: +100000$ · F: −15000$ −5☺ | 30% 🍀 | — |
| `bar-gigs` | Play gigs at bars | Bar stage · crowd sings along | +8000$ +4👥 +2✦ | — | needs 🎸 |
| `stream-games` | Stream your games online | Bedroom · chat explodes, follower count rising / 0 viewers | S: +60000$ +5👥 · F: −5☺ | 45% (+🎮) | needs 🎮 |
| `cheat-exam` | Cheat on a big exam | Exam hall · sneaky notes / caught, expelled | S: +2✦ −10⚖ · F: −15⚖ −10☺ | 60% 🍀 | — |

## Adult (30–49)

| id | Choice | Scene | Effects | Odds | Skill |
|---|---|---|---|---|---|
| `overtime` | Work overtime for a promotion | Office at night · new title on the door / passed over | S: +60000$ −6♥ −4☺ · F: −6♥ −8☺ | 60% | — |
| `start-family` | Start a family | Home · baby crib, family photo | +15☺ +3👥 −15000$ | — | — |
| `dinner-party` | Host a dinner party | Home · long table, toasting glasses / burnt roast | S: +4👥 +2✦ −500$ · F: −1👥 −500$ | 70% ✦ | — |
| `own-garage` | Open your own garage | Garage · "GRAND OPENING" sign / empty lot | S: +150000$ +4👥 · F: −40000$ | 60% (+🔧) | needs 🔧 |
| `coach-kids` | Coach kids' football | Field · kids lift you up | +5👥 +5⚖ +5☺ | — | needs ⚽ |
| `restaurant` | Open a restaurant | Restaurant · full tables / health inspector | S: +180000$ +5👥 · F: −60000$ | 50% (+🍳) | needs 🍳 |
| `invest-stocks` | Invest in stocks | Office · ticker climbing / ticker red | S: +120000$ · F: −50000$ | 50% (+📚) 🍀 | — |
| `embezzle` | Skim money from the company | Office · briefcase of cash / handcuffs | S: +200000$ −25⚖ · F: −50000$ −20⚖ −15☺ | 50% 🍀 | — |
| `donate` | Donate to charity | Shelter · ribbon cutting | −10000$ +15⚖ +2👥 +5☺ | — | — |
| `marathon` | Run a marathon | City streets · finish-line tape / cramp on the curb | S: +8♥ +5☺ +2👥 · F: −10♥ | 60% (+⚽) | — |
| `affair` | Have an affair | Hotel · secret meeting / suitcase on the lawn | S: +5☺ −15⚖ · F: −20⚖ −5👥 −15☺ | 50% | — |
| `mentor` | Mentor a junior coworker | Office · high five | +3👥 +5⚖ +1✦ | — | — |
| `networking` | Go to networking events | Hotel ballroom · business cards flying / standing alone | S: +4👥 +2✦ −1000$ · F: −1000$ | 65% ✦ | trains 💬 |
| `lottery` | Play the lottery | Corner store · confetti, giant check / torn ticket | S: +1000000$ · F: −100$ | 1% (+🍀/10) | — |

## Midlife (50–69)

| id | Choice | Scene | Effects | Odds | Skill |
|---|---|---|---|---|---|
| `checkup` | Get a health checkup | Hospital · doctor's thumbs up | +10♥ −2000$ | — | — |
| `buy-business` | Buy a small business | Main Street · ribbon cutting / foreclosure sign | S: +250000$ +3👥 · F: −100000$ | 50% 🍀 | — |
| `class-reunion` | Go to your class reunion | Gym hall · old friends hug / nobody remembers you | S: +5👥 +6☺ · F: −4☺ | 70% ✦ | — |
| `community-club` | Join a community club | Town hall · group photo | +4👥 +3⚖ +3☺ | — | — |
| `comfort-eat` | Comfort-eat every night | Kitchen · fridge glow, belly grows | +5☺ −10♥ | — | — |
| `hide-taxes` | Hide money from taxes | Office · offshore paperwork / auditor knocks | S: +100000$ −15⚖ · F: −150000$ −10⚖ | 55% 🍀 | — |
| `grandkids` | Babysit the grandkids | Home · fort made of couch pillows | +10☺ +2👥 | — | — |
| `restore-cars` | Restore classic cars | Garage · shiny vintage car / engine explodes | S: +80000$ +5☺ · F: −20000$ | 70% (+🔧) | needs 🔧 |
| `rockstar-reunion` | Reunite the band for a tour | Stadium · lighters in the air | S: +300000$ +10👥 +5✦ · F: −5☺ | 25% (+🎸) 🍀 | needs 🎸 |

## Elder (70–100)

| id | Choice | Scene | Effects | Odds | Skill |
|---|---|---|---|---|---|
| `daily-walks` | Take daily walks in the park | Park · feeding pigeons | +5♥ +3☺ | — | — |
| `bingo-night` | Go to bingo night | Community hall · "BINGO!" / so close | S: +3👥 +4☺ +500$ · F: +2👥 | 40% 🍀 | — |
| `write-memoir` | Write your memoir | Study · book on a store shelf / rejection letters | S: +50000$ +2✦ +8☺ · F: −3☺ | 50% (+📚) | — |
| `skydiving` | Go skydiving | Sky · parachute opens / hard landing | S: +20☺ +2👥 · F: −30♥ | 75% 🍀 | — |
| `library-volunteer` | Volunteer at the library | Library · reading to kids | +5⚖ +2👥 +4☺ | — | — |
| `take-it-easy` | Take it easy | Porch · rocking chair, sunset | +3♥ +2☺ | — | — |
| `teach-grandkids` | Teach the grandkids your skill | Garage/field · kid succeeds proudly | +3👥 +5☺ | — | needs any skill |

---

## Random life events (one may fire after any year; luck makes good ones more likely)

| id | Event | Scene | Effects | Ages |
|---|---|---|---|---|
| `found-wallet` | Found a wallet: return it? (auto: returns it if ⚖ ≥ 0) | Sidewalk · wallet on the ground | returned: +5⚖ +1👥 · kept: +300$ −8⚖ | any |
| `car-crash` | Car accident | Road · crunched car | −20♥ −5000$ | 18+ |
| `promotion` | Surprise promotion | Office · confetti cannon | +20000$ +3☺ | 22+ |
| `new-friend` | Met a new best friend | Café · shared laugh | +2👥 +5☺ | any |
| `flu` | Bad flu | Bedroom · thermometer | −10♥ | any |
| `inheritance` | Surprise inheritance | Lawyer's office · envelope | +50000$ | 30+ |
| `layoff` | Laid off | Office · cardboard box | −20000$ −8☺ | 22–65 |
| `lucky-penny` | Found a lucky penny | Street · glint | +3🍀 | any |
| `scandal` | Old secret comes out (only if ⚖ < 0) | News van · flashing cameras | −10👥 −10☺ | 25+ |
| `back-pain` | Back pain | Home · hand on lower back | −8♥ | 45+ |

---

## Endings (each one is its own longer cinematic)

| Ending | Trigger | Scene idea |
|---|---|---|
| ⚖ **Fallen** (bad) | Morality ≤ −50 | Prison cell door slams, then flashbacks of the bad choices, then "Some lives are a warning." |
| $ **Millionaire** | Money ≥ $1,000,000 | Mansion, sports car, money rain, then "But was it enough?" |
| 👥 **Beloved** | Connections ≥ 50 | A huge crowd at a birthday party, everyone you met appears, group photo |
| 🎂 **Centenarian** | Reach age 100 | 100 candles, the whole road of life replays as you blow them out |
| *(no ending)* Death | Health hits 0, or old age (chance from 75+) | Tombstone (already built), then reincarnation |

---

## Template for a new choice
```
| `my-choice-id` | Short player-facing name | Place · success scene / fail scene | S: … · F: … | 60% 🍀 | trains/needs X |
```
Ideas welcome; aim for about 12 per age band. Every band should include at least **one tempting immoral choice** (it feeds the Bad ending) and **one skill-gated choice** (the reward for skills carried over from past lives).
