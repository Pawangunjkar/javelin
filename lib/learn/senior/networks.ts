import { scene, type Anim } from '../stage';

export const networks: Record<string, Anim[]> = {
  'osi-model': [
    scene('Find the broken layer from the error', 330, (s) => {
      s.node('c', 60, 60, 'Service A', 'server', { s: 'curl', tone: 'blue', w: 104 });
      s.node('d', 360, 60, 'Service B', 'server', { s: 'port 8443', tone: 'violet', w: 104 });
      s.link('c>d');
      const L = ['DNS', 'IP: route', 'TCP: port', 'TLS', 'HTTP'];
      L.forEach((t, i) => s.cell(`l${i}`, 50 + i * 80, 150, t, { w: 76, h: 36 }));
      s.text('e', 210, 215, '', { fs: 14.5 });
      s.text('m', 210, 255, '', { fs: 14 });
      s.step('Service A cannot reach service B. Do not guess. The error text already tells you the layer.', 'c>d ? !gray');
      s.step('"Unknown host" is DNS. No packet was sent to B at all.', { l0: 'red', e: { t: 'UnknownHostException', tone: 'red' }, m: { t: 'dig service-b' } });
      s.step('"Connect timed out": packets go out, and nothing comes back. A firewall drops them, or the route is wrong.', { l0: 'green', l1: 'red', e: { t: 'connect timed out' }, m: { t: 'security group, route table' } }, 'c>d SYN !red *3');
      s.step('"Connection refused" is a good sign. The machine answered. Only nobody listens on this port.', { l1: 'green', l2: 'red', e: { t: 'connection refused' }, m: { t: 'ss -ltnp on service B' } }, 'c>d SYN', 'd>c RST !red');
      s.step('"PKIX path building failed": TCP is fine, but the certificate is not trusted.', { l2: 'green', l3: 'red', e: { t: 'PKIX path building failed' }, m: { t: 'openssl s_client -connect b:8443' } });
      s.step('A 503 is an answer from HTTP. The complete network is fine. Look at the application or at the proxy before it.', { l3: 'green', l4: 'red', e: { t: 'HTTP 503' }, m: { t: 'which hop wrote it? Server header' } }, 'd>c 503 !red');
      s.step('And "read timed out": connected, request sent, but no answer in time. It may have worked. So never repeat a payment without an idempotency key.', { l4: 'amber', e: { t: 'read timed out', tone: 'amber' }, m: { t: 'did it happen? unknown', tone: 'amber' } });
    }),
  ],

  'tcp-ip-model': [
    scene('Small packets work, big ones hang: the MTU', 320, (s) => {
      s.node('a', 60, 80, 'Pod A', 'box', { s: 'MTU 1500', tone: 'blue', w: 92 });
      s.node('t', 210, 80, 'Tunnel', 'router', { s: 'MTU 1450', tone: 'amber', w: 100 });
      s.node('b', 360, 80, 'Pod B', 'box', { s: 'waits', tone: 'violet', w: 92 });
      s.link('a>t', 't>b');
      s.cell('h', 105, 185, 'IP 20', { w: 60, h: 36, tone: 'blue' });
      s.cell('p', 170, 185, 'TCP 20', { w: 64, h: 36, tone: 'violet' });
      s.cell('q', 262, 185, 'data 1460', { w: 114, h: 36, tone: 'green' });
      s.text('x', 210, 265, 'packet: 1500 bytes', { fs: 14.5 });
      s.step('One Ethernet frame carries 1,500 bytes. 20 are for IP, 20 for TCP, so 1,460 bytes of data are left. This number is the MSS.');
      s.step('The handshake and a health check are small. They go through, and everything looks good.', 'a>t SYN | a>t', 't>b SYN | t>b', { b: 'green|connected' });
      s.step('But the way goes through a tunnel, VXLAN or VPN. It adds an own header, so only 1,450 bytes fit.', { x: { t: '1500 + 50 header > 1500', tone: 'amber' } });
      s.step('The first big answer has 1,500 bytes and must not be cut. The router throws it away.', 'a>t 1500 !red', { t: 'red|too big', b: 'red|hangs' });
      s.step('It sends an ICMP message: use 1,450. But a strict firewall blocks all ICMP. So A never learns it, and repeats forever.', 't>a ICMP !red', { a: 'red|repeats', x: { t: 'MTU black hole', tone: 'red' } });
      s.step('The sign: ping works, small requests work, a big JSON hangs. Test it with a big ping that must not be cut.', { x: { t: 'ping -M do -s 1472 host', tone: 'cyan' } });
      s.step('Repair: allow ICMP type 3 code 4, set the right MTU in the network plugin, or let the router lower the MSS.', { a: 'green|MSS 1410', t: 'green|MTU 1450', b: 'green|works', q: { t: 'data 1410' }, x: { t: 'MSS clamping', tone: 'green' } }, 'a>t 1450 !green', 't>b 1450 !green');
    }),
  ],

  'ip-addressing': [
    scene('One pod asks another: who owns the address?', 330, (s) => {
      s.zone('n1', 14, 20, 180, 190, 'node 10.0.1.5', { tone: 'blue' });
      s.zone('n2', 226, 20, 180, 190, 'node 10.0.2.9', { tone: 'violet' });
      s.node('a', 104, 85, 'Pod A', 'box', { s: '10.42.1.7', tone: 'blue', w: 110 });
      s.node('b', 316, 85, 'Pod B', 'box', { s: '10.42.2.3', tone: 'violet', w: 110 });
      s.node('k', 104, 170, 'iptables', 'shield', { s: 'service rules', tone: 'gray', w: 116 });
      s.node('e', 316, 170, 'eth0', 'router', { s: 'route', tone: 'gray', w: 90 });
      s.link('a>k', 'k>e', 'e>b');
      s.text('t', 210, 245, 'orders = 10.96.0.20', { fs: 14 });
      s.text('u', 210, 285, '', { fs: 13.5 });
      s.step('In Kubernetes every pod has an own IP address. And a service has a third kind: a virtual address that no machine owns.');
      s.step('Pod A calls orders. DNS gives 10.96.0.20. You cannot find this address on any network card.', 'a>k 10.96.0.20');
      s.step('A rule in the kernel of the node picks one real pod and changes the target address in the packet.', { k: 'amber|to 10.42.2.3', t: { t: '10.96.0.20 becomes 10.42.2.3', tone: 'amber' } });
      s.step('Now it is a normal packet between pods. It is routed to the other node, and arrives without any more change.', 'k>e 10.42.2.3', 'e>b 10.42.2.3', { b: 'green|10.42.2.3' });
      s.step('The choice is made once per connection. With HTTP/2 or gRPC, one connection lives for hours, so all calls go to the same pod.', { u: { t: 'one connection = one pod', tone: 'red' } });
      s.step('If the packet leaves the cluster, the source is changed to the node address. The other company sees the node and not your pod.', { u: { t: 'SNAT: 10.0.1.5', tone: 'cyan' } });
      s.step('IP addresses are for minutes here. Never store them, never allow them by hand. Use names and labels.', { u: { t: 'names, not addresses', tone: 'green' } });
    }),
  ],

  'subnetting-and-cidr': [
    scene('A subnet runs out of addresses', 330, (s) => {
      s.zone('v', 14, 14, 392, 210, 'VPC 10.0.0.0/16', { tone: 'blue' });
      s.cell('p1', 80, 70, 'public /24', { w: 110, h: 40, tone: 'green' });
      s.cell('p2', 210, 70, 'app /24', { w: 120, h: 40, tone: 'violet' });
      s.cell('p3', 340, 70, 'data /24', { w: 110, h: 40, tone: 'amber' });
      s.cell('big', 210, 160, 'pods 100.64.0.0/16', { w: 220, h: 44, tone: 'cyan', o: 0 });
      s.text('t', 210, 260, '/24 = 256 addresses', { fs: 14.5 });
      s.text('u', 210, 298, '', { fs: 14 });
      s.step('A usual network plan: one big block, and small parts of it for each purpose. A slash 24 has 256 addresses.');
      s.step('AWS keeps 5 of them for itself, so 251 are left. That sounds like a lot.', { t: { t: '256 - 5 = 251', tone: 'amber' } });
      s.step('But in EKS every pod takes a real address from the subnet. 10 nodes with 25 pods, and it is full.', { p2: 'red', t: { t: '10 nodes x 25 pods = 250', tone: 'red' } });
      s.step('A rolling update starts more pods first. No address is free, so the pods hang in ContainerCreating. During your release.', { u: { t: 'failed to assign an IP address', tone: 'red' } });
      s.step('You cannot make a subnet bigger later. You can only add new blocks to the VPC.');
      s.step('So give pods an own large range, for example from 100.64. It is not routed outside, so no other network is disturbed.', { big: 'show', p2: 'violet', t: { t: '/16 = 65,536 addresses', tone: 'green' }, u: { t: '' } });
      s.step('The second classic: two companies both use 10.0.0.0/16 and want to connect. Impossible without NAT. Plan the ranges for the complete company on day one.', { v: 'red', u: { t: 'overlap = no peering', tone: 'red' } });
    }),
  ],

  'mac-address-and-arp': [
    scene('Failover: one address moves to another machine', 320, (s) => {
      s.node('c', 60, 130, 'Client', 'laptop', { s: 'ARP: .100 = AA', tone: 'blue', w: 112 });
      s.node('w', 210, 130, 'Switch', 'router', { s: 'AA on port 1', tone: 'gray', w: 108 });
      s.node('a', 355, 55, 'Server A', 'server', { s: 'MAC AA, active', tone: 'green', w: 116 });
      s.node('b', 355, 205, 'Server B', 'server', { s: 'MAC BB, waits', tone: 'gray', w: 116 });
      s.link('c-w', 'w-a', 'w-b', 'a-b~');
      s.text('t', 200, 285, 'virtual IP 10.0.0.100', { fs: 14.5 });
      s.step('Two servers share one virtual address. A has it now. Clients know only this address.', 'c>w', 'w>a');
      s.step('B gets a heartbeat from A every second. This is VRRP, for example with keepalived.', 'a>b *3 !gray');
      s.step('A dies. After three missing heartbeats, B takes over the address.', { a: 'down|dead', b: 'amber|MAC BB, takes over' });
      s.step('But the client still has the old MAC address in its ARP table. It can stay there for minutes. Packets go to the dead machine.', 'c>w AA !red', 'w>a !red', { c: 'red|ARP: .100 = AA' });
      s.step('So B sends a gratuitous ARP. Nobody asked, but it tells all: 10.0.0.100 is now at BB.', 'b>w .100 = BB !green', 'w>c .100 = BB !green', { c: 'green|ARP: .100 = BB', w: 'green|BB on port 2' });
      s.step('After about 3 seconds everything works again, and no client changed anything.', 'c>w !green', 'w>b !green', { b: 'green|MAC BB, active' });
      s.step('If the link between A and B breaks, both think they are alone and both take the address. Split brain. And in the cloud this does not work at all, there you move the address by API.', { a: 'up red|also active?', b: 'red|active', t: { t: 'split brain', tone: 'red' } });
    }),
  ],

  dns: [
    scene('ndots: one name, eight questions', 330, (s) => {
      s.node('p', 60, 60, 'Pod', 'box', { s: 'ndots: 5', tone: 'blue', w: 92 });
      s.node('d', 210, 60, 'CoreDNS', 'search', { s: '-', tone: 'violet', w: 108 });
      s.node('u', 360, 60, 'Upstream', 'globe', { s: '-', tone: 'gray', w: 100 });
      s.link('p>d', 'd>u');
      const q = ['api.pay.com.shop.svc.cluster.local', 'api.pay.com.svc.cluster.local', 'api.pay.com.cluster.local', 'api.pay.com'];
      q.forEach((t, i) => s.cell(`q${i}`, 210, 130 + i * 32, t, { w: 300, h: 27, o: 0 }));
      s.text('t', 210, 275, '', { fs: 14.5 });
      s.text('v', 210, 308, '', { fs: 13.5 });
      s.step('A pod calls api.pay.com. In the pod, the setting ndots is 5: names with less than 5 dots are tried as cluster names first.');
      s.step('So it asks for wrong names first. Each time the answer is: does not exist.', { q0: { o: 1, tone: 'red' } }, 'p>d !red', 'd>p NX !red', { 'q1,q2': { o: 1, tone: 'red' } }, 'p>d !red *2', 'd>p NX !red');
      s.step('Only the fourth is right. And each one goes out twice, for IPv4 and for IPv6. That makes 8 questions for one call.', { q3: { o: 1, tone: 'green' } }, 'p>d', 'd>u', 'u>d !green', 'd>p !green', { t: { t: '4 names x 2 = 8 questions', tone: 'red' } });
      s.step('With 2,000 calls per second and no connection reuse, CoreDNS gets 16,000 questions. It is slow, UDP packets are lost, and the client waits 5 seconds.', { d: 'red|overloaded', v: { t: 'latency steps of 5 s = DNS', tone: 'red' } });
      s.step('Repair one: a dot at the end. It means this is the full name. One question only.', { 'q0,q1,q2': 'hide', q3: { t: 'api.pay.com.' }, d: 'green|-', t: { t: '1 name x 2 = 2 questions', tone: 'green' } }, 'p>d', 'd>p !green');
      s.step('Repair two: keep connections open, set ndots to 2, and run a DNS cache on each node.', { v: { t: 'NodeLocal DNSCache', tone: 'green' } });
      s.step('Java has its own cache: 30 seconds for good answers, 10 for bad ones. After a database failover, the old address may live longer than you think.', { v: { t: 'networkaddress.cache.ttl', tone: 'amber' }, t: { t: '' } });
    }),
  ],

  dhcp: [
    scene('The lease: half time, 87 percent, over', 310, (s) => {
      s.node('p', 70, 60, 'Laptop', 'laptop', { s: '192.168.1.40', tone: 'green', w: 112 });
      s.node('d', 340, 60, 'DHCP server', 'server', { s: 'lease 8 h', tone: 'violet', w: 116 });
      s.link('p-d');
      ['0 h', '4 h', '7 h', '8 h'].forEach((t, i) => s.cell(`t${i}`, 75 + i * 90, 160, t, { w: 80, h: 38 }));
      s.text('x', 210, 225, '', { fs: 14.5 });
      s.text('y', 210, 268, '', { fs: 14 });
      s.step('An address is only borrowed. Here for 8 hours.', { t0: 'green' }, 'd>p lease 8 h !green');
      s.step('At half of the time, the laptop asks this server directly: may I keep it? Normally yes, and the clock starts again.', { t0: 'gray', t1: 'green', x: { t: 'T1 = 50%: renew' } }, 'p>d renew?', 'd>p yes !green');
      s.step('If the server is down, nothing happens yet. The laptop goes on working. That is why a DHCP outage is seen only hours later.', { d: 'down|no answer' }, 'p>d renew? !red', { y: { t: 'outage at 9:00, tickets at 13:00', tone: 'amber' } });
      s.step('At 87 percent it asks everybody in the network. Any DHCP server may answer.', { t1: 'gray', t2: 'amber', x: { t: 'T2 = 87.5%: rebind, broadcast' } }, 'p>d anybody? !amber');
      s.step('At the end the address is gone. It takes one from 169.254 and has no network. This address is always a sign for a DHCP problem.', { t2: 'gray', t3: 'red', p: 'red|169.254.8.1', x: { t: 'lease is over', tone: 'red' } });
      s.step('In a guest WLAN with 250 addresses and leases of 24 hours, the list is full at noon, although only 60 people are there. Take one hour there.', { d: 'up red|pool is empty', y: { t: 'guests: lease 1 h', tone: 'green' } });
    }),
  ],

  'tcp-vs-udp': [
    scene('One lost packet: TCP waits, QUIC goes on', 330, (s) => {
      s.text('h1', 100, 25, 'HTTP/2 over TCP', { fs: 14, tone: 'blue' });
      s.text('h2', 318, 25, 'HTTP/3 over QUIC', { fs: 14, tone: 'green' });
      const c = ['A1', 'B1', 'C1', 'A2'];
      const tone = { A: 'blue', B: 'amber', C: 'violet' } as const;
      c.forEach((t, i) => {
        s.cell(`l${i}`, 40 + i * 42, 65, t, { w: 38, h: 32, tone: tone[t[0] as 'A'] });
        s.cell(`r${i}`, 256 + i * 42, 65, t, { w: 38, h: 32, tone: tone[t[0] as 'A'] });
      });
      s.zone('z1', 14, 120, 180, 80, 'application gets', { tone: 'gray' });
      s.zone('z2', 230, 120, 180, 80, 'application gets', { tone: 'gray' });
      s.text('t', 210, 240, '', { fs: 14.5 });
      s.text('u', 210, 285, '', { fs: 14 });
      s.step('Three files A, B and C are loaded at the same time over one connection. Left with TCP, right with QUIC, which is built on UDP.');
      s.step('The first packet of A comes on both sides. The first packet of B gets lost.', { 'l0,r0': { y: 170 } }, { 'l1,r1': { tone: 'red', o: 0.3 } });
      s.step('C1 and A2 have arrived. But TCP knows only one row of bytes. It keeps them back until B1 is there. A and C wait for a loss that is not theirs.', { t: { t: 'head-of-line blocking', tone: 'red' }, 'l2,l3': 'amber' });
      s.step('QUIC knows the streams. C1 and A2 are given to the application at once. Only B waits.', { 'r2,r3': { y: 170 } }, { t: { t: 'only stream B waits', tone: 'green' } });
      s.step('After one round trip, B1 is sent again. Now TCP gives everything free together.', { l1: { tone: 'amber', o: 1 }, r1: { tone: 'amber', o: 1 } }, { l1: { y: 170 }, r1: { y: 170 } }, { 'l2,l3': { y: 170, tone: 'violet' } });
      s.step('In a good data centre you do not notice it. On a phone with 2 percent loss, it is a big difference.', { u: { t: '2% loss: HTTP/3 clearly faster', tone: 'cyan' } });
      s.step('A QUIC connection has an id and is not bound to an address. So a download survives the change from WLAN to mobile. The price: more CPU, and some firewalls block UDP 443.', { u: { t: 'connection id, more CPU', tone: 'amber' } });
    }),
  ],

  'three-way-handshake': [
    scene('Two queues inside the kernel', 330, (s) => {
      s.node('c', 55, 80, 'Clients', 'users', { s: '5,000 per s', tone: 'blue', w: 98 });
      s.node('q', 175, 80, 'SYN queue', 'queue', { s: 'half open', tone: 'gray', w: 108 });
      s.node('a', 295, 80, 'Accept queue', 'queue', { s: '0 of 100', tone: 'gray', w: 114 });
      s.node('t', 295, 200, 'Tomcat', 'server', { s: 'accept()', tone: 'green', w: 104 });
      s.link('c>q', 'q>a', 'a>t');
      s.text('x', 150, 200, '', { fs: 14 });
      s.text('y', 210, 290, '', { fs: 14 });
      s.step('The kernel does the handshake alone. Your Java code sees a connection only when it is finished.');
      s.step('A SYN comes in and waits in the first queue, until the last ACK is there.', 'c>q SYN', { q: 'amber|half open' });
      s.step('After the ACK, it goes to the second queue, the accept queue. There it waits for accept from Tomcat.', 'c>q ACK', 'q>a', { a: 'amber|1 of 100' }, 'a>t !green', { a: 'gray|0 of 100' });
      s.step('A long garbage collection: nobody calls accept for 200 milliseconds. 1,000 new connections come, but the queue has only 100 places.', { t: 'red|GC pause' }, 'c>q *6', 'q>a !red *6', { a: 'red|100 of 100' });
      s.step('The kernel throws the last ACK away. The client thinks it is connected, sends its request, and waits. You see strange delays of 1, 3 and 7 seconds.', { x: { t: '1 s, 3 s, 7 s', tone: 'red' }, y: { t: 'nstat: TcpExtListenOverflows', tone: 'cyan' } });
      s.step('Repair: a bigger queue, in Tomcat and in the kernel. The smaller one of both counts.', { a: 'green|100 of 1024', t: 'green|accept()', x: { t: '' }, y: { t: 'server.tomcat.accept-count, somaxconn', tone: 'green', fs: 13 } });
      s.step('SYN flood: an attacker sends only SYNs. With SYN cookies, the kernel stores nothing. It hides the data in the sequence number.', { q: 'violet|SYN cookies', y: { t: 'net.ipv4.tcp_syncookies = 1', tone: 'green' } });
    }),
  ],

  'ports-and-sockets': [
    scene('28,000 ports, and all are in TIME_WAIT', 330, (s) => {
      s.node('a', 70, 75, 'Service A', 'server', { s: 'new connection per call', tone: 'blue', w: 128 });
      s.node('b', 345, 75, 'Service B', 'server', { s: 'port 443', tone: 'violet', w: 110 });
      s.link('a-b');
      s.arr('p', ['32768', '32769', '...', '60999'], 170, { size: 74, gap: 8 });
      s.text('t', 210, 230, 'source ports of A: 28,232', { fs: 14.5 });
      s.text('u', 210, 280, '', { fs: 14 });
      s.step('A connection is four numbers: source address, source port, target address, target port. For the same target, only the source port can differ.');
      s.step('Linux takes it from 32768 to 60999. That is 28 thousand.', { 'p0,p1,p2,p3': 'blue' });
      s.step('A opens a new connection for each call and closes it. Who closes first keeps the port for 60 seconds in TIME WAIT.', 'a>b call', 'a>b FIN !red', { p0: 'red', u: { t: 'TIME_WAIT: 60 s', tone: 'red' } });
      s.step('So 28 thousand divided by 60 seconds is only 470 calls per second. Then no port is free.', { 'p1,p2,p3': 'red', a: 'red|cannot assign address', t: { t: '28,232 / 60 s = 470 per second', tone: 'red' } });
      s.step('TIME WAIT is not a bug. It stops old packets from landing in a new connection. Do not switch it off with strange kernel tricks.');
      s.step('Repair: a connection pool. 20 open connections carry thousands of calls per second, and save the handshakes.', { 'p0': 'green', 'p1,p2,p3': 'gray', a: 'green|pool with 20', t: { t: '20 connections, 5,000 calls per s', tone: 'green' }, u: { t: '' } }, 'a>b !green *8');
      s.step('The same limit exists in every NAT gateway: 55 thousand per target address on AWS. There all your pods share it.', { u: { t: 'ErrorPortAllocation', tone: 'amber' } });
    }),
  ],

  'http-and-https': [
    scene('One request smuggled inside another', 330, (s) => {
      s.node('h', 55, 70, 'Attacker', 'user', { s: 'one POST', tone: 'red', w: 98 });
      s.node('p', 205, 70, 'Proxy', 'shield', { s: 'reads Content-Length', tone: 'amber', w: 132 });
      s.node('b', 355, 70, 'Backend', 'server', { s: 'reads chunked', tone: 'violet', w: 112 });
      s.link('h>p', 'p>b');
      s.cell('m1', 120, 165, 'POST /search', { w: 140, h: 38, tone: 'blue' });
      s.cell('m2', 275, 165, 'GET /admin', { w: 140, h: 38, tone: 'red' });
      s.cell('m3', 275, 215, 'GET /me + cookie', { w: 160, h: 34, tone: 'green', o: 0 });
      s.text('t', 210, 275, '', { fs: 14 });
      s.step('Proxy and backend share connections. Requests of many users come one after another. So both must agree where a request ends.');
      s.step('The attacker sends both length headers, and they say different things. The proxy trusts Content-Length: it is one request, all fine.', 'h>p', 'p>b', { t: { t: 'Content-Length AND Transfer-Encoding', tone: 'amber' } });
      s.step('The backend trusts chunked. For it, the first request ends early. The rest stays in the buffer, as the start of the next one.', { m2: 'amber', b: 'red|rest in the buffer' });
      s.step('Now another user sends a request. It is glued behind the hidden one. The backend runs the hidden request with the cookie of this user.', { m3: 'show' }, 'p>b !green', { t: { t: 'request smuggling', tone: 'red' } });
      s.step('Repair: refuse requests with both headers, take HTTP/2 to the backend as well, and update proxies. HTTP/2 has exact frames with a length.', { m2: 'hide', m3: { y: 165 }, b: 'green|exact frames', p: 'green|refuses both', t: { t: 'HTTP/2 end to end', tone: 'green' } });
      s.step('A normal bug with the same roots: the backend closes idle connections after 20 seconds, the proxy keeps them for 60. Now and then you see a 502.', { t: { t: 'backend keep-alive > proxy keep-alive', tone: 'cyan' } });
    }),
  ],

  'tls-ssl': [
    scene('TLS 1.3: one round trip, and forward secrecy', 330, (s) => {
      s.node('c', 70, 65, 'Client', 'laptop', { s: 'secret a', tone: 'blue', w: 104 });
      s.node('v', 350, 65, 'Server', 'server', { s: 'secret b', tone: 'violet', w: 104 });
      s.link('c-v');
      s.node('k1', 70, 165, 'Key', 'key', { s: '-', w: 92 });
      s.node('k2', 350, 165, 'Key', 'key', { s: '-', w: 92 });
      s.node('e', 210, 165, 'Listener', 'eye', { s: 'sees all', tone: 'red', w: 96 });
      s.text('t', 210, 245, '', { fs: 14.5 });
      s.text('u', 210, 288, '', { fs: 14 });
      s.step('Both make a secret number for this one connection only. From it they calculate a public part and send just this part.');
      s.step('Client hello: the public part of the key exchange goes with the first message. TLS 1.2 did it one round trip later.', 'c>v hello + A');
      s.step('The server answers with its own part, the certificate, and a signature. The rest is already encrypted.', 'v>c B + cert + sign !violet', { t: { t: '1 round trip, TLS 1.2 needs 2', tone: 'green' } });
      s.step('Each side mixes its own secret with the public part of the other. Both get the same key. The listener saw A and B, but cannot calculate it.', { 'k1,k2': 'green|same key', e: 'red|only A and B' });
      s.step('The certificate only proves who the server is. It does not encrypt anything. So if the private key is stolen next year, old recordings stay secret.', { t: { t: 'forward secrecy', tone: 'green' } });
      s.step('Coming back: with a session ticket, the client can send data in the first packet. But an attacker can send the same packet again. So only for GET.', { t: { t: '0-RTT: replay possible', tone: 'amber' } }, 'c>v GET + ticket !amber');
      s.step('Recorded today, broken by a quantum computer later: that is why browsers already mix in a second, new kind of key exchange.', { u: { t: 'X25519MLKEM768', tone: 'cyan' } });
    }),
  ],

  nat: [
    scene('The connection that NAT forgot', 320, (s) => {
      s.node('a', 60, 75, 'App pool', 'server', { s: '10.0.1.7:41000', tone: 'blue', w: 112 });
      s.node('n', 210, 75, 'NAT', 'router', { s: 'idle limit 350 s', tone: 'amber', w: 122 });
      s.node('d', 360, 75, 'Partner API', 'server', { s: 'port 443', tone: 'violet', w: 108 });
      s.link('a-n', 'n-d');
      s.table('m', 95, 150, [120, 110], ['inside', 'outside'], [['10.0.1.7:41000', '3.5.9.1:2201']], { name: 'NAT table' });
      s.text('t', 210, 260, '', { fs: 14.5 });
      s.step('Behind a NAT gateway every connection is one line in a table. The reply finds its way back only with this line.', 'a>n', 'n>d', 'd>n !green', 'n>a !green');
      s.step('The connection goes back into the pool. It is night, nobody calls for 6 minutes. After 350 seconds NAT deletes the line, and tells nobody.', { m0: 'dim red', t: { t: 'idle for 6 minutes', tone: 'amber' } });
      s.step('In the morning the app takes this connection. For Java it still looks open. The request goes to NAT, and NAT does not know it.', 'a>n POST !red', { n: 'red|unknown', t: { t: 'reset, or silence', tone: 'red' } });
      s.step('AWS sends a reset. Other firewalls say nothing, and then you wait for the full read timeout.', 'n>a RST !red', { a: 'red|Connection reset' });
      s.step('Repair: throw connections away before NAT does it. The idle time in the pool must be the smallest number of the whole way.', { a: 'green|max idle 60 s', n: 'amber|idle limit 350 s', m0: 'show plain', t: { t: 'pool idle < NAT idle', tone: 'green' } });
      s.step('TCP keepalive helps for databases with long quiet queries. The Linux default is 2 hours, which is much too late. Set it to 60 seconds.', { t: { t: 'tcp_keepalive_time = 60', tone: 'cyan' } }, 'a>n *2 !gray', 'n>d *2 !gray');
      s.step('And look at the bill. NAT gateways cost per gigabyte. Traffic to S3 through NAT is paid for nothing, a gateway endpoint for S3 is free.', { t: { t: 'VPC endpoint for S3: free', tone: 'green' } });
    }),
  ],

  routing: [
    scene('BGP: the more exact route wins', 330, (s) => {
      s.node('u', 55, 130, 'Users', 'users', { tone: 'blue', w: 84 });
      s.node('i', 175, 130, 'Provider', 'router', { s: 'routing table', tone: 'gray', w: 108 });
      s.node('y', 345, 55, 'Your network', 'cloud', { s: '203.0.112.0/22', tone: 'green', w: 128 });
      s.node('x', 345, 205, 'Other network', 'cloud', { s: 'quiet', tone: 'gray', w: 128 });
      s.link('u-i', 'i-y', 'i-x');
      s.text('t', 210, 285, '', { fs: 14 });
      s.step('The internet is about 75 thousand networks. Each one tells its neighbours by BGP: these addresses are at my place.', 'y>i /22 is here !green');
      s.step('Users reach you. The provider follows its table.', 'u>i', 'i>y');
      s.step('Another network makes a mistake, or is an attacker. It says: I have a slash 24 out of your range.', 'x>i /24 is here !red', { x: 'red|203.0.113.0/24' });
      s.step('The rule of every router: the more exact route wins. No matter how long the way is. The traffic goes to the wrong network.', 'u>i', 'i>x !red', { t: { t: '/24 beats /22: BGP hijack', tone: 'red' } });
      s.step('RPKI helps: you sign which network may announce your range, and how small the parts may be. Good providers refuse all others.', { i: 'green|RPKI check', x: 'gray|refused', t: { t: 'ROA: AS64500, max /22', tone: 'green' } }, 'i>y !green');
      s.step('The same rule in your VPC: the local route, then the most exact one. A forgotten slash 24 to an old VPN sends traffic into nowhere.', { t: { t: 'longest prefix match', tone: 'cyan' } });
      s.step('Anycast uses BGP on purpose. Many places announce the same address, and each user lands at the nearest one. So DNS servers and CDNs work.', { x: 'green|same address', y: 'green|same address', t: { t: 'anycast: 1.1.1.1', tone: 'green' } });
    }),
  ],

  'switches-vs-routers': [
    scene('Spine and leaf: the data centre network', 330, (s) => {
      [130, 290].forEach((x, i) => s.node(`s${i}`, x, 45, `Spine ${i + 1}`, 'router', { tone: 'violet', w: 92 }));
      [70, 210, 350].forEach((x, i) => s.node(`l${i}`, x, 140, `Leaf ${i + 1}`, 'router', { tone: 'blue', w: 88 }));
      [70, 210, 350].forEach((x, i) => s.node(`r${i}`, x, 230, `Rack ${i + 1}`, 'server', { tone: 'gray', w: 88 }));
      for (let l = 0; l < 3; l++) { s.link(`s0-l${l}`, `s1-l${l}`, `l${l}-r${l}`); }
      s.text('t', 210, 300, '', { fs: 14 });
      s.step('In old networks, switches had one tree. Spanning tree switched off all double links, so that no frame runs in a circle. Half of the cables did nothing.');
      s.step('Modern: each leaf has a link to each spine. And every link is routed, layer 3. So a circle is no problem, and all links work.', { t: { t: 'every link is used', tone: 'green' } });
      s.step('From rack 1 to rack 3 it is always the same length: leaf, spine, leaf. So the latency is always the same.', 'r0>l0', 'l0>s0', 's0>l2', 'l2>r2');
      s.step('Which spine? A hash over addresses and ports decides, called ECMP. One connection always takes the same way, so packets keep their order.', 'r0>l0 | r1>l1', 'l0>s1 !orange | l1>s0', 's1>l2 !orange | s0>l2', { t: { t: 'hash(connection) = spine', tone: 'cyan' } });
      s.step('A spine dies: only the bandwidth gets smaller. Nothing is cut off.', { s0: 'down' }, 'r0>l0', 'l0>s1 !green', 's1>l2 !green', { t: { t: '2 spines: 50% left, 8 spines: 87%', tone: 'amber' } });
      s.step('The weak side of the hash: one giant connection, like a backup, fills one link while the others are empty.', { s0: 'up violet', t: { t: 'elephant flow', tone: 'red' } });
      s.step('Your VMs still want one common layer 2 network. So their frames are packed into UDP packets, VXLAN. This costs 50 bytes, and here is your MTU problem again.', { t: { t: 'VXLAN: 50 bytes extra', tone: 'amber' } });
    }),
  ],

  firewalls: [
    scene('Stateful or not: the way back', 330, (s) => {
      s.node('c', 60, 70, 'Client', 'laptop', { s: 'port 51000', tone: 'blue', w: 98 });
      s.node('n', 185, 70, 'NACL', 'shield', { s: 'no memory', tone: 'amber', w: 96 });
      s.node('g', 295, 70, 'Sec. group', 'shield', { s: 'remembers', tone: 'green', w: 104 });
      s.node('w', 375, 185, 'Web', 'server', { s: 'port 443', tone: 'violet', w: 84 });
      s.link('c-n', 'n-g', 'g-w');
      s.text('t', 165, 185, '', { fs: 14 });
      s.text('u', 210, 280, '', { fs: 14 });
      s.step('In AWS two firewalls stand in the way. The network ACL of the subnet, and the security group of the machine.');
      s.step('Both allow port 443 to come in. The request arrives.', 'c>n 443', 'n>g 443', 'g>w 443', { u: { t: 'in: allow 443' } });
      s.step('The security group remembers the connection. So the answer may go out without a rule.', 'w>g !green', { g: 'green|known connection' });
      s.step('The NACL has no memory. The answer goes to port 51000, and there is no rule for it. Dropped, without a word.', 'g>n !red', { n: 'red|drops', t: { t: 'client: timeout', tone: 'red' } });
      s.step('So a stateless firewall needs a rule for the way back: ports 1024 to 65535.', { n: 'green|out 1024-65535', t: { t: '' }, u: { t: 'out: allow 1024-65535', tone: 'green' } }, 'g>n !green', 'n>c !green');
      s.step('The memory of a stateful firewall is a table, conntrack. When it is full, new connections are dropped, and old ones go on. A strange picture in the monitoring.', { g: 'red|table is full', u: { t: 'nf_conntrack: table full, dropping packet', tone: 'red', fs: 13 } });
      s.step('Drop or reject? Drop shows as a timeout, reject as "refused". Inside your own network, reject saves hours of searching.', { g: 'green|remembers', u: { t: 'inside: REJECT, outside: DROP', tone: 'cyan' } });
    }),
  ],

  'proxies-and-vpn': [
    scene('Who is the client? X-Forwarded-For', 330, (s) => {
      s.node('u', 50, 70, 'User', 'user', { s: '81.4.2.9', tone: 'blue', w: 84 });
      s.node('c', 155, 70, 'CDN', 'cloud', { s: 'adds 81.4.2.9', tone: 'cyan', w: 100 });
      s.node('l', 265, 70, 'LB', 'router', { s: 'adds CDN', tone: 'violet', w: 88 });
      s.node('a', 370, 70, 'App', 'server', { s: 'rate limit', tone: 'green', w: 84 });
      s.link('u>c', 'c>l', 'l>a');
      s.text('x', 210, 155, '', { fs: 15 });
      s.text('t', 210, 205, '', { fs: 14 });
      s.text('v', 210, 270, '', { fs: 14 });
      s.step('The app sees only the address of the load balancer. The real one is in a header. Each proxy adds at the end who called it.', 'u>c', 'c>l', 'l>a', { x: { t: '81.4.2.9, 162.0.0.1', tone: 'cyan' } });
      s.step('Most code takes the first entry. That is right for honest users.', { t: { t: 'first entry = 81.4.2.9', tone: 'green' } });
      s.step('An attacker sends the header itself, with any address. The proxies add behind it. Now the first entry is a lie, and your limit per address is useless.', { u: 'red|81.4.2.9' }, 'u>c XFF 1.2.3.4 !red', 'c>l', 'l>a', { x: { t: '1.2.3.4, 81.4.2.9, 162.0.0.1', tone: 'red' }, t: { t: 'first entry = 1.2.3.4', tone: 'red' } });
      s.step('Count from the right. Two proxies are ours, so the entry before the last one is the user. Everything more to the left can be invented.', { t: { t: '2nd from the right = 81.4.2.9', tone: 'green' }, a: 'green|2 trusted hops' });
      s.step('In Spring Boot it is a setting, with a list of trusted proxies. And the app must not be reachable around the proxy.', { v: { t: 'server.forward-headers-strategy', tone: 'cyan' } });
      s.step('For layer 4 there is no header. There the PROXY protocol sends one line in front of the data. Both sides must have it on, or nothing works.', { v: { t: 'PROXY TCP4 81.4.2.9 ...', tone: 'amber' } });
      s.step('VPN gives you the full network after login. Zero trust asks for each request: who are you, is the device fine, may you use this application?', { v: { t: 'VPN: network, zero trust: app', tone: 'green' } });
    }),
  ],

  'load-balancers': [
    scene('Power of two choices, and a safe goodbye', 330, (s) => {
      s.node('b', 80, 120, 'Balancer', 'router', { s: '1 of 3', tone: 'amber', w: 108 });
      const y = [40, 120, 200];
      y.forEach((v, i) => s.node(`p${i}`, 335, v, `Pod ${i + 1}`, 'server', { s: `${[9, 2, 4][i]} open`, tone: 'blue', w: 112 }));
      s.link('b>p0', 'b>p1', 'b>p2');
      s.text('t', 210, 260, '', { fs: 14.5 });
      s.text('u', 210, 298, '', { fs: 14 });
      s.step('Round robin gives everybody the same number. But pod 1 has a slow disk, and its open requests grow.', 'b>p0 | b>p1 | b>p2', { p0: 'red|40 open', t: { t: 'round robin: every 3rd user waits', tone: 'red' } });
      s.step('Always take the one with the fewest? With many balancers, all see the same best pod and all jump on it.', { t: { t: 'herd on pod 2', tone: 'amber' } }, 'b>p1 !red *6');
      s.step('Power of two choices: pick two at random, and take the better one of them. Simple, and nearly as good as perfect.', { t: { t: 'random: pod 1, pod 3. Take pod 3', tone: 'green' } }, 'b>p2 !green *2');
      s.step('A pod that answers very fast with errors looks perfect, because it has nothing open. It eats all requests. So throw out pods with many 5xx.', { p1: 'red|0 open, all 500' }, 'b>p1 !red *5', { t: { t: 'outlier detection', tone: 'green' }, p1: 'gray|out for 30 s' });
      s.step('Goodbye of a pod: first it says not ready. The balancers need some seconds to notice it, so it goes on working.', { p2: 'amber|not ready, works', t: { t: 'preStop: sleep 10', tone: 'cyan' } }, 'b>p2');
      s.step('Then it finishes the open requests and ends. No request is lost.', { p2: 'gray|0 open, ends', u: { t: 'server.shutdown = graceful', tone: 'green' } });
      s.step('Never check the database in the health check of the balancer. If the database is slow for a moment, all pods are thrown out at once.', { 'p0,p1,p2': 'red|unhealthy', u: { t: 'shared check = total outage', tone: 'red' } });
    }),
  ],

  latency: [
    scene('p99 with a fan-out of 100', 330, (s) => {
      s.node('g', 70, 110, 'Gateway', 'router', { s: 'waits for all', tone: 'blue', w: 108 });
      [36, 110, 184].forEach((y, i) => s.node(`s${i}`, 335, y, ['Shard 1', 'Shard 2', 'Shard 100'][i], 'server', { s: '10 ms', tone: 'green', w: 112 }));
      s.link('g-s0', 'g-s1', 'g-s2');
      s.text('t', 210, 245, '', { fs: 15 });
      s.text('u', 210, 290, '', { fs: 14 });
      s.step('A search asks 100 shards at the same time and waits for all. Each shard is fast: 99 percent of the answers need 10 milliseconds.', 'g>s0 | g>s1 | g>s2', 's0>g !green | s1>g !green | s2>g !green');
      s.step('But one of 100 answers needs a second. A garbage collection, a full queue.', { s1: 'red|1 s', t: { t: 'p99 of one shard: 1 s' } });
      s.step('The chance that all 100 are fast: 0.99 to the power of 100. That is 37 percent.', { t: { t: '0.99^100 = 37%', tone: 'amber' } });
      s.step('So 63 percent of all users wait a second. The rare case of one server is the normal case of the system.', { t: { t: '63% of searches need 1 s', tone: 'red' }, g: 'red|waits 1 s' });
      s.step('Hedged request: if there is no answer after 15 milliseconds, ask a copy of the shard. The first answer wins.', 'g>s1 2nd try !amber', 's1>g !green', { s1: 'green|copy: 10 ms', g: 'green|25 ms', u: { t: 'about 1% more load', tone: 'green' }, t: { t: 'hedged request', tone: 'green' } });
      s.step('Only for reads, and with a limit. If the system is overloaded, second requests make it worse.', { u: { t: 'hedge budget: max 5%', tone: 'amber' } });
      s.step('And measure right. A load test that waits for the slow answer before it sends the next one, hides the problem. This is coordinated omission.', { u: { t: 'constant rate: wrk2, k6 arrival-rate', tone: 'cyan' } });
    }),
  ],

  'bandwidth-and-throughput': [
    scene('A 10 Gbit line, and only 7 Mbit arrive', 330, (s) => {
      s.node('a', 65, 65, 'Frankfurt', 'server', { s: '10 Gbit', tone: 'blue', w: 104 });
      s.node('b', 355, 65, 'Sydney', 'server', { s: 'RTT 280 ms', tone: 'violet', w: 104 });
      s.link('a>b', 'b>a~');
      s.zone('w', 60, 130, 300, 54, 'in flight', { tone: 'gray' });
      for (let i = 0; i < 8; i++) s.cell(`c${i}`, 86 + i * 35, 162, '', { w: 28, h: 24, tone: 'green', o: i < 1 ? 1 : 0 });
      s.text('t', 210, 220, '', { fs: 15 });
      s.text('u', 210, 265, '', { fs: 14 });
      s.text('v', 210, 300, '', { fs: 13.5 });
      s.step('Copy a backup from Frankfurt to Sydney. The line has 10 gigabit. But the copy runs with 7 megabit. Nobody else uses the line.');
      s.step('TCP may send only one window, and then it waits for the ACK. The way there and back is 280 milliseconds.', 'a>b window', 'b>a ACK !gray');
      s.step('With an old window of 256 kilobytes: 256 divided by 0.28 seconds is about 900 kilobytes per second.', { t: { t: '256 KB / 0.28 s = 7 Mbit/s', tone: 'red' } });
      s.step('To fill the line, the bandwidth times the round trip must be in flight: 350 megabytes. This is the bandwidth delay product.', { t: { t: '10 Gbit/s x 0.28 s = 350 MB', tone: 'amber' } }, { 'c1,c2,c3,c4,c5,c6,c7': 'show' });
      s.step('So allow bigger buffers. Linux grows the window alone, but only up to the maximum in tcp_rmem.', { u: { t: 'net.ipv4.tcp_rmem max', tone: 'cyan' } }, 'a>b *8 !green');
      s.step('And loss: CUBIC cuts the window by 30 percent for each loss and needs long to recover. BBR measures the real speed and does not care about single losses.', { v: { t: 'tcp_congestion_control = bbr', tone: 'green' } });
      s.step('Without root rights: 16 streams in parallel. That is what multipart upload to S3 and aria2 do.', { t: { t: '16 streams = 16 windows', tone: 'green' } });
    }),
  ],
};
