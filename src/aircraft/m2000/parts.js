/* Written by tools/build-parts.py. Do not edit. */
export const parts = {
 'brake': {
  src:'assets/m2000/parts-brake-1-f655cb9d.webp', w:1024, h:426,
  parts:{
   parkBrake: {"base":[0,0,464,426,1055,453],"home":"up","move":[{"box":[779,0,190,84,1318,463],"o":[102,42],"at":{"up":"","down":"translate(-18px,26px) rotate(-9deg)"},"show":["up"]},{"box":[465,0,313,226,1086,622],"o":[154,123],"at":{"down":"","up":"translate(22px,-30px) rotate(9deg)"},"show":["down"]}]},
  } },
 'caut': {
  src:'assets/m2000/parts-caut-1-52e03150.webp', w:1024, h:90,
  parts:{
   battSw: {"home":"on","move":[{"box":[0,0,75,90,701,546],"show":["off"]}]},
   trSw: {"home":"on","move":[{"box":[142,0,64,67,760,540],"show":["off"]}]},
   alt1: {"home":"on","move":[{"box":[76,0,65,72,816,518],"show":["off"]}]},
   alt2: {"home":"on","move":[{"box":[207,0,65,67,872,506],"show":["off"]}]},
  } },
 'engine': {
  src:'assets/m2000/parts-engine-1-e8c51de0.webp', w:1024, h:41,
  parts:{
   bingoSel: {"home":"12","move":[{"box":[120,0,23,26,1028,453],"show":["28"]},{"box":[72,0,23,27,1070,451],"show":["10"]},{"box":[96,0,23,27,1070,451],"show":["28"]}]},
   affDetot: {"base":[0,0,48,41,902,703],"home":"rest","move":[{"box":[49,0,22,30,917,706],"o":[6.5,5],"at":{"minus":"rotate(73.3353deg) scale(1.4757,1) rotate(-68.446deg)","rest":"rotate(68.446deg) scale(1,1) rotate(-68.446deg)","plus":"rotate(48.7046deg) scale(0.458,1) rotate(-68.446deg)"}},{"box":[144,0,15,14,924,724],"o":[7.4,7],"at":{"minus":"translate(1.2px,10.4px) rotate(68.446deg) scale(1,1) rotate(-68.446deg)","rest":"translate(0px,0px) rotate(68.446deg) scale(1,1) rotate(-68.446deg)","plus":"translate(-1.4px,-12.6px) rotate(68.446deg) scale(1.02,1.02) rotate(-68.446deg)"}}]},
  } },
 'fight': {
  src:'assets/m2000/parts-fight-1-176405de.webp', w:1024, h:56,
  parts:{
   fArm: {"base":[314,0,30,39,498,968],"home":"off","move":[{"box":[441,0,25,30,500,972],"show":["off"]},{"box":[495,0,25,19,499,960],"show":["arme"]},{"box":[467,0,27,25,509,960],"show":["arme"],"under":1}]},
   f530: {"base":[521,0,32,19,613,1041],"home":"off","move":[{"box":[554,0,32,19,613,1041],"press":1}]},
   fMag: {"base":[587,0,33,18,562,1042],"home":"mag","move":[{"box":[621,0,33,18,562,1042],"press":1}]},
   fLen: {"base":[655,0,32,18,712,986],"home":"out","move":[{"box":[688,0,32,18,712,986],"press":1}]},
   fRap: {"base":[721,0,32,18,761,986],"home":"out","move":[{"box":[754,0,32,18,761,986],"press":1}]},
   fSel: {"base":[787,0,12,14,1144,986],"home":"auto","move":[{"box":[800,0,12,13,1143,985],"o":[5.1,4.2],"at":{"g":"rotate(142.5494deg) scale(1.0019,1) rotate(-66.0375deg)","auto":"rotate(66.0375deg) scale(1,1) rotate(-66.0375deg)","d":"rotate(26.0033deg) scale(1.5439,1) rotate(-66.0375deg)"}},{"box":[813,0,9,9,1146,990],"o":[4.5,4.6],"at":{"g":"translate(-7.1px,-1.8px) rotate(66.0375deg) scale(1,1) rotate(-66.0375deg)","auto":"translate(0px,0px) rotate(66.0375deg) scale(1,1) rotate(-66.0375deg)","d":"translate(5.8px,-1.4px) rotate(66.0375deg) scale(1,1) rotate(-66.0375deg)"}}]},
   fPar: {"base":[345,0,24,34,1252,1017],"move":[{"box":[370,0,24,34,1252,1017],"press":1}]},
   fAut: {"base":[395,0,22,31,1195,978],"home":"man","move":[{"box":[418,0,22,31,1195,978],"press":1}]},
   fSight: {"home":"cclt","move":[{"box":[282,0,31,40,869,789],"show":["pred"]}]},
   fEnv: {"move":[{"box":[0,0,46,56,806,779],"show":["7"]},{"box":[47,0,46,56,806,779],"show":["11"]},{"box":[94,0,46,56,806,779],"show":["15"]},{"box":[141,0,46,56,806,779],"show":["25"]},{"box":[188,0,46,56,806,779],"show":["33"]},{"box":[235,0,46,56,806,779],"show":["40"]}]},
  } },
 'ftop': {
  src:'assets/m2000/parts-ftop-1-fb898659.webp', w:1024, h:64,
  parts:{
   radAltPower: {"home":"on","move":[{"box":[180,0,48,51,1227,696],"show":["test"]},{"box":[0,0,48,64,1227,699],"show":["off"]}]},
   hudAlt: {"home":"h","move":[{"box":[98,0,48,55,1227,572],"show":["zb"]},{"box":[49,0,48,60,1227,579],"show":["selh"]}]},
   hudPower: {"base":[147,0,32,55,982,802],"home":"on","move":[{"box":[369,0,22,34,986,806],"o":[7,-5],"at":{"off":"rotate(84.4547deg) scale(1.2162,1) rotate(-85.2811deg)","on":"rotate(85.2811deg) scale(1,1) rotate(-85.2811deg)","test":"rotate(85.5154deg) scale(0.6012,1) rotate(-85.2811deg)"}},{"box":[392,0,22,20,986,832],"o":[10.5,11.4],"at":{"off":"translate(1.5px,9.1px) rotate(84.4547deg) scale(0.95,0.95) rotate(-85.2811deg)","on":"translate(0px,0px) rotate(85.2811deg) scale(1,1) rotate(-85.2811deg)","test":"translate(-1.5px,-16.9px) rotate(85.5154deg) scale(1.07,1.07) rotate(-85.2811deg)"}}]},
   spinSw: {"home":"norm","move":[{"box":[331,0,37,40,439,787],"show":["vrille"]}]},
   panne: {"base":[229,0,50,50,597,513],"move":[{"box":[280,0,50,50,597,513],"press":1}]},
  } },
 'ins': {
  src:'assets/m2000/parts-ins-1-b0de4e27.webp', w:1024, h:71,
  parts:{
   insMode: {"base":[153,0,47,49,801,519],"home":"nav","move":[{"box":[243,0,33,15,812,521],"o":[29,4.2],"at":{"ar":"rotate(-171.8deg)","vei":"rotate(-148.9deg)","cal":"rotate(-113.4deg)","tst":"rotate(-82.6deg)","aln":"rotate(-54.9deg)","alcm":"rotate(-27.8deg)","nav":"rotate(0deg)","sec":"rotate(22.2deg)"}},{"box":[228,0,14,18,804,544],"o":[38.3,-2.5],"at":{"ar":"rotate(-171.8deg)","vei":"rotate(-148.9deg)","cal":"rotate(-113.4deg)","tst":"rotate(-82.6deg)","aln":"rotate(-54.9deg)","alcm":"rotate(-27.8deg)","nav":"rotate(0deg)","sec":"rotate(22.2deg)"}}]},
   insOp: {"base":[201,0,15,27,1077,322],"home":"n","move":[{"box":[217,0,10,21,1078,324],"o":[5.1,17.2],"at":{"main":"rotate(-147deg)","crv":"rotate(-112deg)","dci":"rotate(-78deg)","sts":"rotate(-39deg)","n":"rotate(0deg)"}}]},
   capSec: {"home":"on","move":[{"box":[73,0,79,68,1101,208],"show":["off"]}]},
   jvnSw: {"home":"n","move":[{"box":[0,0,72,71,1064,696],"show":["jvn"]}]},
  } },
 'laft': {
  src:'assets/m2000/parts-laft-1-a87317e9.webp', w:1024, h:224,
  parts:{
   paTest: {"base":[0,0,227,224,291,270],"home":"off","move":[{"box":[506,0,93,106,361,277],"show":["on"]}]},
   cdveTest: {"base":[228,0,219,187,522,344],"home":"off","move":[{"box":[448,0,57,170,540,308],"show":["short","long"]},{"box":[635,0,41,44,580,416],"show":["long"]},{"box":[600,0,34,85,587,338],"show":["long"]}]},
  } },
 'lcon': {
  src:'assets/m2000/parts-lcon-1-e87140ce.webp', w:1024, h:150,
  parts:{
   pelles: {"base":[81,0,78,133,1050,246],"home":"auto","move":[{"box":[503,0,50,58,1046,280],"show":["r"],"under":1},{"box":[371,0,65,72,1047,305],"show":["r"]}]},
   souris: {"base":[160,0,82,128,1108,318],"home":"auto","move":[{"box":[554,0,51,58,1104,347],"show":["r"],"under":1},{"box":[437,0,65,72,1105,372],"show":["r"]}]},
   becs: {"base":[0,0,80,150,1156,364],"home":"auto","move":[{"box":[293,0,77,90,1126,400],"show":["rentres"],"under":1},{"box":[243,0,49,107,1178,376],"show":["sortis"],"under":1},{"box":[901,0,19,33,1185,452],"o":[11,25],"at":{"rentres":"rotate(-143.1deg) scale(0.86,1) rotate(93.1deg)","sortis":"rotate(-64.1deg) scale(1.27,1) rotate(93.1deg)"},"show":["rentres","sortis"]},{"box":[686,0,45,51,1173,420],"o":[23,57],"at":{"rentres":"rotate(-143.1deg) scale(0.86,1) rotate(93.1deg)","sortis":"rotate(-64.1deg) scale(1.27,1) rotate(93.1deg)"},"show":["rentres","sortis"]},{"box":[921,0,45,32,1172,420],"o":[22.5,15.8],"at":{"rentres":"translate(-26.53px,19.62px) matrix(0.904,-0.1885,0.0748,1.1639,0,0)","sortis":"translate(25.23px,-5.71px) matrix(0.9275,0.2769,0.0641,0.7603,0,0)"},"show":["rentres","sortis"]}]},
   radarPower: {"base":[606,0,79,52,684,480],"home":"sil","move":[{"box":[732,0,72,45,688,484],"o":[40.3,31.1],"at":{"off":"matrix(0.9894,-0.0457,-0.0457,0.8037,0,0) rotate(-59.984deg) matrix(1.0134,0.0576,0.0576,1.2476,0,0)","pch":"matrix(0.9894,-0.0457,-0.0457,0.8037,0,0) rotate(-30.0673deg) matrix(1.0134,0.0576,0.0576,1.2476,0,0)","sil":"matrix(0.9894,-0.0457,-0.0457,0.8037,0,0) rotate(0deg) matrix(1.0134,0.0576,0.0576,1.2476,0,0)","em":"matrix(0.9894,-0.0457,-0.0457,0.8037,0,0) rotate(29.9632deg) matrix(1.0134,0.0576,0.0576,1.2476,0,0)"}}]},
   cutoffBtn: {"base":[849,0,51,34,881,852],"home":"out","move":[{"box":[967,0,45,24,884,878]},{"box":[805,0,43,40,885,856],"o":[21.4,20],"at":{"out":"","in":"translate(0.2px,4.6px) scale(0.985,0.985)"}}]},
  } },
 'lfwd': {
  src:'assets/m2000/parts-lfwd-1-d0703360.webp', w:1024, h:479,
  parts:{
   gearLever: {"base":[0,0,225,297,619,0],"home":"up","move":[{"box":[366,0,146,166,643,5],"o":[73.4,83.9],"at":{"down":"translate(-16px,118.6px) matrix(0.84,0,0.146,0.93,0,0)","up":"translate(0px,0px) matrix(1,0,0,1,0,0)"}}]},
   fbwGain: {"base":[226,0,139,202,860,202],"home":"norm","move":[{"box":[641,0,99,105,869,285],"show":["gain"]},{"box":[823,396,14,17,956,304],"show":["gain"]},{"box":[151,396,74,81,892,260],"show":["gain"]},{"box":[549,396,68,75,899,261],"show":["gain"]}]},
   gLimiter: {"base":[513,0,127,134,1001,295],"home":"charges","move":[{"box":[618,396,67,55,1028,313],"show":["aa"]},{"box":[763,396,59,47,1037,313],"show":["aa"]}]},
   vuhfMode: {"base":[827,0,93,100,427,492],"home":"ff","move":[{"box":[161,298,76,90,436,501],"show":["o"],"under":1},{"box":[896,298,69,83,444,503],"show":["o"]},{"box":[0,396,80,83,432,506],"show":["hq"],"under":1},{"box":[475,396,73,76,440,508],"show":["hq"]},{"box":[238,298,76,90,436,499],"show":["sv"],"under":1},{"box":[81,396,69,83,444,501],"show":["sv"]},{"box":[921,0,76,97,436,492],"show":["dl"],"under":1},{"box":[488,298,69,89,444,495],"show":["dl"]},{"box":[84,298,76,94,436,495],"show":["g"],"under":1},{"box":[558,298,69,86,444,498],"show":["g"]},{"box":[628,298,81,84,436,505],"show":["en"],"under":1},{"box":[226,396,74,77,444,507],"show":["en"]}]},
   uhfMode: {"base":[741,0,85,101,697,369],"home":"m","move":[{"box":[0,298,83,97,696,370],"show":["h"],"under":1},{"box":[315,298,75,90,704,372],"show":["h"]},{"box":[710,298,92,84,685,383],"show":["f1"],"under":1},{"box":[301,396,86,77,692,385],"show":["f1"]},{"box":[803,298,92,84,698,383],"show":["ar"],"under":1},{"box":[388,396,86,77,705,385],"show":["ar"]}]},
   gunArm: {"base":[391,298,96,90,869,69],"home":"up","move":[{"box":[686,396,76,50,886,87],"o":[71,17],"at":{"up":"rotate(0deg)","down":"rotate(-40deg) scale(0.96,0.96)"}}]},
  } },
 'main': {
  src:'assets/m2000/parts-main-1-d468c285.webp', w:1024, h:72,
  parts:{
   vtbPower: {"base":[419,0,32,34,1244,741],"home":"on","move":[{"box":[690,0,26,25,1247,744],"o":[12.8,12],"at":{"off":"translate(-0.9px,14.4px) scale(1,1.03)","on":""}}]},
   sbyAdiKnob: {"base":[756,0,18,18,675,387],"home":"uncaged","move":[{"box":[775,0,13,14,677,389],"o":[23,29],"at":{"caged":"rotate(-36deg)","uncaged":""}}]},
   hsiMode: {"base":[789,0,11,13,1581,478],"home":"nav","move":[{"box":[329,0,43,47,1584,465],"o":[21.4,23.4],"at":{"cvnav":"matrix(1,0,0,1.0899,0,0) rotate(-18.3824deg) matrix(1,0,0,0.9175,0,0)","nav":"matrix(1,0,0,1.0899,0,0) rotate(0deg) matrix(1,0,0,0.9175,0,0)","tac":"matrix(1,0,0,1.0899,0,0) rotate(18.7907deg) matrix(1,0,0,0.9175,0,0)","vad":"matrix(1,0,0,1.0899,0,0) rotate(37.5326deg) matrix(1,0,0,0.9175,0,0)","rho":"matrix(1,0,0,1.0899,0,0) rotate(57.3263deg) matrix(1,0,0,0.9175,0,0)","theta":"matrix(1,0,0,1.0899,0,0) rotate(78.9649deg) matrix(1,0,0,0.9175,0,0)","tel":"matrix(1,0,0,1.0899,0,0) rotate(100.6036deg) matrix(1,0,0,0.9175,0,0)"}}]},
   masterArm: {"base":[0,0,54,72,120,478],"home":"off","move":[{"box":[235,0,43,55,125,486],"show":["off"]},{"box":[373,0,45,36,119,460],"show":["arme"]},{"box":[279,0,49,51,139,460],"show":["arme"],"under":1}]},
   pcaApp: {"base":[452,0,60,34,428,519],"home":"off","move":[{"box":[513,0,60,34,428,519],"press":1}]},
   pca530: {"base":[574,0,57,34,345,623],"home":"off","move":[{"box":[632,0,57,34,345,623],"press":1}]},
   missileSel: {"base":[717,0,20,24,1360,541],"home":"auto","move":[{"box":[738,0,17,22,1360,539],"o":[7,6.6],"at":{"g":"rotate(130.2364deg) scale(0.8872,1) rotate(-69.6769deg)","auto":"rotate(69.6769deg) scale(1,1) rotate(-69.6769deg)","d":"rotate(34.7432deg) scale(1.3103,1) rotate(-69.6769deg)"}},{"box":[801,0,14,13,1364,550],"o":[7,6.4],"at":{"g":"translate(-10.6px,-3px) rotate(69.6769deg) scale(1,1) rotate(-69.6769deg)","auto":"translate(0px,0px) rotate(69.6769deg) scale(1,1) rotate(-69.6769deg)","d":"translate(8.4px,-2.2px) rotate(69.6769deg) scale(1,1) rotate(-69.6769deg)"}}]},
   s530Salvo: {"base":[55,0,46,63,1565,607],"move":[{"box":[102,0,46,63,1565,607],"press":1}]},
   s530Fire: {"base":[149,0,42,59,1458,527],"home":"man","move":[{"box":[192,0,42,59,1458,527],"press":1}]},
  } },
 'nav': {
  src:'assets/m2000/parts-nav-1-3ed6a9ef.webp', w:1024, h:863,
  parts:{
   epSw: {"home":"on","move":[{"box":[647,610,93,81,1278,277],"show":["off"]}]},
   avSon: {"home":"on","move":[{"box":[145,610,98,97,1364,369],"show":["off"]}]},
   pitotHeat: {"home":"on","move":[{"box":[0,0,180,181,1440,458],"show":["off"]}]},
   pcnParam: {"home":"drlt","move":[{"box":[181,0,146,151,726,470],"show":["dldg"]},{"box":[328,0,154,151,718,470],"show":["dalt"]},{"box":[483,0,148,150,740,470],"show":["rdtd"]},{"box":[770,182,157,141,714,470],"show":["dec"]},{"box":[0,330,137,141,735,470],"show":["prho"]},{"box":[298,330,154,138,735,470],"show":["lg"]},{"box":[453,330,143,138,733,470],"show":["trvs"]},{"box":[728,330,151,137,737,470],"show":["alt"]},{"box":[166,472,148,135,740,470],"show":["cppd"]},{"box":[315,472,157,135,714,470],"show":["dvfv"]}]},
   pcnPrep: {"base":[78,736,75,64,677,420],"home":"out","move":[{"box":[154,736,75,64,677,420],"press":1}]},
   pcnKeypad: {"home":"out","move":[{"box":[791,736,76,62,929,301],"press":1,"show":["out"]},{"box":[946,736,76,61,990,269],"press":1,"show":["out"]},{"box":[0,803,76,60,1051,236],"press":1,"show":["out"]},{"box":[398,736,77,63,970,350],"press":1,"show":["out"]},{"box":[476,736,77,63,1033,316],"press":1,"show":["out"]},{"box":[868,736,77,62,1094,284],"press":1,"show":["out"]},{"box":[0,736,77,66,1014,399],"press":1,"show":["out"]},{"box":[554,736,77,63,1077,364],"press":1,"show":["out"]},{"box":[632,736,77,63,1138,331],"press":1,"show":["out"]},{"box":[710,736,80,63,1122,416],"press":1,"show":["out"]}]},
   pcnInsert: {"base":[77,803,56,50,1197,391],"home":"out","move":[{"box":[134,803,56,50,1197,391],"press":1}]},
   pcnVal: {"base":[230,736,83,64,878,564],"home":"out","move":[{"box":[314,736,83,64,878,564],"press":1}]},
   iffPower: {"home":"off","move":[{"box":[138,330,159,139,1212,471],"show":["cont"]},{"box":[0,610,144,125,1227,471],"show":["sect"]}]},
   ewMode: {"home":"normal","move":[{"box":[597,330,130,138,994,821],"show":["pcm"]},{"box":[809,472,150,126,974,833],"show":["vei"]}]},
   jammerSw: {"home":"on","move":[{"box":[416,610,76,95,1113,810],"show":["test"]},{"box":[824,610,76,78,1122,827],"show":["off"]}]},
   rwrSw: {"home":"on","move":[{"box":[493,610,74,95,1169,779],"show":["test"]},{"box":[901,610,77,76,1177,798],"show":["off"]}]},
   mlwsSw: {"home":"on","move":[{"box":[244,610,80,96,1222,746],"show":["test"]},{"box":[568,610,78,83,1231,760],"show":["off"]}]},
   decoyMode: {"home":"sa","move":[{"box":[325,610,90,96,1278,715],"show":["au"]},{"box":[741,610,82,80,1286,731],"show":["off"]}]},
   decoyProg: {"home":"1","move":[{"box":[632,0,145,149,1367,624],"show":["4"]},{"box":[778,0,132,149,1368,623],"show":["3"]},{"box":[0,182,157,147,1349,626],"show":["2"]},{"box":[158,182,136,147,1368,636],"show":["9"]},{"box":[295,182,154,146,1368,636],"show":["8"]},{"box":[450,182,145,146,1358,636],"show":["10"]},{"box":[596,182,173,145,1365,636],"show":["7"]},{"box":[0,472,165,137,1364,635],"show":["5"]},{"box":[473,472,163,132,1341,636],"show":["a"]},{"box":[637,472,171,130,1367,636],"show":["6"]}]},
  } },
 'pit': {
  src:'assets/m2000/parts-pit-1-99506e3a.webp', w:1024, h:203,
  parts:{
   chuteLever: {"base":[375,0,88,74,216,628],"home":"forward","move":[{"box":[464,0,73,60,223,634],"show":["forward"]},{"box":[538,0,67,55,141,707],"show":["aft"]}]},
   canopyLock: {"base":[0,0,126,203,1625,454],"home":"forward","move":[{"box":[127,0,104,193,1639,460],"show":["forward"]},{"box":[232,0,142,186,1648,487],"show":["aft"]}]},
  } },
 'start': {
  src:'assets/m2000/parts-start-1-ee9931f8.webp', w:1024, h:291,
  parts:{
   pumpL: {"home":"on","move":[{"box":[935,0,84,85,1282,693],"show":["off"]}]},
   pumpR: {"home":"on","move":[{"box":[847,0,87,86,1370,630],"show":["off"]}]},
   coupeFeu: {"home":"open","move":[{"box":[154,0,162,127,1345,707],"show":["closed"]}]},
   ignSel: {"home":"d","move":[{"box":[645,0,111,91,1260,801],"show":["vent"]},{"box":[757,0,89,91,1282,801],"show":["g"]}]},
   starterPump: {"home":"off","move":[{"box":[0,208,88,83,1194,755],"show":["on"]}]},
   starterCover: {"move":[{"box":[317,0,111,111,1163,845],"show":["closed"]},{"box":[0,0,153,207,1132,747],"show":["open"]}]},
   starterBtn: {"move":[{"box":[429,0,107,107,1165,847],"press":1,"show":["out"],"under":1},{"box":[537,0,107,107,1165,847],"press":1,"show":["in"],"under":1}]},
  } },
};
