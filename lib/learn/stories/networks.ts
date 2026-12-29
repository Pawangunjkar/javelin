import {
  A, at, b, BLU, box, burst, card, clock, desk, dot, E, each, face, fly, GLD, GRN, house, ICE, lerp, line, M, mail, man, N, on, ORG, P, paper, parcel, path,
  phone, RED, run, say, server, shop, story, T, TEA, tower, tx, V, VIO, WHT, X, type Stories,
} from './kit';

const INK = '#22264A';
/** Nested wrapping: layer 0 = inside. */
const wrap = (x: number, y: number, n: number, i = 0) => {
  const w = [[520, 330, '#C98A5A', 'truck'], [400, 250, '#4FA9FF', 'address'], [280, 170, '#5BD67A', 'number']] as const;
  w.forEach(([ww, h, col], j) => { if (n >= 3 - j) at(x, y, () => box(-ww / 2, -h / 2, ww, h, 14, col, WHT, 5), { s: i && n === 3 - j ? b(i) : 1 }); });
};
const roomKey = (x: number, y: number, t: string) => at(x, y, () => { box(-80, -48, 160, 96, 16, GLD, '#FFF3C9', 6); tx(t, 0, 3, 56, INK); });
const pipe = (y: number, h: number, col = '#5A6B8A') => { box(-330, y - h / 2 - 10, 660, h + 20, 8, col); box(-330, y - h / 2, 660, h, 0, '#1A2444'); };
const road = (lanes: number, y = 60) => { box(-500, y, 1000, lanes * 64, 0, '#444A66'); each(lanes - 1, (l) => each(10, (j) => box(-490 + j * 105, y + (l + 1) * 64 - 3, 56, 6, 0, WHT))); };

export const networks: Stories = {
  'osi-model': story('room', [
    ['You send a present by post. You |write a card, |put it in a box, |write the address on it, and give it to |the driver.', () => { E('💌', -370, -20, 130, { i: 1 }); parcel(-150, 0, 1.4, { i: 2 }); at(90, 0, () => { parcel(0, 0, 1.4); paper(0, 0, 120, 70, ['Goa'], { size: 44 }); }, { s: b(3) }); E('🚚', 350, 0, 220, { i: 4, flip: true }); each(3, (j) => A(j + 2, -290 + j * 240, 0, -235 + j * 240, 0)); }],
    ['Every step |does only its own job. The driver does |not read the card.', () => { E('🚚', -180, 110, 330, { flip: true }); man(170, 245, 0.55, { k: 5, hat: 'cap', shirt: ORG }); E('💌', 350, 20, 130, { i: 2 }); if (on(2)) X(350, 20, 85, 2); if (on(1)) say('I only drive', 170, -110, 1); }],
    ['On the other side, everything is |unpacked in the opposite order.', () => { ([['🚚', 'driver'], ['📦', 'address'], ['📦', 'box'], ['💌', 'card']] as const).forEach(([e, t], j) => { card(-345 + j * 230, 0, 200, 240, [ORG, BLU, GRN, VIO][j], undefined, () => E(e, 0, 10, 120), t); if (on(1) && j) at(-345 + j * 230 - 115, 170, () => E('➡️', 0, 0, 70), { s: b(1, 0.3 + j * 0.25) }); }); }],
  ], ['Each |step is a layer. The |card is layer 7, your data. The |address is layer 3. The |driver is layers 1 and 2.', [
    ['🪜', 'One step', 'One layer'], ['💌', 'Card', 'Layer 7: HTTP'], ['📍', 'Address', 'Layer 3: IP'], ['🚚', 'Driver', 'Layers 1 and 2: cable'],
  ]]),

  'tcp-ip-model': story('office', [
    ['You put |a letter in an envelope. This envelope goes into |a bigger one, and that one into |an even bigger one.', () => { wrap(0, 0, on(3) ? 3 : on(2) ? 2 : on(1) ? 1 : 0, on(3) ? 3 : on(2) ? 2 : 1); paper(0, 0, 190, 100, ['Hello!'], { size: 52 }); }],
    ['On every envelope there is |only what this station needs.', () => { wrap(0, 0, 3); paper(0, 0, 190, 100, ['Hello!'], { size: 50 }); if (on(1)) { P('for the next station', 0, -190, 1, { size: 38, col: ORG }); P('address', -340, 0, 1, { size: 42, col: BLU }); P('part 1 of 3', 380, 0, 1, { size: 38, col: GRN }); A(1, -270, 0, -195, 0, BLU); A(1, 270, 0, 145, 0, GRN); } }],
  ], ['The |letter is HTTP data. The |small envelope is TCP. The |next one is IP. The |biggest one is Ethernet or Wi-Fi.', [
    ['📄', 'Letter', 'Application: HTTP'], ['✉️', 'Small envelope', 'Transport: TCP, port'], ['📨', 'Next one', 'Internet: IP address'], ['📦', 'Biggest one', 'Link: Ethernet, Wi-Fi'],
  ]]),

  'ip-addressing': story('day', [
    ['A postal address has two parts: |the street, and |the house number.', () => { street(on(2) ? 2 : -1); if (on(1)) P('Rose Street', 0, 265, 1, { size: 48 }); if (on(2)) N('No. 12', 0, -190, 80, GLD, 2); }],
    ['The post office |first looks at the street. Only |the postman in the street looks at the number.', () => { street(on(2) ? 2 : -1); E('🚚', M(1, -650, -420, 1), 235, 130, { flip: true }); P('Rose Street', 40, 265, 1, { size: 44 }); if (on(2)) { man(-60, 262, 0.4, { k: 4, hat: 'cap', shirt: ORG, i: 2, arms: [0.3, 1.9] }); } }],
  ], ['The |street is the network part. The |house number is the host part. |Routers look only at the network.', [
    ['🛣️', 'Street', 'Network: 192.168.1'], ['🏠', 'House number', 'Host: .12'], ['📮', 'Post office', 'Router: network only'],
  ]]),

  'subnetting-and-cidr': story('day', [
    ['You have |a big field, and you divide it |with fences.', () => { field(on(2) ? 1 : 0); if (on(1)) burst(0, 20, 1, 380); }],
    ['Each new fence makes |the parts half as big. But you get |two times as many.', () => { field(on(1) ? 2 : 1, on(1) ? 1 : undefined); if (on(2)) N('2 → 4', 0, -245, 80, GLD, 2); }],
    ['At the edge of each part, |two places are taken: |the sign and |the gate.', () => { box(-360, -170, 720, 380, 8, '#58B368', '#8A5F42', 12); each(14, (j) => dot(-270 + (j % 7) * 90, -50 + Math.floor(j / 7) * 130, 24, j === 0 && on(2) ? RED : j === 13 && on(3) ? ORG : ICE)); if (on(2)) { E('🪧', -420, -80, 130, { i: 2 }); } if (on(3)) E('🚪', 425, 110, 130, { i: 3 }); }],
  ], ['A |fence is one more bit in the mask. |Half as big: from slash 24 to slash 25. The |two taken places are network and broadcast address.', [
    ['🚧', 'One more fence', 'One more bit: /24 to /25'], ['➗', 'Half as big', '256 to 128 addresses'], ['🪧', 'Sign and gate', 'Network + broadcast'],
  ]]),

  'mac-address-and-arp': story('office', [
    ['A new teacher calls into the room: |who is Asha?', () => { man(-370, 245, 0.55, { k: 4, mouth: on(1) ? 'talk' : 'smile' }); if (on(1)) say('Who is Asha?', -290, -110, 1); each(4, (j) => { man(-90 + j * 150, 245, 0.42, { k: j, mouth: 'flat', look: [-1, 0] }); if (on(1)) line(-290, -10, -90 + j * 150, 20, 'rgba(255,176,32,0.35)', 6); }); }],
    ['|Everybody hears it. |One raises a hand: me!', () => { man(-370, 245, 0.55, { k: 4 }); each(4, (j) => { const me = j === 1 && on(2); man(-90 + j * 150, 245, 0.42, { k: j, mouth: me ? 'laugh' : 'flat', arms: me ? [0.3, 2.3] : undefined }); if (on(1) && !on(2)) E('👂', -90 + j * 150, -50, 60, { i: 1 }); }); if (on(2)) say('Me!', 60, -60, 2, { size: 56 }); }],
    ['The teacher |remembers the face. Next time the teacher |goes there directly.', () => { man(M(2, -370, -130, 1.2), 245, 0.55, { k: 4, walk: on(2) && b(2, 1.2) < 1, mouth: 'laugh' }); man(60, 245, 0.42, { k: 1, mouth: 'laugh' }); if (on(1)) { at(250, -90, () => { box(-190, -90, 380, 180, 24, WHT); face(-110, 5, 0.5, { k: 1 }); tx('= Asha', 60, 3, 60, INK); }, { s: b(1) }); } }],
  ], ['The |name is the IP address. The |face is the MAC address. |Calling into the room is ARP. |Remembering is the ARP cache.', [
    ['🏷️', 'Name', 'IP address'], ['🙂', 'Face', 'MAC address'], ['📢', 'Call into the room', 'ARP request (broadcast)'], ['🧠', 'Remember', 'ARP cache'],
  ]]),

  dns: story('day', [
    ['You do not know |your mother’s number by heart. You tap |Mum in your contacts, and the phone |finds the number.', () => { man(-300, 245, 0.58, { k: 1, arms: [0.3, on(2) ? 1.5 : 0.3], mouth: on(3) ? 'laugh' : 'smile' }); phone(30, 0, 1.45, ['Dad', 'Mum', 'Ravi'], {}); if (on(1) && !on(2)) N('?', -300, -160, 120, RED, 1); if (on(2)) box(-73, -108, 206, 76, 14, null, GLD, 8); if (on(3)) { A(3, 145, -70, 215, -70, GRN); P('98220 …', 350, -70, 3, { size: 50, col: GRN }); } }],
    ['She gets |a new number? You change it |in one place. The name |stays the same.', () => { phone(0, 0, 1.45, ['Mum', on(2) ? '90210 …' : '98220 …'], {}); if (on(1) && !on(2)) E('🆕', 280, -60, 150, { i: 1 }); if (on(2)) burst(0, -40, 2, 220); if (on(3)) { A(3, -340, -120, -125, -120, GRN); tx('Mum', -400, -118, 56, WHT, undefined, true); V(300, -20, 80, 3); } }],
  ], ['|Mum is the domain name. The |number is the IP address. The |contacts are DNS.', [
    ['👩', 'Mum', 'Domain: javelin.dev'], ['🔢', 'Number', 'IP: 93.184.216.34'], ['📒', 'Contacts', 'DNS'],
  ]]),

  dhcp: story('warm', [
    ['You come to a hotel. |Do you have a free room?', () => { man(-280, 245, 0.55, { k: 2, mouth: on(1) ? 'talk' : 'smile' }); hotel(); if (on(1)) say('A free room?', -260, -110, 1); }],
    ['|Room 214 is free. |I take it. |It is yours for three days.', () => { man(-280, 245, 0.55, { k: 2, mouth: on(2) && !on(3) ? 'talk' : 'smile' }); hotel(true); if (on(1)) say(on(3) ? '3 days' : 'Room 214?', 200, -130, on(3) ? 3 : 1); if (on(2) && !on(3)) say('I take it!', -260, -110, 2); if (on(3)) roomKey(M(3, 120, -120), 30, '214'); }],
    ['Want to |stay longer? Then you |ask in time.', () => { man(-280, 245, 0.55, { k: 2, mouth: 'talk' }); hotel(on(2)); if (on(1)) say('Two more days?', -240, -110, 1); if (on(2)) { say('Of course', 220, -130, 2); } roomKey(-120, 40, '214'); }],
  ], ['|Asking for a room is Discover. |Room 214 is the offered IP address. |Three days is the lease time.', [
    ['❓', 'Free room?', 'DHCP Discover'], ['🔑', 'Room 214', 'IP: 192.168.1.214'], ['📅', 'Three days', 'Lease time'],
  ]]),

  'tcp-vs-udp': story('day', [
    ['TCP is |a registered letter. Every page |has a number, and the other person |signs for it.', () => { man(-390, 245, 0.5, { k: 1 }); man(390, 245, 0.5, { k: 2, arms: on(3) ? [1.6, 0.3] : undefined }); each(3, (j) => at(lerp(-280, -160 + j * 160, b(1, 0.6 + j * 0.3)), -20, () => { mail(0, 0, 0.9); if (on(2)) dot(40, -34, 30, GLD, WHT, 4); if (on(2)) tx(String(j + 1), 40, -32, 40, INK); })); if (on(3)) { E('✍️', 290, 60, 90, { i: 3 }); V(0, 130, 60, 3); } }],
    ['UDP is |the radio. It just speaks. Did you |miss a word? Then |it is gone.', () => { E('📻', -310, 80, 240); if (on(1)) each(3, (j) => dot(-300, 80, 130 + ((T * 150 + j * 100) % 300), null, 'rgba(255,176,32,0.5)', 9)); man(340, 245, 0.55, { k: 3, mouth: on(3) ? 'flat' : 'smile' }); ['the', 'news', 'at', 'six'].forEach((t, j) => { const lost = j === 1; if (on(1)) P(t, -90 + j * 125, -130 + (j % 2) * 60, lost ? 1 : undefined, { size: 40, col: lost && on(2) ? RED : GLD }); if (lost && on(2)) X(35, -70, 40, 2, 12); }); }],
  ], ['The |page numbers are sequence numbers. The |signature is the ACK. The |radio is UDP: fast, for calls and games.', [
    ['🔢', 'Page number', 'Sequence number'], ['✍️', 'Signature', 'ACK'], ['📻', 'Radio', 'UDP: calls, games'],
  ]]),

  'three-way-handshake': story('night', [
    ['Before you talk by radio, you say: |can you hear me?', () => { radio(1); if (on(1)) { say('Can you hear me?', -260, -120, 1, { size: 40 }); beam(1, -200, 200, GLD); } }],
    ['|Yes, I hear you! |Can you hear me too?', () => { radio(2); if (on(1)) { say(on(2) ? 'You hear me too?' : 'Yes, I hear you!', 260, -120, on(2) ? 2 : 1, { size: 40 }); beam(on(2) ? 2 : 1, 200, -200, TEA); } }],
    ['|Yes! Now both know: |it works in both directions.', () => { radio(on(2) ? 3 : 1); if (on(1) && !on(2)) say('Yes!', -260, -120, 1, { size: 56 }); if (on(1)) beam(1, -200, 200, GLD, -10); if (on(2)) { beam(2, 200, -200, TEA, 60); V(0, -160, 70, 2); } }],
  ], ['|Can you hear me is SYN. |Yes, and you is SYN ACK. The |last yes is ACK. Then the data starts.', [
    ['1️⃣', 'Can you hear me?', 'SYN'], ['2️⃣', 'Yes! And you?', 'SYN-ACK'], ['3️⃣', 'Yes!', 'ACK'],
  ]]),

  'ports-and-sockets': story('day', [
    ['The IP address is |the house number of a big building. The port is |the number of the flat.', () => { flats(on(2) ? 4 : -1); if (on(1)) P('Main Street 5', 0, -262, 1, { size: 44 }); if (on(2)) A(2, 330, 20, 175, 20); }],
    ['In flat 443 lives |the web server. In flat 5432 lives |the database.', () => { flats(on(2) ? 7 : on(1) ? 4 : -1); if (on(1)) { E('🌐', 330, -20, 150, { i: 1 }); A(1, 250, 0, 175, 20); } if (on(2)) { E('🗄️', -330, 130, 150, { i: 2 }); A(2, -250, 125, -60, 125); } }],
    ['For one conversation you need |both addresses: |yours and theirs.', () => { house(-310, 225, 1.3, { t: 'You' }); tower(310, 225, 4, 1.2, { t: 'Server' }); if (on(1)) { line(-190, 80, 210, 80, GLD, 12); run(4, 0.7, (p, i, f) => at(lerp(-180, 200, p), 80, () => mail(0, 0, 0.4), { a: f })); } if (on(2)) { P('you : 51234', -270, -170, 2, { size: 42 }); P('server : 443', 250, -170, 2, { size: 42, col: TEA }); } }],
  ], ['The |building is the IP address. The |flat is the port. |Both addresses together are one connection.', [
    ['🏢', 'Building', 'IP address'], ['🚪', 'Flat 443', 'Port 443: HTTPS'], ['🤝', 'Both addresses', 'One TCP connection'],
  ]]),

  'http-and-https': story('night', [
    ['HTTP is |a postcard. Everybody |on the way can read it.', () => { postcard(-120, 0); man(330, 245, 0.55, { k: 3, hat: 'cap', shirt: '#333A55', mouth: on(2) ? 'laugh' : 'smile', look: [-1, 0] }); if (on(2)) { E('👀', 200, -110, 110, { i: 2 }); } }],
    ['HTTPS is a letter in |a locked box, with |a seal. You see |who sent it, and that |nobody opened it.', () => { E('🧰', -80, 60, 320); E('🔒', -80, 70, 120, { i: 1 }); if (on(2)) { dot(90, 130, 48, RED, '#FFB9BF', 6); tx('SEAL', 90, 132, 30); } if (on(3)) P('from: my-bank', -80, -170, 3, { size: 48, col: GRN }); man(340, 245, 0.55, { k: 3, hat: 'cap', shirt: '#333A55', mouth: 'sad' }); if (on(4)) V(250, -110, 60, 4); }],
  ], ['The |postcard is HTTP: readable by everybody. The |lock is encryption. The |seal is the certificate.', [
    ['🖼️', 'Postcard', 'HTTP: readable'], ['🔒', 'Lock', 'HTTPS: encrypted'], ['🔏', 'Seal', 'Certificate'],
  ]]),

  'tls-ssl': story('plain', [
    ['A trick with colours. Both people have |the same yellow. Everybody |may know it.', () => { colours(on(1) ? 1 : 0); if (on(2)) P('public', 0, -90, 2, { size: 46 }); }],
    ['Each one mixes in |a secret colour. Then they |exchange the mix.', () => { colours(on(2) ? 3 : on(1) ? 2 : 1, 2); }],
    ['Now each one adds |the own secret colour again. Both have |the same brown! A listener |cannot make it.', () => { colours(on(1) ? 4 : 3); if (on(2)) N('=', 0, 60, 150, GRN, 2); if (on(3)) { man(0, -30, 0.42, { k: 3, hat: 'cap', shirt: '#333A55', mouth: 'sad' }); } }],
  ], ['The |yellow is public. The |secret colours are private keys. The |same brown is the session key for this talk.', [
    ['🟡', 'Yellow', 'Public values'], ['🔴', 'Secret colour', 'Private key'], ['🟤', 'Same brown', 'Session key'],
  ]]),

  nat: story('day', [
    ['A company has |one phone number for everybody. If you |call out, the other person sees |the company number.', () => { company(); if (on(2)) { A(2, 120, 0, 260, 0); man(370, 245, 0.52, { k: 4 }); } if (on(3)) say('020 555 100', 340, -90, 3, { size: 40 }); if (on(1)) P('020 555 100', -200, -245, 1, { size: 44 }); }],
    ['Reception writes on a list: |Asha, extension 7, talks to this person. So |the answer comes to the right desk.', () => { company(on(2)); list2(290, -20, on(1)); if (on(2)) A(2, 140, 40, -55, 130, GRN); }],
  ], ['The |company number is the public IP. The |desks are private IPs. The |list is the NAT table.', [
    ['☎️', 'Company number', 'Public IP'], ['🪑', 'Desks', 'Private IPs: 192.168…'], ['📋', 'List at reception', 'NAT table with ports'],
  ]]),

  routing: story('day', [
    ['You drive without |a map to a city far away. At each crossing you |ask: which way to Goa?', () => { crossing(0); if (on(1)) { E('🗺️', -400, -200, 110, { i: 1 }); X(-400, -200, 65, 1, 12); } if (on(2)) say('To Goa?', -330, 90, 2); }],
    ['Someone says: |go left. They do not know |the whole way, only |the next crossing.', () => { crossing(on(1) ? b(1, 1.6) : 0); man(-60, 262, 0.36, { k: 4, arms: [0.3, on(1) ? 2.4 : 0.3] }); if (on(3)) dot(30, -100, 60, null, GRN, 9); if (on(2)) say('Not the whole way', 60, 40, 2, { size: 34 }); }],
    ['Crossing by crossing, you |arrive.', () => { crossing(1 + b(0, 2.2, (v) => v) * 2); if (on(1)) { burst(400, 60, 1, 150, GRN); } }],
  ], ['A |crossing is a router. |Go left is one line in the routing table. |Next crossing is the next hop.', [
    ['🚦', 'Crossing', 'Router'], ['👈', 'Go left', 'Line in the routing table'], ['➡️', 'Next crossing', 'Next hop'],
  ]]),

  'switches-vs-routers': story('day', [
    ['The switch is the postman |inside one building. This one knows |every door.', () => { tower(130, 225, 4, 2, { col: '#6C7FC4' }); man(130, 240, 0.34, { k: 4, hat: 'cap', shirt: ORG }); if (on(2)) each(3, (j) => fly(2, 130, 160, 60 + j * 70, -60 - (j % 2) * 80, () => mail(0, 0, 0.35), { len: 0.8 + j * 0.3 })); if (on(1)) P('inside', -270, -100, 1, { size: 60 }); }],
    ['The router is |the post office. It brings letters |to other buildings and other cities.', () => { shop(-290, 225, 1.4, { t: 'Post', col: ORG }); tower(100, 225, 3, 0.9, { col: BLU }); tower(270, 225, 4, 0.9, { col: VIO }); tower(420, 225, 2, 0.9, { col: TEA }); if (on(2)) [100, 270, 420].forEach((x, j) => fly(2, -250, 0, x, 60 - j * 20, () => mail(0, 0, 0.5), { len: 0.8 + j * 0.35, arc: 160 })); }],
  ], ['|Inside the building is your network: a switch works with MAC addresses. |To other buildings is a router: it works with IP addresses.', [
    ['🏢', 'Inside the building', 'Switch: MAC address'], ['📮', 'To other buildings', 'Router: IP address'],
  ]]),

  firewalls: story('night', [
    ['The guard at a club has |a list. The guard starts |at the top.', () => { club(); rules(on(2) ? 0 : -1); if (on(1)) burst(-150, -20, 1, 260); }],
    ['Members |may go in. No sports shoes. |Everybody else |stays outside.', () => { club(); rules(on(3) ? 2 : on(1) ? 0 : -1); man(M(1, -20, 380, 1.4), 250, 0.42, { k: 2, walk: on(1) && b(1, 1.4) < 1, mouth: 'laugh', a: on(1) ? 1 - b(1, 1.8) * 0.6 : 1 }); if (on(2)) man(M(2, -480, -400), 250, 0.42, { k: 3, mouth: on(3) ? 'sad' : 'flat' }); if (on(3)) X(-400, 130, 60, 3, 14); }],
    ['And the guard |remembers who is inside, so they may |come back in.', () => { club(); man(300, 250, 0.42, { k: 2, mouth: 'laugh' }); at(-230, -110, () => { box(-210, -110, 420, 220, 60, WHT); face(-110, 5, 0.5, { k: 2 }); tx('= OK', 60, 3, 80, INK); }, { s: on(1) ? b(1) : 0 }); if (on(2)) V(300, -20, 60, 2); }],
  ], ['The |list is the firewall rules, from top to bottom. |Everybody else stays out is default deny. |Remembering makes it stateful.', [
    ['📜', 'List', 'Rules: top to bottom'], ['✋', 'Everybody else: no', 'Default deny'], ['🧠', 'Remember', 'Stateful firewall'],
  ]]),

  'proxies-and-vpn': story('office', [
    ['|A forward proxy is an assistant who |calls for you. The other person sees |only the assistant.', () => { man(-370, 245, 0.55, { k: 2, t: 'You' }); man(-80, 245, 0.52, { k: 1, shirt: TEA, mouth: on(2) ? 'talk' : 'smile', i: 1 }); man(330, 245, 0.55, { k: 4 }); if (on(2)) { E('📞', 20, 20, 80, { i: 2 }); A(2, 60, 60, 220, 60, TEA); } if (on(3)) { box(-490, -90, 250, 350, 24, 'rgba(10,13,38,0.82)'); tx('?', -365, 90, 150); } }],
    ['|A reverse proxy is the reception of a company. You |do not know who works behind it.', () => { man(-370, 245, 0.55, { k: 2 }); man(-90, 185, 0.48, { k: 1, shirt: INK, i: 1 }); desk(-90, 120, 230, 130, '#8A5A3A', 'Reception'); each(3, (j) => server(210 + j * 125, 80, 0.7, {})); if (on(2)) { box(130, -90, 360, 320, 24, 'rgba(10,13,38,0.85)', '#5A6390', 6); tx('?', 310, 70, 170); } A(1, -290, 60, -220, 60); }],
    ['|A VPN is a private tunnel |into your company.', () => { house(-370, 225, 1, { t: 'Home' }); tower(380, 225, 4, 1, { t: 'Company', col: BLU }); if (on(1)) { box(-270, 70, 540 * b(1), 110, 55, '#33384F', GLD, 8); } if (on(2)) run(3, 0.6, (p, i, f) => at(lerp(-240, 240, p), 125, () => { mail(0, 0, 0.6); E('🔒', 0, 0, 40); }, { a: f })); }],
  ], ['The |assistant hides you. The |reception hides the servers. The |tunnel encrypts everything on the way.', [
    ['🙋', 'Assistant', 'Forward proxy'], ['🛎️', 'Reception', 'Reverse proxy: Nginx'], ['🚇', 'Private tunnel', 'VPN'],
  ]]),

  'load-balancers': story('office', [
    ['Layer 4 is a postman who reads |only the envelope. |Very fast.', () => { man(-330, 245, 0.58, { k: 4, hat: 'cap', shirt: ORG }); each(3, (j) => { server(330, -160 + j * 170, 0.62, {}); }); mail(-130, 20, 1.3); if (on(1)) P(': 443', -130, -90, 1, { size: 50 }); if (on(2)) run(6, 1.4, (p, i, f) => at(lerp(-60, 250, p), lerp(20, -160 + (i % 3) * 170, p), () => mail(0, 0, 0.45), { a: f })); }],
    ['Layer 7 is a secretary who |opens the letter, |reads it, and brings it to |the right department.', () => { man(-360, 245, 0.58, { k: 1, shirt: INK, mouth: 'smile' }); paper(-120, 0, 250, 220, ['GET', '/orders'], { size: 60, i: 1 }); if (on(2)) E('👓', -120, -160, 110, { i: 2 }); ['orders', 'users', 'images'].forEach((t, j) => { at(330, -170 + j * 170, () => { box(-140, -60, 280, 120, 18, j === 0 && on(3) ? '#1F6B3A' : '#33426B', j === 0 && on(3) ? GRN : WHT, 6); tx(t, 0, 3, 54); }); }); A(3, 20, -20, 175, -150, GRN); }],
  ], ['The |envelope is IP and port: layer 4. |Opening the letter is reading HTTP: layer 7. |Departments are your services.', [
    ['✉️', 'Only the envelope', 'Layer 4: IP + port'], ['📖', 'Open the letter', 'Layer 7: HTTP path'], ['🏢', 'Department', 'Service'],
  ]]),

  latency: story('plain', [
    ['Think of a water pipe. Latency is the time until |the first drop comes out.', () => { waterPipe(0, 60, 1.6); clock(380, -190, 70, on(1) ? 2 : T); if (on(1)) A(1, 400, -20, 400, 80, ICE); }],
    ['|A thicker pipe does |not help. The first drop |takes the same time.', () => { waterPipe(-110, 40, 2.2); waterPipe(90, 150, 2.2); if (on(3)) N('=', 420, -20, 130, GLD, 3); if (on(2)) X(420, 170, 45, 2, 12); }],
    ['Only |a shorter pipe helps.', () => { waterPipe(-110, 60, 2.2); box(-330, 25, 210, 80, 8, '#5A6B8A'); box(-330, 35, 210 * b(1, 0.7, (v) => v), 60, 0, BLU); if (on(1)) { V(0, 60, 60, 1); if (b(1, 0.8) >= 1) run(4, 1.2, (p) => dot(-110, 65 + p * 150, 9, BLU)); } }],
  ], ['The |length of the pipe is the distance. The |first drop is the latency. A |shorter pipe is a server near you, like a CDN.', [
    ['📏', 'Length of the pipe', 'Distance'], ['💧', 'First drop', 'Latency: e.g. 120 ms'], ['📍', 'Shorter pipe', 'Server near you: CDN'],
  ]]),

  'bandwidth-and-throughput': story('day', [
    ['Bandwidth is |how many lanes a motorway has. So many cars |could drive.', () => { road(4, 0); if (on(1)) P('4 lanes', 0, -80, 1, { size: 60 }); if (on(2)) each(4, (l) => each(4, (j) => E('🚗', ((T * 260 + j * 260 + l * 90) % 1100) - 550, 32 + l * 64, 76, { flip: true }))); }],
    ['Throughput is |how many cars really pass. |Roadworks or |a traffic jam make it less.', () => { road(4, 0); each(4, (l) => each(on(3) ? 6 : 4, (j) => { const jam = on(2) && l !== 1; const x = jam ? -480 + j * 82 : ((T * (on(3) ? 70 : 220) + j * (on(3) ? 180 : 260)) % 1100) - 550; E('🚗', x, 32 + l * 64, 70, { flip: true }); })); if (on(2)) [0, 2, 3].forEach((l) => E('🚧', 90, 32 + l * 64, 70, { i: 2 })); N(on(2) ? '1 of 4' : 'cars per minute', 0, -110, 80, on(2) ? RED : WHT, 1); }],
  ], ['The |lanes are the bandwidth: what is possible. The |cars that pass are the throughput. A |traffic jam is lost packets or slow servers.', [
    ['🛣️', 'Lanes', 'Bandwidth: 1 Gbit/s'], ['🚗', 'Cars that pass', 'Throughput: 600 Mbit/s'], ['🚧', 'Roadworks, jam', 'Packet loss, slow server'],
  ]]),
};

function street(hot: number) {
  each(5, (j) => { house(-360 + j * 180, 225, 0.92, { col: j === hot ? GLD : [ORG, BLU, VIO, GRN, TEA][j] }); tx(String(10 + j), -360 + j * 180, 128, 44, WHT, undefined, true); });
}
function field(cuts: number, i?: number) {
  box(-380, -170, 760, 400, 8, '#58B368', '#8A5F42', 12);
  each(8, (j) => E('🌾', -330 + (j % 4) * 220, -70 + Math.floor(j / 4) * 200, 90));
  const f = (x1: number, y1: number, x2: number, y2: number, k: number) => { line(x1, y1, lerp(x1, x2, k), lerp(y1, y2, k), '#6B4326', 18); };
  if (cuts > 0) f(0, -170, 0, 230, i ? 1 : b(2));
  if (cuts > 1) f(-380, 30, 380, 30, i ? b(i) : 1);
}
function hotel(talk = false) { man(200, 185, 0.48, { k: 1, shirt: INK, mouth: talk ? 'talk' : 'smile' }); desk(200, 120, 300, 130, '#8A5A3A', 'Hotel'); each(6, (j) => { box(350 + (j % 2) * 60, -170 + Math.floor(j / 2) * 70, 44, 50, 6, '#5A3A2A'); if (j !== 3) dot(372 + (j % 2) * 60, -145 + Math.floor(j / 2) * 70, 10, GLD); }); }
function radio(talk: number) {
  [-370, 370].forEach((x, j) => { man(x, 245, 0.58, { k: j + 1, mouth: talk === j + 1 ? 'talk' : 'smile', arms: j ? [2.4, 0.3] : [0.3, 2.4] }); E('📟', x + (j ? -110 : 110), 40, 70); });
}
function beam(i: number, x1: number, x2: number, col: string, y = 30) { A(i, x1, y, x2, y, col, 16); }
function flats(hot: number) {
  box(-170, -225, 340, 460, 10, '#6C7FC4', WHT, 6);
  ['22', '80', '8080', '25', '443', '53', '6379', '5432', '3306'].forEach((n, j) => { const x = -110 + (j % 3) * 110; const y = -150 + Math.floor(j / 3) * 140; const h = j === hot; box(x - 46, y - 46, 92, 110, 6, h ? '#FFF3C9' : '#3A4680', h ? GLD : '#AEB9E0', h ? 8 : 3); tx(n, x, y + 8, 40, h ? INK : WHT, 82); });
}
function postcard(x: number, y: number) { at(x, y, () => { box(-270, -160, 540, 320, 12, '#FBF6E6', '#C9B98A', 8); line(40, -130, 40, 130, '#C9B98A', 5); tx('password:', -115, -40, 56, INK, 270); tx('cat123', -115, 40, 60, '#D2324A', 270); E('📮', 190, -70, 100); }, { rot: -0.05 }); }
function pot(x: number, y: number, col: string, s = 1) { at(x, y, () => { box(-60, -60, 120, 130, [10, 10, 34, 34], '#D7DCEB', WHT, 5); box(-50, -30, 100, 90, [0, 0, 28, 28], col); }, { s }); }
function colours(k: number, swap = 0) {
  man(-400, 245, 0.5, { k: 1, mouth: k === 4 ? 'laugh' : 'smile' }); man(400, 245, 0.5, { k: 2, mouth: k === 4 ? 'laugh' : 'smile' });
  const mix = ['#F2C230', '#F2C230', '#F08A2C', '#5DB075', '#7A5230'];
  const right = ['#F2C230', '#F2C230', '#5DB075', '#F08A2C', '#7A5230'];
  if (k === 0) return;
  const s = swap && k === 3 ? b(swap, 1.2) : 1;
  if (k === 3) { pot(lerp(170, -170, s), 60 - Math.sin(s * 3.1) * 90, mix[3]); pot(lerp(-170, 170, s), 60 + Math.sin(s * 3.1) * 60, right[3]); } else { pot(-170, 60, mix[k]); pot(170, 60, right[k]); }
  if (k > 1) { pot(-320, -160, '#E5484D', 0.7); pot(320, -160, '#3E7BE0', 0.7); tx('secret', -320, -235, 40); tx('secret', 320, -235, 40); }
  if (k === 2 || k === 4) { A(1, -290, -110, -215, -20, RED); A(1, 290, -110, 215, -20, BLU); }
}
function company(hot = false) {
  box(-460, -190, 560, 420, 10, 'rgba(10,13,38,0.55)', WHT, 6);
  each(4, (j) => { const x = -370 + (j % 2) * 250; const y = -20 + Math.floor(j / 2) * 200; const h = hot && j === 3; man(x, y + 10, 0.27, { k: j, mouth: h ? 'laugh' : 'smile' }); desk(x, y - 25, 130, 50); P(String([5, 6, 8, 7][j]), x + 95, y - 90, undefined, { size: 32, col: h ? GRN : GLD }); });
}
function list2(x: number, y: number, full: boolean) { paper(x, y, 300, 250, full ? ['LIST', 'Asha (7)', '→ Ravi'] : ['LIST', '…'], { size: 50 }); }
function crossing(k: number) {
  path([[-480, 190], [-200, 120], [30, -100], [230, 100], [400, 60]], '#444A66', 44); path([[-200, 120], [200, 230], [490, 230]], '#444A66', 44); path([[30, -100], [300, -160], [490, -140]], '#444A66', 44);
  [[-200, 120], [30, -100], [230, 100]].forEach(([x, y]) => dot(x, y, 34, '#8A93B8', WHT, 5)); E('🏖️', 420, 20, 110); tx('Goa', 420, 105, 46, WHT, undefined, true);
  const pts: Array<[number, number]> = [[-430, 178], [-200, 120], [30, -100], [230, 100], [380, 66]];
  const at1 = Math.min(3.999, k <= 1 ? k * 2 : 2 + (k - 1)); const j = Math.floor(at1); const f = at1 - j;
  E('🚗', lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f) - 24, 90, { flip: true });
}
function club() { box(210, -150, 280, 400, 8, '#5A3A8A', GLD, 6); tx('CLUB', 350, -95, 64, GLD); box(275, -40, 150, 290, 6, '#14162B', GLD, 5); man(130, 250, 0.58, { k: 0, shirt: INK, mouth: 'flat' }); }
function rules(hot: number) {
  ['1 members: yes', '2 sports shoes: no', '3 all others: no'].forEach((t, j) => at(-250, -200 + j * 95, () => { box(-210, -40, 420, 80, 12, '#FBF6E6', j === hot ? (j ? RED : GRN) : '#C9B98A', j === hot ? 9 : 4); tx(t, 0, 3, 46, INK); }));
}
function waterPipe(y: number, h: number, len: number) {
  const k = b(0, len, (v) => v); pipe(y, h); box(-330, y - h / 2, 660 * k, h, 0, BLU);
  if (k >= 1) run(5, 1.1, (p, i, f) => at(0, 0, () => dot(345 + p * 50, y + p * p * 160 + ((i * 13) % 20) - 10, 10, BLU), { a: f })); E('🚰', -410, y - 10, 100);
}
