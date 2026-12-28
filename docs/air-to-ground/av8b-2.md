# AV-8B N/A Harrier II · air to ground, part 2 · guide pages 296-385

Mavericks (infrared, laser, laser with the own pod), GBU-38 JDAM, GBU-54 laser JDAM. Part 1 (bombs, GBU-12, rockets, gun, Sidearm) is another file, `ag-spec-1.md`. The air drills are `spec.md`.
Guide = guides/av-8b/ (pNNN.jpg, pNNN-imgK.jpg). "(309)" is a guide page. [M] = measured by me on a guide screenshot. [K] = general knowledge of DCS, not in the guide: build with it, do not print it as a figure. [T] = a choice made for the trainer.

--------------------------------------------------------------------
## 1. What is in the pages, and the drill it becomes

| guide | tutorial | drill |
|---|---|---|
| 296-300 | 2.7.1 AGM-65F, its own seeker only, 20 steps | `irmv` |
| 301-310 | 2.7.2 AGM-65F slaved to the targeting pod, 40 steps | `irmv-tpod` |
| 311-316 | 2.8.1 AGM-65E, a JTAC lases, 15 steps | `lmav` |
| 317-326 | 2.8.2 AGM-65E2 / L, own pod and own laser, 39 steps | `lmv2` |
| 327-331 | 2.9.1 JDAM introduction, CAS and RCALL page explained | none: no steps. Used in section 4 |
| 332-335 | 2.9.2 A-C, F10 markers sent to the CAS page and made target points, steps 1-15 | `cas-f10` |
| 336-343 | 2.9.2 D-E, the strike on two target points, steps 16-38 | `gbu38-pp` |
| 344-349 | 2.9.3 A-C, JTAC 9-line, his record made a target point, steps 1-21 | `cas-jtac` |
| 350-356 | 2.9.3 D-E, the strike on T1, steps 22-44 | `gbu38-term`: with the terminal heading and angle, which the guide calls optional in 337 and 351 |
| 357-358 | 2.9.3 notes a-f, the JTAC's point made better with the pod | `gbu38-refine` |
| 359-370 | 2.9.4 JDAM, target of opportunity with the pod, 41 steps | `gbu38-too` |
| 371-385 | 2.10 GBU-54, pod and laser, moving target, 46 steps | `gbu54` |

Eleven drills. The two pre-planned tutorials are cut in two each because together they have about 40 presses, and the guide itself has them in parts A to E: `cas-*` ends with target points loaded, `gbu38-*` begins there. That is true to DCS: sent on the ground, the records are in T1-T4 by themselves (333, 334).
Not made: the GBU-54 on pre-planned points or with a JTAC. The guide has a diagram and no steps (372): "almost identical" to `gbu38-pp` and `gbu38-term`. Say so in a note of `gbu54`.
If they must be fewer: `gbu38-refine` into a note of `gbu38-too`, then `cas-f10` into `cas-jtac`.

--------------------------------------------------------------------
## 2. Controls

**Where it is flown.** View `fight` (assets/av8b/fight-1.jpg, the photo of p167): HUD, both MPCDs, A/G, MASTER ARM, ODU and UFC in one picture. Nearly everything can be done there. Two things cannot: the FUZ switch (only in `front`), and four of the five buttons left of the right MPCD, which are behind the caution lights (L2-L5 are in `frontR`). The zoom of the pod is there; its FLIR, FOV and track mode are on the stick anyway.

MPCD buttons, as in spec.md: side (`l`, `r`), edge (`T` left to right, `B` left to right, `L` and `R` top to bottom), number. Middle of each, px [M]:

| | front-1, left MPCD | fight-1, left MPCD | frontR-1, right MPCD | fight-1, right MPCD |
|---|---|---|---|---|
| T1-T5 | y 507; x 592 647 702 757 810 | y 748; x 518 559 600 641 681 | y 515; x 955 1019 1085 1150 1213 | y 754; x 1240 1281 1321 1361 1401 |
| L1-L5 | x 500; y 597 648 698 748 797 | x 449; y 816 854 892 929 966 | L1 a sliver at 847,632; x 843, y 692 754 815 874 | only L5: 1166,970 |
| R1-R5 | R1 hidden; x 908; y 652 (half) 703 752 801 | only R4 758,928 · R5 760,964 | x 1327; y 617 677 738 798 855 | x 1470; y 820 857 895 932 968 |
| B1-B5 | y 886; x 604 656 709 761 813 | y 1031; x 529 569 609 649 688 | y 970; x 960 1023 1087 1150 1211 | y 1035; x 1236 1275 1314 1353 1392 |

| control | id | where | key |
|---|---|---|---|
| A/G button, lights A/G in pale green | **NEW** `agBtn`, push, `watch` a lamp `agLt` | front 440,540 · fight 403,775 | none |
| MASTER ARM, up = ON | `masterArm` | fight 405,1010 · front 440,850 | none |
| FUZ switch of the armament panel, sprung, steps the window: SAFE, IN, D1, D2 | **NEW** `fuzSw`. Best a `sw` with the four words as states, so that a press sets and does not count | front 574,1005, window 578,962 | none |
| Station SEL buttons 1-7 | not needed: the button over the weapon's name on STRS does the same (296). They are cut off at the foot of `front` | – | – |
| UFC WPN | **NEW** `ufcWpn` | front 1366,620 · fight 1042,870 | none |
| UFC number keys, ENT | `ufcPad`, `ufcEnt` | front, fight (ENT 883,821) | none |
| ODU windows: right column top, middle, bottom; left column top, bottom | `odu1` `odu2` `odu3` `odu4` `odu5` | front · fight 604,571 · 605,610 · 606,648 · 478,610 · 479,648 | none |
| Bomb Pickle button, the red one on the stick, left of the trim hat | **NEW** `pickle`, push, `holdFor` 1.5 for JDAM and LJDAM only | tray "Control stick" | **RALT + SPACE** (299, 341) |
| Sensor Select Switch (SSS), the round hat at the top right of the stick: AFT, FWD, LEFT, RIGHT and pushed DOWN. Short is under 0.8 s, long over 0.8 s, DOWN is a double tap (170) | **NEW** `sss`, sprung. States `aft fwd fwdLong left right rightLong down2`, rest in the middle, words "FORWARD · long", "DOWN twice" | tray "Control stick" | none |
| AG Target Undesignate / NWS / FOV Toggle, the lower red button | `nws` exists as a held lever for taxiing. In the air it is a press. **NEW** `undes`, push, in the same tray, same button | tray "Control stick" | none given. The guide calls the binding « AG Target Undesignate/NWS/FOV Toggle » |
| Waypoint Increment button, small and black, right of the trim hat (170). Short: next waypoint. Long, over 0.8 s: target point T0 (171) | **NEW** `wpInc`, push, `holdFor` 0.8 | tray "Control stick" | none |
| Weapon Cage/Uncage button, throttle grip | `cageBtn` NEW in spec.md | quad 1243,239, about 30 px | none on these pages (part 1 or 386 may have it) |
| TDC, the big silver disc on the throttle grip: LEFT RIGHT FWD AFT slew, pushed DOWN is "Action" (172) | **NEW** `tdc` (left right fwd aft, sprung) and `tdcPress` (push) | quad 1263,320, about 75 px, or tray "Throttle" | none |
| COMMS switch on the throttle grip: FWD COMM 1, AFT COMM 2 (345; p172 writes UP and DOWN) | **NEW** `commSw`, fwd / rest / aft, sprung | under the grip, seen only in p345-img2 and p172: tray "Throttle" | none |
| Send the F10 records | not a switch: a `call`, or a push in a tray "Keyboard" | – | **RSHIFT + RALT + 8** (333) |
| COMM 1 knob, UFC frequency | `comm1Ch` | – | – |

DCS note for `tdc` (192): Special Options, "Use EASY mode TDC" must be ticked, or the TDC has to be held down while it slews. One line in a note.

**Trap.** `undes` does three things, by what the sensor in charge is (171, 223): takes a designation away; with the pod in charge and nothing designated it changes SNWPLW and SLV VV; with IRMV in charge it changes FOV, or lets go of a locked target. Make each step SET what it says, as the README asks, and let the button do nothing worse than that at other times.

**What is done before the drills start**, true for all: engine, INS and GPS aligned, HUD on, radio set, pod cooled (6 to 8 minutes after the generator, 303), bombs aligned ("a few minutes", by itself, 336).
Left MPCD on **STRS**, right on EHSD or the pod as each drill says; `irmv` and `lmav` begin on the main menu and make the student call STRS. NAV mode and MASTER ARM off everywhere, because the guide's first two steps are these.
Left out on purpose: step 12/15/16 "un-designate any previously designated target". Nothing is designated in these scenes, so DCS does not need it. The guide's "check selected sensor" steps are the look of the step before.

--------------------------------------------------------------------
## 3. The drills

`fight: 'ground'` for all with a shot. Range is held (as `closes` holds a foe) where a step has to wait for the student, and says so.

### 3.1 `irmv` · AGM-65F, its own eye · pages 296-300, 221-223

**Situation** [G, HUDs of 297-299]: over dry land, day. T 367 (S 366), 5700 ft (R 4340), heading 321, alpha 4.7. Ends at T 443, 3790 ft (R 2350), heading 323, about 1.6 deg down. Target: a **tank (T-55)** on an airfield taxiway [299-img2], 3 deg left of the nose. First at **10 nm** [T], hold at 9 until the seeker is his, then close to 6.3.
**Load** (296): GBU-12 two each on 3 and 5, IRMV on 2 and 6, pod, gun 300.
**Starts wrong**: NAV, MASTER ARM off, left MPCD main menu, FUZ SAFE, missile not selected, so not cooled.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1 | Switches | MASTER ARM, ON | `masterArm` | | STRS will write ARM at the top left | off: nothing leaves |
| 2 | Switches | A/G, PRESS | `agBtn` | | A/G lights, NAV goes out. HUD: heading becomes three figures, speed is T | in NAV no weapon is released (165) |
| 3 | Missile | Left MPCD, STRS, PRESS | `lL2` | | the wing drawing, page 4.3 | |
| 4 | Missile | IRMV, over the second button at the top, PRESS | `lT2` | | IRMV boxed twice, SEL at 2 and 6, MODE AGM, QTY 1. **STA 2 STBY TONE** at the lower left: it cools. HUD: `2 IRMV` | |
| 5 | Missile | FUZ, to **IN** | `fuzSw` in | | window `- IN`, page FUZE IN | SAFE: the missile does not fire (296) |
| 6 | Missile | STBY turns into **RDY** | look `mpcdL`, `waitFor` | | three minutes in DCS (296). Run it fast [T], and say so: select it early, on the way | uncaging too soon |
| 7 | Its eye | Cage/uncage button, PRESS | `cageBtn` | | left MPCD: the picture of the seeker, with **INS** at the top left. HUD: `2 IRMV U`, a second ring round the flight path marker | there is no button for this page on the menu (221) |
| 8 | Its eye | SSS, FORWARD, short | `sss` fwd | | INS becomes **IRMV**; on the HUD IRMV gets a box | without it the TDC moves something else. If TPOD stands there: SSS DOWN twice first |
| 9 | Its eye | Undesignate button: narrow field of view | `undes` | | the four corners go, everything 2.5 times bigger [M] | |
| 10 | Its eye | TDC: slew the cross on to the tank | `tdc` | | the picture moves; the little cross under the middle shows where the eye points off the nose | GIMBAL LIMITS flashes and it cages itself: uncage again (300) |
| 11 | Shoot | Close to under **7.5 nm** | look, `wait` range | | the tank grows out of a dot | pressing at 10 miles: it does not hold |
| 12 | Shoot | TDC, PRESS: lock | `tdcPress` | | cross closes round him. HUD: a square with four little ticks on him | no lock: slew again, press again. "Periodically" (298) |
| 13 | Shoot | **IN RNG** under the count, `6.3 TGT` | look `hudF` | | | |
| 14 | Shoot | Pickle, PRESS | `pickle` | RALT+SPACE | smoke from under the left wing (station 2), `1 IRMV`, no U, no box; left MPCD back on STRS, IRMV gone from 2, next on 6 | the trigger is for the gun and Sidewinder |
| 15 | Shoot | It flies by itself. A hit | look `hudF` | | fireball on the ground. You may turn away at once | |
| 16 | Safe again | MASTER ARM, OFF | `masterArm` | | | |
| 17 | Safe again | NAV, PRESS | `navBtn` | | | |
Note at 15: the next one needs the cage button again, then SSS FORWARD (299). Note at 12: undesignate lets go of a locked target (299).

### 3.2 `irmv-tpod` · AGM-65F shown the way by the pod · pages 301-310

**Situation** [G]: same place and tank. T 359, 6180 ft (R 4840), 12.2 nm when it is designated (307); T 421, 4990 ft at 10.5 (308); T 462, 4220 ft (R 2550), heading 323 at 6.9 (309). Start at **13 nm** [T], hold at 10.5 until the missile's picture is up.
**Starts wrong**: NAV, MASTER ARM off, FUZ SAFE, IRMV not selected. Left STRS. Right: pod page, OPER, FLIR, WH, NR, 3.2X, AR, SAFE.
**Left out**: ARMED and LASR (305, steps 22, 23) and LTIP (26, optional). An infrared Maverick needs no laser. So no L anywhere, unlike the pictures.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G PRESS (two steps) | `masterArm`, `agBtn` | | | |
| 3 | Switches | IRMV, PRESS | `lT2` | | STBY, `2 IRMV` | first of all, it needs 3 minutes |
| 4 | Switches | FUZ, IN | `fuzSw` in | | `- IN` | |
| 5 | Pod | SSS, DOWN twice | `sss` down2 | | pod page: INS becomes **TPOD** | slow taps are not a double tap: within 0.8 s |
| 6 | Pod | Undesignate button: **SNWPLW** | `undes` | | SNWPLW at the right; it looks ahead and can be slewed | SLV VV: it sticks to the flight path marker |
| 7 | Pod | SSS, AFT short: **PT** | `sss` aft | | AR becomes PT in the box at the foot | AR is for buildings, PT and MT for vehicles (305) |
| 8 | Pod | TDC: cross on the tank | `tdc` | | | |
| 9 | Pod | TDC, PRESS: designate | `tdcPress` | | a small square on him, **POINT**, TPOD DES twice, 322 / 12.2. HUD: the eight-cornered sign with a diamond and a dot in it, `12.2 TGT` | nothing to track: it falls back to AR by itself |
| 10 | Hand over | SSS, DOWN twice again | `sss` down2 | | TPOD becomes **INS**, PT unboxed, SLAVE boxed, HUD DES / SLV DES. The place is remembered | left out: the missile's eye does not go there |
| 11 | Hand over | STA 2 **RDY** | look `mpcdL`, wait | | | |
| 12 | Hand over | Cage/uncage, PRESS | `cageBtn` | | left MPCD: seeker picture, INS at the top left, already looking at the place. HUD `2 IRMV U` | |
| 13 | Hand over | SSS, FORWARD | `sss` fwd | | INS becomes **IRMV**, box on the HUD | |
| 14 | Hand over | Undesignate button: narrow | `undes` | | corners go | |
| 15 | Shoot | Close to under 7.5 nm | look, `wait` | | `7.0 TGT` | |
| 16 | Shoot | TDC: the last bit on to him | `tdc` | | pointed there is not locked on: 308 says so | |
| 17 | Shoot | TDC, PRESS: lock | `tdcPress` | | cross closes. HUD: the ticked square **inside** the eight corners | |
| 18 | Shoot | **IN RNG** | look `hudF` | | | |
| 19 | Shoot | Pickle, PRESS | `pickle` | RALT+SPACE | `1 IRMV`, left MPCD back on STRS | |
| 20 | Shoot | Watch it in the pod: a hit | look `mpcdR` | | the picture fills with hot smoke (310-img3) | |
| 21-22 | Safe again | MASTER ARM OFF; NAV | | | | |
Note (310): pressing TPOD on the menu after the missile takes the missile away again.

### 3.3 `lmav` · AGM-65E, the JTAC lases · pages 311-316, menus 345

**Situation** [G]: over the sea towards a coast with a port (Bandar Abbas), day. T 504 (S 492), 14,020 ft, heading 282, nose down: path 11 deg down [M]. Locked at 9.2 nm, 11,840 ft, T 542; fired at **7.4 nm**, 9580 ft, T 556, heading 285. Target: a **truck** in a field by the port, JTAC 210 m south-east. Start [T] level at 15 nm, 16,000 ft (his check-in says "at 16000", 313), hold there during the radio talk; the dive begins after LASING.
**Starts wrong**: NAV, MASTER ARM off, FUZ SAFE, left main menu, code of the missile **1111**. COMM 1 already on the JTAC's frequency 245.000 [as 345 step 1].

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G PRESS | `masterArm`, `agBtn` | | | |
| 3 | Missile | STRS, PRESS | `lL2` | | LMAV at stations 2 and 6, 12 at 3 and 5 | |
| 4 | Missile | LMAV, PRESS | `lT2` | | the missile's own page comes up at once: **1111** in big figures, an X, no scale: caged. STA 2 STBY. HUD `2 LMAV` | |
| 5 | Missile | FUZ, IN | `fuzSw` in | | | SAFE holds it |
| 6 | Code | CODE, PRESS | `lL1` | | CODE boxed, `C` in the ODU | |
| 7 | Code | ODU **C**, PRESS | `odu1` | | `:C` | no colon: keys go nowhere |
| 8 | Code | Type **1688** | `ufcPad` | | 1688 in the UFC window | |
| 9 | Code | ENT, PRESS | `ufcEnt` | | 1688 in big figures on the page | other code than the JTAC's: it looks for ever |
| 10 | JTAC | COMMS switch, FORWARD | `commSw` fwd | \ in DCS opens the menu too [K] | radio menu | |
| 11 | JTAC | F9 JTAC, F1 Check-in 15 min | `call` | F9, F1 | he: "type 2 in effect. Advise when ready for 9-line" | |
| 12 | JTAC | F1 Ready to copy | `call` | F1 | the 9-line: line 7 "Marked by laser, 1688" | not reading line 7: that is your code |
| 13 | JTAC | F1 Ready to copy remarks | `call` | F1 | remarks | |
| 14 | JTAC | F1 9-line readback | `call` | F1 | "readback correct" | |
| 15 | JTAC | Ask for the laser | `call` | see 6 | "**LASING**" | |
| 16 | Shoot | Turn to 282, nose down to the port | fly, look `hudF` | | | |
| 17 | Shoot | **RDY** | look `mpcdL`, wait | | 30 seconds after it was picked (311). It has been long enough by now | |
| 18 | Shoot | Cage/uncage, PRESS | `cageBtn` | | `2 LMAV U`; a dashed circle with a scale appears, the **X** wanders in it, and the same X wanders on the HUD | |
| 19 | Shoot | X turns into a **filled square** | look `mpcdL` | | it has the laser. HUD: a plain **square** on the truck, `9.2 TGT` | wrong code, or not pointed near: the X goes on |
| 20 | Shoot | Close to about **7.4 nm** | look, `wait` | | | |
| 21 | Shoot | Pickle, PRESS | `pickle` | RALT+SPACE | `1 LMAV` | |
| 22 | Shoot | It rides his laser down. A hit | look `hudF` | | | your own pod's laser does not work for this one (227) |
| 23-24 | Safe again | MASTER ARM OFF; NAV | | | | |

### 3.4 `lmv2` · AGM-65E2, your own laser · pages 317-326

**Situation** [G]: dry land, tank T-55 standing by a road at an airfield. T 455, 4630 ft (R 2470), heading 322, range 8.1 when uncaged, 7.9 when lased, fired at **7.1**, T 461, 4580 ft, level. Start at 12 nm [T], hold at 8.1 until uncaged.
**Starts wrong**: NAV, MASTER ARM off, FUZ SAFE, code 1111. Left STRS. Right pod page: OPER, FLIR, WH, NR, 7.9X, AR, SAFE, TRNL.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G | | | | MASTER ARM off also keeps the pod's laser off (183) |
| 3 | Missile | LMV2, PRESS | `lT2` | | caged page, **1111**, STBY. HUD writes `2 LMAV` for this one too (322) | |
| 4 | Missile | FUZ, IN | `fuzSw` in | | | |
| 5-8 | Code | CODE; ODU C; type 1688; ENT (four steps) | `lL1` `odu1` `ufcPad` `ufcEnt` | | 1688, the same as at the top of the pod page | |
| 9 | Pod | SSS, DOWN twice | `sss` down2 | | TPOD 1688 | |
| 10 | Pod | Undesignate button: SNWPLW | `undes` | | | |
| 11 | Pod | SSS, AFT short: PT | `sss` aft | | | |
| 12 | Pod | SAFE, PRESS: **ARMED** | `rT1` | | LTIP and FIRE appear in the top row | |
| 13 | Pod | TRNL, PRESS: **LASR** | `rT4` | | | training laser: no missile follows it |
| 14 | Pod | TDC: cross on the tank | `tdc` | | | |
| 15 | Pod | TDC, PRESS | `tdcPress` | | square, POINT, a steady **L**, TPOD DES twice; HUD sign on him, L in the left block | |
| 16 | Missile | **RDY** | look `mpcdL`, wait | | 90 seconds after it was picked (317). Faster here [T] | |
| 17 | Missile | Cage/uncage, PRESS | `cageBtn` | | `2 LMAV U`, X wandering on the HUD | |
| 18 | Laser | **FIRE**, PRESS | `rT3` | | FIRE boxed, **L blinks** on pod page and HUD. In range: IN RNG on both | not firing it: the X never stops |
| 19 | Laser | HUD: a square inside the eight corners | look `hudF` | | the missile sees the spot | |
| 20 | Shoot | SSS, FORWARD **long** | `sss` fwdLong | | right MPCD: the missile's page for 14 s, filled square in the dashed circle. Then the pod comes back | the laser goes on meanwhile |
| 21 | Shoot | Close: **IN RNG**, 7.1 | look `hudF` | | | |
| 22 | Shoot | Pickle, PRESS | `pickle` | RALT+SPACE | `1 LMAV` | |
| 23 | Shoot | Leave the laser on until it hits | look `mpcdR` | | hot smoke, POINT falls to AREA (326) | laser off or a hard turn that hides him: it misses |
| 24 | Afterwards | FIRE, PRESS: off | `rT3` | | box goes, L steady | |
| 25 | Afterwards | Undesignate button | `undes` | | sign on the HUD goes | |
| 26-27 | Afterwards | MASTER ARM OFF; NAV | | | | |

### 3.5 `cas-f10` · JDAM targets from the F10 map · pages 328-335

No shot, no foe. **Situation** [G 334, 335]: level, S 445, heading 342, over the coast; height not shown, 9700 ft [T from 339]. The four markers #TP01 to #TP04 are on the map already (332: F10, MARK LABEL, click, type `#TP01`): say so in the first note.
**Starts wrong**: left MPCD main menu, no records.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1 | Records | Left MPCD, CAS, PRESS | `lB4` | | an empty form: REQ with no number | |
| 2 | Records | Send the markers | `call` | RSHIFT+RALT+8 | REQ **251658250**, BRG 342.8, RNG 21.644, ELEV 51. USE appears at the lower left. It is the last of four | done on the ground they go into T1-T4 by themselves, and you are finished. In the air you do it by hand (333) |
| 3 | Records | RCALL, PRESS | `lB2` | | list: 1 to 4 with numbers, a star at 4, no T behind any | |
| 4 | Records | CAS, PRESS | `lB4` | | form again | |
| 5-6 | Point 2 | Arrow up, twice (two steps) | `lL2` | | 251658249, then **251658248** | |
| 7 | Point 2 | USE, PRESS | `lB1` | | UFC waits for a number | |
| 8 | Point 2 | Type **2** | `ufcPad` | | | the number is the target point, not the record |
| 9 | Point 2 | ENT | `ufcEnt` | | **ACTIVE** behind the REQ number | |
| 10 | Point 3 | Arrow down | `lL3` | | 251658249, no ACTIVE | |
| 11-13 | Point 3 | USE; type 3; ENT | `lB1` `ufcPad` `ufcEnt` | | ACTIVE | |
| 14 | Check | RCALL, PRESS | `lB2` | | T2 behind the second, T3 behind the third | |
| 15 | Check | MENU (the button under the clock) | `lB3` | | | |
| 16 | Check | EHSD, PRESS | `lL4` | | comes up on its DATA page, DATA boxed | |
| 17 | Check | DATA, PRESS: box off | `lL4` | | the map; triangles with 2 and 3 | |
The guide does all four. Two are enough to learn it, and they are the two the next drill bombs. Note at 13: 1 and 4 go the same way.

### 3.6 `gbu38-pp` · two JDAMs, two points, one press · pages 336-343

**Situation** [G]: level, S 494, 9710 ft (D 9680), heading 326, over farmland. T2 at 320 / 10.5 nm to begin with, T3 behind it. Targets: two **ammunition bunkers** [342]. Released at T2 = 4.5 nm, T3 = 5.0 behind.
[M] from the RCALL page: T3 lies **1.80 nm from T2 on 045**. Seen from the south-east that is about 19 deg to the right of T2 at release.
**Starts wrong**: NAV, MASTER ARM off, J82 not selected, fuze SAFE. Left STRS, right EHSD, SCL 13, waypoint W 1. T1-T4 loaded on the ground (333 step 6).
EHSD on the **right** display here: its upper right button, needed in step 13, is behind the caution lights on the left one. The guide has it on the left, DCS allows either.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G | | | | |
| 3 | Bomb | J82, PRESS | `lT1` | | J82 boxed, station 2 boxed, SEL 2 3 5 6, MODE AUTO. HUD `GAUT`, `4 J82` | |
| 4 | Bomb | UFC WPN, PRESS | `ufcWpn` | | ODU: TGTS TERM FUZE | |
| 5 | Bomb | FUZE, PRESS | `odu3` | | :FUZE, SAFE, INST, left D1 | |
| 6 | Bomb | INST, PRESS | `odu3` | | :INST, panel `- IN` | left at SAFE: a dud |
| 7 | Bomb | FUZE, PRESS: back | `odu1` | | TGTS TERM FUZE | |
| 8 | Targets | TGTS, PRESS | `odu1` | | :TGTS 1 2, left 3 4 | |
| 9 | Targets | 2, PRESS | `odu3` | | :2 | |
| 10 | Targets | 3, PRESS | `odu4` | | :3 | |
| 11-12 | Targets | TGTS, PRESS, twice | `odu1` | | 5 6 7 8, then 9 X and EXIT | |
| 13 | Targets | EXIT, PRESS | `odu5` | | back | |
| 14 | Point | EHSD, arrow up, HOLD over 0.8 s | `rR2`, `holdFor` | | ODU: WYPT MKPT TGPT, left NSEQ TOT | short: only the next waypoint |
| 15 | Point | TGPT, PRESS | `odu3` | | :TGPT | |
| 16-17 | Point | Type 2; ENT | `ufcPad` `ufcEnt` | | T 2 between the arrows | |
| 18 | Point | DESG, PRESS | `rL5` | | DESG boxed, STP beside it; two bars before the triangles. HUD: the circle, the dot, `N23`, `TGT` | without it no circle, no range |
| 19 | Attack | Turn until the **dot** is in the middle | fly, look `hudF` | | dot left of the middle: turn left. Level | chasing T3's bar: one heading does for both |
| 20 | Attack | The bow shrinks to the lower triangle: **IN RNG** | look, `wait` | | 2 turns big, the 3 still small. A figure appears under it: 41 | the figure is per cent of the way to the best place |
| 21 | Attack | Wait: 3 big too, figure near **100** | look, `wait` | | 95 | nothing drops by itself, unlike the MK-82 in AUTO |
| 22 | Attack | Pickle, HOLD | `pickle`, 2.5 s for two | RALT+SPACE | 1.5 s: first bomb, `3 J82`, the 2 gone. A second later the other, `2 J82`, four slanted strokes. Triangle, bow and TGT go | a tap: nothing |
| 23 | Attack | Both bunkers | look `hudF` | | two hits | |
| 24 | Afterwards | DESG, PRESS: off | `rL5` | | box goes | |
| 25-26 | Afterwards | MASTER ARM OFF; NAV | | | | |

### 3.7 `cas-jtac` · 9-line from the JTAC · pages 344-349

No shot. **Situation** [G 346]: over cloud, 15,820 ft, 369 kt (S 461), heading 278, -600 FPM, NAV mode. Target 284.1 / 10.869 nm. COMM 1 on 245.000 (345 step 1, done).
**Starts wrong**: left MPCD main menu, no record.

| # | group | does or sees | id | key | what changes |
|---|---|---|---|---|---|
| 1 | Radio | COMMS switch, FORWARD | `commSw` fwd | | menu COMM1 |
| 2 | Radio | JTAC - Axeman11 | `call` | F9 | |
| 3 | Radio | Check-in 15 min | `call` | F1 | "type 3 in effect. Advise when ready for 9-line" |
| 4 | Radio | Ready to copy | `call` | F1 | the 9-line, "advise when ready for remarks and further talk-on" |
| 5 | Radio | Ready to copy remarks | `call` | F1 | "use GBU-38" |
| 6 | Radio | 9-line readback | `call` | F1 | "PLAYER: 23, DQ083998", "readback correct", "CLEARED TO ENGAGE" |
| 7 | Record | **MSG** on the HUD | look `hudF` | | over the alpha |
| 8 | Record | CAS, PRESS | `lB4` | | REQ 271062470, no ACTIVE |
| 9 | Record | Read it: VEHCL, 1 VEHICLES ON A FIELD, ELEV 24, friends SE 789 | look `mpcdL` | | lines 4, 5, 8 of what he said |
| 10 | Point | USE, PRESS | `lB1` | | |
| 11-12 | Point | Type 1; ENT | `ufcPad` `ufcEnt` | | ACTIVE |
| 13 | Point | RCALL, PRESS | `lB2` | | T1 behind the record |
| 14-15 | Point | MENU; EHSD | `lB3` `lL4` | | the DATA page, T 1 |
| 16 | Point | DATA, PRESS: off | `lL4` | | map |
Mistakes to warn of: no answer = wrong frequency; line 8, friends 800 m away, so read before you drop; USE not pressed: the figure goes nowhere.
The radio menu: README `menus`, one act a row. Words exactly as p345; the wingman and ATC rows (F1-F5, F8) stand there too.

### 3.8 `gbu38-term` · JDAM from the side you choose · pages 350-356, 337

**Situation** [G 353]: 16,110 ft, T 468 (S 466), heading 279, T1 at 284 / 10.1 nm, over cloud with sea below. Down to 13,230 ft, T 533, heading 284 at release, **5.7 nm**. Target the JTAC's truck; you do not see it: `gone` is known by the time and the black smoke when you are over it (356).
**Starts wrong**: NAV, MASTER ARM off. J82 selected, fuze IN (done in 3.6), T1 loaded. Left STRS, right EHSD on W 1, SCL 25. Terminal numbers empty, indicator N.

| # | group | does or sees | id | what changes | mistake |
|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G | | `GAUT 4 J82` | |
| 3 | Target | WPN | `ufcWpn` | TGTS TERM FUZE | |
| 4-5 | Target | TGTS; 1 | `odu1` `odu2` | :1 | |
| 6-8 | Target | TGTS; TGTS; EXIT | `odu1` `odu1` `odu5` | | |
| 9 | From the side | TERM, PRESS | `odu2` | :TERM HDG ANG | |
| 10-12 | From the side | HDG; type **270**; ENT | `odu2` `ufcPad` `ufcEnt` | 270 | the way the bomb flies, not where it comes from. West: away from the JTAC |
| 13-15 | From the side | ANG; type **45**; ENT | `odu3` `ufcPad` `ufcEnt` | 45, INV in the left column | |
| 16 | From the side | TERM, PRESS: back | `odu1` | | |
| 17 | Point | EHSD, arrow up, HOLD | `rR2` | | |
| 18-20 | Point | TGPT; 1; ENT | `odu3` `ufcPad` `ufcEnt` | T 1 | |
| 21 | Point | DESG | `rL5` | circle, `N 1`, bar before T1 is red | |
| 22 | From the side | Cage/uncage, PRESS | `cageBtn` | **N becomes T**, the bar turns green [M] and shorter | left at N: heading and angle are ignored |
| 23 | Attack | Dot in the middle, level | fly | | |
| 24 | Attack | IN RNG, figure near 100 | look, wait | `5.7 TGT`, 92 | |
| 25 | Attack | Pickle, HOLD 1.5 s | `pickle` · RALT+SPACE | `3 J82`, slanted strokes, `WYPT T 1` | |
| 26 | Attack | One minute of flight. A hit | look | | |
| 27 | Afterwards | DESG, off | `rL5` | | |
| 28 | Afterwards | MASTER ARM OFF | | | |
p351 prints 300 in the map and 270 in the text and on the UFC: use **270**.

### 3.9 `gbu38-refine` · the JTAC's point, made better with the pod · pages 357-358

**Situation** [G]: clear air now. T 515 (S 442 at the start, 12.5 nm on 283), 13,490 ft, heading 282. T1 selected and designated, J82 selected, fuze IN, A/G on. The pod in OPER, FLIR, WH, NR 4.9X, AR, LASR.
**Starts wrong**: MASTER ARM off; the pod not in charge; T1 lies 15 m beside the truck [T, or there would be nothing to mend].

| # | does or sees | id | what changes |
|---|---|---|---|
| 1 | MASTER ARM, ON | `masterArm` | |
| 2 | SSS, DOWN twice | `sss` down2 | pod page comes up on the right by itself (170): TPOD, **MAP DES / SLV DES**, SLAVE boxed: it looks at T1 |
| 3 | The truck, a little beside the cross | look `mpcdR` | |
| 4 | SAFE, PRESS: ARMED | `rT1` | |
| 5 | TDC: cross on the truck | `tdc` | |
| 6 | TDC, PRESS | `tdcPress` | AREA, L, **TPOD DES** twice, AR boxed |
| 7 | SSS, FORWARD short: laser range | `sss` fwd | height and range right to the foot |
| 8 | WP increment button, HOLD over 0.8 s | `wpInc` | T 1 becomes **T 0** on the EHSD, `0` behind the N |
| 9 | Dot in the middle | fly | |
| 10 | IN RNG, near 100 | look, wait | |
| 11 | Pickle, HOLD 1.5 s | `pickle` · RALT+SPACE | |
| 12 | A hit, in the pod | look `mpcdR` | |
| 13 | DESG, off | `lL5` | |
| 14 | MASTER ARM, OFF | `masterArm` | |
Left MPCD on EHSD, SCL 25. Mistake: forgetting step 8. The bomb then still has the old point T1.

### 3.10 `gbu38-too` · JDAM on what the pod finds · pages 359-370

The drill that teaches how to wake the pod. **Situation** [G]: T 351, 6366 ft, heading 307, target on 310 / 12.1 nm, by an airfield; T 467, 6030 ft (R 4760), heading 311 at 5.5; released at **4.4 nm**, T 473. Target: a **sandbagged bunker** (Sndbx, 360, 363). Level all the way; the speed has to come up to 470, or the bomb reaches only 3.8 nm (section 5). Hold at 9.6 nm until T0 is set.
**Starts wrong**: NAV, MASTER ARM off, J82 not selected, fuze SAFE. Left STRS, right main menu. Pod STBY and cooled.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G | | | | |
| 3 | Bomb | J82 | `lT1` | | | |
| 4-7 | Bomb | WPN; FUZE; INST; FUZE | `ufcWpn` `odu3` `odu3` `odu1` | | `- IN` | |
| 8 | Pod | Right MPCD, TPOD, PRESS | `rR3` | | black, five lines of versions, STBY at the lower right | |
| 9 | Pod | STBY, PRESS: **OPER** | `rR5` | | it un-stows: a picture, CCD, WD, 1.0X | F-NOTRDY on it: still cooling (193) |
| 10 | Pod | SSS, DOWN twice | `sss` down2 | | TPOD | |
| 11 | Pod | Undesignate: SNWPLW | `undes` | | | |
| 12 | Pod | SSS, RIGHT **long**: FLIR | `sss` rightLong | | darker, WH and GN at the right | short only turns black and white round |
| 13 | Pod | SSS, LEFT short: NR | `sss` left | | the corners go, six times bigger | |
| 14 | Pod | Zoom up to about 5.5X | `rL2` (frontR) | | figure beside ZM | |
| 15 | Laser | SAFE, PRESS: ARMED | `rT1` | | LTIP FIRE | |
| 16 | Laser | TRNL, PRESS: LASR | `rT4` | | | |
| 17 | Target | TDC: cross on the bunker | `tdc` | | AR is right for what stands still | |
| 18 | Target | TDC, PRESS | `tdcPress` | | AREA, L, TPOD DES twice | |
| 19 | Target | SSS, FORWARD short: laser range | `sss` fwd | | | the guide: optional in the steps (364), "required for TOO mode" (327). So do it |
| 20-21 | Target | Left MPCD, MENU; EHSD | `lB3` `lL4` | | DESG boxed by itself | |
| 22 | Target | WP increment, HOLD over 0.8 s | `wpInc` | | **T 0**, a triangle and a red bar. HUD: circle, `N0` | not done: no circle |
| 23 | Attack | Dot in the middle, level, 470 kt | fly | | | |
| 24 | Attack | IN RNG, figure near 100 | look, wait | | 25 at 5.5 nm, 94 at 4.6 | too late: it counts down again, 87 at 4.3 |
| 25 | Attack | Pickle, HOLD 1.5 s | `pickle` | RALT+SPACE | `3 J82`, strokes; TGT and IN RNG stay, the next could follow | |
| 26 | Attack | A hit, in the pod | look `mpcdR` | | | |
| 27 | Afterwards | DESG, off | `lL5` | | | |
| 28 | Afterwards | MASTER ARM OFF | | | | |
N stays N: no terminal heading in this one (360).

### 3.11 `gbu54` · the one that follows the laser · pages 371-385

**Situation** [G]: T 481, 6451 ft, heading 306 turning to 320; target on 318 / 10.9 nm; T 498 at 7.8 (6270 ft); released at **5.3 nm**, T 506, 6200 ft (R 4710). Target: a **BTR-80 driving**. [M] from the pod's grid figures: **11 kt, heading 283** (90 m in 16 s, 375 m in 68 s), so nearly along your path, a little left.
**Starts wrong**: NAV, MASTER ARM off, J82L not selected, bomb code 1111. Fuze IN. Left STRS, right pod page OPER, FLIR, WH, NR 4.7X, AR, SAFE, TRNL. Hold at 9.7 until step 18 is done.

| # | group | does or sees | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
| 1-2 | Switches | MASTER ARM ON; A/G | | | | |
| 3 | Bomb | J82L | `lT1` | | `4 J82L` | |
| 4-5 | Code | MENU; EHSD | `lB3` `lL4` | | | |
| 6-9 | Code | CODE; ODU C; 1688; ENT | `lL1` `odu1` `ufcPad` `ufcEnt` | | 1688, as on the pod page | |
| 10-11 | Pod | SSS DOWN twice; SNWPLW | `sss` `undes` | | | |
| 12 | Pod | SSS, AFT: PT | `sss` aft | | | AR: the cross stays on the road, he drives off |
| 13-14 | Pod | ARMED; LASR | `rT1` `rT4` | | | |
| 15 | Target | TDC: cross on the BTR | `tdc` | | he moves: lead a little | |
| 16 | Target | TDC, PRESS | `tdcPress` | | square, POINT, TPOD DES | |
| 17 | Target | WP increment, HOLD | `wpInc` | | T 0, circle. But the pod now looks at T0: **MAP DES / SLV DES**, SLAVE boxed, and he drives out of the cross | thinking that was all |
| 18 | Target | TDC back on to him, PRESS (two steps if it is not clear in one) | `tdc`, `tdcPress` | | POINT again, STP becomes **TGT** beside DESG. The bomb goes for TGT first (380) | |
| 19 | Laser | FIRE | `rT3` | | boxed, L blinks | |
| 20 | Attack | Dot in the middle, level | fly | | on the HUD circle and eight corners drift apart: circle T0, corners the BTR | steering by the circle |
| 21 | Attack | IN RNG, near 100 | look, wait | | 95 at 5.3 | |
| 22 | Attack | Pickle, HOLD 1.5 s | `pickle` | RALT+SPACE | `3 J82L` | |
| 23 | Attack | Laser on until it hits | look `mpcdR` | | about 40 s | off: it falls on T0, where he was |
| 24 | Afterwards | DESG, off | `lL5` | | | |
| 25 | Afterwards | FIRE, off | `rT3` | | | |
| 26 | Afterwards | Undesignate | `undes` | | | |
| 27 | Afterwards | MASTER ARM OFF | | | | |

--------------------------------------------------------------------
## 4. Displays

### 4.1 HUD in A/G, all of these weapons [M]
Degrees from the **gun cross**, right and up positive, as in spec.md 4.2; the flight path marker is again (alpha - 2.0) under the cross. Pixels to a degree: 367-img2 44.3 · 383-img2 44 · 340-img1 44 · 341-img3 40 · 298-img6 48 · 309-img4 42.8 · 314-img1 34.7 · 339-img2 36.4.

As in A/A except:
- **Speed has a T in front**: `T467`, true airspeed; right edge at -3.1, +1.5. In NAV it is the plain figure (346).
- Under the heading caret a short upright stroke: where to steer. It stands **0.2 deg of glass for each degree** the point lies off the nose [M, five pictures], 0.5 high, at the caret's height. Far off (16 deg, 315) it stops at the left with the bearing under it, `269`.
- S (ground speed), and the clock, are there as in NAV. FPM is not.
- Left rows: alpha -5.4, M -6.15, G -6.9, S -7.6, bearing/range -8.35, **L** -9.1 at x -4.5, MAX G -9.8. `MSG` stands one row over alpha, -4.65.
- Right rows: **-4.65** count and name of a missile, or `GAUT` / `RAUT` for a bomb; **-5.4** `IN RNG` for a missile, `4 J82` for a bomb; **-6.15** `IN RNG` for a bomb; **-6.85** `6.3 TGT` or `22.8 WYPT W 2`; **-8.25** clock; heading -10.5.
- GAUT when the height comes from the GPS, RAUT from the radar altimeter (234): RAUT in 366-368 and 381-384 at R 4170 to 4830, GAUT over 5000 ft.
- **Waypoint**: a plain circle, radius **0.61**, on the ground where the waypoint is. Checked on three pictures: it lies where 22.8 nm and 3 deg left has to be. It is in every picture with W 1 or W 2 and is no part of the weapon. In TOO it is T0.
- The small V and W marks are the hot spot detector, spec.md 4.5.

| sign | shape and size | place | when | picture |
|---|---|---|---|---|
| Maverick on the marker | a second ring, radius 0.32, round the marker's own 0.18 | on the flight path marker | IR Maverick uncaged, nothing designated | 298-img3 |
| `2 IRMV` / `2 IRMV U` / IRMV boxed | box 1.75 x 0.76 round the name only | count +4.1, box +4.55 to +6.3, U +6.65 | caged / uncaged / the missile is the sensor in charge | 298-img6 |
| IR lock | square 0.73, a tick of 0.13 inwards from the middle of each side, empty middle | on the target | locked | 298-img6 |
| Laser Maverick looking | X, 0.75 | wanders: seen 2.9 left, 3.7 over the marker (322), 2.9 left, 1.1 over it (314) | also caged it stands there (314) | 314-img3 |
| Laser lock | plain square 0.6 | on the spot | locked | 314-img1 |
| Pod designation | regular eight corners, flat at the top, 1.18 across, a diamond in it that touches the four flats, a dot | on the target | TPOD DES | 308-img4 |
| Pod and missile | the square inside the eight corners | | both | 309-img4, 323-img2 |
| Designated point without pod (DESG STP) | only the four corners of a diamond, 1.4 across, each a chevron 0.5 wide and 0.22 high, and a dot | on T1, T2 | after DESG | 339-img2, 353 |

IN RNG: IRMV shown at 6.9 and 6.3 locked; LMV2 at 7.9 with the laser on, not at 8.1. Without a lock never. LMAV (E): **not** shown at 9.2 and not at 7.4, one moment before it is fired. Leave it out there.

### 4.2 HUD, JDAM [M: 367-img2, 383-img2, 340-img1, 339-img2, 353, 354]
| sign | shape | place |
|---|---|---|
| range circle | thin, radius **2.38** | middle at 0, **-0.62** |
| steering dot | filled, radius 0.155 | at the height of the middle; **0.1 deg sideways for each degree** the target lies off the track, stops at the rim (338: 26 deg off, on the rim) |
| maximum range | triangle, point up, 0.57 wide, 0.6 high, tip at 2.46 from the middle | 6 o'clock, always |
| minimum range | the same triangle, tip to the circle | at angle **180 x Rmin / Rmax** from 12 clockwise: 37 deg (J82L), 39 (J82), 49 to 56 (from high, terminal on) |
| range bow | thick, 0.08, at radius **2.12**, from 12 o'clock clockwise; at both ends a stroke from 2.1 to 2.65 | ends at **180 x range / Rmax**. From 2 x Rmax on there is no bow at all, only the circle (365, 366, 338) |
| N or T, then the targets | N/T tall, 0.69, at x -0.57; targets from x 0, 0.47 apart, nearest first | y -4.1. **Small** 0.43 while out of range, **big** 0.66 in range, feet on one line. A dropped one goes |
| per cent | figures 0.48 high | 0, -5.45, only in range |
| release strokes | four, slanted, from y -4.0 to -6.0, 0.8 apart, the foot 0.8 further left | right after a bomb has left (341-img3, 354, 368-img3). How long is not told: 2 s [T] |

Checked against the second line of the EHSD block (range minus Rmax): the bow's law holds in ten pictures within 2 %.
**Per cent** [M, fits seven pictures within 5]: `100 - 100 x |R - 0.76 Rmax| / (0.24 Rmax)`, not under 0. So it falls again when you wait too long.
After the last chosen target is bombed: bow and minimum triangle go, circle, dot and lower triangle stay, TGT becomes `WYPT T 1`. In TOO they all stay, for the next bomb.

### 4.3 MPCD pages
Fractions of the glass from its top left corner [M]. The words by the buttons always stand at the same places: top and foot x .17 .33 .50 .66 .82, y .03 and .96; sides y **.19 .34 .49 .64 .79**, x .025 and .97, written downwards letter under letter. A box round a word = on. Clock at the foot, third place: that button is MENU on every page.

**Menu** (303-img1): top BIT, –, VREST; left HUD STRS DMT EHSD FLIR; right ENG CONF TPOD IFF EW; foot COMM SDAT EMER CAS CARD.

**STRS** (296-img2, 336-img1, 317-img1): top row the loads: `12 IRMV – – GUN`, `J82 – – – GUN`. Right SITE, LOFT (bombs only), STEP at R4, EW at R5; left WRD at y .33. `ARM` or SAFE .13,.14. Box with 300 at .51,.21, TPOD under it .257. Wing lines slanting down from it with the loads: stations 3, 5 at .36 and .66,.33; 2, 6 at .26 and .76,.44. The next one to go is boxed. `GPS EHPE 5FT` / `EVPE 11FT` .51,.58. Block: MODE .24, value .44, QTY .62, value .81, at y .725; FUZE, MULT .762; for a bomb TGT ELEV and INT .80. With a missile `STA 2 / STBY or RDY / TONE` at x .184, y .865 .905 .945. Nothing chosen: MODE ----, no FUZE.
Armament panel (296-img2): MODE `AGM` or `AUT`, FUZ `- IN`, QTY 0 1, MULT 1, INTV 0 0 0, SEL lit at every station with that load.

**IRMV** (308-img1 wide with INS, 309-img3 narrow and locked, 222): green picture. Top `12 [IRMV] – – GUN`. Sensor INS or IRMV larger at .13,.09. Left FOV L1, SHIP L5; right STEP, EW; foot `STA 2 RDY PLTY` at x .18, clock, TBST, POS/ING.
**White** cross: middle .50,.494; across from .10 to .90, down from .09 to .90; gap of 0.08 wide and 0.06 high round the middle, **closed to under 0.01 when locked**. Rungs under it at y .577 .646 .715, x .42 to .58: 5, 10 and 15 deg down. Little cross, 0.14 x 0.14: where the eye points off the nose, on the same scale, about 0.014 a degree (222). Four corners .30/.29 to .70/.70 only in the wide field: that is what the narrow one shows, so narrow is **2.5 times** larger.
`GIMBAL LIMITS` flashes on it (300); no picture, place open.

**LMAV, LMV2** (311-img2 caged, 314-img4 looking, 324-img3 locked): black. Code in big seven-stroke figures .35 to .62, y .075 to .21, thick, yellow-green. Left CODE L1 (boxed while it is being typed), WIDE L2. Right STEP, EW. `STA 2 RDY TONE`.
Caged: an X of 0.05 in the middle and nothing else. Uncaged: dashed circle, middle .494,.488, radius .22, dashed cross through it, rungs at y .343 .415 .562 .636, x ±.04, a short dash at y .79. The X wanders in the circle; lock: a filled square 0.02 with a dark dot, where the target lies off the nose.
After SSS FORWARD long: on the **right** MPCD, 14 s.

**TPOD** (323-img1 firing, 303-img3 CCD, 303-img2 STBY, 357-img2 slaved, 326 area).
Top SAFE – – TRNL SWFV; armed: ARMED LTIP FIRE LASR SWFV. Left FLIR or CCD L1; arrow, ZM, arrow L2 to L3 with `7.9X` at .098,.43; DATA L4; NR or WD boxed L5, `1` under it. Right WH or BH (FLIR only) L1; arrow, GN, arrow with 4 (FLIR only); MTC R4; OPER or STBY R5. Foot AR PT or MT (boxed while tracking), INR, clock, PIP, SLAVE (boxed while slaved).
`TPOD 1688`, or INS, or TV: .352,.131. Once designated: grid .46,.181; latitude, longitude, ELV at x .805, y .127 .179 .227. `IN RNG` .86,.35.
Cross, middle .491,.50: tracking arms .055 to .175 long from it; looking about, arms out to .255, and corners .36/.365 to .62/.645 in WD. Track box 0.05 with PT; none with AR. Yardstick `4M` at .65,.47.
**The yardstick** [M, seven pictures]: metres = **4.0 x range in nm / zoom** in NR, about 25 x range / zoom in WD. An arm of the cross is that long: so the size of the target in the picture follows.
POINT or AREA .39,.722; W .49,.733; horizon .336 to .644, y .785; marker y .813; L .63,.724; two lines of status .77, y .724 and .772; T457 .208,.819; bearing / range .171,.867; own height .887,.822; `000 / 0.0` .813,.872. North arrow .25,.35.
Small filled square: from above, where the pod looks: middle = straight down, top = ahead (189). At 10 nm at .48,.14, it comes down to the middle as you fly over.
States: SNWPLW alone · HUD DES alone · TPOD DES / TPOD DES · HUD DES / SLV DES · MAP DES / SLV DES · NO DES / SLV VV.
Laser is refused (183) with SWFV on, under 100 kt, nothing tracked, MASTER ARM off, not A/G, gear down: say which. CCD: lighter, flat green. FLIR WH: nearly black ground, bright vehicle.

**CAS** (334-img3, 346-img3) top SAVE ARON PCLR BMODE FTEXT; left NETS, up arrow L2, down arrow L3; right DSR R2, SEND R3, DPIP R4, EW R5; foot USE, RCALL, clock, CAS boxed. USE is missing while there is no record. Rows from y .10 every .034: `REQ 251658247 ACTIVE`, 1 IP, 2 BRG, POSB, 3 RNG … NM, POSR, 4 ELEV … FT, 5 DESC, text, 6 L/L two lines, 7 MARK, 8 FRND, 9 EGRS (brighter), 13 RMKS .685, 14 TOT .79, RTIME, FAC. Numbers x .10 to .14, names .16, values from .28.
**RCALL** (334-img4): foot RCALL boxed, clock, CAS boxed. Heads REQ# UTM TIME, rows 1 to 18 `CAS`; star before the current one; T1 behind the time.

| record | BRG / RNG at 334 | ELEV | point |
|---|---|---|---|
| 251658247 | 329.7 / 18.469 | 27 | N42°14.101 E041°51.715 |
| 251658248 | 333.9 / 19.537 | 20 | N42°15.500 E041°53.103 |
| 251658249 | not shown | not shown | 37T GG 40341 84840 |
| 251658250 | 342.8 / 21.644 | 51 | N42°18.079 E041°56.860 |
| 271062470 | 284.1 / 10.869 | 24 | N27°07.058 E056°04.495, 40R DQ 08311 99802 |

**EHSD** (383-img1, 338-img2, 335 DATA) left CODE WIDE MAPM DATA DESG; without a weapon TCN AWLS MAPM DATA DESG (335). Right WYPT boxed, arrow R2, `T 0` between, arrow R3, blank, DCTR R5. `ARM`, under it the sensor INS or TPOD, .10,.114 and .167. Top right bearing, range, time to the chosen point. Foot SCL (boxed AUTO when it scales by itself), MKO, clock, POS/INS. Scales seen 5, 13, 25.
DESG boxed with **STP** (the point) or **TGT** (the pod's cross) beside it at .06,.80. Point: triangle with a dot and its number over it; designated: a diamond round it.
**LAR bar**: a double line with a cross stroke at each end on the line from the target towards you, from Rmin to Rmax. **Red with N, green with T** [M, all sixteen pictures agree; the guide does not say it. The green ones are also the pre-planned points, the red ones the pod's, but 358 is a pod point with T, and green]. One for every chosen target.
Block at the lower right: point and range; range minus Rmax (minus = inside); a time; time of day plus that time.
DATA page (335, 349): red letters on a red-dotted rose, the point in the middle.

### 4.4 ODU
WPN with a JDAM: right TGTS TERM FUZE, left blank. FUZE: `:FUZE SAFE INST`, left D1. TGTS: `:TGTS 1 2`, left 3 4; again: 5 6, left 7 8; again: 9 X, left blank EXIT. TERM: `:TERM HDG ANG`, left blank INV. Long press on the EHSD arrow: WYPT MKPT TGPT, left NSEQ TOT. CODE: `C` top right, the rest blank. A colon = chosen.

--------------------------------------------------------------------
## 5. Figures

| what | value | from |
|---|---|---|
| IR Maverick cooling | 3 minutes | 296 |
| laser Maverick, gyros | E 30 s, E2 and L 90 s | 227, 311, 317 |
| IR lock | under 7.5 nm | 298 |
| fired at | IRMV 6.3 and 6.9 · LMAV 7.4 · LMV2 7.1 nm | HUDs 298, 309, 315, 325 |
| Maverick page after SSS FWD long | 14 s | 324 |
| Maverick flight | under 45 s from 6.8 nm (just off the rail at 04.02.09, smoke at 04:02:52, 310). Take **35 s** | [M], [T] |
| code | 1688; missile and bomb come with 1111 | 312, 311 |
| long and short press | 0.8 s | 170 |
| pickle for a JDAM | hold about 1.5 s, then one a second | 341 |
| JDAM published range | 15 nm: a book figure, do not use it in the drill | 327 |
| Rmin | 1.45 nm (J82L), 1.3 (J82) at 6000 ft | [M] |
| Rmax J82, 6000 ft | 351 kt 3.8 · 417 4.4 · 433 4.8 · 467 5.9 · 472 6.0 nm | EHSD 365-368 |
| Rmax J82L, 6300 ft | 485 kt 6.3 · 489 6.5 · 491 6.6 · 497 6.8 · 505 6.9 | EHSD 380-384 |
| Rmax J82 with T | 9700 ft 494 kt 5.6 · 10,000 ft 496 kt 6.0 · 16,110 ft 465 kt 6.0 · 13,230 ft 533 kt 7.4 | EHSD 339-354 |
| best place | 0.76 Rmax: 4.5, 5.3, 5.6 nm | [M] |
| time in the EHSD block, in range | 4.6 nm 46 s · 5.3 49 s · 5.4 53 s · 5.5 58 s · 5.7 61 s; farther out 74 to 87 s | 338-384 |
| LJDAM flight | from 5.3 nm less than 42 s: dropped after 04.03.55, smoke at 04:04:37 (384, 385). Take 40 s; J82 the same, `gbu38-term` 55 s | [M], [T] |
| pod cooling | 6 to 8 minutes | 193, 303 |
| zoom seen | 1.0X WD; 3.2 4.7 4.9 5.4 5.5 7.9X NR | 303-378 |
| records, points | 18 records, T1 to T9 and TX, T0 for the pod | 329 |
| JTAC | UHF 245.000 | 345 |
| BTR | 11 kt on 283 | [M] |
| Mavericks leave from | station 2, left outer pylon but one: `side: -1` | 296, 299, 310 |

`fly` in a minute: hold ranges as given, 7 to 8 nm a minute at these speeds. Hold until the switches are done, then let it run.

--------------------------------------------------------------------
## 6. Open

- **Order in which a JDAM's stations empty** after 2. The boxed one is 2; which side is next is not shown. 6 is a fair guess [T].
- **IRMV page and pod page together.** 308 and 310 say the Maverick's picture replaces the pod's and that both cannot show at once; 221 says it comes on the left MPCD, all its pictures are the left one, and 308-img3 shows the pod's page at 04:02:06, slaved, with the missile uncaged at 04:02:03 (309). Drawn here: left the missile, right the pod, slaved. Do not repeat the guide's sentence.
- In 308-img3 the pod says TV as sensor while the missile's page says IRMV. Leave INS.
- Whether **CODE** is boxed by itself when a laser Maverick is picked: 311 shows it so, 312 has a press. The drill has the press.
- **TRNL to LASR**: one press in the guide. 183 lists five kinds (LASR, D+M, TRNL, MRKR, EYES), so DCS may need more than one: "press until LASR stands there".
- **SNWPLW**: one press after SSS DOWN twice in 304; the diagram of 201 goes over SLV VV first, which makes two. "Until SNWPLW stands there".
- How the JTAC is asked for the laser: 313 shows only his answer, LASING. In DCS the row is called LASER ON [K]; its F-key and the rows before it are not certain. Write "ask for LASER ON" and give no F-key.
- LMAV: when IN RNG comes. Not on any picture.
- 314 has page and HUD of the same second, 04:03:11: the page already shows circle and wandering X, the HUD still `2 LMAV` without U and an X. Taken here as the moment of uncaging.
- How far the X of the laser Maverick wanders, how fast, and how long until it finds the spot.
- SHIP, TBST, PLTY, SITE, WRD, LOFT, STEP beyond "switches the missile" (222), D1 against D2, INV: draw, do not explain, except SHIP (222: for targets on water).
- What the time in the EHSD block counts outside the range: it stays near 75 s.
- What becomes of a JDAM dropped at SAFE or outside the range: refuse it and say why.
- Height in `cas-f10`, and the start range in every drill, are ours.
- Keys: only RALT + SPACE and RSHIFT + RALT + 8 (and F9, F1 in the radio menu) stand on these pages. Give none for the others.
- 344 and 314 write the friends at 800 m and 210 m: two different missions. 348 has a figure 8 where 17 is meant, 379 a 26 where 29 is meant.
- Targets to model: T-55, truck with an open bed, six wheels (357-img2), BTR-80, sandbagged bunker, grass-covered ammunition bunker with a grey door. Each has to look right in the pod in NR (0.15 to 0.2 of the picture wide) as well as from the cockpit, where it is a speck.
