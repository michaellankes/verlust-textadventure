// Feste Sprites für Figur und Hund. Farben nur aus der 16er-Palette. "." = durchsichtig.
// Grundrichtung: Figur schaut nach rechts, Hund nach links; Spiegeln mit flip.
export const COLORS = { K: "001418", D: "002024", M: "143444", L: "443444", B: "806058", b: "6c4c44", h: "a49484", G: "c4ac9c" };
const S = {};
// ---------- Aussenszenen: Figur 20 hoch, Hund etwa 9 hoch ----------
S.FIG_STAND = ["...KKK...","..KDDDK..",".KDDDDMK.",".KDDDDMK.",".KDDDDKK.","..KDDDK..","..KDDDDK.",".KDDDDDMK",".KDDDDDMK","KDDDDDDMK","KDDDDDDMK","KDDDDDDMK","KDDDDDDMK",".KDDDDDMK",".KDDDDDMK",".KDDDDMK.",".KKKKKKK.","..KL.KL..","..KL.KL..","..KK.KK.."];
S.FIG_WALK_BACK = ["...KKK...","..KDDDK..",".KDDDDDK.",".KDDDDDK.",".KDDDDDK.","..KDDDK..",".KDDDDDK.","KDDDDDDDK","KDDDDDDDK","KMDDDDDMK","KMDDDDDMK","KMDDDDDMK","KDDDDDDDK",".KDDDDDK.",".KDDDDDK.",".KDDDDDK.",".KKKKKKK.","..KL.KL..",".KL...KL.",".KK...KK."];
S.FIG_DRINK = ["...KKK...KK.","..KDDDK.KGK.",".KDDDDMKKGK.",".KDDDDMMMKK.",".KDDDDKMK...","..KDDDKMK...","..KDDDDMK...",".KDDDDDMK...",".KDDDDDMK...","KDDDDDDMK...","KDDDDDDMK...","KDDDDDDMK...","KDDDDDDMK...",".KDDDDDMK...",".KDDDDDMK...",".KDDDDMK....",".KKKKKKK....","..KL.KL.....","..KL.KL.....","..KK.KK....."];
S.FIG_HAND = ["...KKK......","..KDDDK.....",".KDDDDMK....",".KDDDDMK....",".KDDDDKK....","..KDDDK.....","..KDDDDK....",".KDDDDDMK...",".KDDDDDMMK..","KDDDDDDKMK..","KDDDDDDKMK..","KDDDDDDK.MK.","KDDDDDDK.KMK",".KDDDDDK..KK",".KDDDDDK....",".KDDDDMK....",".KKKKKKK....","..KL.KL.....","..KL.KL.....","..KK.KK....."];
S.DOG_WALK = [".KK.........","KbBK........","KBBBK......K","hBBBKKKKKKbK","KKKBBBBBBBK.","..KbBBBBBbK.","..KbKKKKbK..","..Kb.K.Kb.K.","..KK.KK.KKK."];
S.DOG_SIT_UP = ["..K.......",".KbK......",".KBBK.....","KhBKBK....",".KhBBK....","..KBBK....","..KBBBK...","..KBBBBK..","..KhBBBbK.","..KhKBBbK.","..KK.KKKKK"];
S.DOG_PAW = [".KK.........","KbBK........","KBBBK......K","hBBBKKKKKKbK","KKKBBBBBBBK.",".KbbBBBBBbK.",".KK.KKKKbK..","....K..Kb.K.","....K..KK.KK"];
S.DOG_RUN = [".KK...........","KbBK.........K","hBBBKKKKKKKKbK","KKKBBBBBBBBBK.","KbbKKbBBBbKKbK","Kb.....KK...Kb","KK..........KK"];
// ---------- Nahe Innenräume: Figur 30 hoch, Hund etwa 12 hoch ----------
S.FIG_STAND_L = ["....KKKK.....","...KDDDDK....","..KDDDDDMK...","..KDDDDDMK...","..KDDDDDMK...","..KDDDDDMK...","..KDDDDKKK...","...KDDDDK....","...KDDDDDK...","..KDDDDDDMK..",".KDDDDDDDMK..",".KDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.","KDDDDDDDDMMK.",".KDDDDDDDMMK.",".KDDDDDDDMMK.",".KDDDDDDDMK..",".KDDDDDDDMK..",".KDDDDDDDMK..",".KKKKKKKKKK..","..KLL..KLL...","..KLL..KLL...","..KLL..KLL...","..KLL..KLL...","..KKK..KKK..."];
S.FIG_SIT_L = ["....KKKK.......","...KDDDDK......","..KDDDDDMK.....","..KDDDDDMK.....","..KDDDDDMK.....","..KDDDDKKK.....","...KDDDK.......","..KDDDDDDK.....",".KDDDDDDDMK....",".KDDDDDDDMK....","KDDDDDDDDMMK...","KDDDDDDDDMMKK..","KDDDDDDDDMMMMK.","KDDDDDDDDMMMMK.","KDDDDDDDDDMMMK.","KDDDDDDDDLLLLK.","KDDDDDDDDLLLLLK",".KKKKKKKKKKKKKK"];
S.DOG_WALK_L = ["..KK..............",".KbBK.............","KBBBBK............","KBhBBBK..........K","hBBBBBKKKKKKKKKKbK","KhKKBBBBBBBBBBBBK.",".KK.KBBBBBBBBBBbK.","....KbBBBBBBBBbK..","....KbBKKKKKKbBK..","....KbK.KbK.KbK.K.","....KbK.KbK.KbK.K.","....KK..KK..KK..K."];
S.DOG_TROT_GLOVE_L = ["..KK..............",".KbBK.............","KBBBBK............","KBhBBBK..........K","KKBBBBKKKKKKKKKKbK","KGGKBBBBBBBBBBBBK.","GGGGKBBBBBBBBBBbK.","KGGKKbBBBBBBBBbK..","...KbBKKKKKKKbBK..","...KbK.KbK..KbK.K.","...KbK.KbK..KbK.K.","...KK..KK...KK..K."];
S.DOG_SNIFF_L = ["................KK","...........KKKKKbK","......KKKKKBBBBBK.",".....KBBBBBBBBBbK.","....KBBBBBBBBBBbK.","...KBBBBBBBBBBbK..","..KBBKbBKKKKKbBK..",".KBBK.KbK...KbK...","KBBBK.KbK...KbK...","KhBBK.KbK...KbK...","KhhK..KbK...KbK...",".KK...KKK...KKK..."];
S.DOG_LIE_L = [".KK.............","KbBK............","KBBBK...........","hBBBBK..........","KhBBBKKKKKKKKK..",".KKBBBBBBBBBBbK.","..KbBBBBBBBBBbKK",".KhhKbBBBBBBbKbK","KKKKKKKKKKKKKKK."];
S.DOG_CURL_L = ["....KKKKKK....","..KKBBBBBBKK..",".KBBBBBBBBBbK.","KBBKKBBBBBBbbK","KBKhBKBBBBBbbK","KbBBBbKBBBbbK.",".KKbbbbbbbbK..","...KKKKKKKK..."];
export const SPRITES = S;
