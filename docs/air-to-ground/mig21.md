# MiG-21bis · the air-to-ground drills · SPEC

Source: Chuck's MiG-21bis guide, pages 217-258, with 8, 48, 70 (stick, pedestal) and 156-164 (fixed beam), 178-188 (sight, knob, limits). `pNNN-imgK` is a picture in `guides/mig-21bis/`.
Marks: **[M]** measured by me on a picture · **[calc]** worked out · **[E]** my own estimate: good for the code, never as a figure in the words · **[?]** open, see part 6. No mark: the guide says it.
It goes with `mig21/spec.md` (the air-to-air spec, called **AA** here) and uses its ids `gunLoad`, `trigger`, `sightBase/aspBase`. Whoever builds first makes them.

---
## 0. Read this first

1. **One key list for all.** The guide gives two keys: trigger `SPACE` (p8), weapon release `RALT+SPACE` (p8, 222, 228, 234, 251, 256). Named bindings without a key: "Radar ON", "Radar STANDBY", "Drop Center Fuel Pod" (p8). Everything else: click it, no `key`.
2. **AIR and GND are two different sights.** [M, 14 pictures] At **AIR** without a range both needles lie at 0.4 (left) and EGRESS burns. At **GND** without a range both lie at **2.0 (right stop)** and EGRESS is **dark** (p219, 231, 238, 244, 255). So one click on AIR/GND makes the needles swing over: something to see for that step. LOCK never lights in these drills: a fixed beam is not a lock (p163).
3. **Nothing on the glass marks the target.** No box, no bomb fall line, no steering line, no release cue. There is the net (fixed), the pipper (computed), LNCH, EGRESS and the range needles. `marks()` gives `pipper` only, never `box` or `sees`.
4. **The pipper is pushed DOWN by the range**, and comes UP as you get nearer. That is the whole art of this jet and the picture must do it (3.1).
5. **Range = the slant range along the small x** of the net, 26.5 thousandths = 1.5° under the middle (p162, 163). Reads only below 2 km: before that the needles stand at 2.0. Row 4 of the scales (the lowest, 0.4-2.0) is the one to read; the red needle above says the same.
6. **Heating and MSL RKT LNCH are for rockets and missiles only.** p230, 236 and 255 show them OFF for bombs, gun and nuke. Do not ask for them there.
7. **With rockets and bombs the dive leaves about a second and a half between LNCH and the right moment** (5.2). In DCS too. Three consequences:
   - the red cover goes UP on the way down, before LNCH. The guide names it together with the release (steps 25, 23); a pilot has it open by then. Say so once.
   - the drill needs time for a beginner. Proposal: from the step "LNCH" on, the world (S.over, range, height) runs at a quarter of its speed until the release or 0.5 km under the release range; then "too low: pull up", and the jet is put back at the top of the dive with all switches as they are. Nobody may fly into the ground.
   - everything of the shot must be in `sight` (it is). ENGINE START, the scope and LOCKED BEAM are not.
8. **Pull out with 4 G, never over 5** (p188, 222, 234): over that racks tear off. The kit's `air.g` only knows bank: the jet's tick has to set g in a pull-up (4 at the pull, 1 after), because the G dial stands right next to the glass.
9. `camPwr:'off'` in all of them, as in AA 0.6: the camera hides a third of the glass, is "(Optional)" (p236, 242), and our photo has none.
10. S and AUT stand UP after a start-up and stay there, except for S/B in the two bomb drills. Brightness knobs are right already ("as desired").
11. Pages 222, 228, 234, 251, 256 all use one and the same stick picture (same file): the lit scope in it proves nothing about bombs or the nuke.

---
## 1. The tutorials and what they become

| Guide | Pages | Drill id | Menu name | Remark |
|---|---|---|---|---|
| 3.1 S-16/S-32 (S-5) rockets | 217-222 | **`s5`** | S-5 rockets · dive | the drill that does everything once, incl. BASE wheel |
| 3.2 S-24A/B rockets | 223-228 | **`s24`** | S-24 · two heavy rockets | same path; other pylon pair, other knob, other range |
| 3.3 FAB-250 bombs | 229-234 | **`fab250`** | FAB-250 · dive bombing | S/B at B, bombs armed, no radar |
| 3.4 GSh-23 on the ground | 235-240 | **`gun-ag`** | Gun · ground target | AUTO + MSL + radar ranging, the one method the guide has |
| 3.5 UPK-23-250 pods | 241-246 | **`upk23`** | UPK-23 gun pods | own panel over the glass. Not merged with `gun-ag`: other power, other reload, other lamp |
| 3.6 Kh-66 Grom | 247-253, 164 | **`kh66`** | Kh-66 Grom · ship | the only guided one: ride the beam to the hit |
| 3.7 RN-24 | 254-257 | **`rn24`** | RN-24 · toss | own panel over the glass |
| 4 Ordnance jettison | 258 (70) | **`jettison`** | Jettison | two covers, two buttons, the lamps |

Eight drills. Not made: S-16 or S-32 alone (same switches), S-24A against S-24B (3-4 instead of 1-2: a note), B 3-4 and B 1-4 (a note), FAB-100/500, RBK, SAB-100, RN-28 (only names in the table of p178, no tutorial), fixed beam against aircraft (p162: a way of ranging, no weapon; its words go into `s5` step 15).
Emergency missile launch (p258) is a look only in `jettison`: the guide has its name and place, not what it fires (6).

`phase:'combat'`, `fight:'ground'` for all but `jettison` (which has no target: no `fight`).

---
## 2. Controls

**There already**: `irHeat mslArm pyl12 pyl34 gunPwr sightPwr camPwr` (rcon) · `masterMode wpnSel sightGun sightShoot sightAuto sightMsl pipper pipperBrt netSw netBrt aspBase aspAngle` (sight) · `radarMode` (rfront) · `wpnSafety wpnRel throttle` (levers).

**To change**
- `aspBase`: add `m10` (10 m). It stands at 10 in every ground picture (p219-245); 40 for the ship (p251). The drum goes on after 16: 18, 20, 22, 25, 28, 32, 36, 40.
- `wpnSel`: its words are right: `rkt16` = 16 or **B 1-2**, `rkt8` = 8 or B 3-4, `rkt4` = 4 or B 1-4, `s24a` = S-24 1-2. RKT and B share the three places: what hangs there decides (p187).
- lamps `radBeam`, `armed`, `gunReady`, `ub1`-`ub4` are `never` today. `pyl1`-`pyl4` light with the pylon switch: also need "something hangs there".

**NEW** (boxes are first readings on our photos [M]; measure finely before cutting)

| id | what | kind, states bottom to top | where |
|---|---|---|---|
| `lockBeam` | LOCKED BEAM switch | sw `off,on` | `rfront` about [838,804,44,72]. OFF in the photo. ON looks like RADAR ON when up: lever towards you, its ball in front (p220-img2). Lamp above it at (861,740): `radBeam` in LENS.rad_rfront, there already |
| `gunLoad` | RELOADING 1 | push, `holdFor:2` | `sight`, middle (209,982). As in AA |
| – | READY lamp | gauge, green three petals | `sight` (52,877) r 16. Lit: p236-img1 |
| `trigger` | gun trigger | push, tray ["Control stick","Gun trigger","press"] | levers. As in AA |
| `bombCover` | red cover over the arming switch | lever `closed,open` | `ped` about [834,266,84,74]: a red bar across the switch. Open: it stands out to the left, p231-img2 |
| `bombArm` | TACT DROP, ARMED | sw `off,on` | `ped` about [842,282,50,98], down in the photo. Up: p231-img2 |
| – | bomb armed lamp | gauge `bombLt`, red, plain glass | `ped` (780,417) r 22. Lit: p231-img2. It reads the lamp `armed` |
| `jettInCover`, `jettIn` | INBD, pylons 1-2 | lever, push | `ped` about [1250,192,112,126], cover shut in the photo. Open: cover hangs down, silver button in a black collar, p258-img2 |
| `jettOutCover`, `jettOut` | OUTBD, pylons 3-4 | lever, push | `ped` about [1026,148,112,118]. No picture of it open: use the inner one |
| `tankDrop` | belly tank button | push, tray ["Control stick","Drop tank","press"] | levers (p70, p8 "Drop Center Fuel Pod") |
| `upkPwr upkSel upkLoad` | UPK panel | sw `off,on` · sw `gsh,upk` · push `holdFor:2` | see 3.5 |
| `nukeDropCover nukeDrop nukeSel nukeChute nukeBurst` | special weapon panel | lever · sw `off,on` · sw `gun,specb` · sw `off,on` · sw `ground,air` | see 3.6 |

Not made: RELOADING 2 and 3, emergency missile launch, ER JETTISON and ARMED MODE JETT of the nuke panel (they stay OFF and shut: seen, not worked).

---
## 3. The drills

Common to all: `kind:'flight'`, `flapUp:'in'`, `camPwr:'off'`, `pipperBrt:'mid'`, `netBrt:'mid'`, `sightAuto:'aut'`, `wpnSafety:'closed'`, `rwrPwr`, `typ81` as in `running`. Radar has been at STANDBY since the start-up, so the 3 to 5 minutes (p220) are over: said in a note, not waited for.
Heights are above the target; put the ground at 0 m or add it. Speeds are what the dial says. Sheet: 700 km/h = 378 kt, 750 = 405, 800 = 432, 1000 = 540; 1000 m = 3281 ft.
"mistake" goes in the note.

### 3.1 `s5` · S-5 rockets · pages 217-222, 162-163
Dry country, a loose row of light vehicles beside a village edge (p221, 222): three or four, 30-40 m apart; keep the village away from them. Loaded (p218): S-32 pods with 32 rockets on 1 and 2 (inner), S-16 with 16 on 3 and 4 (outer).
Start: 3000 m above it, 750 km/h, heading 090, target 7 km ahead and 8° right of the nose [E]. Nose down when it is 4.2 km ahead [calc], 35° dive, fire at 1.6 km slant = about 950 m high.
Wrong: `irHeat, mslArm, pyl12, pyl34, sightPwr: off · masterMode:air · wpnSel:'ir1' · pipper, netSw: off · sightGun:'gn' · sightMsl:'msl' · aspBase:'m7' · radarMode:'stby' · lockBeam:'off'`.

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Rockets|IR-SAR HEAT — ON|`irHeat`||–|"for missiles only": no, rockets want it too|
|2| |MSL RKT LNCH — ON|`mslArm`||nothing to see|without it nothing leaves|
|3| |PYLON 1-2 PWR — ON|`pyl12`||PYLON 1, PYLON 2 INNER light on the pedestal|–|
|4| |PYLON 3-4 PWR — ON|`pyl34`||PYLON 3, 4 OUTER light. The UB POD EMPTY lamps stay dark: all full|–|
|5| |SIGHT — ON|`sightPwr`||BASE and ANGLE windows red; EGRESS burns, still at AIR|–|
|6| |AIR / GND — GND (down)|`masterMode`||needles swing from 0.4 to 2.0, EGRESS goes out|left at AIR the radar finds no ground|
|7| |Weapon knob — RKT 8|`wpnSel` → `rkt8`||–|8 from each pod at a press (p187). It shares its place with "B 3-4"|
|8|2 · Sight|Pipper — ON|`pipper`||dot and eight leaves|–|
|9| |Fixed net — ON (left)|`netSw`||–|–|
|10| |GN / LNC — LNC (down)|`sightGun`||–|S and AUT under it stay up|
|11| |MSL / GYRO — GYRO (down)|`sightMsl`||the pipper comes loose and wanders a little|in the air-to-air missile drills it was MSL|
|12| |BASE — 10 m|`aspBase`||drum to 10, red window to about 14|sets the ring for the size of the target. On the ground its leaves hardly move|
|13|3 · Radar|RADAR — ON (up)|`radarMode`|"Radar ON"|scope lights, search picture|ON lasts 20-25 minutes of coolant|
|14| |LOCKED BEAM — ON (up)|`lockBeam`||green lamp above it|forgotten: the needles never leave 2.0, LNCH never comes|
|15| |One yellow bar on the scope|look `radar`||search picture gone, one upright bar (4.2)|it is the beam, fixed 1.5° under the nose: its length is the range. No lock needed|
|16|4 · Dive|Turn until the vehicles are ahead|`fly` hdg||–|–|
|17| |Nose down: 35°, 750 km/h|`fly`, look `asp`||ground fills the glass|guide: 30 to 45°, 600 to 900 km/h. Push over gently: no negative G|
|18| |Red cover — UP|`wpnSafety`||–|now, not when LNCH comes|
|19| |Pipper on the vehicles|look `asp`, `when` pipper within 6 thousandths||–|the dot, not the net. Small corrections: it lags|
|20| |Under 2 km: the needle moves|look `aspRng`, `when` rng<2||white needle leaves 2.0; read the lowest row|–|
|21| |LNCH — red|look `sightLts`||three red petals left of the glass|EGRESS on the right instead: pull away|
|22| |Weapon release — HOLD, at 1.6 km|`wpnRel`|`RAlt + Space`|rockets off all four pods, white trails, 2 to 3 s to the ground|a short tap|
|23| |ENGINE START — 5 seconds|look `warnL`||red lamp; the starter runs because of the smoke|leave the throttle|
|24| |Pull up: 4 G|`fly` pitch 15, look `gG`||–|over 5 G the pods tear off|
|25| |Dust over the vehicles|look outside||a cloud of small bursts, one burns|–|
|26|5 · After|Red cover — DOWN|`wpnSafety`||our own last step|–|

A second press empties the S-16 pods: UB POD 3 and 4 EMPTY light (it is what our `ped` photo shows). Not a step; the lamps should do it.
Order: 23 has to be seen at once and the nose has to come up at once: let the pull-up (`fly`) start with step 23.

### 3.2 `s24` · S-24 heavy rockets · pages 223-228
Green country, woods, a road with a column (p227, 228); target: a bunker or a small bridgehead beside the road. Loaded: S-24B (against bunkers) on 1 and 2, S-24A (splinters) on 3 and 4.
Start: 3000 m, 800 km/h, heading 060, straight ahead. Nose down at 3.5 km [calc], 40° dive, fire at 1.7 km = about 1120 m high.
Wrong: `irHeat, mslArm, pyl12, sightPwr: off · pyl34:'on' · masterMode:air · wpnSel:'rkt8' · sightGun:'gn' · sightMsl:'msl' · radarMode:'stby' · lockBeam:'off'`; pipper, net on, BASE 10 (done in `s5`; a note).

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Rockets|IR-SAR HEAT — ON|`irHeat`||–|–|
|2| |MSL RKT LNCH — ON|`mslArm`||–|–|
|3| |PYLON 1-2 PWR — ON|`pyl12`||PYLON 1, 2 INNER|3-4 is on already: the S-24A hang there|
|4| |SIGHT — ON|`sightPwr`||red windows, EGRESS|–|
|5| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|6| |Weapon knob — S-24 RKT 1-2|`wpnSel` → `s24a`||–|**3-4 next to it fires the splinter rockets**. They always go in pairs|
|7|2 · Sight|GN / LNC — LNC|`sightGun`||–|–|
|8| |MSL / GYRO — GYRO|`sightMsl`||pipper loose|–|
|9|3 · Radar|RADAR — ON|`radarMode`|"Radar ON"|–|–|
|10| |LOCKED BEAM — ON|`lockBeam`||green lamp|–|
|11| |One yellow bar|look `radar`||–|–|
|12|4 · Dive|Nose down: 40°, 800 km/h|`fly`||–|30 to 45°|
|13| |Red cover — UP|`wpnSafety`||–|–|
|14| |Pipper on the bunker|look `asp`||sits higher than with the S-5: nearer to the small x|–|
|15| |Under 2 km|look `aspRng`||–|–|
|16| |LNCH — red|look `sightLts`||–|–|
|17| |Weapon release — HOLD, at 1.7 km|`wpnRel`|`RAlt + Space`|one from each inner pylon, thick trails|only two shots in the jet this way: aim|
|18| |ENGINE START — 5 seconds|look `warnL`||–|–|
|19| |Pull up: 4 G|`fly`, look `gG`||–|–|
|20| |A hit|look outside||one big blast, black earth round it, tall brown smoke (p228-img2)|flying through it|
|21|5 · After|Red cover — DOWN|`wpnSafety`||–|–|

### 3.3 `fab250` · FAB-250 bombs · pages 229-234
Dry plain with a crossing of two roads; the target is a green building (p234) or a depot next to the crossing: big, easy to find from 4500 m. Four FAB-250; B 1-2 drops the inner two.
Start: **4500 m** above it (guide: at least 4000), 650 km/h, target straight ahead. Nose down 5.1 km short [calc], **40° dive** (guide: 30 to 40, not steeper), throttle IDLE, speed grows to 800-830 km/h. Release at 1.7 km slant = about 1200 m high.
Wrong: `pyl12, sightPwr:off · pyl34:'on' · irHeat, mslArm:off (they stay off) · masterMode:air · wpnSel:'s24a' · pipper, netSw:off · sightGun:'gn' · sightShoot:'s' · sightMsl:'msl' · aspBase:'m8' · bombCover:'closed' · bombArm:'off' · throttle:'mil'`. Radar STANDBY, LOCKED BEAM off: **the guide touches neither** [?].

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Bombs|PYLON 1-2 PWR — ON|`pyl12`||all four PYLON lamps|HEAT and MSL RKT LNCH stay OFF: they are for rockets and missiles|
|2| |SIGHT — ON|`sightPwr`||–|–|
|3| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|4| |Weapon knob — B 1-2|`wpnSel` → `rkt16`||–|outer ring of the knob. 1-4 drops all four at once. Same place as RKT 16: bombs hang there, so it means bombs|
|5|2 · Sight|Pipper — ON|`pipper`||–|–|
|6| |Fixed net — ON|`netSw`||–|–|
|7| |GN / LNC — LNC (down)|`sightGun`||–|LAUNCH, for bombs too|
|8| |S / B — B (down)|`sightShoot` → `b`||–|**the one difference to a rocket**. At S the pipper lies|
|9| |MSL / GYRO — GYRO|`sightMsl`||**the pipper drops off the lower edge of the glass**|not broken: more than 6.5° down|
|10| |BASE — 10 m|`aspBase`||–|–|
|11|3 · Arm|Red bar over ARMED — UP|`bombCover`||swings out to the left|–|
|12| |TACT DROP — ARMED (up)|`bombArm`||red lamp under it (`bombLt`)|without it duds|
|13|4 · Dive|Throttle — idle|`throttle` → `past`||–|at full power you are too fast to pull out under 5 G|
|14| |Nose down: 40°|`fly`, look `asp`||–|steeper than 40° costs G; too shallow and the pipper never shows|
|15| |Target on the upright line of the net|look `asp`, `when` x within 4 thousandths||it slides slowly down that line|no rudder: no side slip|
|16| |Red cover — UP|`wpnSafety`||–|–|
|17| |The pipper climbs in from below|look `asp`, `when` pipper on the glass||under 2 km the needles move and it rises|chasing it: leave it, it comes to him|
|18| |LNCH — red|look `sightLts`||–|EGRESS: pull away|
|19| |Pipper on the target: release — HOLD|`wpnRel`|`RAlt + Space`|two bombs fall away from the inner pylons|before they meet = short, after = long|
|20| |Pull up: 4 G, throttle — 95%|`throttle` → `mil`, `fly`||PYLON 1, 2 out|blast, and the ground|
|21| |A hit|look outside, `when` tof||6 to 7 s after the release: fire and black smoke|–|
|22|5 · After|TACT DROP — down|`bombArm`||lamp out|our own|
|23| |Red bar — shut|`bombCover`||–|our own|

### 3.4 `gun-ag` · GSh-23 · pages 235-240
Dry airfield with a concrete apron and hangars (p239, 240); target: one light vehicle or a truck on the apron, not a tank ("soft targets like infantry or lightly armored vehicles"). Clean wings (p240).
Start: 1000 m, 700 km/h, target 4.5 km ahead. Nose down at 2.7 km [calc], 20° dive [E: the guide gives none for the gun]. Fire from **600 m** on, out at 400 m (about 140 m high).
Wrong: `gunPwr, sightPwr:off · masterMode:air · gun not loaded · radarMode:'stby' · lockBeam:'off' · pipper, netSw:off · sightGun:'lnc' · sightMsl:'gyro' · aspBase:'m7'`, `netBrt:'min'` (dim, as p238 wants). Pylon switches and HEAT off.

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Gun|GUN — ON|`gunPwr`||–|–|
|2| |SIGHT — ON|`sightPwr`||–|–|
|3| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|4| |RELOADING 1 — HOLD 2 seconds|`gunLoad`||a small charge loads the gun|let go too soon|
|5| |READY — green|look the READY gauge||–|–|
|6|2 · Radar|RADAR — ON|`radarMode`|"Radar ON"|–|–|
|7| |LOCKED BEAM — ON|`lockBeam`||green lamp; one bar on the scope|–|
|8|3 · Sight|Pipper — ON|`pipper`||it hangs low, at 9 on the net's ladder|–|
|9| |Fixed net — ON|`netSw`||dim|–|
|10| |GN / LNC — GN (up)|`sightGun`||–|–|
|11| |MSL / GYRO — **MSL** (up)|`sightMsl`||the pipper stands still sideways, and still goes up and down with the range|GYRO is for turning fights|
|12| |BASE — 10 m|`aspBase`||–|–|
|13|4 · Dive|Nose down: 20°, 700 km/h|`fly`||–|–|
|14| |Pipper on the truck|look `asp`, `fight.chase`||under 2 km it climbs towards the middle: keep easing the nose down|holding the net on him|
|15| |In to 600 m: LNCH red|look `sightLts`||needle between 0.4 and 0.8|firing at 1.5 km: 250 rounds are gone in 4 s|
|16| |Trigger — a short burst|`trigger`|`Space`|tracers, rattle, dust round him|–|
|17| |Pull up: 4 G|`fly`||–|EGRESS|
|18| |He burns|look outside||–|–|
|19|5 · After|GUN — OFF|`gunPwr`||–|our own|

### 3.5 `upk23` · UPK-23-250 gun pods · pages 241-246
Green airfield, light vehicles in a row on a concrete taxiway (p245, 246). Two pods on 1 and 2, R-60s outside. Same dive as `gun-ag`.
Wrong: `upkPwr:'off' · upkSel:'gsh' · pods not loaded · sightPwr:off · masterMode:air · radarMode:'stby' · lockBeam:'off' · pipper:off · sightGun:'lnc' · sightMsl:'gyro'`, net on and dim, BASE 10. **GUN on the right wall stays OFF** (p242-img1).

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Pods|POWER — ON (panel over the glass)|`upkPwr`||–|GUN on the right wall is the gun in the belly: not that|
|2| |UPK / GSH23 — UPK (up)|`upkSel`||–|at GSH23 the trigger means the belly gun|
|3| |RELOADING 1 — HOLD 2 seconds, on **this** panel|`upkLoad`||–|the same button by READY loads the belly gun|
|4| |STATUS — green|look `upkStatus`||READY down on the left stays dark (p242-img3)|–|
|5| |SIGHT — ON|`sightPwr`||–|–|
|6| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|7|2 · Radar|RADAR — ON|`radarMode`|"Radar ON"|–|–|
|8| |LOCKED BEAM — ON|`lockBeam`||green lamp|–|
|9|3 · Sight|Pipper — ON|`pipper`||**nothing to see yet: it is under the glass** (p244)|–|
|10| |GN / LNC — GN|`sightGun`||–|–|
|11| |MSL / GYRO — MSL|`sightMsl`||–|–|
|12|4 · Dive|Nose down: 20°, 700 km/h|`fly`||–|–|
|13| |The pipper comes up into the glass|look `asp`, `when` on the glass||at about 1.9 km|–|
|14| |Pipper on the first vehicle|look `asp`||–|–|
|15| |In to 600 m: LNCH red|look `sightLts`||–|–|
|16| |Trigger — a short burst|`trigger`|`Space`|**two streams** of tracers from left and right, meeting at the pipper (p245-img1)|–|
|17| |Pull up: 4 G|`fly`||–|under 5 G|
|18| |He burns|look outside||–|–|
|19|5 · After|POWER — OFF|`upkPwr`||STATUS out|our own|

**The panel** (p242-img2, 1322x758; p244-img1 shows how it sits). It is only there with pods loaded. Turquoise plate with a round top edge, over the windscreen bow and the top of the glass. In p242-img2: POWER switch (280,500), UPK/GSH23 switch (415,500), STATUS lamp (601,367) under a curved plate, RELOADING 1, 2, 3 buttons (735 / 888 / 1036, 503), three blanked round holes.
Place: in `sight` only its lowest 95 px would show. In **`front`** all of it fits: about x 764-1124, y 90-241 [calc, from the glass posts of both photos], over bow and mirror; cut it out of p242-img2 at 0.34. Switches are then some 45 px apart: can be clicked. It is laid in and clickable only in this drill. If a control cannot be hidden in other drills: give it a view of its own, `upk`, from p242-img2 (nearly 16:9), or put its three controls among the levers ["UPK panel", …] and the lamp in `front`.

### 3.6 `kh66` · Kh-66 Grom · pages 247-253, 164, 178
**Sea.** One warship, long grey hull seen from the side (135 m or so; p251, 252), steaming slowly. Two Grom on 1 and 2, R-3S outside.
Start: 3000 m, 800 km/h, 14 km out, 6° left of the nose. From 12 km a dive of 14 to 15° (guide: 10 to 30°, 600 to 900 km/h). Launch at 6 km [choice: guide says before 2 km, reach 10 km p178], about 1500 m high; hit about 14 s later [E], you then about 3 km away and 750 m high.
Wrong: `irHeat, mslArm, pyl12, sightPwr:off · masterMode:air · wpnSel:'ir1' · netSw:off · sightGun:'gn' · sightMsl:'msl' · radarMode:'stby' · lockBeam:'off'`. Pipper ON and dim (`pipperBrt:'min'`: p249 "dim the pipper"), BASE as it is (p251 shows 40; the net does the aiming: no step).

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Missile|IR-SAR HEAT — ON|`irHeat`||–|–|
|2| |MSL RKT LNCH — ON|`mslArm`||–|–|
|3| |PYLON 1-2 PWR — ON|`pyl12`||PYLON 1, 2 INNER|–|
|4| |SIGHT — ON|`sightPwr`||–|–|
|5| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|6| |Weapon knob — **S-24 RKT 1-2**|`wpnSel` → `s24a`||–|IR-SAR looks like the place for a missile: no|
|7|2 · Sight|Fixed net — ON|`netSw`||–|the net aims here, not the pipper|
|8| |GN / LNC — LNC|`sightGun`||–|–|
|9| |MSL / GYRO — GYRO|`sightMsl`||–|–|
|10|3 · Radar|RADAR — ON|`radarMode`|"Radar ON"|–|–|
|11| |LOCKED BEAM — ON|`lockBeam`||green lamp|**without the beam the missile has nothing to ride**|
|12| |One yellow bar|look `radar`||–|–|
|13|4 · Attack|Turn: the ship dead ahead|`fly` hdg||–|–|
|14| |A shallow dive: 15°, 800 km/h|`fly`||–|no negative G|
|15| |The **lower small x** on the ship|look `asp`, `when` within 6 thousandths||–|the big X above it is the wrong one: 11.5, not 26.5|
|16| |Red cover — UP|`wpnSafety`||–|–|
|17| |Weapon release — HOLD, well before 2 km|`wpnRel`|`RAlt + Space`|one missile, from the left pylon [E], white trail curls in under the x|**waiting for LNCH: it stays dark** (p251, 252, 164), and the needles stay at 2.0|
|18| |ENGINE START — 5 seconds|look `warnL`||–|–|
|19| |Hold the left wing up|`fly` bank 0||right wing is now heavier: it drops [side follows from 17]|stick only. **No rudder**: it pushes the missile off (p252)|
|20| |Keep the small x on the ship until it hits|look `asp`, `when` gone||smoke trail runs up the middle of the net (p252-img1)|turning away: it flies where the beam points|
|21| |A hit|look outside||flash and grey smoke on the hull|under 30 seconds of flight, or it blows itself up|
|22| |Turn away|`fly` hdg + 90, climb||–|–|
|23|5 · After|LOCKED BEAM — OFF|`lockBeam`||lamp out, search picture back|our own|

Guide 27: a second one straight after the first in case that one is shot down: a note on 20. If the x is off the ship for more than about 2 s after the launch the missile misses (`hit:false`, words), and the one on pylon 2 may go.

### 3.7 `rn24` · RN-24 · pages 254-257
Dry hills, an airfield alone in open country; **no town anywhere near** (the page's old drawing shows a city: not for us). One RN-24 under the belly.
Start: 300 m, 900 km/h, heading 000, 20 km out. Then 100 m [E: "close to the ground"], full afterburner, 1000 km/h.
Wrong: `sightPwr:off · masterMode:air · pipper:off · netSw:off · sightShoot:'s' · nukeDropCover:'closed' · nukeDrop:'off' · nukeSel:'gun' · nukeChute:'on' · nukeBurst:'air' · throttle:'mil'`. Pylon switches, HEAT, MSL RKT LNCH all OFF as in p255-img2 and left so; knob untouched.

| # | group | words | id | key | what changes | mistake |
|---|---|---|---|---|---|---|
|1|1 · Sight|SIGHT — ON|`sightPwr`||–|–|
|2| |AIR / GND — GND|`masterMode`||needles to 2.0, EGRESS out|–|
|3| |Pipper — ON|`pipper`||–|–|
|4| |Fixed net — ON|`netSw`||–|–|
|5| |S / B — B|`sightShoot`||pipper off the glass|–|
|6|2 · Panel over the glass|ER JETTISON and ARMED MODE JETT — OFF, down|look `nukeLts`||–|both throw the bomb away. Leave their red covers alone|
|7| |Black cover — open|`nukeDropCover`||hangs down (seen in p255; the text leaves it out)|–|
|8| |NORMAL DROP — up|`nukeDrop`||–|–|
|9| |SPEC B — up|`nukeSel`||–|down it reads GUN, MSL, RCKT, B: the button would mean those|
|10| |CHUTE — OFF, down|`nukeChute`||–|–|
|11| |AIR / GROUND — GROUND, down|`nukeBurst`||–|–|
|12| |LOADED green, ARMED red, FUSE ON green|look `nukeLts`||all three|one missing: go back over 7 to 9|
|13|3 · Toss|Throttle — AFB|`throttle` → `afb`||AFB lamp|–|
|14| |Down to 100 m, 1000 km/h|`fly`||–|low, so that no radar sees you|
|15| |Red cover — UP|`wpnSafety`||–|–|
|16| |Pull up: 4 G, and hold it|`fly` pitch 45, look `gG`||–|over 5 G the bomb tears off|
|17| |45° nose up|look the horizon (KPP)||about 7 s after the pull [calc]|–|
|18| |Weapon release — HOLD|`wpnRel`|`RAlt + Space`|it leaves upwards, LOADED goes out [E]|–|
|19| |Away: turn round, still in burner|`fly` hdg + 180, bank 60||–|"it may well be a one-way trip"|
|20| |The flash behind you|look outside, `when` tof||light over everything, then a tall cloud|–|
|21|4 · After|SPEC B — down|`nukeSel`||lamps out|our own|

**Where to pull up.** The guide says "when you reach the target". A bomb let go at 45° flies on for 7 to 8 km [calc: 265 m/s, no drag, 42 s]. So start the pull 9 to 10 km short, and put it in the note of 16: "It flies on for kilometres after you let go: pull up well short of him". No figure in the words [?].
**The panel** (p255-img1, 707x1019). Same plate as the UPK's, at x 104-602, y 88-297. Lamps LOADED (176,165) green, ARMED (304,165) red, FUSE ON (442,163) green, each three petals. Switches, from the left: ER JETTISON (168,235) and ARMED MODE JETT / SAFE (265,235), red covers hanging open in the picture; NORMAL DROP (358,215), black cover hanging; SPEC B / GUN,MSL,RCKT,B (435,215); CHUTE (492,235); AIR / GROUND (554,235). Five blue guards between them. Into `front` at 0.72, same place as the UPK panel. There is no better picture of it: a view of its own would be blown up 2.5 times.

### 3.8 `jettison` · pages 258, 70
A look at what you do when the load has to go: jumped by fighters, or an engine that is not pulling. In the air over clouds, 3000 m, 700 km/h, level. Load as in p258: four UB pods and the belly tank. View `ped` all the way: everything is in it.
Wrong: both covers shut, `pyl12`, `pyl34` on (so that the lamps show the load). Nothing else.

| # | words | id | key | what changes | mistake |
|---|---|---|---|---|---|
|1|What hangs there: PYLON 1 to 4 and CENTER FUELTANK|look `stores`||five green words|–|
|2|INBD: red cover — open|`jettInCover`||hangs down, the button shows|left cover is OUTBD, right one INBD|
|3|INBD button — PRESS|`jettIn`||a thump, a pod drops away on each side|–|
|4|PYLON 1 and 2 dark, UB POD EMPTY 1 and 2 lit|look `stores`||p258-img1|EMPTY means: no pod with rockets there|
|5|INBD cover — shut|`jettInCover`||–|our own|
|6|OUTBD: red cover — open|`jettOutCover`||–|–|
|7|OUTBD button — PRESS|`jettOut`||–|–|
|8|PYLON 3 and 4 dark|look `stores`||UB POD EMPTY 3 and 4 too|–|
|9|OUTBD cover — shut|`jettOutCover`||–|our own|
|10|Drop tank button on the stick — PRESS|`tankDrop`|"Drop Center Fuel Pod"|CENTER FUELTANK goes dark|it goes in the air only, and the fuel in it with it|

Note on 6: the third red cover, on the left of the pedestal (EMER LNCH MIS/RCKT), fires the missiles off instead of dropping them.

---
## 4. What has to be drawn

### 4.1 The glass (best pictures: rockets p221-img1, p227-img1, p163-img3; bombs p233-img2 (pipper), p233-img1 (none yet); gun p238-img1, p239-img2; pods p245-img1, p244-img1; ship p252-img1, img2)
Net as it is in AA 2.1: check that the **small x** at 26.5 under the middle is easy to see; in `kh66` it is the aiming mark. Net bright, thick yellow-green in p251/252.

**Pipper at GND**: thousandths under the middle of the net, `r` = slant range in km, never more than 2.0 in the sum. Ring: 10.5 to the middle of the leaves in every ground picture, whatever BASE says [M, 7 pictures; `max(10.5, base/(2r)+2)`, base in m].

| weapon | sight | measured [M] | use |
|---|---|---|---|
|S-5|LNC S GYRO|27 at 1.6 km|17 × r (34 at 2 km)|
|S-24|LNC S GYRO|21 at 1.7 · 23 at 1.87|12.3 × r|
|FAB-250|LNC **B** GYRO|85 at 1.68; under the glass at 1.97|a falling bomb: 103 at 2.0, 90 at 1.7, 81 at 1.5 (245 m/s, 40° dive) [calc: fits within 4]|
|GSh-23|GN S MSL|11 at 0.57 · 87 with the needle at 2.0|4.3 + 20.7 × r² [fit]|
|UPK|GN S MSL|27 at 0.47 · under the glass at 2.0|the same + 18 [fit]|
|Kh-66|LNC S GYRO|0, at any range|0: it is not computed|
|LNC S GYRO, beam off|p219|0|0|
|B at any place without a range|p231, 255|not on the glass|clip it|

1 thousandth = 1.72 px in `sight`. The glass ends **97** under the middle there: past it nothing is drawn (the clip does that). `sightPicture` caps at 7° = 122: high enough.
Sideways: at GYRO it wanders (12 to the right in p227, 7 to the left in p233): a slow swing of ±3 in a steady dive, more in a turn. At MSL: 0 sideways.
For the hit use **this** pipper: the shot hits when target and dot are together, not when `aim()` of the kit says so. `marks().pipper` has to be the same number.
LNCH at S (rockets): on under 2.0 km [text "2 km or less"; seen lit at 1.6, 1.7, 1.87]. Bombs: seen lit at 1.68, dark at 1.97: on at 1.9 [E]. Guns: on at **0.6** [text; seen lit at 0.57 and 0.47]. Kh-66: never. In all cases: beam giving a range, weapon armed. Colour: three red petals.
EGRESS at GND: dark in all 14 pictures, down to 0.47 km. Light it at: rockets and bombs under 1.0 km, guns under 0.35 km [E], with "pull away" in words.

**Needles**: red and white together, 0.4 to 2.0 along the arc, from the same slant range; 2.0 = right stop = nothing under 2 km. The little dial left of the sight (2 to 5) stays at its left stop [M]. `aspRange` / `aspKm` in the code want a third case for GND.

### 4.2 The scope with LOCKED BEAM on (best: p220-img3; short: p164-img1, p162-img3; long: p162-img4)
No cue, no birds, no clutter. The square lit olive and orange as in search, the printed scale, and **one upright bar**, bright yellow `#f4ee10`, about 12 of our 480 units wide, straight through the narrow rectangle.
Its foot is always at the same place, **below the lit square** (6.9 km under the 0 mark), its top goes with the range: length = range + 2.7 km on the printed scale, 30 km at most [fit through 4 pictures: 1 km → 4.0, 1.87 → 4.3, about 27 → 30, nothing → 32]. In our units: x 240, foot y 524, top `kmY(r - 4.2)`. So the clip to the lit square must not cut it (`st:'lock'` is drawn without it: do the same). Under 4 km only a short stub outside the square is left (p164).
At GND the range is along the small x: to the ground or the sea if nothing is in the way. Words for `read`: "fixed beam, 6 km".

### 4.3 Lamps
| lamp | place | when |
|---|---|---|
|LOCKED BEAM, green, three petals|`rfront` (861,740), `rad_rcon`|radar ON and the switch up|
|bomb armed, red, whole glass|`ped` (780,417)|`bombArm` up (and current)|
|READY, green|`sight` (52,877), small in `front`|gun loaded, GUN on|
|STATUS, green|UPK panel|pods powered and loaded|
|LOADED green, ARMED red, FUSE ON green|nuke panel|bomb there · NORMAL DROP up · SPEC B up [E: which switch lights which is not said]|
|PYLON 1-4|`ped`|pylon switch on and something there; dark once it is gone (p258)|
|UB POD EMPTY 1-4|`ped`|pod gone or fired empty; dark while it has rockets, and dark with bombs (p231)|
|ENGINE START|`engine` `warnL`|5 s after rockets and missiles. Not after bombs or gun|

### 4.4 Outside
`sky:'ground'` for s5, fab250, gun-ag, rn24; `'green'` for s24, upk23; `'water'` for kh66; `jettison` as today. `S.over`, `carry`, `S.plain` at the target. The foe has `ground:true` (as in `a10c2/instruments/range.js`) and one place for range, needles, beam bar and picture.
New things to draw: a row of 3-4 light vehicles · a bunker by a road · a green building at a crossing · truck on concrete · long warship, side on · S-5 salvo (many thin fast trails from both wings, cloud of small bursts p222) · S-24 pair (two fat pale trails p228) · two bombs falling away and the blast 6 s later · tracers of the UPK as two streams that meet · Grom with a long white trail that ends up in the middle of the net · flash and cloud of the RN-24 seen from a jet flying away · pods dropping.
Range is honest: a 6 m truck at 1.6 km is 4 thousandths, 6 px. A ship of 135 m at 6 km is 22 thousandths, 39 px.

---
## 5. Figures

### 5.1 From the guide
| what | value | page |
|---|---|---|
|S-32 / S-16|32 / 16 rockets a pod|178, 218|
|RKT 4 / 8 / 16|that many from each pod a press|187 (218: "a salvo of 4 / 8 / 16")|
|S-24|in pairs, 1-2 or 3-4|187, 224|
|dive, rockets|30-45°, 600-900 km/h, no negative G|220, 226|
|range, rockets|2 km or less; shown at 1.6 (S-5) and 1.7 (S-24)|221, 227, 186|
|bombs|4000 m or more, IDLE, 30-40°, never over 40|232|
|bomb pipper|hidden beyond 6.5°|232|
|gun, pods|600 m or less; 250 rounds; the gun has 4 s of them|235, 239-241, 245|
|sight limit for the gun on the ground|2000 m|186|
|Kh-66|10 km; dive 10-30°; 600-900 km/h; launch before 2 km; blows itself up after 30 s|178, 250, 251, 253|
|beam and small x|1.5° = 26.5 thousandths under the middle|162, 251|
|RN-24|full burner, low, 4 G, let go at 45°|256|
|G|5 at most with stores; 4-5 on p188|188, 222, 228, 234, 256|
|starter after a shot|about 5 s|222, 228, 251|
|radar|3-5 min STANDBY; coolant 35-40 min at STANDBY|220|
|reload|2 s at least|236, 242|

### 5.2 Geometry for the code [calc] (straight path, jet flies where the middle of the net points)
| drill | dive, true speed | start: height, ground distance | release: slant, height | dive lasts | 2.0 km to release |
|---|---|---|---|---|---|
|s5|35°, 230 m/s|3000 m, 4210 m (2.27 nm)|1600 m, 950 m|15.5 s|1.7 s|
|s24|40°, 230|3000, 3520 (1.90)|1700, 1120|12.7|1.3|
|fab250|40°, 245|4500, 5125 (2.77)|1700, 1200|21|1.2|
|gun-ag|20°, 200|1000, 2730 (1.47)|600, 210|11.5|7|
|upk23|20°, 200|1000, 2700 (1.46)|600, 220|11.4|7|
Bomb: where the target stands on the net on that path: 31 thousandths down at 5 km, 38 at 4, 51 at 3, 77 at 2, 90 at 1.7 — and the pipper comes the other way, 103 to 90. They meet at the release. This is what the student has to see.
Height lost in the pull-out at 4.5 G: 185 m (30°), 265 (35°), 340-400 (40°), plus 170-240 for 1.5 s of thinking. All releases above leave room.

### 5.3 Flight times
S-5 to 1.6 km 2.4 s [E] · S-24 to 1.7 km 3.2 s [E] · FAB from 1.7 km 6.4 s [calc] · Kh-66 to 6 km 14 s [E] · RN-24 42 s [calc] · rounds to 600 m 0.7 s (kit, `vm: 2346`).
Gun: `rate` 62.5 a second, 250 rounds (AA). Pods: 250 each, both fire; their rate is not in the guide: take the same [E]. Hits for a truck: 5 [E].

---
## 6. Open
1. **Bombs and the radar.** p229-234 switch neither RADAR nor LOCKED BEAM on, but the range needle falls to 1.7 and the pipper is computed (p233). Where that range comes from is not said. The drill follows the guide. If somebody can try it in DCS: does the pipper come up with the radar at STANDBY? If not, two steps (RADAR ON, LOCKED BEAM ON) go in after 10.
2. **EGRESS on the ground**: when it lights is nowhere shown. Ours are estimates.
3. **LNCH for guns**: "within firing range … 600 m or less" is read as "lights at 600 m"; it may light earlier in DCS.
4. **RN-24, where to pull up** (3.7): the guide's "at the target" with a release at 45° throws it 7 to 8 km past.
5. **RN-24**: which switch lights which lamp; what stands where when you climb in; whether the black cover must be opened first (it hangs open in the picture). Ours starts them wrong to be practised.
6. **Emergency missile launch**: what it fires, in what order, and whether it needs MSL RKT LNCH. No press in the drill.
7. Which Grom goes first (we say left), and how fast it is.
8. S-5: 8 from each pod (p187) or 8 in all (p218). We follow p187.
9. The UPK's pipper 18 lower than the gun's rests on two pictures at other speeds.
10. Whether PYLON 1-2 PWR is needed for the pods: p242 does not list it. Not a step.
11. Jettison without current or on the ground; whether the tank button has a cover of its own: not said.
12. Dive angle of the gun attack: none in the guide; 20° is ours.
