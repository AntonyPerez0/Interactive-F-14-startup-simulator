# Credits and attribution

This is an unofficial, non-commercial community tool. It is not affiliated with,
endorsed by, or connected to any of the parties below.

## Cockpit imagery

Screenshots of the F-14B cockpit are from **DCS World**, developed and published
by **Eagle Dynamics SA**. The F-14 module is by **Heatblur Simulations**. All
rights in that artwork remain theirs.

They are used here for teaching switch positions, in the same spirit as the
tutorials and guides the community has always produced. If either party would
rather they were not, contact the site owner and they will be removed and
replaced with original diagrams — the trainer stores hotspots as coordinates, so
the artwork can be swapped without rewriting anything.

The seat between the two consoles in the F-14B **Consoles** view is not a screenshot.
It is a picture of a 3D model made for this trainer (`tools/f14b-seat.py`), and stands
where the photo had a second copy of the front panel.

The F-14B **HUD** view is joined from DCS screenshots in **Chuck's** F-14B guide (pages 47, 48
and 407, [Chuck's Guides](https://chucksguides.com)) and the front panel's picture:
`tools/instruments/f14b/hud-photo.py`. The stick and the throttles under the photo are from pages 56 and 65 of the same guide.

### F/A-18C cockpit views

The stick and the throttles under the photo are DCS screenshots from pages 43 and 26 of **Chuck's** F/A-18C guide.
Those of the other jets are from his guides too: F-16C pages 59 and 24, AV-8B pages 42 and 21, A-10C pages 60 and 67,
MiG-21bis pages 70 and 60, F-4E pages 68 and 72, and 92 for the back seat's hand control,
Mirage 2000C pages 61, 206 and 288.

The three Hornet views (front panel, left console, right console) are
screenshots of the **DCS World** F/A-18C cockpit, taken by the site owner.
The F/A-18C module is developed and published by **Eagle Dynamics SA**. All
rights in that artwork remain theirs; the same terms as the F-14B imagery
above apply.

The fourth, looking out through the HUD, is a picture of Chuck's DCS F/A-18C guide,
with what stood on its glass taken off (`tools/instruments/fa18c/hud-photo.py`).

The F-4E **Gunsight & Scope** view is joined from several pictures of Chuck's F-4E guide, with what was lit in them
taken off (`tools/instruments/f4e/hud-photo.py`).

The Mirage 2000C **HUD & Displays** view is joined from pages 19, 38 and 40 of Chuck's Mirage 2000C guide, with what was lit
in them taken off (`tools/instruments/m2000/hud-photo.py`).

The first three replaced an earlier set of views cut from a cockpit layout drawing of
unestablished origin, resolving the concern recorded here previously. The
hotspots in `src/aircraft/fa18c/controls.js` were re-measured against the
photographs; swapping imagery again means re-measuring, with no procedure,
system or test changes.

### The jets in the air

The pictures of the jets from outside, on the screens before the cockpit and on the
pages about each aircraft (`assets/ext/`), are DCS World screenshots from
**[Chuck's Guides](https://chucksguides.com)** as well, cropped for the screen. In some
the sky or the ground has been carried on past the edge, to make room for the words
(`tools/make-ext.py`). The picture that goes with a shared link is made from one of them.

## Lettering

**Science Gothic** (The Science Gothic Project Authors) and **Archivo** (The Archivo Project
Authors), both under the SIL Open Font License 1.1, cut down to the characters used here.
The licences are beside the files in `assets/fonts/`.

## More cockpit imagery

### The other cockpits

The cockpit pictures of the jets below are DCS World screenshots taken by **Chuck** for
**[Chuck's Guides](https://chucksguides.com)**, free guides to a great many aircraft. The credit for them is his;
please support him at [patreon.com/chucksguides](https://www.patreon.com/chucksguides). He is not
affiliated with this site and has not endorsed it. The artwork they show belongs to Eagle Dynamics and to the makers of each module. If he
or any of them would rather they were not here, contact the site owner and they will be removed.

<!-- jets:start  written by tools/build-pages.mjs -->
- **F-16C Viper** (Eagle Dynamics module), from Chuck's DCS F-16C guide, Parts 4-6, 9-12 and 16. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **A-10C II Warthog** (Eagle Dynamics module), from Chuck's DCS A-10C guide, Parts 4-6 and 9-11. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **F-15E Strike Eagle** (RAZBAM module), from Chuck's DCS F-15E guide, Parts 4-6 and 10-12. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **AV-8B Harrier II** (RAZBAM module), from Chuck's DCS AV-8B guide, Parts 3 to 7 and 9 to 11. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **Mirage 2000C** (RAZBAM module), from Chuck's DCS Mirage 2000C guide, Parts 3 to 10 and 13. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **JF-17 Thunder** (Deka Ironwork module), from Chuck's DCS JF-17 Thunder guide, Parts 3 to 8 and 11 to 13. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **F-4E Phantom II** (Heatblur module), from Chuck's DCS F-4E guide, Parts 3-6, 10-12 and 19. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
- **MiG-21bis Fishbed** (Magnitude 3 module), from Chuck's DCS MiG-21bis guide, Parts 3 to 11. Pictures: DCS screenshots from Chuck's Guides (chucksguides.com)
<!-- jets:end -->

### The moving switches and instruments

The levers, knobs and buttons that move (`assets/*/parts-*.webp`), and the needles,
pointers, counters and dial faces (`assets/*/inst-*.webp`), are cut out of those same
screenshots, with what was behind them repaired, so they are altered copies of the
same artwork and the same terms apply. The pages on the cockpit displays are drawn by
the trainer to look like the ones in the game.

Where a lever or needle hid part of a printed legend, the legend is reprinted in **Inter**,
copyright The Inter Project Authors, under the SIL Open Font License 1.1. The
subset used is `tools/parts/legend.otf`, with its licence beside it in `OFL.txt`.
It is needed only to rebuild the cut-outs; the site does not serve it as a font.

## Sound

Every sound but the crew's voices is made in the browser by this trainer's own code. No recording ships
with it: none from DCS World or any other game, and none from anywhere else.

What the crew say is spoken by a computer, with [Piper](https://github.com/OHF-Voice/piper1-gpl) and three of its
[voices](https://huggingface.co/rhasspy/piper-voices), then put through a radio by `tools/build-voices.py`. They
imitate nobody, and nobody from any game.

- **joe**, who is Jester: from [OHF-Voice's recordings](https://github.com/OHF-Voice/voice-datasets), CC0
- **norman**, the pilot: by [Bryce Beattie](https://brycebeattie.com/files/tts/) from LibriVox recordings, public domain
- **john**, who is the F-15E's back-seater, and the ground crew for when they speak: by [Bryce Beattie](https://brycebeattie.com/files/tts/) from LibriVox recordings, public domain

The figures it works from were read in published reports and measured on public recordings. Shaft
speeds of the F110, blade counts of the TF34 and J79 are from **NASA** reports
([TM-104326](https://ntrs.nasa.gov/citations/19970003552),
[TF34](https://ntrs.nasa.gov/citations/19960022775), [J79](https://ntrs.nasa.gov/citations/19790015799)),
the F/A-18's, and how long an engine takes to run down, from the lines in the sound of three of NASA's own videos of its F/A-18s
([AFRC-2026-14593](https://images.nasa.gov/details/AFRC_2026_14593_LaurieGrindle_Incentiveflights_Broll_Final),
[14614-02](https://images.nasa.gov/details/AFRC-2026-14614-02_Kelly%20Jellison_Incentive%20Flight),
[14669-01](https://images.nasa.gov/details/AFRC-2026-14669-01_RussFranz_IncentiveFlight_Broll)), and the spectra of
conditioned air and of wind over a canopy from [NATO's](https://publications.sto.nato.int/publications/STO%20Educational%20Notes/RTO-EN-HFM-111/EN-HFM-111-05.pdf) published cockpit measurements. None of them
endorses this site. Where no figure was found it is a judgement, and `src/core/engine-profile.js`
and each jet's `sound` say so.

## Procedures

Procedures follow **Chuck's DCS F-14B Guide**, with corrections from serving and
former aircrew who reviewed the trainer directly.
Its air-to-air drills follow
the radar pages of Part 9 (266-300), Part 10 for the gun and the missiles (400-423)
and Part 11 for the warning receiver and the dispenser (427-437), with Jester's menus
from pages 12, 300 and 437, and their HUD and display marks are measured on its pictures.
Its air-to-ground drills follow the ground chapter of Part 10: the MK-82 (357-366), the Zuni
rockets (367-370), the gun (371-372) with the TCS picture (373, 308-309) and the TALD decoy (395-399),
with the warning receiver from page 430.

The F/A-18C procedures follow **Chuck's DCS F/A-18C Guide** — Part 4 (start-up),
Part 5 (takeoff, shore and carrier), Part 6 (landing and CASE I recovery) and
Parts 9-11 (sensors, weapons, countermeasures). Its air-to-air drills follow the
radar and helmet pages of Part 9 (182-227, 333-345), Part 10 for the gun and the
missiles (576-598) and Part 11 for the warning receiver and the dispenser
(602-612), and their HUD and display marks are measured on its pictures. Its air-to-ground drills follow Part 10 from
bombs to the Mavericks (372-463), with the targeting pod and the ground radar of Part 9 (235-288). The Hornet shutdown checklist is
not in the guide: it is the start-up reversed in the order the systems tolerate,
and the file says so at the top.

## Review

Corrections and flight-test feedback from members of the **Virtual Weapons
Academy**, whose insignia appears on the aircraft screen.

The author flies with the squadron but is not affiliated with it, and this site
is not theirs. They reviewed the procedures; they did not build this and are not
answerable for it. Their Discord is a good place to learn DCS World.

Where the guide and the reviewers disagreed, the reviewers won, and the reason is
written into the step. Where neither covered something — the shutdown procedure,
for instance — the file says so at the top.

## Trademarks

DCS World and Digital Combat Simulator are trademarks of Eagle Dynamics. Aircraft
names and designations are the property of their respective owners. Nothing here
claims any association with them.

## This code

The trainer itself — the simulation, the checklist engine, the interface — is
original work. Reuse it, learn from it, build another aircraft into it.
