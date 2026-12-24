/* Written by tools/build-parts.py. Do not edit. */
export const parts = {
 'cdu': {
  src:'assets/a10c2/parts-cdu-1-2e9c0b07.webp', w:1024, h:135,
  parts:{
   cduPwr: {"base":[267,0,87,129,885,678],"home":"on","move":[{"box":[802,0,53,51,924,765],"show":["off"]},{"box":[596,0,53,79,897,704],"show":["on"]},{"box":[910,0,47,48,919,757],"show":["off"]}]},
   egiPwr: {"base":[355,0,87,128,976,634],"home":"on","move":[{"box":[856,0,53,51,1015,720],"show":["off"]},{"box":[650,0,53,79,988,659],"show":["on"]},{"box":[958,0,47,47,1010,712],"show":["off"]}]},
   steerPt: {"base":[0,0,142,135,846,833],"home":"fltplan","move":[{"box":[704,0,97,75,855,857],"show":["fltplan"]},{"box":[443,0,152,127,835,839],"show":["mark"]},{"box":[143,0,123,132,847,835],"show":["mission"]}]},
  } },
 'engine': {
  src:'assets/a10c2/parts-engine-1-1dbbeec9.webp', w:1024, h:36,
  parts:{
   fuelTest: {"base":[0,0,40,36,1665,699],"home":"out","move":[{"box":[41,0,34,30,1668,702],"press":1,"o":[16.6,15],"at":{"in":"translate(1.6px,-2.4px) scale(0.93,0.93)"}}]},
  } },
 'fm': {
  src:'assets/a10c2/parts-fm-1-3970acd4.webp', w:1024, h:248,
  parts:{
   uhfFunc: {"base":[0,0,178,217,286,442],"home":"main","move":[{"box":[879,0,30,37,342,442],"o":[32.6,87.3],"at":{"off":"matrix(1,0,0,0.977,0,0) rotate(-30deg) matrix(1,0,0,1.0235,0,0)","main":"matrix(1,0,0,0.977,0,0) rotate(0deg) matrix(1,0,0,1.0235,0,0)","both":"matrix(1,0,0,0.977,0,0) rotate(30deg) matrix(1,0,0,1.0235,0,0)","adf":"matrix(1,0,0,0.977,0,0) rotate(60deg) matrix(1,0,0,1.0235,0,0)"}},{"box":[910,0,22,31,410,510],"o":[11,15.5],"at":{"off":"translate(-10.8px,-24.5px) rotate(-28deg) scale(0.95,1)","main":"translate(0px,0px) rotate(0deg) scale(1,1)","both":"translate(-2.5px,29px) rotate(30deg) scale(0.85,0.95)","adf":"translate(-18px,52px) rotate(58deg) scale(0.68,0.9)"}},{"box":[531,0,79,71,382,539],"show":["off"]},{"box":[611,0,38,64,363,560],"show":["both"]},{"box":[746,0,55,59,324,557],"show":["adf"]},{"box":[484,0,46,88,375,550],"o":[26.6,85.5],"at":{"off":"translate(14.99px,-28.55px) matrix(0.5451,0.2058,0.3004,0.3886,0,0)","main":"translate(0px,0px) matrix(1,0,0,1,0,0)","both":"translate(-52.1906px,9.898px) matrix(0.6277,0.0026,-0.4492,0.9937,0,0)","adf":"translate(-108.11px,-31.59px) matrix(-0.2106,0.5325,-0.3977,0.2935,0,0)"}},{"box":[416,0,67,109,336,539],"o":[20.6,6.3],"at":{"off":"matrix(1,0,0,0.977,0,0) rotate(-30deg) matrix(1,0,0,1.0235,0,0)","main":"matrix(1,0,0,0.977,0,0) rotate(0deg) matrix(1,0,0,1.0235,0,0)","both":"matrix(1,0,0,0.977,0,0) rotate(30deg) matrix(1,0,0,1.0235,0,0)","adf":"matrix(1,0,0,0.977,0,0) rotate(60deg) matrix(1,0,0,1.0235,0,0)"}}]},
   fmMode: {"base":[179,0,143,144,930,894],"home":"tr","move":[{"box":[98,218,24,29,929,950],"o":[72.5,13.3],"at":{"off":"matrix(1,0,0,0.981,0,0) rotate(-35deg) matrix(1,0,0,1.0194,0,0)","tr":"matrix(1,0,0,0.981,0,0) rotate(0deg) matrix(1,0,0,1.0194,0,0)","df":"matrix(1,0,0,0.981,0,0) rotate(35deg) matrix(1,0,0,1.0194,0,0)"}},{"box":[802,0,76,55,972,978],"show":["off"]},{"box":[650,0,95,64,949,936],"o":[45,59.3],"at":{"off":"translate(-20.2px,4.6px) matrix(0.6823,-0.5235,-0.0292,0.8384,0,0)","tr":"translate(0px,0px) matrix(1,0,0,1,0,0)","df":"translate(6.883px,2.357px) matrix(0.8192,0.5627,-0.1922,0.9951,0,0)"}},{"box":[0,218,97,30,946,994],"o":[48,13.3],"at":{"off":"translate(-13px,1.6px) rotate(-37.5deg) scale(0.86,0.88)","tr":"matrix(1,0,0,0.981,0,0) rotate(0deg) matrix(1,0,0,1.0194,0,0)","df":"matrix(1,0,0,0.981,0,0) rotate(35deg) matrix(1,0,0,1.0194,0,0)"}},{"box":[323,0,92,113,936,935],"show":["off"]}]},
  } },
 'front': {
  src:'assets/a10c2/parts-front-1-3f64c97d.webp', w:1024, h:34,
  parts:{
   mfcdR: {"base":[214,0,30,25,1357,931],"home":"day","move":[{"box":[245,0,23,18,1361,934],"o":[3.6,13.4],"at":{"off":"matrix(1,0,0,0.92,0,0) rotate(70deg) matrix(1,0,0,1.087,0,0)","night":"matrix(1,0,0,0.92,0,0) rotate(35deg) matrix(1,0,0,1.087,0,0)","day":""}}]},
   osbCdu: {"base":[146,0,33,33,1520,906],"move":[{"box":[180,0,33,33,1520,906],"press":1}]},
   osbNav: {"base":[0,0,36,34,1770,751],"move":[{"box":[37,0,36,34,1770,751],"press":1}]},
   osbLoadAll: {"base":[74,0,35,34,1762,803],"move":[{"box":[110,0,35,34,1762,803],"press":1}]},
  } },
 'hud': {
  src:'assets/a10c2/parts-hud-1-ef0d6f0d.webp', w:1024, h:61,
  parts:{
   masterCaution: {"base":[34,0,82,47,866,547],"move":[{"box":[117,0,78,43,868,549],"press":1},{"box":[196,0,78,43,868,549],"press":1,"lit":true}]},
   ufcEnt: {"base":[275,0,52,39,778,550],"home":"out","move":[{"box":[328,0,52,39,778,550],"press":1}]},
   ufcSel: {"base":[0,0,33,61,1046,547],"home":"centre","move":[{"box":[381,0,26,33,1048,548],"o":[13.5,30.4],"at":{"down":"","centre":"","up":"scale(0.985,0.925)"},"show":["up"]},{"box":[435,0,29,31,1048,575],"o":[13.5,3.4],"at":{"down":"","centre":"","up":"scale(1.005,1.035)"},"show":["up"]},{"box":[465,0,29,31,1048,575],"o":[13.5,3.4],"at":{"down":"scale(0.985,0.925)","centre":"","up":""},"show":["down"]},{"box":[408,0,26,33,1048,548],"o":[13.5,30.4],"at":{"down":"scale(1.005,1.035)","centre":"","up":""},"show":["down"]}]},
  } },
 'left': {
  src:'assets/a10c2/parts-left-1-3dd03ae3.webp', w:1024, h:457,
  parts:{
   masterArm: {"base":[477,0,82,104,610,428],"home":"arm","move":[{"box":[643,0,69,99,603,475],"show":["train"],"under":1},{"box":[225,329,45,80,621,462],"show":["train"]},{"box":[312,329,68,66,604,475],"show":["safe"],"under":1},{"box":[611,329,51,48,622,463],"show":["safe"]}]},
   gunPac: {"base":[560,0,82,103,721,427],"home":"arm","move":[{"box":[713,0,62,99,722,474],"show":["gunarm"],"under":1},{"box":[271,329,40,80,740,461],"show":["gunarm"]},{"box":[381,329,61,66,722,474],"show":["safe"],"under":1},{"box":[663,329,43,48,741,462],"show":["safe"]}]},
   cicu: {"base":[898,0,82,89,620,780],"home":"on","move":[{"box":[290,0,64,112,618,812],"show":["off"],"under":1},{"box":[815,0,41,94,636,799],"show":["off"]}]},
   jtrs: {"base":[0,329,82,89,698,779],"home":"on","move":[{"box":[355,0,61,111,700,812],"show":["off"],"under":1},{"box":[857,0,40,94,718,799],"show":["off"]}]},
   iffcc: {"base":[83,329,82,89,775,779],"home":"on","move":[{"box":[262,419,19,21,825,837],"show":["test"],"under":1},{"box":[417,0,59,111,778,812],"show":["off"],"under":1},{"box":[776,0,38,95,796,798],"show":["off"]},{"box":[166,329,58,84,779,811],"show":["test"],"under":1},{"box":[443,329,40,66,798,799],"show":["test"]}]},
   antiSkid: {"base":[484,329,71,56,271,446],"home":"on","move":[{"box":[758,329,37,46,284,484],"show":["off"],"under":1},{"box":[796,329,36,45,290,471],"show":["off"]}]},
   gearLever: {"base":[0,0,127,328,436,669],"home":"up","move":[{"box":[222,0,67,310,453,693],"show":["down"],"under":1},{"box":[128,0,93,327,470,678],"show":["down"]}]},
   mfcdL: {"base":[148,419,41,37,478,352],"home":"day","move":[{"box":[190,419,25,23,486,359],"o":[4,18],"at":{"day":"","night":"rotate(40deg)","off":"rotate(80deg)"}}]},
   saiCage: {"home":"uncaged","move":[{"box":[833,329,52,43,1074,611],"o":[22,1.6],"at":{"caged":"matrix(1.026,0,0.096,1.4,0,0)","uncaged":""},"show":["caged"]},{"box":[216,419,45,22,1077,612],"o":[19,0.6],"at":{"caged":"matrix(1.02,0,0.22,1.95,0,0)","uncaged":""},"show":["caged"]},{"box":[556,329,54,50,1072,622],"o":[27,25],"at":{"caged":"translate(4px,10.5px) scale(1.04,1.04)","uncaged":""},"show":["caged"]},{"box":[886,329,43,38,1076,629],"o":[21.5,19],"at":{"caged":"translate(4px,10.6px) scale(1.05,1.05) matrix(1,0,0,0.9,0,0) rotate(38deg) matrix(1,0,0,1.1111,0,0)","uncaged":""},"show":["caged"]}]},
   osbTad: {"base":[930,329,36,38,571,340],"move":[{"box":[967,329,36,38,571,340],"press":1}]},
   osbDsms: {"base":[0,419,36,38,638,340],"move":[{"box":[37,419,36,38,638,340],"press":1}]},
   osbAim9: {"base":[74,419,36,38,978,194],"move":[{"box":[111,419,36,38,978,194],"press":1}]},
   nmspEgi: {"home":"off","move":[{"box":[707,329,50,48,1544,797],"press":1}]},
  } },
 'lfront': {
  src:'assets/a10c2/parts-lfront-1-0dd307a4.webp', w:1024, h:105,
  parts:{
   boostWingL: {"base":[0,0,87,80,1227,699],"home":"on","move":[{"box":[0,81,32,24,1254,742],"o":[28,16.6],"at":{"off":"scale(1.0246,1.0246)","on":"rotate(70deg) scale(1.5,1)"}}]},
   boostWingR: {"base":[175,0,87,73,1301,761],"home":"on","move":[{"box":[0,81,32,24,1328,797],"o":[28,16.6],"at":{"off":"scale(1.0246,1.0246)","on":"rotate(70deg) scale(1.5,1)"}}]},
   boostMainL: {"base":[263,0,86,73,1132,798],"home":"on","move":[{"box":[33,81,31,24,1159,834],"o":[27.5,16.4],"at":{"off":"scale(1.0246,1.0246)","on":"rotate(70deg) scale(1.5,1)"}}]},
   boostMainR: {"base":[88,0,86,74,1206,855],"home":"on","move":[{"box":[65,81,31,24,1233,893],"o":[27.5,16],"at":{"off":"scale(1.0246,1.0246)","on":"rotate(70deg) scale(1.5,1)"}}]},
   yawSasL: {"base":[475,0,61,61,583,743],"home":"engage","move":[{"box":[954,0,38,31,574,776],"o":[32.9,17.3],"at":{"off":"rotate(63.07deg) scale(0.41,0.545) rotate(-8.6deg)","engage":"rotate(119.53deg) scale(1.09,0.545) rotate(-8.6deg)"}},{"box":[687,0,39,39,581,761],"o":[19.5,19.7],"at":{"off":"scale(0.545,0.545)","engage":"translate(24.7px,-19.7px) scale(0.545,0.545)"}}]},
   yawSasR: {"base":[537,0,68,61,641,813],"home":"engage","move":[{"box":[837,0,38,32,631,844],"o":[33.4,17.5],"at":{"off":"rotate(66.64deg) scale(0.4,0.545) rotate(-8.6deg)","engage":"rotate(122.4deg) scale(1.12,0.545) rotate(-8.6deg)"}},{"box":[606,0,40,40,639,829],"o":[20.0,20.0],"at":{"off":"scale(0.545,0.545)","engage":"translate(25.9px,-19.8px) scale(0.545,0.545)"}}]},
   pitchSasL: {"base":[350,0,58,63,701,878],"home":"engage","move":[{"box":[876,0,38,32,690,911],"o":[33.1,18.2],"at":{"off":"rotate(69.65deg) scale(0.39,0.545) rotate(-8.6deg)","engage":"rotate(122.04deg) scale(1.13,0.545) rotate(-8.6deg)"}},{"box":[647,0,39,40,699,897],"o":[19.5,19.8],"at":{"off":"scale(0.545,0.545)","engage":"translate(25px,-20.2px) scale(0.545,0.545)"}}]},
   pitchSasR: {"base":[409,0,65,63,763,950],"home":"engage","move":[{"box":[915,0,38,32,751,984],"o":[33.3,17.6],"at":{"off":"rotate(72.41deg) scale(0.38,0.545) rotate(-8.6deg)","engage":"rotate(123.25deg) scale(1.16,0.545) rotate(-8.6deg)"}},{"box":[727,0,39,39,761,970],"o":[19.4,19.3],"at":{"off":"scale(0.545,0.545)","engage":"translate(25.6px,-20.8px) scale(0.545,0.545)"}}]},
   lampTest: {"base":[767,0,34,33,826,732],"home":"out","move":[{"box":[802,0,34,33,826,732],"press":1}]},
  } },
 'oxy': {
  src:'assets/a10c2/parts-oxy-1-306e740b.webp', w:1024, h:150,
  parts:{
   oxySupply: {"base":[231,0,124,108,948,325],"home":"on","move":[{"box":[455,0,102,92,958,334],"show":["on"]},{"box":[655,0,96,67,974,359],"show":["off"]}]},
   oxyTest: {"base":[752,0,41,41,1101,660],"home":"out","move":[{"box":[794,0,39,39,1102,661],"press":1}]},
   pitotHeat: {"base":[0,0,230,150,1159,930],"home":"on","move":[{"box":[356,0,98,99,1200,957],"show":["on"]},{"box":[558,0,96,79,1262,1001],"show":["off"]}]},
  } },
 'radio': {
  src:'assets/a10c2/parts-radio-1-a9e00405.webp', w:1024, h:531,
  parts:{
   arc210: {"base":[733,0,82,99,590,535],"home":"trg","move":[{"box":[67,456,66,71,600,557],"show":["off"]},{"box":[816,0,66,79,600,549],"show":["tr"]},{"box":[883,0,66,79,600,549],"show":["adf"]},{"box":[134,456,66,71,600,557],"show":["chgprst"]},{"box":[0,456,66,75,600,553],"show":["test"]},{"box":[950,0,66,79,600,549],"show":["zero"]}]},
   eac: {"base":[201,456,52,68,839,162],"home":"arm","move":[{"box":[320,456,25,50,855,173],"o":[7,47.5],"at":{"off":"rotate(-163.951deg) scale(0.3787,1) rotate(79.9507deg)","arm":"rotate(-79.9507deg) scale(1,1) rotate(79.9507deg)"}},{"box":[457,456,26,26,856,168],"o":[13,13],"at":{"off":"translate(-21.6px,35.3px) rotate(-79.9507deg) scale(1,1) rotate(79.9507deg)","arm":"translate(0px,0px) rotate(-79.9507deg) scale(1,1) rotate(79.9507deg)"}}]},
   rdrAltm: {"base":[645,0,87,127,909,164],"home":"norm","move":[{"box":[254,456,65,60,891,229],"show":["dis"],"under":1},{"box":[395,456,61,47,886,242],"o":[56,26],"at":{"dis":"rotate(30deg) scale(0.98,0.98)"},"show":["dis"]},{"box":[346,456,48,49,892,225],"show":["dis"]}]},
   seatArm: {"base":[286,0,358,446,1044,259],"home":"armed","move":[{"box":[0,0,285,455,1239,0],"show":["locked"]}],"hit":{"locked":[1240,0,282,453]}},
  } },
 'raft': {
  src:'assets/a10c2/parts-raft-1-4b04c0bc.webp', w:1024, h:82,
  parts:{
   hmcs: {"base":[0,0,90,82,930,458],"home":"on","move":[{"box":[91,0,89,81,931,459],"show":["off"]},{"box":[181,0,89,81,931,459],"show":["bat"]}]},
  } },
 'rfront': {
  src:'assets/a10c2/parts-rfront-1-1d809cbb.webp', w:1024, h:257,
  parts:{
   apuGen: {"base":[70,194,96,62,1280,708],"home":"off","move":[{"box":[831,0,64,93,1282,676],"show":["pwr"]}]},
   emerFlood: {"base":[167,194,94,60,1460,606],"home":"off","move":[{"box":[767,0,63,94,1461,571],"show":["on"]}]},
   battSw: {"base":[216,115,58,74,1546,714],"home":"pwr","move":[{"box":[723,115,69,65,1547,723],"show":["off"]}]},
   acGenL: {"base":[509,115,58,72,1366,822],"home":"pwr","move":[{"box":[0,194,69,63,1367,831],"show":["off"]}]},
   acGenR: {"base":[275,115,58,74,1444,774],"home":"pwr","move":[{"box":[793,115,69,65,1445,783],"show":["off"]}]},
   inverter: {"base":[80,115,56,76,1360,648],"home":"stby","move":[{"box":[863,115,69,65,1361,659],"show":["test"]},{"box":[933,115,57,65,1361,659],"show":["off"]}]},
   canopySw: {"base":[0,0,80,114,1118,380],"home":"close","move":[{"box":[687,0,79,97,1119,381],"show":["hold"]},{"box":[643,115,79,71,1119,375],"show":["open"]}]},
   cmspMode: {"base":[81,0,121,102,979,581],"home":"semi","move":[{"box":[203,0,120,101,979,582],"show":["off"]},{"box":[324,0,120,101,979,582],"show":["stby"]},{"box":[445,0,120,101,979,582],"show":["man"]},{"box":[566,0,120,101,979,582],"show":["auto"]}]},
   mws: {"base":[137,115,78,76,770,685],"home":"on","move":[{"box":[262,194,65,43,787,717],"show":["off"]},{"box":[334,115,42,74,787,679],"show":["menu"]},{"box":[460,194,23,42,784,710],"o":[9.5,32.0],"at":{"on":"","off":"rotate(-36.71deg) scale(0.921,1) rotate(83.01deg)","menu":"rotate(-98.22deg) scale(2.537,1) rotate(83.01deg)"},"show":["on","off"]},{"box":[651,194,23,29,784,718],"o":[9.5,24.0],"at":{"on":"","off":"rotate(-36.71deg) scale(0.921,1) rotate(83.01deg)","menu":"rotate(-98.22deg) scale(2.537,1) rotate(83.01deg)"},"show":["menu"]},{"box":[675,194,30,29,783,691],"o":[15.0,14.3],"at":{"on":"","off":"translate(13.2px,23.5px) rotate(-36.71deg) scale(1.03,1.03) rotate(83.01deg)","menu":"translate(-13.2px,-23.5px) rotate(-98.22deg) scale(0.88,0.99) rotate(83.01deg)"}}]},
   jmr: {"base":[896,0,62,89,825,650],"home":"on","move":[{"box":[328,194,65,43,842,692],"show":["off"]},{"box":[377,115,43,74,842,654],"show":["menu"]},{"box":[484,194,22,42,839,685],"o":[9.8,31.8],"at":{"on":"","off":"rotate(-38.44deg) scale(0.876,1) rotate(85.58deg)","menu":"rotate(-99.88deg) scale(2.6,1) rotate(85.58deg)"},"show":["on","off"]},{"box":[823,194,22,28,839,693],"o":[9.8,23.8],"at":{"on":"","off":"rotate(-38.44deg) scale(0.876,1) rotate(85.58deg)","menu":"rotate(-99.88deg) scale(2.6,1) rotate(85.58deg)"},"show":["menu"]},{"box":[706,194,30,29,837,666],"o":[14.6,14.6],"at":{"on":"","off":"translate(13.2px,23.5px) rotate(-38.44deg) scale(1.03,1.03) rotate(85.58deg)","menu":"translate(-13.2px,-23.5px) rotate(-99.88deg) scale(0.88,0.99) rotate(85.58deg)"}}]},
   rwr: {"base":[568,115,74,72,878,640],"home":"on","move":[{"box":[507,194,65,42,893,669],"show":["off"]},{"box":[421,115,43,74,893,630],"show":["menu"]},{"box":[600,194,24,41,890,662],"o":[10.0,31.3],"at":{"on":"","off":"rotate(-31.64deg) scale(0.998,1) rotate(79.53deg)","menu":"rotate(-96.36deg) scale(2.556,1) rotate(79.53deg)"},"show":["on","off"]},{"box":[737,194,24,29,890,669],"o":[10.0,24.3],"at":{"on":"","off":"rotate(-31.64deg) scale(0.998,1) rotate(79.53deg)","menu":"rotate(-96.36deg) scale(2.556,1) rotate(79.53deg)"},"show":["menu"]},{"box":[762,194,30,29,892,643],"o":[14.6,14.6],"at":{"on":"","off":"translate(13.2px,23.5px) rotate(-31.64deg) scale(1.03,1.03) rotate(79.53deg)","menu":"translate(-13.2px,-23.5px) rotate(-96.36deg) scale(0.88,0.99) rotate(79.53deg)"}}]},
   disp: {"base":[0,115,79,78,932,614],"home":"on","move":[{"box":[394,194,65,43,947,646],"show":["off"]},{"box":[465,115,43,74,946,608],"show":["menu"]},{"box":[573,194,26,42,943,639],"o":[10.2,32.0],"at":{"on":"","off":"rotate(-30.05deg) scale(1.051,1) rotate(75.96deg)","menu":"rotate(-93.92deg) scale(2.449,1) rotate(75.96deg)"},"show":["on","off"]},{"box":[625,194,25,30,944,646],"o":[9.2,25.0],"at":{"on":"","off":"rotate(-30.05deg) scale(1.051,1) rotate(75.96deg)","menu":"rotate(-93.92deg) scale(2.449,1) rotate(75.96deg)"},"show":["menu"]},{"box":[793,194,29,29,948,620],"o":[14.3,14.6],"at":{"on":"","off":"translate(13.2px,23.5px) rotate(-30.05deg) scale(1.03,1.03) rotate(75.96deg)","menu":"translate(-13.2px,-23.5px) rotate(-93.92deg) scale(0.88,0.99) rotate(75.96deg)"}}]},
  } },
 'throttle': {
  src:'assets/a10c2/parts-throttle-1-802d7fc9.webp', w:1024, h:299,
  parts:{
   engOperL: {"base":[571,0,67,125,1060,495],"home":"norm","move":[{"box":[714,0,70,108,1044,559],"show":["motor"]},{"box":[496,0,74,149,1058,483],"show":["ign"]}]},
   engOperR: {"base":[639,0,74,109,1155,528],"home":"norm","move":[{"box":[785,0,71,108,1145,576],"show":["motor"]},{"box":[419,0,76,150,1158,499],"show":["ign"]}]},
   apuSw: {"base":[902,0,51,75,1076,689],"home":"off","move":[{"box":[857,0,44,88,1087,653],"show":["start"]}]},
   flapLever: {"base":[301,0,117,158,574,651],"home":"up","move":[{"box":[162,0,138,175,548,669],"show":["mvr"]},{"box":[0,0,161,239,525,669],"show":["dn"]}]},
   toTrim: {"base":[954,0,67,73,406,673],"home":"out","move":[{"box":[0,240,59,59,410,684],"show":["in"]}]},
  } },
};
