import {
  A, at, b, board, BLU, box, burst, card, clock, desk, dot, door, E, each, fly, GLD, GRN, house, lerp, line, M, man, N, on, ORG, P, paper, phone,
  RED, run, say, server, story, steam, T, TEA, tower, tx, V, VIO, WHT, wob, X, type Stories,
} from './kit';

const INK = '#22264A';
/** Rooms of a house seen from the front. */
const rooms = (items: Array<[string, string]>, hot = -1, dark = false) => {
  box(-420, -170, 840, 420, 8, '#F0DFC0', '#8A5F42', 12);
  items.forEach(([e, t], j) => { const x = -280 + (j % 3) * 280; const y = -65 + Math.floor(j / 3) * 210; box(x - 134, y - 99, 268, 198, 6, j === hot ? '#FFE3A8' : dark ? '#1A1C30' : '#D9C4A0', j === hot ? GLD : '#8A5F42', 6); at(0, 0, () => { E(e, x, y - 24, 100); tx(t, x, y + 64, 42, dark && j !== hot ? WHT : INK, 250); }, { a: dark && j !== hot ? 0.25 : 1 }); });
};
const seat = (x: number, y: number) => { box(x - 60, y, 120, 20, 6, '#C98A5A'); box(x - 52, y + 20, 14, 60, 0, '#8A5F42'); box(x + 38, y + 20, 14, 60, 0, '#8A5F42'); };
const keyIcon = (x: number, y: number, s: number, i?: number) => E('🔑', x, y, s, { i });
const belt = (y: number) => { box(-480, y, 960, 26, 13, '#444A66'); each(14, (j) => dot(-460 + j * 71, y + 13, 8, '#8A93B8')); };
const big = (x: number, y: number, t: string, col: string, i?: number) => at(x, y, () => { box(-110, -80, 220, 160, 20, 'rgba(10,13,38,0.72)', col, 8); tx(t, 0, 4, 60, WHT, 190); }, { s: i ? b(i) : 1 });

export const linux: Stories = {
  'file-system-hierarchy': story('day', [
    ['In a house every room |has its place. |Knives are in the kitchen, |post is in the hall.', () => { rooms(HOME, on(3) ? 1 : on(2) ? 0 : -1); if (on(1)) burst(0, 20, 1, 420); }],
    ['Come into |any other house, and you know |where to look.', () => { house(-330, 225, 1.1, { col: ORG }); house(0, 225, 1.1, { col: BLU }); house(330, 225, 1.1, { col: GRN }); if (on(1)) man(M(1, -470, -120, 1.8), 262, 0.4, { k: 1, walk: b(1, 1.8) < 1 }); if (on(2)) each(3, (j) => { E('🔪', -330 + j * 330, -120, 90, { i: 2 }); V(-265 + j * 330, -120, 30, 2, 12); }); }],
  ], ['The |house is the root folder, one slash. The |rooms are etc, var and home. |Same in every house: every Linux system.', [
    ['🏠', 'House', '/ (root)'], ['🚪', 'Rooms', '/etc  /var  /home'], ['🔁', 'Same in every house', 'Same on every server'],
  ]]),

  'ls-cd-pwd': story('night', [
    ['You are in |a dark house. |Where am I? You ask: pwd.', () => { rooms(HOME, on(2) ? 2 : -1, true); man(280, 90, 0.3, { k: 1, mouth: 'o' }); if (on(2)) P('pwd', 280, -235, 2, { size: 50 }); if (on(2)) A(2, 280, -205, 280, -170); }],
    ['You |switch on the light and see what is in the room. That is |ls.', () => { box(-420, -170, 840, 420, 8, on(1) ? '#FFE9B8' : '#14162B', '#8A5F42', 12); if (on(1)) { E('💡', 0, -120, 100, { i: 1 }); ['🛋️', '📺', '🪴', '📚'].forEach((e, j) => E(e, -300 + j * 200, 100, 150)); } else man(0, 235, 0.42, { k: 1, mouth: 'o' }); if (on(2)) P('ls', 330, -230, 2, { size: 56 }); }],
    ['You go |through a door into another room: |cd.', () => { box(-420, -170, 420, 420, 8, '#D9C4A0', '#8A5F42', 12); box(0, -170, 420, 420, 8, '#CFE4FF', '#8A5F42', 12); door(0, 245, on(1) ? 1 : 0, 1.05); E('🛋️', -300, 160, 130); E('🛏️', 300, 160, 140); man(M(1, -170, 150, 1.6), 255, 0.42, { k: 1, walk: on(1) && b(1, 1.6) < 1 }); if (on(2)) P('cd bedroom', 210, -230, 2, { size: 50 }); }],
  ], ['|Where am I is pwd. |Light on is ls. |Go through a door is cd. Two dots mean: |one room back.', [
    ['📍', 'Where am I?', 'pwd'], ['💡', 'Light on', 'ls'], ['🚪', 'Go into a room', 'cd logs'], ['↩️', 'One room back', 'cd ..'],
  ]]),

  'cp-mv-rm': story('office', [
    ['cp is |a photocopier. Now you have |the paper twice.', () => { box(-170, 10, 340, 220, 16, '#8A93B8', WHT, 6); box(-150, -20, 300, 34, 8, '#5A6390'); if (on(1)) box(-140 + ((T * 200) % 260), -14, 24, 20, 4, '#BFF7FF'); paper(-320, -20, 170, 210, ['plan'], { size: 56 }); fly(2, 0, 60, 320, -20, () => paper(0, 0, 170, 210, ['plan'], { size: 56, col: GRN })); P('cp', 0, -190, 1, { size: 64 }); }],
    ['mv means: |carry the paper to another folder. There is |still only one.', () => { E('📁', -320, 80, 200); E('📂', 320, 80, 200); const x = M(1, -320, 270, 1.6); man(x - 60, 245, 0.45, { k: 1, walk: on(1) && b(1, 1.6) < 1, arms: [0.3, 1.5] }); paper(x + 40, 30, 110, 140, ['plan'], { size: 40 }); P('mv', 0, -190, 1, { size: 64 }); if (on(2)) N('1', 320, -110, 90, GLD, 2); }],
    ['rm is |a shredder. There is |no wastebasket to get it back from.', () => { const k = b(1, 1.5); if (k < 1) paper(0, lerp(-110, 50, k), 170, 210 * (1 - k * 0.9), k < 0.5 ? ['plan'] : [], { size: 56 }); box(-190, 60, 380, 170, 16, '#5A6390', WHT, 6); if (k > 0.2) each(12, (j) => box(-130 + j * 23, 235, 10, 50 * k, 2, WHT)); P('rm', 0, -245, 1, { size: 60, col: RED }); if (on(2)) { E('🗑️', 350, 110, 170, { i: 2 }); X(350, 110, 95, 2); } }],
  ], ['|Photocopier is cp. |Carrying is mv, and also renaming. The |shredder is rm: gone for good.', [
    ['🖨️', 'Photocopier', 'cp plan.txt copy.txt'], ['🚶', 'Carry', 'mv plan.txt docs/'], ['🗑️', 'Shredder', 'rm plan.txt'],
  ]]),

  'mkdir-touch': story('room', [
    ['mkdir puts |an empty box on the shelf.', () => { box(-440, 130, 880, 24, 6, '#C98A5A'); fly(1, 0, -260, 0, 60, () => { box(-110, -70, 220, 140, 8, '#C98A5A', '#8A5F42', 6); tx('logs', 0, 5, 64); }, { arc: 0 }); P('mkdir logs', 0, -200, 1, { size: 54 }); man(-370, 262, 0.42, { k: 1, arms: [0.3, 1.9] }); }],
    ['touch puts |an empty sheet of paper on it. Is there |already one? Then only |the date changes.', () => { box(-440, 130, 880, 24, 6, '#C98A5A'); fly(1, -200, -260, -200, 20, () => paper(0, 0, 170, 210, [' ']), { arc: 0 }); P('touch app.log', -180, -200, 1, { size: 50 }); if (on(2)) paper(220, 20, 170, 210, ['app.log', on(3) ? 'today' : 'Monday'], { size: 44, i: 2, col: on(3) ? GRN : undefined }); if (on(3)) burst(220, 20, 3, 200, GRN); }],
    ['You need |boxes inside boxes? One command can |do it all at once.', () => { [[560, 330, 'app'], [390, 220, '2026'], [220, 115, 'logs']].forEach(([w, h, t], j) => at(0, 60, () => { box(-(w as number) / 2, 150 - (h as number), w as number, h as number, 8, ['#A8703E', '#C98A5A', '#E0AC78'][j], '#6B4326', 6); tx(String(t), 0, 150 - (h as number) + 34, 48, INK); }, { s: on(1) ? b(1, 0.4 + j * 0.3) : 0 })); P('mkdir -p app/2026/logs', 0, -210, 2, { size: 46 }); }],
  ], ['The |empty box is a new folder. The |empty sheet is a new file. |Boxes in boxes is mkdir with minus p.', [
    ['📦', 'Empty box', 'mkdir logs'], ['📄', 'Empty sheet', 'touch app.log'], ['🪆', 'Boxes in boxes', 'mkdir -p a/b/c'],
  ]]),

  'cat-less-head-tail': story('room', [
    ['A long book. cat |reads the whole book aloud. |Hours!', () => { E('📖', -60, 80, 280); man(-370, 245, 0.55, { k: 1, mouth: 'talk' }); if (on(1)) { say('… and then … and then …', 60, -120, 1, { size: 40 }); } if (on(2)) clock(390, 40, 85, T * 1.5); }],
    ['head shows |the first page. tail shows |the last page.', () => { pagesRow(on(2) ? 6 : on(1) ? 0 : -1); if (on(1)) P('head', -330, -190, 1, { size: 56, col: GRN }); if (on(2)) P('tail', 330, -190, 2, { size: 56, col: ORG }); }],
    ['less lets you |turn the pages yourself and |look for a word.', () => { pagesRow(on(1) ? Math.floor((T * 1.2) % 7) : 0); P('less', 0, -200, 1, { size: 60 }); if (on(2)) E('🔎', wob(0, 260, 1.4), 140, 130, { i: 2 }); }],
  ], ['|All at once is cat. |First page is head. |Last page is tail, and minus f shows new lines live. |Turn pages is less.', [
    ['📢', 'All at once', 'cat app.log'], ['⬆️', 'First page', 'head -n 20 app.log'], ['⬇️', 'Last page', 'tail -f app.log'], ['📖', 'Turn pages', 'less app.log'],
  ]]),

  'permissions-chmod': story('warm', [
    ['A shared flat. The person who |owns the fridge |may do everything.', () => { fridge(-180); man(130, 245, 0.55, { k: 1, mouth: 'laugh', hat: on(1) ? 'crown' : undefined }); if (on(2)) ['👀', '✏️', '🏃'].forEach((e, j) => E(e, 280 + (j % 2) * 120, -90 + Math.floor(j / 2) * 130, 100, { i: 2 })); }],
    ['The flatmates |may look and take something. Guests |may not touch anything.', () => { fridge(0); man(-340, 245, 0.52, { k: 2 }); man(340, 245, 0.52, { k: 3, mouth: on(2) ? 'sad' : 'smile' }); P('flatmate', -340, -85, undefined, { size: 38 }); P('guest', 340, -85, undefined, { size: 38 }); if (on(1)) E('👀', -200, 20, 90, { i: 1 }); if (on(2)) X(200, 30, 60, 2); }],
  ], ['|Look, change and start are read, write and execute. |Owner, flatmates and guests are user, group and others. |Numbers: 4, 2 and 1.', [
    ['👀', 'Look, change, start', 'r = 4, w = 2, x = 1'], ['🧑‍🤝‍🧑', 'Three kinds of people', 'user, group, others'], ['🔢', 'Everything, look, nothing', 'chmod 740'],
  ]]),

  'ownership-chown': story('office', [
    ['There is |a name on a lunch box. The person with this name |decides about it.', () => { lunch(-60, 60, 'Asha'); man(-370, 245, 0.55, { k: 1, mouth: on(2) ? 'laugh' : 'smile', hat: on(2) ? 'crown' : undefined }); man(350, 245, 0.55, { k: 2 }); if (on(1)) A(1, -60, -150, -60, -20); }],
    ['chown sticks |a new name on it. Now it |belongs to somebody else.', () => { lunch(-20, 60, on(1) ? 'Ravi' : 'Asha', on(1)); man(-370, 245, 0.55, { k: 1 }); man(350, 245, 0.55, { k: 2, mouth: on(2) ? 'laugh' : 'smile', hat: on(2) ? 'crown' : undefined }); if (on(1)) burst(-20, 60, 1, 220); P('chown ravi', -20, -190, 1, { size: 52 }); }],
    ['Only |the boss may change names.', () => { lunch(0, 60, 'Ravi'); man(-340, 245, 0.62, { k: 4, hat: 'crown', shirt: VIO }); man(350, 245, 0.5, { k: 3, mouth: 'flat' }); if (on(1)) { P('sudo', -340, -215, 1, { size: 52, col: GRN }); X(350, 80, 80, 1); } }],
  ], ['The |name is the owner. A |new name is chown. The |boss is root, or sudo.', [
    ['🏷️', 'Name on the box', 'Owner of the file'], ['✍️', 'New name', 'chown ravi file'], ['👑', 'Boss', 'root (sudo)'],
  ]]),

  'users-and-groups': story('office', [
    ['Your name is on |the school list. You are also in |the group band.', () => { board(-190, -20, 380, 380, ['SCHOOL', 'Asha', 'Ravi', 'Om']); if (on(2)) board2(240, -20, ['BAND', 'Asha'], 2); if (on(1)) burst(-190, -40, 1, 230); }],
    ['The key for the music room is |not for Asha. It is |for everybody in the band.', () => { door(330, 235, on(2) ? 1 : 0, 1.25, VIO, 'Music'); keyIcon(140, -40, 130); each(3, (j) => man(-380 + j * 150, 245, 0.46, { k: j + 1, shirt: VIO, mouth: on(2) ? 'laugh' : 'smile' })); if (on(1)) P(on(2) ? 'band' : 'Asha?', 140, 60, 1, { size: 44, col: on(2) ? GRN : RED }); }],
    ['A new one comes to the band? You |only add a name to the group. |No new key.', () => { board2(-160, -20, ['BAND', 'Asha', 'Ravi', ...(on(1) ? ['Om'] : [])]); man(M(1, 460, 280), 245, 0.55, { k: 5, mouth: 'laugh' }); if (on(1)) burst(-160, 90, 1, 200, GRN); if (on(2)) { keyIcon(120, 0, 110, 2); V(120, -110, 45, 2, 14); } }],
  ], ['Each |name on the list is a user. The |band is a group. The |key is a permission for the group.', [
    ['🧑', 'Name on the list', 'User: asha (id 1001)'], ['🎸', 'Band', 'Group: band'], ['🔑', 'Key', 'Permission of the group'],
  ]]),

  grep: story('office', [
    ['Someone gives you |10,000 printed pages and says: mark |every line with the word ERROR.', () => { each(16, (j) => paper(-150 + wob(j, 3, 2), 225 - j * 20, 360, 26, [])); man(330, 245, 0.55, { k: 1, mouth: on(1) ? 'o' : 'smile' }); if (on(1)) P('10,000', -150, -150, 1, { size: 56 }); if (on(2)) say('ERROR?', 320, -100, 2); }],
    ['grep does that |in one second.', () => { logs(on(1) ? b(1, 1, (v) => v) : 0); if (on(1)) P('1 second', 0, -245, 1, { size: 50, col: GRN }); }],
    ['And it can count: |2 lines. Or show |the line around it.', () => { logs(1, on(2)); if (on(1)) N('2', 400, -140, 130, GLD, 1); }],
  ], ['The |yellow pen is grep. The |word is the pattern. |Counting is minus c, |around it is minus C.', [
    ['🖍️', 'Yellow pen', 'grep'], ['🔤', 'Word', "grep 'ERROR' app.log"], ['🔢', 'Count', 'grep -c'], ['↕️', 'Lines around it', 'grep -C 2'],
  ]]),

  find: story('day', [
    ['You send |a dog into the house: find everything that is |red, |a ball and bigger than |10 centimetres.', () => { house(250, 225, 1.9, { col: BLU }); E('🐕', M(1, -330, -80, 1.4), 180, 190, { flip: true }); ([['red', RED], ['a ball', GLD], ['> 10 cm', GRN]] as const).forEach(([t, col], j) => P(t, -390 + j * 185, -240 + j * 78, j + 2, { size: 46, col })); }],
    ['The dog goes |through every room, and |every cupboard.', () => { rooms([['🛋️', ''], ['🧦', ''], ['⚽', ''], ['🔴', ''], ['🍎', ''], ['📚', '']], on(1) ? Math.floor((T * 1.3) % 6) : 0); const j = on(1) ? Math.floor((T * 1.3) % 6) : 0; E('🐕', -200 + (j % 3) * 280, -10 + Math.floor(j / 3) * 210, 90, { flip: true }); if (on(2)) P('all folders', 0, -235, 2, { size: 46 }); }],
    ['It |brings you what it found. You can also say: |throw it away at once.', () => { man(-300, 245, 0.55, { k: 1, mouth: 'laugh' }); E('🐕', M(1, 450, 60, 1.2), 170, 210); if (on(1)) dot(M(1, 340, -50, 1.2), 190, 36, RED, WHT, 5); if (on(2)) { E('🗑️', 370, 170, 150, { i: 2 }); P('-delete', 370, 40, 2, { size: 46, col: RED }); } }],
  ], ['|Red ball is the name. |Bigger than is the size. |Every room is every folder below. |Throw it away is an action.', [
    ['🔴', 'Red ball', "-name '*.log'"], ['📏', 'Bigger than 10 cm', '-size +100M'], ['🏠', 'Every room', 'find /var ...'], ['🗑️', 'Throw it away', '-delete'],
  ]]),

  'pipes-and-redirection': story('office', [
    ['An assembly line. |Each station does |one small job, and gives the part to |the next one.', () => { belt(120); ['cat', 'grep', 'sort'].forEach((t, j) => { machine(-290 + j * 290, t, [BLU, ORG, VIO][j], on(j + 1)); }); run(4, on(3) ? 0.4 : 0.2, (p, i, f) => at(lerp(-460, 460, p), 92, () => { box(-26, -26, 52, 52, 8, p < 0.33 ? '#8A93B8' : p < 0.66 ? ORG : GRN, WHT, 4); }, { a: f })); }],
    ['At the end, the result |goes into a box, |not onto the table.', () => { belt(60); machine(-290, 'sort', VIO, true, -60); fly(1, -130, 30, 270, 130, () => box(-30, -30, 60, 60, 8, GRN, WHT, 5), { arc: 120 }); box(160, 130, 230, 120, 8, '#C98A5A', '#8A5F42', 6); tx('out.txt', 275, 195, 52); if (on(2)) { E('🖥️', 390, -120, 130, { i: 2 }); X(390, -120, 70, 2); } }],
  ], ['The |belt is the pipe, a small vertical line. |Each station is one command. The |box is a file: greater-than sign.', [
    ['➡️', 'Belt', 'cat log | grep x | sort'], ['🏭', 'Station', 'One command'], ['📦', 'Box at the end', '> out.txt'],
  ]]),

  processes: story('warm', [
    ['A program is |a recipe in a book. It |just lies there.', () => { E('📖', -40, 60, 320); if (on(1)) P('RECIPE', -40, -150, 1, { size: 54 }); if (on(2)) E('💤', 220, -90, 150, { i: 2 }); }],
    ['A process is |cooking: with a pot, |fire, and a cook.', () => { desk(0, 150, 560, 110); E('🍲', 0, 85, 180); if (on(1)) steam(0, 20); if (on(2)) E('🔥', 150, 100, 90, { i: 2 }); man(-240, 245, 0.55, { k: 1, hat: 'chef', shirt: '#E8ECF8', arms: [0.3, 1.4], mouth: 'laugh' }); }],
    ['Two people cook the same recipe: |two processes. |Each cook has a number.', () => { [-240, 240].forEach((x, j) => { man(x - 70, 245, 0.5, { k: j + 1, hat: 'chef', shirt: '#E8ECF8', mouth: 'laugh', arms: [0.3, 1.4], i: j ? 1 : undefined }); desk(x + 80, 150, 190, 110); E('🍲', x + 80, 90, 130); steam(x + 80, 40); P(j ? '4213' : '4212', x - 70, -110, 2, { size: 48 }); }); }],
  ], ['The |recipe is the program file. |Cooking is a process. The |cook’s number is the PID.', [
    ['📖', 'Recipe', 'Program: app.jar'], ['🍲', 'Cooking', 'Process: it runs'], ['🔢', 'Number of the cook', 'PID: 4212'],
  ]]),

  'kill-and-signals': story('warm', [
    ['SIGTERM: |we close, please finish your meal. The guests eat up, |pay and leave.', () => { restaurant(false); if (on(1)) say('We are closing, please', -260, -150, 1, { size: 40 }); each(3, (j) => man(M(2, -30 + j * 170, 560 + j * 60, 2), 240, 0.42, { k: j + 1, mouth: 'smile', walk: on(2) })); }],
    ['SIGKILL: |light off, everybody out, now! The food |stays on the tables.', () => { restaurant(on(1)); each(3, (j) => man(-30 + j * 170, 240, 0.42, { k: j + 1, mouth: on(1) ? 'o' : 'smile', arms: on(1) ? [2.6, 2.6] : undefined })); if (on(1)) { box(-500, -300, 1000, 600, 0, 'rgba(4,5,18,0.62)'); N('OUT!', -250, -130, 120, RED, 1); } if (on(2)) each(3, (j) => E('🍲', -30 + j * 170, 130, 70, { i: 2 })); }],
    ['So: |ask politely first. |Light off only |if nothing else helps.', () => { big(-250, 0, 'kill', GRN, 1); big(200, 0, 'kill -9', RED, 2); A(3, -120, 0, 70, 0); E('🙂', -250, -150, 100, { i: 1 }); E('💥', 200, -150, 100, { i: 2 }); if (on(3)) P('wait 10 to 30 seconds', -20, 160, 3, { size: 44 }); }],
  ], ['|Please finish is SIGTERM, 15. |Light off is SIGKILL, 9: no time to save. |Politely first: that is what Docker does too.', [
    ['🙂', 'Please finish', 'kill (SIGTERM 15)'], ['💡', 'Light off', 'kill -9 (SIGKILL)'], ['🐳', 'Politely first', 'docker stop does this'],
  ]]),

  'package-managers': story('plain', [
    ['Like |the app store on your phone. You |look for something, tap, and |it is installed.', () => { phone(-60, 0, 1.45, on(2) ? ['nginx', on(3) ? 'installed' : 'GET'] : ['search …'], {}); man(-370, 245, 0.55, { k: 1, arms: [0.3, on(2) ? 1.5 : 0.3] }); if (on(1) && !on(2)) E('🔎', 210, -90, 140, { i: 1 }); if (on(3)) V(240, 0, 90, 3); }],
    ['The other things it needs |come along by themselves. And there is |one button: update everything.', () => { E('📦', 0, -80, 190); tx('nginx', 0, 40, 56); (['ssl', 'pcre', 'zlib'] as const).forEach((t, j) => at(-280 + j * 280, 160, () => { box(-95, -45, 190, 90, 16, '#33426B', TEA, 6); tx(t, 0, 3, 52); }, { s: b(1, 0.3 + j * 0.2) })); if (on(1)) each(3, (j) => line(-280 + j * 280, 112, 0, 70, TEA, 6)); if (on(2)) { at(350, -140, () => { box(-120, -45, 240, 90, 45, GRN); tx('UPDATE', 0, 3, 52, INK); }, { s: b(2) }); } }],
  ], ['The |app store is the repository. |Coming along are dependencies. |Update everything is apt upgrade.', [
    ['🏪', 'App store', 'Repository (apt, dnf)'], ['🧩', 'Comes along', 'Dependencies'], ['🔄', 'Update everything', 'apt update, upgrade'],
  ]]),

  'environment-variables': story('day', [
    ['Your parents |give you a note for school: allergic to nuts, |home at four.', () => { man(-310, 245, 0.62, { k: 4, arms: [0.3, 1.5] }); man(280, 245, 0.45, { k: 1, mouth: 'laugh' }); const x = M(1, -110, 120, 1); paper(x, 10, 230, 200, ['no nuts', on(2) ? 'home at 4' : ' '], { size: 48 }); }],
    ['You have |a copy. Change your copy, and the note at home |stays the same.', () => { house(-300, 225, 1.2, { t: 'home' }); paper(-300, -120, 200, 150, ['home at 4'], { size: 46 }); man(120, 245, 0.5, { k: 1 }); paper(310, 0, 230, 180, [on(1) ? 'home at 6' : 'home at 4'], { size: 50, col: on(1) ? ORG : undefined }); if (on(2)) V(-150, -120, 45, 2, 14); }],
  ], ['The |note is the environment: names and values. The |parents are the shell with export. The |copy means: a child cannot change the parent.', [
    ['📝', 'Note', 'DB_HOST=10.0.0.5'], ['👪', 'Parents give it', 'export DB_HOST=...'], ['📄', 'Only a copy', 'Child process'],
  ]]),

  'bash-scripting': story('warm', [
    ['You make |the same sandwich every morning. |Bread, |cheese, |tomato, done.', () => { man(-370, 245, 0.55, { k: 1 }); desk(120, 160, 640, 100); (['🍞', '🧀', '🍅', '🥪'] as const).forEach((e, j) => E(e, -120 + j * 165, 85, 130, { i: j < 3 ? j + 2 : 4 })); if (on(1)) P('every morning', 120, -150, 1, { size: 46 }); }],
    ['Write the steps |on a card. Now anybody can do it, |without thinking and always the same.', () => { paper(-140, 0, 380, 340, ['#!/bin/bash', '1 bread', '2 cheese', '3 tomato'], { size: 54, i: 1 }); each(3, (j) => { man(150 + j * 120, 245, 0.38, { k: j + 2, mouth: 'laugh', i: 2 }); E('🥪', 150 + j * 120, 0, 80, { i: 2 }); }); }],
  ], ['The |card is a script file. |Each step is a command. |Anybody can do it: run it with one word.', [
    ['🗒️', 'Card', 'deploy.sh'], ['1️⃣', 'Step', 'One command per line'], ['▶️', 'Do it', './deploy.sh'],
  ]]),

  'cron-jobs': story('night', [
    ['An alarm clock that does |not wake you, but |does the work for you.', () => { clock(-60, -20, 150, 3); E('💤', -390, -130, 110); man(-370, 245, 0.45, { k: 1, mouth: 'smile' }); if (on(1)) X(-250, 130, 46, 1, 12); if (on(2)) { E('🤖', 290, 70, 240, { i: 2 }); } }],
    ['|Every day at 3 at night: make a copy. |Every Monday at 8: send the report.', () => { ([['03:00', 'backup', '💾', 'every day'], ['Mon 08:00', 'report', '📊', 'every week']] as const).forEach(([t, w, e, p], j) => card(-245 + j * 490, 10, 430, 350, [TEA, GLD][j], j + 1, () => { tx(t, 0, -90, 74); E(e, -80, 60, 150); tx(w, 95, 60, 54); }, p)); }],
  ], ['The |clock is cron. The |time is five fields: minute, hour, day, month, weekday. The |work is a command.', [
    ['⏰', 'Clock', 'cron (crontab -e)'], ['🕒', 'Every day at 3', '0 3 * * *'], ['🤖', 'Work', '/opt/backup.sh'],
  ]]),

  ssh: story('plain', [
    ['You make a lock |and a key that belong together. The lock |you may give to everyone.', () => { E('🔒', -170, 0, 250, { i: 1 }); keyIcon(190, 0, 230, 1); if (on(1)) line(-60, 0, 80, 0, GLD, 10); if (on(2)) each(3, (j) => fly(2, -170, 0, -390 + j * 390, -210, () => E('🔒', 0, 0, 90), { len: 0.8 + j * 0.2 })); }],
    ['You put |the lock on a server. Only |your key opens it.', () => { server(190, 30, 1.7, {}); if (!on(2)) E('🔒', 190, 50, 150, { i: 1 }); else E('🔓', 190, 50, 150); man(-320, 245, 0.58, { k: 1, mouth: on(2) ? 'laugh' : 'smile', arms: [0.3, 1.5] }); fly(2, -180, 20, 60, 50, () => E('🔑', 0, 0, 110)); if (on(2)) burst(190, 50, 2, 200, GRN); }],
    ['The key |never leaves your house. |Never give it away!', () => { house(-60, 225, 2.1, { col: ORG }); keyIcon(-60, 80, 110); if (on(1)) dot(-60, 80, 90, null, GLD, 9); if (on(2)) { man(380, 245, 0.5, { k: 3, hat: 'cap', shirt: '#333A55', arms: [1.5, 0.3], mouth: 'sad' }); X(260, 60, 60, 2); } }],
  ], ['The |lock is the public key. The |key is the private key. |On the server it is in the file authorized keys.', [
    ['🔒', 'Lock', 'Public key: id_ed25519.pub'], ['🔑', 'Key', 'Private key: id_ed25519'], ['🖥️', 'Lock on the server', 'authorized_keys'],
  ]]),

  'curl-ping-netstat': story('office', [
    ['The doctor for the network. First |the pulse: |is it alive?', () => { doctor(); E('🖥️', 150, 40, 260); pulse(); if (on(1)) E('❤️', 150, 10, 90, { i: 1 }); P('ping', 150, -190, 2, { size: 56 }); }],
    ['Then: |which doors are open?', () => { doctor(); ['22', '80', '443', '8080'].forEach((t, j) => door(-60 + j * 140, 225, on(1) && j !== 3 ? 1 : 0, 0.85, '#5A7FB0', t)); P('netstat, ss', 150, -190, 1, { size: 50 }); }],
    ['Then |a real talk: you ask, and you hear |the answer.', () => { doctor(on(1)); server(270, 70, 1.4, {}); if (on(1)) say('GET /health', -250, -120, 1); if (on(2)) say('200 OK', 250, -130, 2); P('curl', 20, 180, 1, { size: 56 }); }],
  ], ['The |pulse is ping. |Open doors are ports: netstat or ss. A |real talk is curl.', [
    ['❤️', 'Pulse', 'ping: is it alive?'], ['🚪', 'Open doors', 'ss -tulpn: open ports'], ['💬', 'Real talk', 'curl -v: HTTP answer'],
  ]]),

  'systemd-and-services': story('day', [
    ['A caretaker looks after |a building. In the morning, the caretaker switches on |the heating and |the light, in the right order.', () => { tower(150, 225, 4, 1.7, { col: '#6C7FC4' }); man(-250, 245, 0.55, { k: 4, hat: 'cap', shirt: ORG }); if (on(2)) { E('🔥', -30, 170, 100, { i: 2 }); P('1', -30, 80, 2, { size: 44 }); } if (on(3)) { E('💡', 390, -40, 130, { i: 3 }); P('2', 390, 60, 3, { size: 44 }); } if (on(1)) burst(150, 40, 1, 240); }],
    ['Something fails? |The caretaker starts it again, and |writes everything in a book.', () => { E('🔥', -20, 60, 200, { a: on(1) ? b(1) : 0.15 }); if (!on(1)) X(-20, 60, 90, 0); man(-280, 245, 0.58, { k: 4, hat: 'cap', shirt: ORG, arms: [0.3, on(1) ? 1.5 : 0.3] }); if (on(1)) V(-20, -120, 55, 1); paper(290, 20, 260, 260, ['BOOK', '06:02 off', '06:03 on'], { size: 50, i: 2 }); }],
  ], ['The |caretaker is systemd. |Heating and light are services. |Starting again is Restart equals always. The |book is journalctl.', [
    ['🧑‍🔧', 'Caretaker', 'systemd'], ['🔥', 'Heating, light', 'Services: systemctl start'], ['🔁', 'Start it again', 'Restart=always'], ['📓', 'Book', 'journalctl -u app'],
  ]]),
};

const HOME: Array<[string, string]> = [['🔪', 'kitchen'], ['✉️', 'hall'], ['🛏️', 'bedroom'], ['🛁', 'bath'], ['📚', 'study'], ['🧰', 'cellar']];

function pagesRow(hot: number) {
  each(7, (j) => { const h = j === hot; box(-420 + j * 122, h ? -130 : -100, 108, h ? 230 : 200, 8, h ? '#FFF6DC' : '#D7DCEB', h ? GLD : '#8A93B8', h ? 9 : 4); each(4, (r) => line(-402 + j * 122, -70 + r * 28, -330 + j * 122, -70 + r * 28, '#AEB9E0', 7)); tx(String(j + 1), -366 + j * 122, 62, 46, INK); });
}
function fridge(x: number) { box(x - 95, -120, 190, 360, 16, '#F2F5FF', '#8A93B8', 6); line(x - 95, 10, x + 95, 10, '#8A93B8', 6); box(x + 60, -60, 14, 50, 6, '#8A93B8'); box(x + 60, 40, 14, 80, 6, '#8A93B8'); E('🧲', x - 30, -60, 50); }
function lunch(x: number, y: number, name: string, fresh = false) { at(x, y, () => { box(-150, -70, 300, 160, 24, TEA, '#17776D', 7); line(-50, -72, -50, -100, '#17776D', 12); line(50, -72, 50, -100, '#17776D', 12); line(-50, -100, 50, -100, '#17776D', 12); at(0, 15, () => { box(-95, -38, 190, 76, 8, WHT); tx(name, 0, 3, 58, INK); }, { s: fresh ? b(1) : 1 }); }); }
function board2(x: number, y: number, lines: string[], i?: number) { at(x, y, () => board(0, 0, 340, 380, [...lines, ...Array.from({ length: Math.max(0, 4 - lines.length) }, () => ' ')]), { s: i ? b(i) : 1 }); }
function logs(k: number, around = false) {
  const rows = ['10:01 start ok', '10:02 user 7 login', '10:03 ERROR no memory', '10:04 user 9 login', '10:05 ERROR timeout', '10:06 stop ok'];
  box(-330, -200, 620, 440, 10, '#FBF6E6', '#C9B98A', 6);
  rows.forEach((t, j) => { const y = -160 + j * 70; const e = t.includes('ERROR'); if (e) box(-305, y - 29, 570 * Math.min(1, Math.max(0, k * 6 - j)), 58, 6, '#FFD93B'); if (around && (j === 1 || j === 3)) box(-305, y - 29, 570, 58, 6, '#D7E8FF'); tx(t, -20, y + 2, 44, e ? '#B3261E' : INK, 550); });
  if (k > 0 && k < 1) E('🖍️', 300, -160 + k * 350, 90);
}
function machine(x: number, t: string, col: string, live: boolean, y = 0) { at(x, y, () => { box(-95, -130, 190, 190, 18, '#33426B', live ? col : '#8A93B8', 8); tx(t, 0, -60, 60); dot(-50, 15, 14, live ? GRN : '#555B80'); dot(0, 15, 14, live && Math.sin(T * 9) > 0 ? GLD : '#555B80'); if (live) box(-20, 60, 40, 24 + Math.abs(Math.sin(T * 5)) * 10, 4, col); }); }
function restaurant(dark: boolean) { man(-380, 240, 0.52, { k: 0, shirt: INK, mouth: 'talk' }); each(3, (j) => { seat(-30 + j * 170, 165); }); E('💡', 130, -220, 100, { a: dark ? 0.2 : 1 }); }
function doctor(talk = false) { man(-330, 245, 0.6, { k: 1, shirt: '#E8ECF8', mouth: talk ? 'talk' : 'smile', arms: [0.3, 1.4] }); E('🩺', -330, 95, 70); }
function pulse() { const pts = Array.from({ length: 60 }, (_, i) => { const p = (i / 60 + T * 0.35) % 1; const s = p > 0.4 && p < 0.46 ? -60 : p > 0.46 && p < 0.52 ? 45 : 0; return [-60 + i * 8, 215 + s] as [number, number]; }); pts.forEach(([x, y], j) => { if (j) line(pts[j - 1][0], pts[j - 1][1], x, y, GRN, 7); }); }
