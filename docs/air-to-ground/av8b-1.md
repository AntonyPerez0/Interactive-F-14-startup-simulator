# AV-8B N/A Harrier II · air to ground · spec 1 (guide pages 236-295)

Pictures: `guides/av-8b/`, page `pNNN.jpg`, screenshot at full size `pNNN-imgK.jpg`.
Unmarked = in the words or the pictures of the guide, page in brackets. **[m]** measured by me on its screenshots. **[c]** computed from its figures. **[t]** a choice for the trainer: never print it as a fact of DCS.
The air spec next to this one (`spec.md`) has the HUD's common figures, the EW page and the gun; what stands there is not said again.
Mavericks and JDAM (page 296 on) are not here.

--------------------------------------------------------------------
## 0. Read this first

1. **One ground, one target.** HUD marks, pod picture, DMT picture, EHSD, `TGT` figure and the window read one foe on the ground `{ brg, rng, alt = ground }` of `kit/fight.js`; procedure `fight:'ground'`.
2. **The bomb is a stone without drag, and that agrees with the guide's own HUDs** [c][m]: `t = (-vz + sqrt(vz² + 2 g h)) / g`, `x = vx t`, h = height over the TARGET, speed = the T figure.
   Seven pictures give the angle of the cross back within 1.5 deg; the level drops come out 5 % long. Table in section 4.
3. **When is the cross whole, when dashed?** The HUD's lower limit for it is **12.6 deg under the gun cross** [m: 12.2, 13.0, 12.6, 12.9]. True point of impact above that: whole cross, no thick bar. Below it: the cross stays at the limit, turns to
   dashes, and a thick bar (reflected cue) stands on the line as far ABOVE the cross as the true point lies BELOW it (239). Whole at 11.4 and 11.6, dashed at 16 and 17 deg computed [c]. So it is a matter of height, speed and dive, never of time.
   The guide says "not yet stabilized" (237) and "not in range" (its labels): say the second.
4. **The red button does two things in CCIP.** Cross whole: bombs fall at once. Thick bar there: a SHORT press only marks the spot; HELD it marks and goes over to AUTO, and drops by itself at the release point as long as it is held (240, 243). In AUTO it must be held; a tap drops nothing.
5. **Which button fires what**: red button = bombs and rockets. Trigger = gun and Sidearm (170).
6. **The word on the HUD says who measures the height** (234): R radar altimeter, G GPS, B barometric, none (AUTO, CCIP) the DMT. In all pictures R stands below 5000 ft over the ground and G above [m]; at the same height the figure under it changes from `R 4400` to `D 5730`. CCIP: RCIP / GCIP, AUTO: RAUT / GAUT.
7. **`TGT` is the slant range in nm** [c]: 0.9 at R 3470 and 38 deg down, 0.7 at R 3160 and 45 deg, 0.5 at R 1220 and 20 deg. `SEC` is the time to release, whole seconds, cut off.
8. **T is true airspeed** (T484 = S 484 in level flight without wind).

### Where the buttons are

There is a view `fight` (photo `fight-1.jpg`): HUD, both MPCDs, ODU, UFC, A/G button and MASTER ARM in one picture; gun cross = `CAM.fight` minus 2.06 deg, 26 px to a degree. Its glass ends 12.8 deg under the gun cross: the CCIP cross at its limit just fits.
`masterArm` has moved there. A control can belong to one view only, so **[t]: programme the stores on `front`, work the pod on `frontR`, arm, attack and look on `fight`; all pages are drawn in `fight` too, as look-at gauges.** If switching views gets tiresome, put the buttons used in the attack itself (FIRE = right MPCD top 3) on `fight`: positions are below.

Centres in px [m]. Buttons: `front` 38x38, `frontR` 38x40, `fight` 18x18, `instr` 34x34.

| what | front (left MPCD) | frontR (right MPCD) | fight, left MPCD | fight, right MPCD |
|---|---|---|---|---|
| top 1-5 | y 507; x 592 647 702 757 810 | y 516; x 954 1019 1085 1150 1213 | y 748; x 518 559 600 641 680 | y 754; x 1240 1280 1321 1361 1400 |
| left 1-5 | x 500; y 596 646 697 747 796 | x 845; y 628 (half hidden) 692 755 815 873 | x 449; y 816 853 892 929 966 | 1-4 hidden behind the lights; 5: 1166,970 |
| right 1-5 | x 908; 1 hidden, y 655 (half) 702 752 801 | x 1327; y 616 677 738 798 857 | 1-3 hidden; x 758, y 927 964 | x 1470; y 820 857 896 932 968 |
| bottom 1-5 | y 885; x 603 656 709 761 813 | y 970; x 961 1024 1088 1150 1212 | y 1031; x 529 569 609 649 688 | y 1035; x 1236 1275 1314 1354 1392 |

A/G button: `front` 440,538 (box 52 x 24), `fight` 402,775. The one on `front` burns brown when dark; lit it is A/G in pale green (p242-img1).

**Armament panel (ASCMI, 231).** Switches are whole on `front` (y 1007): MODE 494 · FUZ 573 · QTY tens 620, ones 664 · MULT 709 · INTV 757, 802, 846. SEL lights y 1066: 1-7 at x 624 669 708 750 792 834 876; the SEL buttons are cut off there.
On `instr` everything (y 566): MODE 48 · FUZ 155 · QTY 214, 273 · MULT 332 · INTV 393, 453, 511; SEL buttons y 672, x 234 288 342 396 450 503 558; SEL lights y 634. The windows are the existing instrument `arm`; it must now show what is programmed.

### New controls

| id | kind | where | what |
|---|---|---|---|
| `agBtn` | push | front | A/G master mode; lights `agLt` (in NEVER today) |
| `lT1` `lT2` `lT5` `lL1` `lL2` `lL3` `lL5` `lR3` `lB3` | push | front | `lL4` exists. lB3 = MENU although the clock stands there (30) |
| `rT4` `rT5` `rR3` `rR5` `rL1` `rL2` `rL5` `rB1` | push | frontR | rT1-3, rR1, rB3, rB5 exist: today only for the menu and VREST; on the TPOD page they mean other things |
| `acpMode` `acpFuz` `acpQty` `acpMult` `acpInt` | push, "FLICK" | front | sprung switches; a flick turns the wheel on by one. For MODE: AUT, CIP, DSL, DIR (231); FUZ as the store allows. [t] For QTY and INTV one press runs on to the figure the drill wants; the ones and tens as one control |
| `sel1` `sel2` `sel3` `sel5` `sel6` `sel7` | push | instr | station select; only the Sidearm drill needs one |
| `odu2`, `odu5`, `odu3`, `odu1` | exist | front | new meanings: PUC, MAX, MIN, C / QTY (below) |
| `ufcWpn` | push | front, UFC, about 1370,618: right of AWL, over EM CON (p230 no. 2) | weapon options on the ODU. Selecting the store on STRS brings them too (p264, p276): not needed as a step |
| `pickle` | push, may be held | tray "Control stick", "Bomb button", `thumb`; red, top left of the grip (171) | **RALT+SPACE** |
| `trigger` | exists | tray | **SPACE** |
| `undes` | push | tray "Control stick"; the red button low on the grip | A/G Target Undesignate. It is the same button as `nws` in the real jet: say so in its name, "Undesignate (NWS) button", or give `nws` a sprung form |
| `sss` | sprung sw | tray "Control stick", "Sensor select", hat top right of the grip | needs: AFT short, LEFT short, RIGHT short, RIGHT long, FWD short, DOWN twice. [t] a push for each one used (`sssDown2` "PRESS TWICE", `sssAft`, `sssRight` `holdFor:.8`, …): a hidden long and short on one button is a trap |
| `wpInc` | push, `holdFor:.8` | tray "Control stick", small button right of the trim hat (171) | LONG = Target Point T0. Short steps the waypoint |
| `tdc` | push | tray "Throttle", or photo `quad` about 1254,312, 70 px (the round metal disc) | TDC DOWN (ACTION): designate |
| `tdcSlew` | the stick on the page | | TDC left, right, forward, aft. [t] use `fight.stick` as the gun does: whoever takes it slews, whoever does not is taken there |
| `cageBtn` | push | tray "Throttle", or `quad` 1243,239 (air spec) | Weapon Cage/Uncage |

**Keys.** On these pages the guide gives RALT+SPACE and SPACE, and for the ground crew RSHIFT+K (weapons kneeboard), LSHIFT+LALT+1/2/3 (APKWS code), RSHIFT+RALT+0 (rockets single or ripple). **None for A/G undesignate, sensor select, TDC, WP increment, cage/uncage.** Leave `key` out there. The special option "Use EASY mode TDC" should be ticked in DCS (192): say it once in a brief, the TDC does not do as described otherwise.

--------------------------------------------------------------------
## 1. The list

| guide | tutorial | drill |
|---|---|---|
| 236-239 | 2.1.1 MK82, CCIP | `mk82-ccip` |
| 240 note 1 | quick pickle, then cage/uncage: CCIP to AUTO | `mk82-quick` |
| 240 note 2, 241-244 | 2.1.2 MK82, point blank designation (pickle held) | `mk82-pbd` |
| 245-250 | 2.1.3 MK82, AUTO with the DMT | `mk82-dmt` |
| 251-258 | 2.1.4 MK82, AUTO with the targeting pod | `mk82-tpod` |
| 259-261 | 2.1.5 MK20 Rockeye, CCIP | `mk20-ccip` |
| 262-273 | 2.2 GBU-12, pod and laser | `gbu12` |
| 274-278 | 2.3 Rockets, and the gun with them | `rockets` |
| 279-288 | 2.4 APKWS, pod and laser | `apkws` |
| 289-292 | 2.5 GAU-12, air to ground | `gun-ag` |
| 293-295 | 2.6 AGM-122 Sidearm | `sidearm` |

No drill of their own: 262-263, 274, 279-280 (code and rocket mode are set by the ground crew with the engine off: kneeboard, and one line in the brief); 233 DSL, DIR (backup modes, the guide gives no figures).
Not in these pages but the same parts, if wanted later: `gbu12-lst`, somebody else lases and the pod finds it (210-213: INR held more than 1 s, LSS, LST, TDC down).
To build in this order [t]: mk82-ccip, gun-ag, rockets, mk82-pbd + mk82-quick, mk20-ccip, mk82-tpod, gbu12, apkws, mk82-dmt, sidearm.

**Common to all drills.** By day, over land, gear up, flaps AUTO, INS and radar altimeter running, HUD on, left MPCD on EHSD, right on EW. At the end MASTER ARM is not touched by the guide; [t] add "MASTER ARM OFF, NAV" as in the air drills, two steps, not counted below; not in `gbu12`, which is at 28 already.
The approach **waits** [t]: range (and height) stand still until the switches are done, then run. A bomb that misses says long, short, left or right in feet and the run may be flown again. After a drop: pull up, no turn back.

--------------------------------------------------------------------
## 2. The drills

### 2.1 `mk82-ccip` · MK-82 · dive, CCIP · pages 236-239 (234, 235)
**Situation.** p237: 544 kt, 16,240 ft, 23 deg down, heading 080, dry country with round green fields; released near 550 kt, about 5000 ft over the ground, 33 deg down, 0.9-1.4 nm slant. The ground there lies at about 4700 ft [c].
[t] Start level, 11,000 ft over the ground, 500 kt, heading 080, target 4 nm ahead: a truck in the middle of a round field (the guide bombs the field).
The guide says "45 degree dive"; its own HUDs show 28 to 36. Teach **30 to 45**.
**Wrong at the start**: NAV, MASTER ARM off, MODE AUT, FUZ SAFE, QTY 01, MULT 1 (what a fresh store shows, p234), PUC off, HUD ALT at BARO. **Loaded**: 8 x MK-82 on 2, 3, 5, 6 (p236-img1), INTV 000.

| # | do or see | control, where | id | key | then | mistake |
|---|---|---|---|---|---|---|
| 1 | A/G, PRESS | button above NAV, left of the left MPCD | `agBtn` | | A/G lit, NAV dark; HUD: heading as three figures, FPM gone | in NAV nothing can be released (165) |
| 2 | MENU, PRESS | left MPCD, bottom 3 | `lB3` | | main menu | the button has the clock over it, not a word |
| 3 | STRS, PRESS | left MPCD, left 2 | `lL2` | | stores page: 82 four times, 300, SAFE | |
| 4 | 82, PRESS | left MPCD, top 1 | `lT1` | | 82 boxed, boxes round the stations, SEL lit at 2 3 5 6, ODU: QTY MULT INTV FUZE; HUD: GAUT | 82L or 82H is another tail: Snake Eye |
| 5 | MODE, FLICK to CIP | armament panel, first switch | `acpMode` | | window CIP, page MODE CCIP, HUD GCIP; the line and the cross come | AUT stays: no cross at all |
| 6 | FUZ, FLICK to N IN | second | `acpFuz` | | window N IN, page FUZE NIN | SAFE: they fall and do not go off |
| 7 | QTY, FLICK to 02 | third and fourth | `acpQty` | | 02 | |
| 8 | MULT, FLICK to 2 | fifth | `acpMult` | | 2, a second station boxed: one from each wing | MULT 1 with QTY 2: both from one side, the jet leans |
| 9 | INTV stays 000 | look `arm` | | | needs QTY greater than MULT | |
| 10 | MASTER ARM, ON | striped plate | `masterArm` | | SAFE on the page turns to ARM | |
| 11 | ALT, PRESS | UFC, bottom row | `ufcAlt` | | UFC `ON`, ODU :BOMB PUC :GPS :GPWS | if UFC shows OFF: ON/OFF key |
| 12 | PUC, PRESS | ODU, right column, middle | `odu2` | | a colon before PUC | |
| 13 | Type 4000 | UFC keys | `ufcPad` | | 4000 in the window | |
| 14 | ENT, PRESS | UFC | `ufcEnt` | | pull-up height 4000 ft | without ENT it is not taken |
| 15 | ALT switch, RDR (down) | HUD panel under the UFC, right end | `altSel` | | HUD height over the ground: D above 5000, R below | |
| 16 | Nose down, 30 deg | fly, look HUD | | | ladder 30 at the marker; speed 540 to 570 | pushing over too early: shallow, cross stays dashed |
| 17 | Line through the target | look | | | the dashed bomb fall line hangs from the marker; roll until it runs through him | steering the cross on him: steer the line, the cross climbs up it |
| 18 | Cross in dashes, thick bar above it: too far | look | | | section 0.3 | pressing now marks a point and drops nothing |
| 19 | Bar gone, cross whole | look | | | it walks up the line towards him | |
| 20 | Pull-up cue under the marker comes up | look | | | the little tray climbs; at the marker you are at 4000 ft | waiting for it: release before |
| 21 | Cross on the target: red button, PRESS | stick, top left | `pickle` | RALT+SPACE | four slanted lines, two bombs fall, diamond T0 on the spot, `0.9 TGT` | pressing a moment late: 900 ft a second |
| 22 | Pull up, 4 G | fly | | | the marker goes up over the horizon | G too soft: under 4000 ft, big arrow |
| 23 | Hits | look | | | smoke in the field | |
| 24 | Undesignate button, PRESS | stick, red, low | `undes` | | diamond gone, WYPT is back | |

24 steps. If it drags: 9 into 8, 20 into 19.

### 2.2 `mk82-quick` · MK-82 · tap, then AUTO · page 240 (note 1, p240-img4, -img2)
**Situation.** p240: 518 kt, 9680 ft, marker 0.5 deg down, heading 296, over dry country about 4700 ft high; the release cue at 538 kt, 8940 ft, 5 to 6 deg down, 2.3 TGT, 1.8 SEC. [t] Target: a building or truck on the second field, 4 nm ahead.
**Done before**: A/G, STRS with 82, CIP, N IN, 02, 2, 000. **Wrong**: MASTER ARM off.

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | MASTER ARM, ON | `masterArm` | | | |
| 2 | HUD: RCIP, dashed cross, thick bar | look | | he would fall short of the cross: too far for CCIP | |
| 3 | Nose down 5 to 10 deg, line through him | fly | | | |
| 4 | Dashed cross on the target | look | | | |
| 5 | Red button, a SHORT press | `pickle` | RALT+SPACE | nothing falls. Diamond T0 where the cross was, the DMT looks there | holding it: that is `mk82-pbd` |
| 6 | TGT figure instead of WYPT | look | | | |
| 7 | Cage/uncage, PRESS | `cageBtn` | | RCIP turns to RAUT, a whole line from top to bottom through the target, SEC under TGT. The guide does not say whether the panel's MODE window changes | not pressing it: still CCIP |
| 8 | Level off | fly | | | |
| 9 | Marker on the line | fly, look | | | steering at the diamond |
| 10 | SEC runs down; 5: red button, HOLD | `pickle` | RALT+SPACE | nothing yet | a tap drops nothing |
| 11 | Thick bar comes down | look | | from the top to the marker | |
| 12 | Bar on the marker: they fall | look | | four slanted lines | letting go early |
| 13 | Let go, hit | look | | | |
| 14 | Undesignate, PRESS | `undes` | | | |

### 2.3 `mk82-pbd` · MK-82 · mark with the cross, drop level · pages 240 (note 2), 241-244
**Situation.** p243: 526 kt, 8130 ft (6920 over the ground), 10 deg down, heading 020, farmland; target buildings. Held at 3.2 nm; falls at 528 kt, 7770 ft, 3 deg down, 2.8 nm. [t] start 9000 ft, 5 nm out.
**Wrong**: MASTER ARM off, NAV, MODE AUT, MULT 1. **Done before**: STRS on the left MPCD, 82 selected, N IN, QTY 02.

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | A/G, PRESS | `agBtn` | | A/G lit, SEL 3 and 5 | |
| 2 | MODE, FLICK to CIP | `acpMode` | | CIP | |
| 3 | FUZ N IN, QTY 02 | look `arm` | | | |
| 4 | MULT, FLICK to 2 | `acpMult` | | two stations boxed | |
| 5 | MASTER ARM, ON | `masterArm` | | ARM | |
| 6 | Nose at least 15 deg down | fly | | the guide's words; its picture has 10 | |
| 7 | Dashed cross, dashed line, thick bar: high enough | look | | if the cross is whole you are too low for this: the bombs would fall at once | |
| 8 | Line, then dashed cross, on the target | look | | | |
| 9 | Red button, press and HOLD | `pickle` | RALT+SPACE | broken diamond on the spot, line whole, `3.2 TGT`, `4 SEC`; the word GCIP goes | letting go: no bombs |
| 10 | Keep holding, pull up to level | fly | | | losing the button in the pull |
| 11 | Marker on the line | fly, look | | | |
| 12 | Bar comes down from the top | look | | | |
| 13 | Bar on the marker: they fall | look | | slanted lines, `2.8 TGT` | |
| 14 | Let go | look | | | |
| 15 | Hits | look | | about 19 s after [c] | |
| 16 | Undesignate, PRESS | `undes` | | | |

Steps 9 to 13 want a red button that can be held while the page goes on: the kit's push lets go after a second. `latch` with the states out / held, "HOLD" and "LET GO", and "let go" as a step.

### 2.4 `mk82-dmt` · MK-82 · AUTO, the TV in the nose · pages 245-250 (174-177)
**Situation.** p247-248: 506 kt, 7580 ft (6500 over the ground), 7 deg down, heading 306, target 9 nm ahead: a long building by itself. Released level at 444 kt, 9540 ft (8540 over the ground), heading 284, near 3.1 nm. [t] stay at 8000 ft, 500 kt.
**Wrong**: DMT switch off, MASTER ARM off, NAV, MODE CIP. **Done before**: STRS, 82, NT IN, 01, 1, 000. No sensor chosen (INS). EHSD on the right MPCD [t: in the guide it is called up on the left one, p248], so that nobody has to leave the DMT page.

| # | do or see | control | id | key | then | mistake |
|---|---|---|---|---|---|---|
| 1 | A/G, PRESS | | `agBtn` | | A/G lit | |
| 2 | MODE, FLICK to AUT | panel | `acpMode` | | AUT, page AUTO, HUD GAUT | |
| 3 | MASTER ARM, ON | | `masterArm` | | | |
| 4 | DMT switch, ON | pedestal, view `ped` | `dmtSw` | | the TV wakes | |
| 5 | MENU, PRESS | left MPCD bottom 3 | `lB3` | | | |
| 6 | DMT, PRESS | left 3 | `lL3` | | green picture, INS at the top left | |
| 7 | Undesignate, PRESS | stick | `undes` | | nothing marked | an old mark: the TV stays there |
| 8 | Sensor select, AFT until TV | stick, hat top right | `sss` aft | | TV at the top left (AFT goes round TV and LST); HUD: AUTO, a small oblong round the marker | LST looks for a laser and sees none |
| 9 | Marker on the target | fly, look HUD | | | the TV looks where you fly | |
| 10 | TDC, PRESS | throttle, the round disc | `tdc` | | oblong stays on the ground, `9.0 TGT` | |
| 11 | WP increment, HOLD 0.8 s | stick, beside the trim hat | `wpInc` | | T0; `T 0` between the arrows on the EHSD | a short press: next waypoint |
| 12 | EHSD: DESG boxed, STP beside it | look, right MPCD | | | diamond on the course line at 9 nm | |
| 13 | TDC, SLEW onto the building | | `tdcSlew` | | picture runs, square on the wall; EHSD: STP turns to TGT | |
| 14 | EHSD: DESG TGT | look | | | AUTO goes for TGT, not for T0 | |
| 15 | Level, marker on the line | fly, look | | | whole line through the oblong | |
| 16 | `TGT` and `SEC` | look | | | | |
| 17 | 5 SEC: red button, HOLD | | `pickle` | RALT+SPACE | | too late: no bomb |
| 18 | Bar down to the marker: it falls | look | | | slanted lines | |
| 19 | Let go | | `pickle` | | | |
| 20 | Hit | look | | | about 22 s [c] | |
| 21 | Undesignate, PRESS | | `undes` | | WYPT is back | |

### 2.5 `mk82-tpod` · MK-82 · AUTO, targeting pod · pages 251-258 (182-205)
**Situation.** p253-258: 445 kt, 9914 ft, heading 306, tank on a runway 11.4 nm ahead on 307, ground 984 ft. Falls at 476 kt, 9350 ft, 3.1 nm.
**Wrong**: NAV, MASTER ARM off, MODE CIP; pod at STBY, laser SAFE, TRNL, CCD, 1.0X, WD, AR. **Done before**: pod warm (6 to 8 minutes after the generator, 193), STRS on the left with 82, NT IN, 01, 1, 000.
Pod buttons here with the hand (OSB); the HOTAS way comes in `gbu12`. Accept both in both.

| # | do or see | control | id | key | then | mistake |
|---|---|---|---|---|---|---|
| 1 | A/G, PRESS | | `agBtn` | | | the laser needs it |
| 2 | MODE, FLICK to AUT | | `acpMode` | | GAUT | |
| 3 | MASTER ARM, ON | | `masterArm` | | | off: no laser either (183) |
| 4 | MENU, PRESS | right MPCD, bottom 3 | `rB3` | | | |
| 5 | TPOD, PRESS | right 3 | `rR3` | | black page, five lines of versions, STBY | F-NOTRDY: still cooling |
| 6 | STBY, PRESS | right 5 | `rR5` | | OPER, picture, INS 1688, SLAVE boxed, HUD DES | |
| 7 | Undesignate, PRESS | stick | `undes` | | | |
| 8 | Sensor select, DOWN twice, quickly | stick | `sssDown2` | | INS turns to **TPOD**. The TPOD page comes on the right MPCD by itself | once is not enough; twice again switches it off |
| 9 | Undesignate until SNWPLW | stick | `undes` | | SNWPLW at the lower right; goes round SLV VV and SNWPLW | |
| 10 | CCD, PRESS | left 1 | `rL1` | | FLIR, darker, WH and GN on the right | |
| 11 | AR, PRESS | bottom 1 | `rB1` | | PT boxed. PT, MT for vehicles, AR for buildings | |
| 12 | WD, PRESS | left 5 | `rL5` | | NR boxed, corners go | |
| 13 | ZM up | left 2 | `rL2` | | 5.4X | |
| 14 | SAFE, PRESS | top 1 | `rT1` | | ARMED; LTIP and FIRE come up; L on the HUD, steady | |
| 15 | TRNL, PRESS until LASR | top 4 | `rT4` | | LASR | TRNL guides nothing |
| 16 | TDC, SLEW onto the tank | | `tdcSlew` | | octagon moves on the HUD | |
| 17 | TDC, PRESS | | `tdc` | | POINT, a square on him, TPOD DES twice, co-ordinates, `307 / 11.4`; diamond in the octagon | nobody under it: AREA |
| 18 | LTIP, PRESS (may be left out) | top 2 | `rT2` | | the laser measures once. Guide: optional | |
| 19 | WP increment, HOLD 0.8 s | stick | `wpInc` | | T0 | |
| 20 | EHSD: DESG boxed | left MPCD: MENU, EHSD | `lB3`, `lL4`: two steps | | STP, a diamond ahead | |
| 21 | Level, marker on the line | fly | | | 306 | |
| 22 | 5 SEC: red button, HOLD | | `pickle` | RALT+SPACE | | |
| 23 | Bar on the marker: it falls | look | | | `3.1 TGT` | |
| 24 | Let go | | `pickle` | | | |
| 25 | Hit, on the pod too | look | | | about 23 s [c] | |
| 26 | Undesignate, PRESS | | `undes` | | | |

### 2.6 `mk20-ccip` · MK-20 Rockeye · CCIP · pages 259-261
**Situation.** p260: 457 kt, 4400 ft over the ground, 11 deg down, heading 335, green farmland, airfield; dropped at 401 kt, 3160 ft over the ground, 37 deg down, 0.7 nm. Target: vehicles on a runway, ground 327 ft. [t] start 7000 ft over the ground, 420 kt, 3 nm out, dive 40.
**Wrong**: NAV, MASTER ARM off, MODE AUT, FUZ SAFE, QTY 01, INTV 000, PUC off, HUD ALT BARO. **Loaded**: 8 x MK-20 on 2, 3, 5, 6, pod.
The guide's words say "MULT … we will use 8"; its picture has QTY 08, MULT 1, INTV 004. Take the picture.

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | A/G | `agBtn` | | | |
| 2 | MENU | `lB3` | | | |
| 3 | STRS | `lL2` | | 20 at four stations | |
| 4 | 20 (top 1) | `lT1` | | SEL 2 3 5 6 | |
| 5 | MODE to CIP | `acpMode` | | | |
| 6 | FUZ to OP | `acpFuz` | | `OP –`: opens 4 s after release. PR: 1.2 s | PR from high up: the bomblets spread too wide [t] |
| 7 | QTY to 08 | `acpQty` | | | |
| 8 | MULT 1 | look `arm` | | one after the other | |
| 9 | INTV to 004 | `acpInt` | | times 10: 40 ft on the ground between two | it only works with QTY over MULT |
| 10 | MASTER ARM, ON | `masterArm` | | | |
| 11 | ALT | `ufcAlt` | | :BOMB :GPS, UFC ON | |
| 12 | PUC | `odu2` | | | |
| 13 | Type 2000 | `ufcPad` | | | |
| 14 | ENT | `ufcEnt` | | | |
| 15 | HUD ALT, RDR | `altSel` | | | |
| 16 | Nose down 40 deg, line along the vehicles | fly | | | across the row: only one hit |
| 17 | Dashed cross, thick bar | look | | | |
| 18 | Whole cross | look | | | |
| 19 | Cross on them: red button | `pickle` | RALT+SPACE | eight come off one by one: [t] hold it until the last is gone | |
| 20 | Pull up | fly | | slanted lines, diamond, `0.7 TGT` | |
| 21 | They open, a carpet of hits | look | | | dropped so low that they hit before 4 s: closed |
| 22 | Undesignate | `undes` | | | |

At 3160 ft and 37 deg the fall is about 6 s [c]: in that dive OP needs at least 1900 ft over the ground (4 s of fall) [c].

### 2.7 `gbu12` · GBU-12 Paveway II · pages 262-273 (195, 183)
**Situation.** p265-272: 457 kt, about 9900 ft, heading 306, tank on the runway, 10.6 nm; 8790 ft and 479 kt at 9.0; falls at 484 kt, 8530 ft (7480 over the ground), 3.0 nm at 04.02.43; burning at 04.03.07, you 0.5 nm past him.
**Wrong**: MASTER ARM off, MODE CIP, FUZ SAFE, 82 selected instead of 12; pod's code 1511 [t, so that typing it changes something]; laser SAFE, TRNL, WD, CCD, AR.
**Done before**: A/G on [t], STRS on the left, QTY 01 MULT 1 INTV 000, pod warm and OPER on the right MPCD, undesignated. Bombs coded 1688. In the guide's version the GBU-12 took the pod's code by itself (2021, page 262): the drill matches them all the same.

| # | do or see | control | id | key | then | mistake |
|---|---|---|---|---|---|---|
| 1 | 12, PRESS | left MPCD top 2 | `lT2` | | 12 boxed, SEL 3 and 5 | |
| 2 | MODE to AUT | | `acpMode` | | | |
| 3 | FUZ to T IN | | `acpFuz` | | `T IN`: the nose is the seeker | N IN: nothing there to go off |
| 4 | MASTER ARM, ON | | `masterArm` | | | |
| 5 | MENU | | `lB3` | | | |
| 6 | EHSD | left 4 | `lL4` | | | |
| 7 | CODE | left 1 | `lL1` | | CODE boxed, ODU: C alone | |
| 8 | C | ODU right top | `odu1` | | `:C` | |
| 9 | Type 1688 | | `ufcPad` | | | |
| 10 | ENT | | `ufcEnt` | | TPOD 1688 on the pod page | not pressed: pod lases 1511, the bomb goes blind |
| 11 | Sensor select, DOWN twice | | `sssDown2` | | TPOD | |
| 12 | Undesignate: SNWPLW | | `undes` | | | |
| 13 | Sensor select, RIGHT, HOLD | | `sss` right long | | FLIR | short: black or white hot |
| 14 | Sensor select, AFT, short | | `sss` aft | | PT boxed | long: INR |
| 15 | Sensor select, LEFT, short | | `sss` left | | NR boxed, 3.0X [t: zoom has no HOTAS button of its own, 164] | long: laser spot search |
| 16 | SAFE to ARMED | top 1 | `rT1` | | L steady | |
| 17 | TRNL to LASR | top 4 | `rT4` | | | |
| 18 | TDC, SLEW onto the tank | | `tdcSlew` | | | |
| 19 | TDC, PRESS | | `tdc` | | POINT, TPOD DES | |
| 20 | WP increment, HOLD | | `wpInc` | | T0, DESG STP | |
| 21 | Level, marker on the line | fly | | | | |
| 22 | 5 SEC: red button, HOLD | | `pickle` | RALT+SPACE | | |
| 23 | Bar on the marker: it falls | look | | | `3.0 TGT` | |
| 24 | FIRE, PRESS | top 3 | `rT3` | | FIRE boxed, **L blinks** on HUD and pod | not lasing: it falls like a MK-82 |
| 25 | Hold him in the square | look pod | | | he slides under you, picture turns, PT stays | turning hard: the pod loses him |
| 26 | Hit | look | | | 22 to 24 s | |
| 27 | FIRE, PRESS: off | | `rT3` | | box gone, L stops | |
| 28 | Undesignate | | `undes` | | | |

The guide presses FIRE as step 39, after the drop. Firing before the drop is right as well: accept from step 21 on. The laser does nothing if MASTER ARM is off, A/G is off, the gear is down, SWFV is on, under 100 kt, or the pod does not track (183): one sentence for each.
Letting go of the button is not a step here: it is done with FIRE [t].

### 2.8 `rockets` · 2.75 in rockets, and the gun · pages 274-278
**Situation.** p277: 460 kt, 5790 ft (4750 over the ground), 15 deg down, heading 303; fired at 464 kt, 2250 ft (1320 over the ground), 19 deg down. Target: a tank on the runway, ground about 965 ft. [t] start 2.5 nm out, dive 20.
**Wrong**: NAV, MASTER ARM off, 10S (Zuni) selected, QTY 01, MULT 1, MAX 0 MIN 0 (p275). **Loaded**: 2 pods of 7 (68S) on 3 and 5, 2 of 4 Zuni (10S) on 2 and 6, gun 300. Rocket mode SINGLE (ground crew).

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | A/G | `agBtn` | | | |
| 2 | MENU | `lB3` | | | |
| 3 | STRS | `lL2` | | | |
| 4 | 68S (top 2) | `lT2` | | SEL 3 and 5, MODE CIP by itself, FUZ – –, ODU: QTY MULT MIN MAX | |
| 5 | QTY to 04 | `acpQty` | | from each pod at each press | |
| 6 | MULT to 2 | `acpMult` | | both pods: 8 rockets a press | |
| 7 | GUN (top 5), optional | `lT5` | | GUN boxed as well, 300 boxed; plain cross on the HUD | |
| 8 | MASTER ARM, ON | `masterArm` | | | |
| 9 | MAX | `odu5` | | `:MAX`, left column, bottom | |
| 10 | Type 7500, ENT: two steps | `ufcPad`, `ufcEnt` | | page MAX 7500 | |
| 11 | MIN | `odu3` | | `:MIN`, right column, bottom | |
| 12 | Type 3500, ENT: two steps | `ufcPad`, `ufcEnt` | | page MIN 3500 | |
| 13 | HUD: ring, `RCIP`, `14 RKT` | look | | | |
| 14 | Nose down 15 to 45, dot on the tank | fly | | | aiming with the marker |
| 15 | Ring full: too far | look | | | |
| 16 | Ring opens: its end runs back towards 12 o'clock | look | | the range | |
| 17 | End between the two forks | look | | | past the second fork: too close |
| 18 | Red button, PRESS | `pickle` | RALT+SPACE | two streams of smoke, `6 RKT`, diamond | the trigger is the gun |
| 19 | Cross on him: trigger | `trigger` | SPACE | tracers from the left under you (only with step 7) | RPM under 70 %: silent |
| 20 | Pull up | fly | | | |
| 21 | Hit | look | | | |
| 22 | Undesignate | `undes` | | | |

### 2.9 `apkws` · laser rockets · pages 279-288
**Situation.** p287: 332 kt, 6060 ft, heading 341, 6.8 nm; fired at 304 kt, 3520 ft, 5.0 nm; smoke on the tank with 1.7 nm to go. The words ask for a dive of 10 to 45 deg "from at least 10000 ft"; the pictures are lower and nearly level.
[t] 10,000 ft, 330 kt, 8 nm out, ground 984 ft: at 5.5 nm he is then 16 deg down, inside the guide's words.
**Wrong**: MASTER ARM off, 10S selected, QTY 01, MULT 1, code 1511; laser SAFE, TRNL. **Done before**: A/G on, STRS on the left, MAX 7500 MIN 3500; pod OPER, TPOD, SNWPLW, FLIR, PT, NR, 3.4X. Rockets coded 1688 (kneeboard).

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | 20A (top 2) | `lT2` | | 20A boxed, stations read `7 20S` (p281), SEL 3 and 5 | |
| 2 | QTY to 04 | `acpQty` | | | |
| 3 | MULT to 2 | `acpMult` | | | |
| 4 | MASTER ARM, ON | `masterArm` | | | |
| 5 | MENU | `lB3` | | | |
| 6 | EHSD | `lL4` | | | |
| 7 | CODE | `lL1` | | | |
| 8 | C | `odu1` | | | |
| 9 | Type 1688 | `ufcPad` | | | |
| 10 | ENT | `ufcEnt` | | 1688 on the pod page | wrong code: they fly like plain rockets |
| 11 | ARMED | `rT1` | | L steady | |
| 12 | LASR | `rT4` | | | |
| 13 | TDC, SLEW | `tdcSlew` | | | |
| 14 | TDC, PRESS | `tdc` | | POINT, TPOD DES, diamond in the octagon, `TGT` | |
| 15 | FIRE | `rT3` | | boxed, L blinks. **Before** the shot this time | |
| 16 | Nose down 10 to 45 | fly | | | |
| 17 | Under 10 nm: centre of the ring on the octagon | fly, look | | the ring stays full: MAX is 7500 ft | waiting for the ring to open: that is for plain rockets |
| 18 | L still blinks | look HUD | | | |
| 19 | 5.5 to 5.0 TGT: red button, HOLD | `pickle` | RALT+SPACE | eight go, `6 RKT` | nearer than 5 is fine too |
| 20 | They bend towards the spot | look | | | turning away at once: keep him in the pod |
| 21 | Hit | look pod | | | |
| 22 | FIRE, PRESS: off | `rT3` | | | |
| 23 | Undesignate | `undes` | | | |

### 2.10 `gun-ag` · GAU-12, strafe · pages 289-292
**Situation.** p291: 515 kt, 6350 ft (5340 over the ground), 18 deg down, heading 302; firing at 526 kt, 2120 ft (1200), 22 deg down, about 3300 ft slant; p292: 453 kt, 1700 ft (780), 261 rounds left. Target: a tank on a runway. [t] start 2.5 nm out, dive 20; hold the approach only until the dive.
**Wrong**: NAV, MASTER ARM off, GUN not selected, MAX and MIN 0, throttle `taxi`.

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | A/G | `agBtn` | | | the air-to-air switch pushed gives the other sight |
| 2 | MENU | `lB3` | | | |
| 3 | STRS | `lL2` | | | |
| 4 | GUN (top 5) | `lT5` | | GUN and 300 boxed; ODU only MAX, MIN; HUD ring, `300 GUN` | |
| 5 | MASTER ARM, ON | `masterArm` | | | |
| 6 | MAX | `odu5` | | | |
| 7 | Type 3600 | `ufcPad` | | | |
| 8 | ENT | `ufcEnt` | | | |
| 9 | MIN | `odu3` | | | |
| 10 | Type 2000 | `ufcPad` | | | |
| 11 | ENT | `ufcEnt` | | | |
| 12 | Throttle up, over 70 % RPM | `throttle` | | bleed air turns the gun; from 20,000 ft 90 % | |
| 13 | Nose down 15 to 30 | fly | | | |
| 14 | Dot on the tank | look, stick | | | the marker on him: rounds land short |
| 15 | Ring opens | look | | | |
| 16 | End past the MAX fork | look | | 3600 ft | |
| 17 | Trigger, short bursts | `trigger` | SPACE | tracers, figure runs down, diamond T0, `0.4 TGT` | the pod hangs on the left and swings the nose: rudder |
| 18 | End at the MIN fork: stop, pull up | fly | | big arrow: PULL UP | target fixation |
| 19 | He burns | look | | | |
| 20 | Undesignate | `undes` | | | |

`marks()` with the ring's dot as `pipper`, `tracking` true all the way (it is computed for the ground under it), `vm: 3400` as in the air drill, rate 60 a second.

### 2.11 `sidearm` · AGM-122 · pages 293-295 (396-398)
**Situation.** p294: 498 kt, 6080 to 6470 ft, heading 294; locked at 499 kt, 4660 ft (3640 over the ground), heading 299, 3 deg down. **SA-8** on a runway, ahead and a little right, symbol **8**. No range is ever shown. [t] 9 nm at the start, 5 at the shot; he locks you after the shot.
**Wrong**: NAV, MASTER ARM off, RWR OFF, EXP OFF, right MPCD not on EW, 82L selected. **Loaded**: SA on 1, 2, 6, 7, 82HL on 3 and 5, pod, gun.

| # | do or see | id | key | then | mistake |
|---|---|---|---|---|---|
| 1 | A/G | `agBtn` | | | |
| 2 | MENU, STRS on the left: two steps | `lB3`, `lL2` | | SA at 1 2 6 7 | |
| 3 | Right MPCD: EW | `rB3`, then right 5 `rR5`: two steps | | 8 on the outer ring | |
| 4 | RWR, ON | `rwrKnob` | | | off: no 8, no lollipop |
| 5 | EXP, AUT | `expKnob` | | EXP AUTO | |
| 6 | SEL of station 1, PRESS | `sel1` (`instr`) | | SEL 1 2 6 7, MODE AGM, SA boxed at the top right, `4 SA` on the HUD | |
| 7 | MASTER ARM, ON | `masterArm` | | | |
| 8 | HUD: 8 in a ring, short stem | look | | up is ahead | the ring is not where he stands: only which way |
| 9 | Broken circle with four ticks, low growl | look | | caged: it looks straight ahead | |
| 10 | Turn towards him | fly | | | |
| 11 | Cage/uncage, PRESS | `cageBtn` | | circle whole: it may look for itself, and hears better | shooting caged |
| 12 | High tone, circle jumps to him and stays | look | | locked, up to 5 deg off the nose (p294-img5) | |
| 13 | Trigger, SQUEEZE | `trigger` | SPACE | missile off station 1, left outer; `3 SA` | the red button drops bombs |
| 14 | Turn away | fly | | | flying on into an SA-8 |
| 15 | Dispense, AFT: chaff | `ecmDisp` (air spec) | 8 | CHF counts down | |
| 16 | He goes silent: the 8 is gone, a hit | look | | | |

--------------------------------------------------------------------
## 3. The displays

Degrees; x right, y up from the **gun cross** (the nose is 2.06 above it, `BORE`). The pilot's marker sits (alpha - 2) under it plus wind. Best pictures: CCIP p237-img4/-img2 (older letters), p243-img2, p260-img2; AUTO p257-img1, p271-img2, p256-img3; DMT p247-img3, p248-img4; rockets p277-img2/-img1; laser rockets p287-img2/-img3; gun p291-img2/-img3, p292-img1; Sidearm p294-img3/4/5.
Older screenshots (p234, 235, 237, 240) have a tape of headings and `080T`; the newer ones in A/G have three figures and a caret. Draw the newer.

### 3.1 HUD words in A/G [m]
| what | place |
|---|---|
| heading, three figures | 0, +3.5; caret +2.6 |
| T484 | right edge -3.3, +1.7 |
| height; under it R or D | right edge +5.1, +1.7 and +0.9. With HUD ALT at RDR only the one figure, `R 4400` or `D 5730`, at the upper place (p260) |
| alpha, M, G, S, bullseye | rows -5.6, -6.4, -7.1, -7.9, -8.7, right edge -3.4 |
| **L** laser | -4.9, -9.45. Steady: armed. Blinks: firing |
| MAX G | -10.2 |
| **GAUT, GCIP…** | +3.2 to +4.7, -4.8 |
| **14 RKT, 300 GUN** | +3.8 to +6.0, -5.6. Sidearm: `4 SA` at this place or a little higher, no word over it |
| **3.5 TGT** (or `19.0 WYPT W 2`) | +3.7 to +6.5, -7.1 |
| **4 SEC** | figure at +3.7, SEC ending under TGT, -7.9. Only in AUTO with a target; gone after the drop |
| clock | +3.9, -8.7 |
| heading again | +4.0, -10.9 |

### 3.2 HUD marks [m]
| mark | shape and size | place, when |
|---|---|---|
| bomb fall line, CCIP | dashes 0.6 long, gaps 0.27, thin | from the marker to the cross, leaning with the bank. Dashed with a whole cross as well |
| CCIP cross | bar 1.6 wide with a gap of 0.3 in the middle, leg 0.55 downwards, no arm up (the line is there) | point of impact; not lower than 12.6 under the gun cross. Dashed: each arm in two pieces |
| reflected cue | solid bar **2.15 wide, 0.17 thick**, on the line | only with a dashed cross: as far above it as the true point is below |
| bomb fall line, AUTO | one whole line, a little thicker (0.08), from the top edge of the glass (+4.5) to the bottom | through the target's bearing. Off the marker: steer to it |
| release cue | the same thick bar, square to the line | not there at 38, 46 or 71 s. At 5 and 4 s it stands **4.9 above the marker**, at 1 s 1.8 above it. [t] comes at 5 s and falls a degree a second; on the marker: release. (p240-img2, older, has it still at the top at 1.8 s) |
| released | **four slanted strokes** `////`, each 1.9 high, 0.7 across, 0.78 apart | middle at 0, -4.9. The guide does not say how long: [t] 3 s |
| T0, designated | diamond 0.86 across, dot in the middle | on the target. Outside or at the edge of the glass it is broken at its sides, four little angles (p243-img3, p240-img2) |
| pod's line of sight | eight-sided ring **1.3 across**, dot | alone: looks there, nothing marked (p205). With the diamond of the same width inside: designated. p271 shows the ring alone close to the drop |
| DMT | oblong **0.93 x 0.6** | TV: on the marker, then on the target. LST: a square that runs to and fro (179) |
| pull-up cue | a tray: flat 0.6, gap 0.45, flat 0.6, ends bent up by 0.3; 2.3 wide in all | under the marker, from 9 s before the set height. 2.2 and 2.8 s before it, it stood 4.7 below [c][m]: about 2 deg a second, so it is off the glass at 9 s |
| PULL UP arrow (GPWS, 159) | outline: point up, 6.1 wide at the shoulders 3.5 under the point, shaft 4.1, 9.3 long, a notch in the foot | point at the marker's height. Newer pictures: there with 3.7 s to the ground, not with 5.2 [c]: [t] at 4.5 s. Off when GPWS is not selected |
| rocket and gun ring | outer **2.5 across**, stroke 0.22, dot in the middle. Tick at 12 (0.5 long) and at 9 (0.65), slanted one at 10:30. Block 0.25 at 12, a second at the end of the thick part. Where it has run off: a thin circle | dot where they land |
| its forks | two lines from one point on the ring outwards, 0.6 long, about 12 apart either side | rockets: MIN at 67, MAX at 247 deg clockwise from 12. Gun: MIN at 54, MAX at 226 |
| gun with the rockets | plain +, arms 0.8 | the gun cross, fixed (p277-img2) |
| Sidearm | circle **2.25 across**, four ticks inwards 0.35 | 0, -2.3, fixed; that it covers the marker in p294-img4 is chance. Caged broken, uncaged whole. Locked: whole, on him, up to 4.6 to the side |
| chevrons V, W | air spec 4.5 | on warm things: one sits on the target in p277, p291, p287 |

**How the ring runs off.** The thick part goes clockwise from 12 to its end; far away it is the whole ring. Gun, p291 and p292 [m][c]: end at 206 deg with 3300 ft (+-150), at 130 with 2350 to 2700, and the forks at 226 (3600) and 54 (2000): a **straight line through the forks, 108 deg to 1000 ft**, starts at about 4800 ft. Build this law for both: `end = MIN fork + (r - MIN) * (MAX fork - MIN fork) / (MAX - MIN)`, degrees clockwise from 12, between 0 and 360 (the full ring).
Rockets with 7500 and 3500 then start at 10,000 ft. The guide's own rocket pictures do not fit those settings: 218 deg at about 3900 ft and 184 at 3600, which is the gun's slope. See Open.

### 3.3 Stores page, left MPCD (best p242-img1, p245-img1, p259-img1, p275-img1, p289-img1, p293-img1)
Units of `PAGES.strs`, 402 x 400. Stands there already: ARM/SAFE, 300, wing lines, EHPE, EVPE.
- Top row: one word for each kind of store from left to right, `82 82L 82H`, `82 12`, `20`, `10S 68S`, `10S 20A`; GUN or SA at the 5th. The chosen one boxed; GUN may be boxed besides.
- Stations: number and word, `2 82`, `2 82HL`, `2 12`, `2 20`, `7 68S`, `4 10S`, `7 20S`, `SA`: 3 at 139,141, 5 at 263,141, 2 at 97,185, 6 at 305,185, 1 at 57,232, 7 at 345,232. TPOD under the 300.
- Boxed: the stations that will release (56 x 23). MULT 2: both sides; MULT 1: one. A small triangle, point down, over the left end of the next one.
- Table: left names x 93, values 169, right names 236, figures 320; rows y 300, 313, 326, 338, 350.
  Bombs: MODE CCIP/AUTO · FUZE NIN/NTIN/TIN/OP · TGT ELEV 965 | QTY · MULT · INT. Rockets: MODE · (empty) · TGT ELEV · MAX · MIN | QTY MULT INT. Gun: MODE CCIP · TGT ELEV · MAX · MIN. Sidearm: MODE AGM only.
- Sides: WRD left 2, COOL left 4 with SA or 9M, SITE right 1, LOFT right 2 in AUTO, STEP right 4 with rockets, EW right 5. Foot TONE, clock, POS/INS.
- Counts go down after a drop (`6 RKT` on the HUD = 3 and 3 left).

### 3.4 Armament panel, instrument `arm`
| store | MODE | FUZ | QTY | MULT | INTV | SEL lit |
|---|---|---|---|---|---|---|
| MK-82, page 236 / 242 | CIP | N IN | 02 | 2 | 000 | 2 3 5 6 / 3 5 |
| MK-82, 245 and 251 | AUT | NT IN | 01 | 1 | 000 | 3 5 |
| MK-20 | CIP | OP – | 08 | 1 | 004 | 2 3 5 6 |
| GBU-12 | AUT | T IN | 01 | 1 | 000 | 3 5 |
| rockets, APKWS | CIP | – – | 04 | 2 | 000 | 3 5 |
| Sidearm | AGM | – – | 01 | 0 | 000 | 1 2 6 7 |
Gun only: the guide does not show the panel; [t] CIP, – –, 00, 0, 000, none. Untouched store: AUT, SAFE, 01, 1, 000 (p234). SEL is red-orange, brighter in the sun.

### 3.5 ODU and UFC (`oduPicture`: right column top to bottom, then left)
Bombs `QTY MULT INTV – FUZE` (230) · rockets `QTY MULT MIN – MAX` (276) · gun `– – MIN – MAX` (290) · CODE `C – – – –` (265) · ALT `:BOMB PUC :GPS :GPWS –` (236). A colon = selected. UFC: 4000, 2000, 7500, 3500, 3600, 2000 or 1688 at the right end; with ALT also ON at the left.

### 3.6 Pod page, right MPCD (best: standby p252-img2, first picture p252-img3, ready p254-img1, designated p255-img1, firing p271-img1, hit p272-img4, p288-img1; every word explained 182-185)
- Top: SAFE/ARMED · LTIP · FIRE (boxed = firing) · TRNL/LASR · SWFV. LTIP and FIRE only when ARMED. Left: CCD/FLIR · up · ZM with 1.0X beside it · down · DATA · WD/NR boxed, a small 1 under it. Right: WH, up, GN 4, down (FLIR only) · MTC · STBY/OPER. Bottom: AR/PT (boxed when tracking) · INR · clock · PIP · SLAVE (boxed in the first picture, not once TPOD is the sensor).
- Under the top row, middle: sensor and code, `INS  1688` / `TPOD 1688`; a grid reference below once designated; at the right three lines N, E, ELV 984F.
- Little filled square with a dot: where the pod looks, seen from above, middle of the page = straight down, up = ahead. It starts near the top and comes down as you fly over him.
- Cross: four arms with a gap in the middle, the length of a side arm in metres at its end (200M, 5M, 9M). Wide view: four corners round it. Tracking: a small square in the gap, arms joined to it.
- Slanted arrow with N at the left: north. Lower middle: W, marker and horizon bars; POINT or AREA left of the W, L right of it.
- Two lines at the right: HUD DES · SNWPLW · NO DES, SLV VV · TPOD DES twice. T445 and 9914; `307 / 11.4` bearing and range, `000 / 0.0` at the right.
- STBY: black, five lines: SW VER 0013, MARK VER 010, LSR VER 010, SW CHSUM OK, AC TYPE NA. Cooling: F-NOTRDY (193).
- Picture: CCD bright green, FLIR nearly black with warm things light (WH). Tank side-on 65 px of 720 wide at 5.4X and 11.4 nm, 130 at 3.0X and 3.1 nm. A hit: a big light cloud; POINT may turn to AREA.
- Undesignate goes round as on p201: TPOD DES, HUD DES, SLV VV, SNWPLW, SLV VV…

### 3.7 DMT page, left MPCD (best p246-img1/-img2, p248-img1, p249-img4)
Top row the stores, chosen one boxed. INS / TV / LST large at 60,32. Left CODE, WIDE, –, –, NITE; right 5 EW; foot clock, POS/INS. Long cross over nearly the whole page; in its gap the marker, once designated a small square. Horizon bars. Heading at the lower left, height at the lower right. Picture green, buildings light. EHSD is not a word on it: MENU first.

### 3.8 EHSD (best p248-img3, p256-img2/-img4, p265-img4)
New on ours: store row at the top; ARM and the sensor (INS, TV, TPOD) at the upper left; CODE left 1 (boxed while its code is on the ODU); **DESG** left 5, boxed, with **STP** beside it after TDC, **TGT** after slewing; bearing, miles and time to go at the upper right; between the arrows at the right W 1 or **T 0**; a diamond with a dot on the course line at its range (a circle for a waypoint).

### 3.9 EW page and lollipop: air spec 4.6, 4.7. SA-8: `8`, no hat. p293-img2: outside, by the 12 o'clock tick; nearer p294-img6: in the third band. HUD ring 1.1 across with a short stem; locked: long with a fork (p294-img5).

### 3.10 Outside
Needed in the kit: truck, tank (T-55 look, p273), row of vehicles, long building, SA-8 on six wheels (p295-img1), runway with marks, round fields; bombs leaving two at a time, cluster opening and its carpet of flashes, rockets as thick white smoke from both sides (p278-img1), explosion with dust. A tank is 20 ft: at 3 nm a speck, the pod shows him.

--------------------------------------------------------------------
## 4. Figures

| what | value | page |
|---|---|---|
| MK-82 500 lb; GBU-12 is one with a seeker | | 226, 262 |
| pull-up cue | 4000 ft MK-82, 2000 ft MK-20; shows 9 s before; pull 4 G | 236, 237, 259 |
| MK-20 fuze | PR 1.2 s, OP 4 s; INTV x 10 ft | 259 |
| dive | CCIP 45 (pictures 28-37); point blank at least 15 (picture 10); rockets 15-45; APKWS 10-45; gun 15-30 | 237, 243, 277, 287, 291 |
| hold the button | about 5 s before release | 249 |
| rocket range | MAX 7500, MIN 3500 ft | 276 |
| gun range | MAX 3600, MIN 2000 ft | 290 |
| APKWS | under 10 nm on the target, shoot at 5.5 to 5.0 nm, from 10,000 ft | 287 |
| laser code | 1688, for pod, bomb and rocket | 263, 280 |
| rockets | LAU-68 7 x 2.75 in, LAU-10 4 x 5 in Zuni (the guide has 127 and 130 mm) | 227, 274 |
| gun | 300 rounds, over 70 % RPM, 90 % from 20,000 ft | 227, 291 |
| pod | 6 to 8 min to cool; laser needs MASTER ARM, A/G, gear up, over 100 kt, a track, no SWFV | 193, 183 |
| button long | over 0.8 s; INR over 1 s | 170, 212 |
| level drops on the HUDs | 444 kt, 8540 ft: 3.1 nm · 478 kt, 8280 ft: 3.1 · 484 kt, 7480 ft: 3.0 (over the ground, slant, just after) | 250, 258, 272 |
| GBU-12 | dropped 04.02.42-43, burning 04.03.07 | 272 |

Falling without drag [c], 540 kt true, height over the target: time, angle of the point of impact under the marker, slant range.
| dive | 9000 ft | 7000 | 6000 | 5000 | 4000 |
|---|---|---|---|---|---|
| 30 | 13.4 s, 10.4 deg, 2.29 nm | 11.1, 8.7, 1.84 | 9.8, 7.8, 1.61 | 8.5, 6.9, 1.37 | 7.0, 5.8, 1.13 |
| 35 | 12.4, 9.1, 2.13 | 10.2, 7.6, 1.70 | 9.0, 6.8, 1.48 | 7.7, 5.9, 1.26 | 6.4, 5.0, 1.02 |
| 40 | 11.6, 7.9, 2.00 | 9.5, 6.6, 1.59 | 8.3, 5.9, 1.38 | 7.1, 5.1, 1.16 | 5.9, 4.3, 0.94 |
| 45 | 11.0, 6.9, 1.88 | 8.9, 5.7, 1.49 | 7.8, 5.1, 1.29 | 6.7, 4.4, 1.08 | 5.5, 3.7, 0.88 |
Level, 480 kt, 8300 ft: 22.7 s, 3.3 nm; the HUDs say 3.1 to 3.2: take 5 % off. The cross is whole when angle + alpha - 2 is under 12.6. At 540 kt and alpha 3 that is from this height over the target down: level 2200 ft, 5 deg 3300, 10: 4400, 15: 5700, 20: 7100, 30: 10,700, 40: 16,200.
A 4 G pull at 550 kt loses 1100 ft from 30 deg, 1500 from 35, 1900 from 40 [c], plus a second to begin: with 4000 set, let go at 5500 to 6000.
For the kit [t], not in the guide: rockets at 4000 ft about 2 s; APKWS from 5 nm 20 to 25 s (the pictures allow 14 to 40); Sidearm from 5 nm about 14 s; gun 3400 ft/s, 60 a second.

--------------------------------------------------------------------
## 5. Open

1. **Rocket ring.** With 7500/3500 on the page, p277-img1 and p278-img1 show the end between the forks at 3600 to 3900 ft slant, moving at the gun's rate. Either the pictures were taken with other settings or the forks do not follow them. The law of 3.2 is a guess for rockets; for the gun it fits.
2. How the ACP switches count: up is one more, down one less is likely, the guide only says "set". The order of the FUZ words too.
3. The first press of sensor select AFT from INS: TV or LST. The guide says "until TV".
4. AR on the pod page: whether the first press gives AR boxed or PT. Drill: PT.
5. GCIP goes out while the button is held in `mk82-pbd` (p243-img1/-img3 have no word there), and after the drop too: draw it so. In p257 GAUT stays.
6. How long the slanted strokes stay; whether a stick of eight needs the button held.
7. When the pull-up tray first shows on the glass (3.2), and whether PUC counts from the radar or the pressure height: p237 fits the radar.
8. A second circle, 1.3 across, without a dot, floats about in p247, p248 and p287-img2. The guide does not name it. Leave it out.
9. Range at which the Sidearm hears an SA-8, its tone names beyond "low growl" and "high-pitch". Station 1 goes first (boxed, p293).
10. GBU-12 code: DCS may have changed since 2021 (262). The drill types it in every case.
11. Keys: section 0. Nothing for five of the controls used most.
12. After `undes` at the end of a pod drill p201 goes to HUD DES first: a second press for no mark at all. The guide presses once.
13. D under the height: earlier spec, the radar altimeter gives none above 5000 ft; the guide does not explain it.
