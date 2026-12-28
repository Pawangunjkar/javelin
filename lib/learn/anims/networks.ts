import { scene, type Anim } from '../stage';

export const networks: Record<string, Anim[]> = {
  'osi-model': [
    scene('A message goes down, and up again', 330, (s) => {
      const names = ['7 Application', '6 Presentation', '5 Session', '4 Transport', '3 Network', '2 Data link', '1 Physical'];
      s.text('ta', 84, 14, 'Your laptop', { fs: 13, tone: 'blue' });
      s.text('tb', 336, 14, 'The server', { fs: 13, tone: 'green' });
      names.forEach((n, i) => {
        s.cell(`a${i}`, 84, 44 + i * 40, n, { w: 140, h: 32 });
        s.cell(`b${i}`, 336, 44 + i * 40, n, { w: 140, h: 32 });
      });
      s.step('The OSI model cuts networking into 7 layers. Each layer has one job and talks only to its neighbours.');
      s.cell('m', 210, 44, 'GET /', { w: 72, h: 28, tone: 'amber' });
      s.step('Layer 7: your browser wants a page. It writes an HTTP request.', { a0: 'amber' });
      s.step('Layers 6 and 5: the text is encoded and encrypted, and the session is managed.', { a0: 'plain', 'a1,a2': 'amber', m: { y: 104, t: '#@!x' } });
      s.step('Layer 4: TCP adds the port numbers. Now it is a segment.', { 'a1,a2': 'plain', a3: 'amber', m: { y: 164, t: 'TCP+data', w: 88 } });
      s.step('Layer 3: IP adds the addresses of sender and receiver. Now it is a packet.', { a3: 'plain', a4: 'amber', m: { y: 204, t: 'IP+TCP+…', w: 92 } });
      s.step('Layer 2: the MAC address of the next device is added. Now it is a frame.', { a4: 'plain', a5: 'amber', m: { y: 244, t: 'MAC+IP+…', w: 96 } });
      s.step('Layer 1: only bits are left. They travel as electricity, light or radio waves.', { a5: 'plain', a6: 'amber', m: { y: 284, t: '0110100' } }, 'a6>b6 *6', { b6: 'green' });
      s.step('The server goes the other way. Each layer removes its own part and gives the rest to the layer above.', { 'a6,b6': 'plain', b5: 'green', m: { y: 244, t: 'IP+TCP+…', tone: 'green' } }, { b5: 'plain', b4: 'green', m: { y: 204, t: 'TCP+data' } }, { b4: 'plain', b3: 'green', m: { y: 164, t: '#@!x' } });
      s.step('At the top, the web server reads exactly what your browser wrote.', { b3: 'plain', b0: 'green', m: { y: 44, t: 'GET /' } });
    }),
  ],

  'tcp-ip-model': [
    scene('A letter in an envelope in an envelope', 290, (s) => {
      const layers = ['Application', 'Transport', 'Internet', 'Link'];
      layers.forEach((n, i) => s.cell(`l${i}`, 60, 42 + i * 62, n, { w: 106, h: 42 }));
      s.step('The internet really uses this model with 4 layers. Let us pack a request and look at the size.');
      s.cell('d', 338, 42, 'GET / HTTP/1.1', { w: 124, h: 34, tone: 'amber' });
      s.step('Application: the browser writes the data. HTTP, DNS and SSH live here.', { l0: 'amber' });
      s.cell('t', 239, 104, 'TCP :443', { w: 70, h: 34, tone: 'blue' });
      s.step('Transport: TCP puts its header in front. It contains the ports, and numbers for the correct order.', { l0: 'plain', l1: 'blue', d: { y: 104 } });
      s.cell('i', 182, 166, 'IP', { w: 40, h: 34, tone: 'violet' });
      s.step('Internet: IP adds the addresses. From 192.168.1.5 to 93.184.216.34.', { l1: 'plain', l2: 'violet', 'd,t': { y: 166 } });
      s.cell('e', 138, 228, 'MAC', { w: 44, h: 34, tone: 'green' });
      s.step('Link: Ethernet or Wi-Fi adds the address of the next device, usually your router. Now it can be sent.', { l2: 'plain', l3: 'green', 'd,t,i': { y: 228 } });
      s.step('Each header is small: 14 + 20 + 20 bytes. A normal packet has at most 1500 bytes, so big files are cut into many packets.');
      s.step('The receiver opens the envelopes in the opposite order: MAC, IP, TCP, and then the data.', { e: 'dim' }, { i: 'dim' }, { t: 'dim' }, { d: 'green' });
    }),
  ],

  'ip-addressing': [
    scene('Four numbers, 32 switches', 270, (s) => {
      const parts = [192, 168, 1, 10];
      parts.forEach((p, i) => s.cell(`p${i}`, 72 + i * 92, 46, String(p), { w: 78, h: 44, tone: 'blue' }));
      s.step('An IPv4 address has four numbers from 0 to 255. Every device in a network needs one.');
      parts.forEach((p, i) => s.cell(`b${i}`, 72 + i * 92, 104, p.toString(2).padStart(8, '0'), { w: 84, h: 32, tone: 'cyan' }));
      s.step('For the computer each number is 8 bits, 8 switches with 0 or 1. Together: 32 bits, about 4.3 billion addresses.');
      s.step('192 = 128 + 64. So the first two switches are on: 11000000.', { 'b1,b2,b3': 'dim', p0: 'amber', b0: 'amber' });
      s.set('p0', 'blue');
      s.set('b0', 'cyan');
      s.setAll(['b1', 'b2', 'b3'], 'show');
      s.zone('n', 26, 134, 272, 40, 'network 192.168.1', { tone: 'green' });
      s.zone('h', 306, 134, 88, 40, 'device 10', { tone: 'amber' });
      s.step('The first part says WHICH network, like the street. The last part says which DEVICE, like the house number.', { 'p0,p1,p2': 'green', p3: 'amber' });
      s.node('a', 90, 226, 'Home', 'router', { w: 100, tone: 'green', s: 'private' });
      s.node('w', 330, 226, 'Internet', 'globe', { w: 100, tone: 'violet', s: 'public' });
      s.link('a-w');
      s.step('Addresses with 192.168, 10 and 172.16 to 172.31 are private. Millions of homes use the same ones. They do not work on the internet.', 'a>w 192.168.1.10 !red');
      s.step('4.3 billion is not enough for the world. So there is IPv6 with 128 bits: 2001:db8::1. It has enough addresses for everything.');
    }),
  ],

  'subnetting-and-cidr': [
    scene('Cut a network into pieces', 280, (s) => {
      const x = (i: number) => 30 + i * 11.6;
      for (let i = 0; i < 32; i += 1) s.cell(`b${i}`, x(i), 74, '', { w: 9, h: 26, tone: i < 24 ? 'green' : 'amber' });
      s.text('t', 210, 22, '10.0.1.0 / 24', { fs: 19, tone: 'blue' });
      s.step('Here are the 32 bits of an address. The number after the slash says how many bits are fixed: the network part.');
      s.text('c', 210, 118, '24 fixed · 8 free → 2⁸ = 256 addresses', { fs: 13, tone: 'gray' });
      s.step('/24: the green bits are fixed, 8 orange bits are free for devices. 2 × 2 × 2 … 8 times = 256.');
      const block = (id: string, left: number, w: number, label: string, tone: 'blue' | 'violet' | 'cyan' | 'green') => s.cell(id, left + w / 2, 182, label, { w: w - 4, h: 44, tone });
      block('f', 20, 380, '.0 – .255', 'blue');
      s.step('So this network goes from 10.0.1.0 to 10.0.1.255.');
      s.set('t', { t: '10.0.1.0 / 25' });
      s.set('c', { t: '25 fixed · 7 free → 2⁷ = 128 addresses' });
      s.set('b24', 'green');
      s.set('f', 'hide');
      block('h1', 20, 190, '.0 – .127', 'blue');
      block('h2', 210, 190, '.128 – .255', 'violet');
      s.step('One more fixed bit: /25. The network is cut into two halves with 128 addresses each.');
      s.set('t', { t: '10.0.1.0 / 26' });
      s.set('c', { t: '26 fixed · 6 free → 2⁶ = 64 addresses' });
      s.set('b25', 'green');
      s.setAll(['h1', 'h2'], 'hide');
      ['0 – 63', '64 – 127', '128 – 191', '192 – 255'].forEach((t, i) => block(`q${i}`, 20 + i * 95, 95, t, (['blue', 'violet', 'cyan', 'green'] as const)[i]));
      s.step('/26: four pieces with 64 each. The rule: slash +1 → half the size.');
      s.tag('ip', 20 + 95 * 1.38, 218, '.100', { dir: 'up', tone: 'amber' });
      s.step('In which piece is 10.0.1.100? 100 is between 64 and 127, so it is in the second one: 10.0.1.64/26.', { q1: 'amber' });
      s.step('In each piece, the first address is the network and the last one is the broadcast. So 64 − 2 = 62 are free for devices.');
    }),
  ],

  'mac-address-and-arp': [
    scene('Who has this IP address?', 270, (s) => {
      s.node('a', 70, 60, 'Laptop', 'laptop', { tone: 'blue', w: 104, s: '192.168.1.5' });
      s.node('w', 210, 140, 'Switch', 'network', { w: 84 });
      s.node('b', 350, 60, 'Printer', 'file', { w: 104, s: '192.168.1.9' });
      s.node('c', 70, 222, 'TV', 'phone', { w: 104, s: '192.168.1.7' });
      s.node('d', 350, 222, 'Router', 'router', { w: 104, s: '192.168.1.1' });
      s.link('a-w', 'b-w', 'c-w', 'd-w');
      s.step('The laptop wants to print. It knows the IP address of the printer: 192.168.1.9.');
      s.step('But inside a local network, frames are delivered by MAC address: the fixed number of the network card. The laptop does not know it.', { a: 'amber|MAC = ?' });
      s.step('So it shouts to everybody: "Who has 192.168.1.9?" This is an ARP request, a broadcast.', 'a>w who?', 'w>b who? | w>c who? | w>d who?');
      s.step('The TV and the router think: "Not me", and are quiet.', { 'c,d': 'dim' });
      s.step('The printer answers only to the laptop: "That is me. My MAC is A4:5E:…:07."', 'b>w me! !green', 'w>a me! !green', { a: 'green|.9 = A4:…:07' });
      s.setAll(['c', 'd'], 'show');
      s.step('The laptop writes this into its ARP table and sends the document directly.', 'a>w *4', 'w>b *4', { b: 'green|printing' });
      s.step('And a website in another country? Then the laptop asks for the MAC address of the ROUTER. MAC works only up to the next device.', { d: 'amber|way out' }, 'a>w', 'w>d');
    }),
  ],

  dns: [
    scene('From a name to an address', 300, (s) => {
      s.node('b', 56, 150, 'Browser', 'globe', { tone: 'blue', w: 88 });
      s.node('r', 204, 150, 'Resolver', 'search', { tone: 'amber', w: 100, s: 'your provider' });
      s.node('x', 356, 42, 'Root', 'server', { w: 104, s: 'knows .com' });
      s.node('t', 356, 150, '.com', 'server', { w: 104, s: 'knows shop.com' });
      s.node('a', 356, 258, 'shop.com', 'server', { w: 104, s: 'knows www' });
      s.link('b-r', 'r-x', 'r-t', 'r-a');
      s.step('You type www.shop.com. But computers need an IP address. DNS is the phone book of the internet.');
      s.step('The browser asks the resolver, usually at your internet provider, or 1.1.1.1 or 8.8.8.8.', 'b>r www?');
      s.step('The resolver first asks a root server: "Who knows .com?"', 'r>x .com?', 'x>r next !cyan');
      s.step('Then it asks the .com server: "Who knows shop.com?"', 'r>t shop?', 't>r next !cyan');
      s.step('And then the server of shop.com itself. This one has the real answer.', 'r>a www?', 'a>r 5.6.7.8 !green');
      s.step('The browser gets the address and can connect. All this took maybe 50 ms.', 'r>b 5.6.7.8 !green', { b: 'green|5.6.7.8' });
      s.set('r', 'amber|saved: 300 s');
      s.step('The resolver keeps the answer for the time of the TTL. The next person gets it immediately, without the long way.', 'b>r www?', 'r>b 5.6.7.8 !green');
    }),
  ],

  dhcp: [
    scene('An address in four steps', 260, (s) => {
      s.node('p', 80, 70, 'Phone', 'phone', { tone: 'blue', w: 118, s: 'no address' });
      s.node('r', 340, 70, 'Router', 'router', { tone: 'amber', w: 118, s: 'DHCP server' });
      s.link('p-r');
      ['.20', '.21', '.22', '.23', '.24'].forEach((t, i) => s.cell(`f${i}`, 114 + i * 48, 178, t, { w: 42, h: 34, tone: i < 2 ? 'gray' : 'green' }));
      s.text('t', 210, 144, 'addresses: green = free', { fs: 12, tone: 'gray' });
      s.step('You come into a café and switch on Wi-Fi. Your phone has no IP address, and nobody types one in.');
      s.step('1. Discover: the phone calls to everybody, "Is there a DHCP server?"', 'p>r DISCOVER');
      s.step('2. Offer: the router takes a free address and says, "You can have .22."', { f2: 'amber' }, 'r>p OFFER .22 !cyan');
      s.step('3. Request: the phone says, "Yes, I would like .22."', 'p>r REQUEST .22');
      s.step('4. Acknowledge: "It is yours for 24 hours." This time is called the lease.', 'r>p ACK !green', { p: 'green|192.168.1.22', f2: 'blue' });
      s.step('With the address, the phone also gets the subnet mask, the router address (gateway) and the DNS server. Now it can go online.');
      s.step('After half of the time, the phone asks to keep the address. If you go home, the lease ends and the address is free again.', 'p>r REQUEST .22', 'r>p ACK !green');
      s.step('An easy word for the four steps: DORA. Discover, Offer, Request, Acknowledge.');
    }),
  ],

  'tcp-vs-udp': [
    scene('The careful one and the fast one', 320, (s) => {
      s.text('t', 210, 14, 'TCP: every part arrives, in the right order', { fs: 13, tone: 'blue' });
      s.node('a', 56, 66, 'Sender', 'laptop', { tone: 'blue', w: 88 });
      s.node('b', 364, 66, 'Receiver', 'server', { tone: 'blue', w: 88 });
      s.link('a-b');
      s.text('u', 210, 172, 'UDP: just send', { fs: 13, tone: 'orange' });
      s.node('c', 56, 224, 'Sender', 'laptop', { tone: 'orange', w: 88 });
      s.node('d', 364, 224, 'Receiver', 'phone', { tone: 'orange', w: 88 });
      s.link('c-d');
      const got = (id: string, x: number, y: number, t: string, tone: 'green' | 'red') => s.cell(id, x, y, t, { w: 34, h: 28, tone });
      s.step('Both carry data between programs. They have different characters.');
      s.step('TCP first makes a connection: "Hello? Hello! OK." Only then does the data start.', 'a>b hello?', 'b>a hello! !green', 'a>b OK');
      got('t1', 290, 124, '1', 'green');
      s.step('Then each part has a number, and the receiver confirms it.', 'a>b 1', 'b>a got 1 !green');
      s.step('Part 2 gets lost on the way! No confirmation comes…', 'a>b 2 !red', { a: 'amber|no answer' });
      got('t2', 328, 124, '2', 'green');
      got('t3', 366, 124, '3', 'green');
      s.step('…so TCP sends it again. In the end everything is complete and in order. Good for web pages, mail, files and databases.', 'a>b 2 again', 'b>a got 2 !green', 'a>b 3', 'b>a got 3 !green', { a: 'blue|' });
      got('u1', 290, 288, '1', 'green');
      got('u2', 328, 288, '–', 'red');
      got('u3', 366, 288, '3', 'green');
      s.step('UDP does not ask and does not wait. It sends 1, 2, 3. Part 2 is lost? Nobody repeats it.', 'c>d 1', 'c>d 2 !red', 'c>d 3');
      s.step('For a video call this is perfect: a tiny gap is better than waiting. Also good for games and DNS.', 'c>d *8');
    }),
  ],

  'three-way-handshake': [
    scene('SYN, SYN-ACK, ACK', 280, (s) => {
      s.node('c', 70, 70, 'Client', 'laptop', { tone: 'blue', w: 118, s: 'CLOSED' });
      s.node('v', 350, 70, 'Server', 'server', { tone: 'green', w: 118, s: 'LISTEN' });
      s.link('c-v');
      const line = (id: string, y: number, t: string, tone: 'amber' | 'green' | 'blue' | 'red') => s.cell(id, 210, y, t, { w: 280, h: 32, tone });
      s.step('Before TCP sends data, both sides must be sure: I can hear you, and you can hear me.');
      line('l1', 150, 'SYN  "I start with number 100"', 'amber');
      s.step('1. SYN: the client says hello, and tells its start number, for example 100.', 'c>v SYN 100', { c: 'blue|SYN_SENT' });
      line('l2', 190, 'SYN-ACK  "Got 100. I start with 500"', 'green');
      s.step('2. SYN-ACK: the server confirms (next I expect 101) and tells its own start number: 500.', { v: 'green|SYN_RECEIVED' }, 'v>c SYN-ACK !green');
      line('l3', 230, 'ACK  "Got 500. Let us go!"', 'blue');
      s.step('3. ACK: the client confirms too. Now both know that both directions work.', { c: 'blue|ESTABLISHED' }, 'c>v ACK !blue', { v: 'green|ESTABLISHED' });
      s.step('Now the data flows. The start numbers help to put all bytes in the correct order.', 'c>v GET', 'v>c *6 !green');
      s.step('Why three? With only two, the server would never know if its own answer arrived.');
      s.setAll(['l1', 'l2', 'l3'], 'hide');
      s.zone('q', 60, 140, 300, 76, 'Half-open connections in the server', { tone: 'red' });
      for (let i = 0; i < 7; i += 1) s.dot(`x${i}`, 92 + i * 39, 186, '?', { w: 28, h: 28, tone: 'red' });
      s.step('An attack uses this: thousands of SYNs, but never the last ACK. The server waits and its list gets full. This is a SYN flood. SYN cookies protect against it.', 'c>v SYN *8 !red', { v: 'red|list is full' });
    }),
  ],

  'ports-and-sockets': [
    scene('One house, many doors', 290, (s) => {
      s.zone('z', 222, 14, 186, 262, 'Server 5.6.7.8', { tone: 'blue' });
      s.node('w', 335, 74, 'Web', 'globe', { tone: 'green', w: 96, s: 'port 443' });
      s.node('h', 335, 150, 'SSH', 'terminal', { tone: 'violet', w: 96, s: 'port 22' });
      s.node('d', 335, 226, 'Postgres', 'db', { tone: 'amber', w: 96, s: 'port 5432' });
      s.node('a', 62, 74, 'Asha', 'laptop', { tone: 'cyan', w: 100, s: '1.1.1.1' });
      s.node('b', 62, 190, 'Ben', 'laptop', { tone: 'orange', w: 100, s: '2.2.2.2' });
      s.step('The IP address brings a packet to the right computer. But many programs run there. Which one should get it?');
      s.step('That is the job of the port: a number from 0 to 65535. IP = the house, port = the door.');
      s.link('a-w', 'a-h', 'b-w');
      s.step('Asha opens the website: port 443. The operating system gives the packet to the web server.', 'a>w :443', 'w>a !green');
      s.step('At the same time Asha logs in with SSH: port 22. Same computer, other door.', 'a>h :22', 'h>a !green');
      s.step('Asha\'s browser also needs a door for the answers. The system gives it a free one, like 51000. So the connection is 1.1.1.1:51000 to 5.6.7.8:443.', { a: 'cyan|from :51000' });
      s.step('Ben opens the same website. The server port is again 443, but the sender address is different. So the server never mixes them up.', 'b>w :443', 'w>b !green');
      s.step('A socket is one end of such a connection. Four values make each connection unique: both IPs and both ports.');
      s.set('d', 'red|only inside');
      s.step('The database door should never be open to the internet. A firewall closes it.');
    }),
  ],

  'http-and-https': [
    scene('A postcard and a locked box', 270, (s) => {
      s.node('b', 60, 80, 'You', 'laptop', { tone: 'blue', w: 88 });
      s.node('w', 210, 80, 'Wi-Fi', 'router', { tone: 'gray', w: 88 });
      s.node('v', 360, 80, 'Shop', 'server', { tone: 'green', w: 88 });
      s.node('e', 210, 210, 'Stranger', 'eye', { tone: 'red', w: 170, s: 'is listening' });
      s.link('b-w', 'w-v', 'w-e~');
      s.step('You sit in a café and log in to a shop. Your data goes through a Wi-Fi that you do not control.');
      s.step('With HTTP, everything is plain text, like a postcard. Everybody on the way can read it.', 'b>w pw=1234 !red', 'w>e pw=1234 !red | w>v !red', { e: 'red|password: 1234' });
      s.step('It is even worse: the stranger can also CHANGE the page, for example the account number for your payment.', 'v>w page', 'e>w changed! !red', 'w>b fake !red', { b: 'red|wrong page' });
      s.setAll(['b'], 'blue|');
      s.set('e', 'red|is listening');
      s.step('With HTTPS, both sides first agree on a secret key. We see how in the next lesson, TLS.', 'b>w key', 'w>v key', 'v>w key !green', 'w>b key !green', { b: 'green|has the key', v: 'green|has the key' });
      s.step('Now the same login is a locked box. The stranger sees only noise.', 'b>w x9#@k2 !green', 'w>e x9#@k2 !green | w>v !green', { e: 'gray|x9#@k2 ???' });
      s.step('And if one bit is changed on the way, the receiver notices it and stops.', 'e>w !red', 'w>v !red', { v: 'green|rejected' });
      s.step('HTTPS = HTTP + TLS. It gives three things: nobody can read it, nobody can change it, and you know who you are talking to.');
    }),
  ],

  'tls-ssl': [
    scene('Agree on a secret in public', 310, (s) => {
      s.node('b', 74, 60, 'Browser', 'laptop', { tone: 'blue', w: 112 });
      s.node('v', 346, 60, 'shop.com', 'server', { tone: 'green', w: 112 });
      s.link('b-v');
      s.step('Browser and server have never met. Everybody can listen. How can they agree on a secret key?');
      s.cell('k1', 74, 124, 'secret a', { w: 104, h: 30, tone: 'red' });
      s.cell('k2', 346, 124, 'secret b', { w: 104, h: 30, tone: 'red' });
      s.step('Each side invents a random secret and never shows it to anybody.');
      s.step('1. Client Hello: "These methods I know, and here is my public part A." You can calculate A from a, but not a from A.', 'b>v Hello + A');
      s.step('2. Server Hello: "We take this method, here is my public part B."', 'v>b Hello + B !green');
      s.node('c', 210, 190, 'Certificate', 'shield', { tone: 'amber', w: 128, s: 'shop.com' });
      s.step('3. The certificate: it says "this public key belongs to shop.com", and it is signed by an authority (CA).', 'v>b cert !green');
      s.step('The browser checks: is the name right? Is it still valid? Do I trust the CA? Then the server proves with a signature that it owns the key.', { c: 'green|name, date, CA: OK' });
      s.cell('s1', 74, 272, 'key K', { w: 104, h: 34, tone: 'green' });
      s.cell('s2', 346, 272, 'key K', { w: 104, h: 34, tone: 'green' });
      s.step('4. The magic: a and B give the key K. b and A give the SAME key K. A listener has only A and B, and cannot calculate it.', 'k1>s1 | k2>s2');
      s.step('From now on everything is encrypted with K. This is symmetric encryption, which is very fast.', 'b>v *5 !green | v>b *5 !green');
      s.step('In TLS 1.3 all this costs only one round trip. If the certificate is wrong, the browser shows the big red warning.');
    }),
  ],

  nat: [
    scene('One public address for the whole family', 306, (s) => {
      s.node('a', 60, 54, 'Laptop', 'laptop', { tone: 'blue', w: 104, s: '192.168.1.5' });
      s.node('b', 60, 160, 'Phone', 'phone', { tone: 'orange', w: 104, s: '192.168.1.6' });
      s.node('r', 212, 106, 'Router', 'router', { tone: 'amber', w: 96, s: '5.5.5.5' });
      s.node('w', 366, 106, 'Website', 'server', { tone: 'green', w: 92, s: '9.9.9.9' });
      s.link('a-r', 'b-r', 'r-w');
      s.step('At home every device has a private address. But you have only ONE public address: the router has it.');
      s.step('The laptop sends a packet. The sender address is 192.168.1.5. With this address no answer could ever come back.', 'a>r from .5');
      s.table('t', 98, 214, [112, 112], ['outside', 'inside'], [[':40001', '.5 :51000']], { rh: 24, name: 'NAT table' });
      s.step('The router writes its own address on the packet, picks a port, and makes a note in its table.', 'r>w 5.5.5.5');
      s.step('The website answers to 5.5.5.5, port 40001. The router looks into the table: that is the laptop!', 'w>r :40001 !green', { t0: 'green' }, 'r>a !green', { a: 'green|has the page' });
      s.set('t0', 'plain');
      s.row('t9', 98, 281, [112, 112], [':40002', '.6 :51000'], { from: 'b' });
      s.step('The phone visits the same website, even with the same port. No problem: it gets another number, 40002.', 'b>r from .6', 'r>w 5.5.5.5', 'w>r :40002 !green', 'r>b !green');
      s.step('From outside, somebody sends to port 7777. There is no note in the table, so the router throws it away.', 'w>r :7777 !red', { r: 'red|unknown: drop' });
      s.set('r', 'amber|5.5.5.5');
      s.step('So a server at home needs a fixed note, "port 8080 goes to .5". This is called port forwarding.');
    }),
  ],

  routing: [
    scene('From router to router', 290, (s) => {
      s.node('a', 50, 140, 'You', 'laptop', { tone: 'blue', w: 78 });
      s.node('r1', 146, 140, 'R1', 'router', { w: 70 });
      s.node('r2', 230, 50, 'R2', 'router', { w: 70 });
      s.node('r3', 230, 232, 'R3', 'router', { w: 70 });
      s.node('r4', 312, 140, 'R4', 'router', { w: 70 });
      s.node('z', 384, 50, 'Web', 'server', { tone: 'green', w: 70 });
      s.link('a-r1', 'r1-r2', 'r1-r3', 'r2-r4', 'r3-r4', 'r4-z');
      s.step('The internet is a net of routers. No router knows the complete way. Each one knows only the next step.');
      s.step('Your packet goes to your own router first. This is the default gateway.', 'a>r1');
      s.step('R1 looks into its routing table: "9.9.0.0/16 → R2". So it sends the packet to R2.', { r1: 'amber|→ R2' }, 'r1>r2');
      s.step('R2 does the same, then R4, and finally the web server. Like asking for the way at each crossing.', { r2: 'amber|→ R4' }, 'r2>r4', { r4: 'amber|→ Web' }, 'r4>z', { z: 'green|got it' });
      s.set('r2', 'down|broken');
      s.step('R2 breaks. The routers talk to each other and notice it.', 'r4>r3 no R2! !cyan', 'r3>r1 no R2! !cyan', { r1: 'amber|→ R3' });
      s.step('The next packet simply takes the other way. This is why the internet is so hard to stop.', 'a>r1', 'r1>r3', 'r3>r4', 'r4>z', { z: 'green|got it' });
      s.cell('l', 88, 262, 'TTL 64', { w: 88, h: 32, tone: 'violet' });
      s.step('And no packet runs in circles for ever: each router makes the TTL number one smaller. At 0, the packet is thrown away.', { l: { t: 'TTL 63' } }, { l: { t: 'TTL 62' } }, { l: { t: 'TTL 61' } });
    }),
  ],

  'switches-vs-routers': [
    scene('Inside the house, and out of the house', 300, (s) => {
      s.zone('n1', 8, 14, 172, 272, 'Network 192.168.1.0', { tone: 'blue' });
      s.zone('n2', 268, 14, 144, 272, 'Network 10.0.0.0', { tone: 'violet' });
      s.node('a', 56, 76, 'A', 'laptop', { tone: 'blue', w: 74, s: 'port 1' });
      s.node('b', 56, 158, 'B', 'laptop', { tone: 'blue', w: 74, s: 'port 2' });
      s.node('c', 56, 240, 'C', 'laptop', { tone: 'blue', w: 74, s: 'port 3' });
      s.node('s', 138, 158, 'Switch', 'network', { tone: 'cyan', w: 74 });
      s.node('r', 224, 158, 'Router', 'router', { tone: 'amber', w: 74 });
      s.node('d', 350, 158, 'Server D', 'server', { tone: 'violet', w: 92 });
      s.link('a-s', 'b-s', 'c-s', 's-r', 'r-d');
      s.step('A switch connects devices INSIDE one network. A router connects DIFFERENT networks.');
      s.step('A sends a frame to C. The switch is new and does not know where C is. So it sends it to everybody.', 'a>s to C', 's>b | s>c', { s: 'cyan|A = 1' });
      s.step('But it learned something: A is at port 1. When C answers, it also learns port 3.', 'c>s to A !green', 's>a !green', { s: 'cyan|A=1, C=3' });
      s.step('The next frame goes only to C. B does not get it any more.', 'a>s to C', 's>c');
      s.step('Now A wants to talk to D, in another network. A switch cannot do that. The frame goes to the router.', 'a>s to D', 's>r', { r: 'amber|10.0.0.0 →' });
      s.step('The router opens the frame, reads the IP address, looks into its routing table, and sends it into the other network.', 'r>d', { d: 'green|got it' });
      s.step('Switch: layer 2, MAC addresses. Router: layer 3, IP addresses. The box at your home is both in one, plus Wi-Fi.');
    }),
  ],

  firewalls: [
    scene('The guard with a list', 290, (s) => {
      s.node('u', 60, 52, 'Customer', 'user', { tone: 'blue', w: 92 });
      s.node('x', 60, 150, 'Attacker', 'eye', { tone: 'red', w: 92 });
      s.node('f', 212, 100, 'Firewall', 'shield', { tone: 'amber', w: 100 });
      s.node('w', 364, 52, 'Web', 'server', { tone: 'green', w: 92, s: ':443' });
      s.node('d', 364, 150, 'Database', 'db', { tone: 'violet', w: 92, s: ':5432' });
      s.link('u-f', 'x-f', 'f-w', 'f-d');
      s.table('t', 60, 196, [70, 120, 110], ['port', 'from', 'action'], [['443', 'everybody', 'ALLOW'], ['*', 'everybody', 'DENY']], { rh: 24 });
      s.step('A firewall is a guard with a list of rules. It reads the rules from top to bottom. The first one that fits wins.');
      s.step('A customer comes with port 443. The first rule fits: allowed.', 'u>f :443', { t0: 'green' }, 'f>w :443 !green');
      s.set('t0', 'plain');
      s.step('An attacker tries the database port. Rule 1 does not fit. The last rule says: deny everything else.', 'x>f :5432 !red', { t1: 'red' }, { x: 'red|blocked' });
      s.set('t1', 'plain');
      s.step('Good rule: first forbid everything, then open only what you need. This is "default deny".');
      s.step('A stateful firewall remembers connections. The answer of the web server may go out, because the question came in.', 'w>f !green', 'f>u !green', { f: 'amber|remembers' });
      s.step('But a bad request on port 443 also comes through! "id=1 OR 1=1" looks like normal web traffic for this guard.', 'x>f :443 !red', 'f>w :443 !red', { w: 'red|SQL injection?' });
      s.set('f', 'amber|+ WAF');
      s.set('w', 'green|:443');
      s.step('A web application firewall (WAF) reads the HTTP content too and stops many of these. But the real protection is correct code.', 'x>f OR 1=1 !red', { x: 'red|blocked' });
    }),
  ],

  'proxies-and-vpn': [
    scene('Somebody goes for you', 330, (s) => {
      s.text('t1', 210, 14, 'Forward proxy: works for the client', { fs: 13, tone: 'blue' });
      s.node('a', 56, 62, 'Employee', 'laptop', { tone: 'blue', w: 92 });
      s.node('p', 210, 62, 'Proxy', 'door', { tone: 'amber', w: 92 });
      s.node('w', 364, 62, 'Website', 'globe', { w: 92 });
      s.link('a-p', 'p-w');
      s.step('A forward proxy stands in front of the users. The website sees only the proxy, not the employee. The company can filter and cache.', 'a>p', 'p>w', 'w>p !green', 'p>a !green', { w: 'plain|sees: proxy' });
      s.text('t2', 210, 120, 'Reverse proxy: works for the server', { fs: 13, tone: 'green' });
      s.node('u', 56, 168, 'Visitor', 'user', { w: 92 });
      s.node('q', 210, 168, 'Nginx', 'door', { tone: 'amber', w: 92 });
      s.node('v', 364, 168, 'App', 'server', { tone: 'green', w: 92 });
      s.link('u-q', 'q-v');
      s.step('A reverse proxy stands in front of the servers. The visitor thinks that Nginx IS the website. It does TLS, caching and load balancing.', 'u>q', 'q>v', 'v>q !green', 'q>u !green', { u: 'plain|sees: Nginx' });
      s.text('t3', 210, 226, 'VPN: a tunnel into another network', { fs: 13, tone: 'violet' });
      s.node('h', 56, 276, 'Home office', 'laptop', { tone: 'blue', w: 100 });
      s.node('g', 224, 276, 'VPN server', 'lock', { tone: 'violet', w: 100 });
      s.node('i', 366, 276, 'Intranet', 'server', { w: 88 });
      s.link('h-g', 'g-i');
      s.step('A VPN is a tunnel. You are at home, but your laptop gets an address inside the company network.', { h: 'violet|10.8.0.5' });
      s.step('Everything is packed into encrypted packets. Your provider sees only "something goes to the VPN server".', 'h>g #!x@ !violet', 'g>i GET', 'i>g !green', 'g>h #!x@ !violet');
      s.step('The difference: a proxy usually works for one program, like the browser. A VPN takes ALL the traffic of the computer.');
    }),
  ],

  'load-balancers': [
    scene('Layer 4 and layer 7', 300, (s) => {
      s.node('u', 52, 140, 'Users', 'users', { tone: 'blue', w: 80 });
      s.node('l', 198, 140, 'L4', 'scale', { tone: 'amber', w: 116, s: 'IP + port' });
      s.node('a', 360, 42, 'Server 1', 'server', { w: 104 });
      s.node('b', 360, 140, 'Server 2', 'server', { w: 104 });
      s.node('c', 360, 238, 'Server 3', 'server', { w: 104 });
      s.link('u-l', 'l-a', 'l-b', 'l-c');
      s.step('A load balancer shares the traffic between servers. There are two kinds. They see different things.');
      s.step('Layer 4 sees only the envelope: IP addresses and ports. It chooses a server for the complete connection and passes the packets on.', 'u>l tcp', 'l>a tcp');
      s.step('It does not open anything. So it is extremely fast, and it works for every protocol: databases, games, mail.', 'u>l *6', 'l>a *2 | l>b *2 | l>c *2');
      s.set('l', '|URL, cookies|L7');
      s.set('a', '|/|Web');
      s.set('b', '|/api|API');
      s.set('c', '|/images|Images');
      s.step('Layer 7 opens the envelope and reads the HTTP request. For this it must also end the encryption (TLS).');
      s.step('Now it can decide by content: /api goes to the API servers…', 'u>l /api', 'l>b /api');
      s.step('…and /images goes to the image servers.', 'u>l /images', 'l>c /images');
      s.set('b', 'down|/api: 503');
      s.step('Both kinds ask all the time, "Are you alive?" L7 can even test a real page, like /health. A sick server gets no more traffic.', 'l>a ok? | l>b ok? !red | l>c ok?', 'a>l !green | c>l !green');
      s.step('Big systems use both: L4 at the front for the huge amount, and L7 behind it for the clever decisions.');
    }),
  ],

  latency: [
    scene('Light is fast, but the world is big', 290, (s) => {
      s.node('u', 60, 70, 'Pune', 'laptop', { tone: 'blue', w: 88 });
      s.node('v', 360, 70, 'New York', 'server', { tone: 'green', w: 96 });
      s.link('u-v');
      s.text('t', 210, 28, '0 ms', { fs: 18, tone: 'amber' });
      s.step('Latency is the time a packet needs. There and back again is called the round trip time, RTT.');
      s.step('Pune to New York is about 12,500 km. Light in a glass fibre needs about 60 ms for one way. Nobody can make this faster.', 'u>v 62 ms', { t: { t: '62 ms' } });
      s.step('And back again. With real cables and routers on the way, a round trip takes about 200 ms.', 'v>u 200 ms !green', { t: { t: '200 ms' } });
      const bar = (id: string, i: number, t: string, tone: 'blue' | 'violet' | 'cyan' | 'green') => s.cell(id, 62 + i * 98, 170, t, { w: 94, h: 38, tone });
      bar('b0', 0, 'DNS', 'blue');
      bar('b1', 1, 'TCP', 'violet');
      bar('b2', 2, 'TLS', 'cyan');
      bar('b3', 3, 'HTTP', 'green');
      s.step('A new HTTPS page needs several round trips: maybe DNS, then TCP, then TLS 1.3, then the request. Together about 700 ms, before you see anything!', 'u>v TCP', 'v>u !green', 'u>v TLS', 'v>u !green', 'u>v GET', 'v>u !green', { t: { t: '~700 ms' } });
      s.setAll(['b0', 'b1', 'b2'], 'dim');
      s.step('Solution 1: keep the connection open. The next request needs only one round trip.', 'u>v GET', 'v>u !green', { t: { t: '200 ms' } });
      s.node('c', 60, 246, 'CDN Mumbai', 'cloud', { tone: 'orange', w: 116, s: '150 km' });
      s.link('u-c');
      s.setAll(['b0', 'b1', 'b2', 'b3'], 'hide');
      s.step('Solution 2: come closer! A CDN server in Mumbai has a copy of the page.', 'u>c GET', 'c>u !green', { t: { t: '10 ms', tone: 'green' } });
    }),
  ],

  'bandwidth-and-throughput': [
    scene('A road with many lanes', 300, (s) => {
      s.text('t1', 210, 16, 'Narrow road: 1 lane', { fs: 13, tone: 'gray' });
      s.node('a', 50, 66, 'A', 'server', { tone: 'blue', w: 70 });
      s.node('b', 370, 66, 'B', 'laptop', { w: 70 });
      s.link('a-b');
      s.text('t2', 210, 132, 'Wide road: 4 lanes', { fs: 13, tone: 'gray' });
      s.zone('z', 92, 150, 236, 92, '', { tone: 'gray' });
      s.node('c', 50, 196, 'A', 'server', { tone: 'green', w: 70, h: 92 });
      s.node('d', 370, 196, 'B', 'laptop', { w: 70, h: 92 });
      for (let i = 0; i < 4; i += 1) {
        s.dot(`p${i}`, 100, 164 + i * 21, '', { w: 1, h: 1, o: 0 });
        s.dot(`q${i}`, 320, 164 + i * 21, '', { w: 1, h: 1, o: 0 });
      }
      s.step('Bandwidth is the width of the road: how much CAN go through in one second. Here 1 lane against 4 lanes.');
      s.step('The cars are equally fast on both roads. But on the wide one, more arrive in the same time.', 'a>b *4 | p0>q0 *4 !green | p1>q1 *4 !green | p2>q2 *4 !green | p3>q3 *4 !green', { b: 'amber|4 parts', d: 'green|16 parts' });
      s.step('So bandwidth and latency are different things. A truck full of disks has a huge bandwidth, but a terrible latency.');
      s.set('t2', { t: 'Wide road, but with a traffic jam' });
      s.step('Throughput is what REALLY arrives. Packets get lost, others use the road too, the server is slow.', 'p0>q0 *2 !green | p1>q1 *2 !red | p2>q2 *1 !red | p3>q3 *2 !green', { d: 'amber|only 7 parts' });
      s.set('t2', { t: '100 Mbit/s = 12.5 MB/s' });
      s.step('Attention with the units: providers sell megaBITS, files are measured in megaBYTES. Divide by 8!');
      s.step('A film with 1 GB and 100 Mbit/s: 8000 Mbit / 100 = 80 seconds. In real life a bit more.', 'p0>q0 *4 !green | p1>q1 *4 !green | p2>q2 *4 !green | p3>q3 *4 !green', { d: 'green|80 s' });
    }),
  ],
};
