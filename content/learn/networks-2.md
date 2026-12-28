# http-and-https | HTTP & HTTPS
> HTTP is the language of the web. HTTPS is the same language in a safe tunnel.

## Think of it like this
HTTP is a postcard: every postman can read it, and could even change a word. HTTPS is a locked box with a seal.

@anim 1

## Side by side
| | HTTP | HTTPS |
|---|---|---|
| Port | 80 | 443 |
| Can others read it? | Yes | No |
| Can others change it? | Yes | No, it is noticed |
| Do I know who the server is? | No | Yes, certificate |
| Browser | "Not secure" | Normal |

## What is still visible with HTTPS?
Your provider sees **which server** you visit (the IP address and usually the name), when, and how much data. It does **not** see the path, the parameters, the cookies or the content.

## What happens when you type a URL?
This is a classic interview question. `https://shop.com/books`:
1. The browser checks its cache.
2. **DNS**: shop.com → 5.6.7.8.
3. **TCP** handshake with 5.6.7.8:443.
4. **TLS** handshake: certificate and keys.
5. **HTTP** request: `GET /books`.
6. The load balancer gives it to a server. The app asks the cache or the database.
7. The response comes back with HTML.
8. The browser reads it, loads CSS, JavaScript and images, and draws the page.

## Force HTTPS
```http Two steps
# 1. HTTP is always redirected
HTTP/1.1 301 Moved Permanently
Location: https://shop.com/

# 2. The browser remembers: only HTTPS from now on (HSTS)
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

## Common mistakes
- "A lock means that the site is honest." No. A fake shop can have a certificate too. The lock only says: the connection is safe, and it is really this domain.
- Loading a script over HTTP into an HTTPS page. The browser blocks this (mixed content).

## Interview questions
Q: What is the difference between HTTP and HTTPS?
A: HTTPS is HTTP over TLS. It gives encryption, integrity and the identity of the server.
Q: What happens when you type a URL into the browser?
A: DNS lookup, TCP handshake, TLS handshake, HTTP request, processing on the server, response, and then the browser loads more files and draws the page.
Q: Is HTTPS slower?
A: Only a little, at the start of the connection. With TLS 1.3, HTTP/2 and open connections it is often faster than old HTTP/1.1, because browsers use HTTP/2 only with TLS.

## Remember
HTTPS = nobody reads, nobody changes, right server. The lock does not mean "honest".

# tls-ssl | TLS / SSL
> TLS is the protocol that lets two strangers agree on a secret key, although everybody can listen.

## Think of it like this
Mixing colours. Both start with yellow. You add your secret red, I add my secret blue. We exchange the mixed colours openly. Now each adds the own secret again, and we both have the **same** final colour. A listener cannot take the colours apart.

@anim 1

## SSL or TLS?
SSL is the old name. SSL 2 and 3, TLS 1.0 and 1.1 are unsafe and switched off. Today we use **TLS 1.2 and 1.3**. People still say "SSL certificate".

## Two kinds of encryption
| | Asymmetric | Symmetric |
|---|---|---|
| Keys | Public + private | One key for both |
| Speed | Slow | Very fast |
| In TLS for | Identity and agreeing on a key | All the data |
| Examples | RSA, ECDSA, X25519 | AES, ChaCha20 |

TLS uses both: the slow one at the beginning, the fast one for the rest.

**Forward secrecy:** for each connection new secrets are made and then forgotten. Even if somebody steals the private key of the server next year, the old recorded traffic stays safe.

## The chain of trust
Your browser knows about 150 root authorities.
Root CA → signs → intermediate CA → signs → `shop.com`.

A free certificate comes from Let's Encrypt. It is valid for 90 days or less, and a program renews it automatically.

```bash Look at a certificate
openssl s_client -connect shop.com:443 -servername shop.com </dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

## Typical errors in Java
- `PKIX path building failed`: Java does not trust the CA. For example a company certificate is missing in the truststore. Or the server forgot to send the intermediate certificate.
- `CertificateExpiredException`: nobody renewed it. Set an alarm 14 days before the end.
- **Never** "solve" it with a TrustManager that accepts everything. Then the encryption is useless, because anybody can be in the middle.

## Interview questions
Q: How does the TLS handshake work?
A: The client sends the supported methods and its key share. The server answers with its key share, the certificate and a signature. Both calculate the same session key. Then all data is encrypted symmetrically. TLS 1.3 needs one round trip for this.
Q: Why does TLS use symmetric and asymmetric encryption?
A: Asymmetric encryption solves the problem of agreeing on a key with a stranger, but it is slow. Symmetric encryption is fast, so it is used for the data.
Q: What does a certificate prove?
A: That a trusted authority has checked that this public key belongs to this domain. It does not say that the owner is honest.

## Remember
Agree on a key in public, check the certificate, then encrypt fast. Never switch off the check.

# nat | NAT
> NAT lets many devices share one public IP address.

## Think of it like this
A company with one phone number. All calls from outside show the same number. The person at the reception has a list: "Call 40001 belongs to Asha in room 5."

@anim 1

## Why does it exist?
There are not enough IPv4 addresses. With NAT a whole family, or a company with 5000 people, needs only one. The precise name for the version with ports is **PAT** or NAPT.

## Three kinds
| Kind | Direction | Example |
|---|---|---|
| Source NAT | From inside to outside | Your home router, NAT gateway in the cloud |
| Destination NAT / port forwarding | From outside to inside | Port 8080 → 192.168.1.5 |
| Static NAT | 1 to 1 | One public address for one server |

## You see it every day
- **Docker**: `docker run -p 8080:80` is port forwarding. Port 8080 of your computer goes to port 80 of the container.
- **AWS**: servers in a private subnet download updates through a **NAT gateway**. They can go out, but nobody can come in.

## Problems with NAT
- Two people behind NAT cannot call each other directly. Video calls and games need helpers: STUN and TURN servers.
- Your server sees the same IP for all people in an office. So blocking or limiting only by IP hits many innocent people.
- Entries without traffic are deleted after some minutes. Then an idle connection is suddenly dead. The solution is **keep-alive** packets.

NAT hides devices, but it is **not a firewall**. Use a real one too.

## Interview questions
Q: What is NAT and why do we need it?
A: The router replaces the private source address with its public one and remembers the ports. So many devices share one public IPv4 address, because there are not enough of them.
Q: How does the router know who gets the answer?
A: From its NAT table. For each connection it has saved which outside port belongs to which inside address and port.
Q: Does IPv6 need NAT?
A: No, because there are enough addresses for every device. The protection comes from a firewall.

## Remember
Many inside, one outside, a table with ports. From outside only with port forwarding.

# routing | Routing
> Routers send each packet one step closer to its destination.

## Think of it like this
You ask for the way in a foreign city. Nobody explains the complete way. Everybody says, "Go to the next crossing and ask again."

@anim 1

## A routing table
```bash ip route
default via 192.168.1.1 dev wlan0          # everything else: to the router
192.168.1.0/24 dev wlan0                   # my own network: directly
172.17.0.0/16 dev docker0                  # Docker containers
10.8.0.0/24 via 10.8.0.1 dev tun0          # the company network: through the VPN
```

**The most exact rule wins** (longest prefix match). For 10.8.0.5, both `default` and `10.8.0.0/24` fit. /24 is more exact, so the VPN is used.

## How do routers learn the ways?
| Kind | How | Where |
|---|---|---|
| Static | A person writes it | Small networks |
| OSPF | Routers draw a map and calculate the shortest way (Dijkstra!) | Inside a company |
| **BGP** | Networks tell each other what they can reach | Between providers: the internet |

BGP holds the internet together. In 2021, a wrong BGP change made Facebook, WhatsApp and Instagram disappear from the internet for about six hours.

## See the way
```bash Every stop on the way
traceroute shop.com        # Linux, macOS
tracert shop.com           # Windows
```

The trick behind it: it sends packets with TTL 1, 2, 3 … Each router where the TTL ends sends an error back, and so shows itself. Lines with `* * *` are routers that do not answer. This is not always an error.

## Interview questions
Q: What does a router do with a packet?
A: It reads the destination IP, looks for the most exact entry in the routing table, makes the TTL one smaller, and sends the packet to the next hop.
Q: What is a default gateway?
A: The router for everything that is not in my own network and has no better entry. Usually the home or office router.
Q: What is the TTL of an IP packet for?
A: It prevents packets from running in circles for ever. Each router makes it smaller by one. At zero the packet is dropped, and the sender gets a message.

## Remember
Only the next step counts. The most exact rule wins. BGP connects the big networks.

# switches-vs-routers | Switches vs Routers
> A switch connects devices in one network. A router connects networks.

## Think of it like this
A switch is the postman inside a company building: knows every desk. A router is the post office: brings letters to other cities.

@anim 1

## Side by side
| | Switch | Router |
|---|---|---|
| Layer | 2 | 3 |
| Reads | MAC address | IP address |
| Connects | Devices in one network | Different networks |
| Learns by | Watching who sends | Routing protocols, or by hand |
| Broadcasts | Go to everybody | Stop here |
| Table | MAC address table | Routing table |

And the old **hub**? It sent everything to everybody, always. It is not used any more.

## VLAN: one switch, several networks
A company has one switch, but guests should not see the accounting department. A **VLAN** cuts one switch into several logical ones:

| Ports | VLAN | Who |
|---|---|---|
| 1 – 10 | 10 | Accounting |
| 11 – 20 | 20 | Development |
| 21 – 24 | 99 | Guests |

Different VLANs can only talk through a router or firewall, and there you can set rules.

## The box at home
Your "router" is really four things: a router, a switch (the yellow sockets), a Wi-Fi access point, and a firewall with NAT and DHCP.

## Interview questions
Q: What is the difference between a switch and a router?
A: A switch forwards frames inside one network by MAC address. A router forwards packets between networks by IP address.
Q: How does a switch learn MAC addresses?
A: It looks at the sender address of each frame and saves the port. If it does not know the target, it sends the frame to all ports except the one it came from.
Q: What is a VLAN?
A: A logical network on a switch. It separates devices that use the same hardware, for security and smaller broadcasts.

## Remember
Switch = inside, MAC. Router = between, IP. VLAN = several networks on one switch.

# firewalls | Firewalls
> A firewall decides with a list of rules which traffic may pass.

## Think of it like this
The person at the door of a club with a guest list. Not on the list → you do not come in.

@anim 1

## Kinds of firewalls
| Kind | Looks at | Example |
|---|---|---|
| Packet filter | IP, port, single packets | Network ACL in AWS |
| **Stateful** | Also remembers connections | Security group, iptables, Windows firewall |
| **WAF** | The HTTP content | Cloudflare, AWS WAF |

## A good set of rules for a web app
| From | To | Port | Rule |
|---|---|---|---|
| Internet | Load balancer | 443 | Allow |
| Load balancer | App server | 8080 | Allow |
| App server | Database | 5432 | Allow |
| VPN | All servers | 22 | Allow |
| All | All | all | **Deny** |

Each part can only talk to its neighbour. If the web server is hacked, the attacker still has no direct way to everything. This is called **defence in depth**.

```bash Simple firewall on Ubuntu
sudo ufw default deny incoming
sudo ufw allow 22/tcp        # first this one, or you lock yourself out!
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

## Common mistakes
- `0.0.0.0/0` for port 22 or 5432. Bots find an open port within minutes.
- Forgetting the outgoing direction. If a hacked server cannot call out, the damage is smaller.
- Docker opens ports past ufw! `-p 5432:5432` can be reachable from the internet although ufw forbids it. Write `-p 127.0.0.1:5432:5432`.

## DROP or REJECT?
DROP: no answer at all, the client waits for a timeout. REJECT: "No!" immediately. Outside, DROP is common. Inside your own network, REJECT makes finding errors much easier.

## Interview questions
Q: What is the difference between a stateful and a stateless firewall?
A: A stateful one remembers connections, so the answers are allowed automatically. A stateless one checks each packet alone, so you need rules for both directions.
Q: What does a WAF do?
A: It reads HTTP requests and blocks typical attacks like SQL injection or cross-site scripting. It is an additional protection, not a replacement for safe code.
Q: In AWS, what is the difference between a security group and a network ACL?
A: A security group belongs to an instance, is stateful and has only allow rules. A network ACL belongs to a subnet, is stateless and has allow and deny rules.

## Remember
Deny everything, then open only what is needed. Databases never to the internet.

# proxies-and-vpn | Proxies & VPN
> A proxy talks for somebody else. A VPN puts you into another network through an encrypted tunnel.

## Think of it like this
**Forward proxy**: your assistant makes calls for you, and nobody sees your number. **Reverse proxy**: the reception of a company, callers never know which person really works on it. **VPN**: a private tunnel from your house into the office.

@anim 1

## Side by side
| | Forward proxy | Reverse proxy | VPN |
|---|---|---|---|
| Works for | Clients | Servers | The complete computer |
| Hides | The client | The servers | Your traffic from the local network |
| Encrypts? | Not itself | Usually ends TLS | Yes, everything |
| Example | Squid in a company | Nginx, Traefik, Cloudflare | WireGuard, OpenVPN |

## A small Nginx reverse proxy
```nginx In front of a Spring Boot app
server {
    listen 443 ssl;
    server_name shop.com;
    ssl_certificate     /etc/ssl/shop.crt;
    ssl_certificate_key /etc/ssl/shop.key;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Without the `X-Forwarded` headers your app thinks that all users have the address 127.0.0.1 and use HTTP. In Spring Boot, set `server.forward-headers-strategy=framework`. Trust these headers only if they come from your own proxy, because anybody can send them.

## What a VPN does not do
It does not make you anonymous. The VPN provider sees now what your internet provider saw before. And it does not protect against viruses or fake websites.

## Interview questions
Q: What is the difference between a forward and a reverse proxy?
A: A forward proxy stands in front of clients and hides them from the servers. A reverse proxy stands in front of servers and hides them from the clients. It is used for TLS, caching and load balancing.
Q: What is the difference between a proxy and a VPN?
A: A proxy forwards the traffic of single applications and does not always encrypt. A VPN encrypts all traffic of the device and connects it to another network.
Q: How does the app behind a proxy get the real IP of the user?
A: From the X-Forwarded-For header that the proxy sets. The app must only trust it if the request comes from a known proxy.

## Remember
Forward = for the client. Reverse = for the server. VPN = tunnel for everything.

# load-balancers | Load Balancers (L4 & L7)
> A layer 4 balancer looks only at address and port. A layer 7 balancer reads the request.

## Think of it like this
**L4**: a postman who looks only at the address on the envelope. Very fast. **L7**: a secretary who opens the letter, reads it, and brings it to the right department.

@anim 1

## Side by side
| | Layer 4 | Layer 7 |
|---|---|---|
| Sees | IP, port | URL, headers, cookies |
| Speed | Extremely fast | Fast, but more work |
| Protocols | All TCP and UDP | HTTP, gRPC, WebSocket |
| Ends TLS? | Usually not | Usually yes |
| Decides for | A connection | Each single request |
| Can | Pass through | Path rules, redirects, retries, sticky cookies |
| AWS | NLB | ALB |
| Others | IPVS, HAProxy (TCP) | Nginx, Envoy, Traefik |

## Which one do I take?
- A normal web app or API → **L7**. Path rules, certificates and good logs are worth it.
- Databases, MQTT, games, or millions of connections → **L4**.
- Very big systems → L4 in front, several L7 behind.

## Who balances the balancer?
If there is only one, it can fail too. Solutions:
- Two balancers share one **virtual IP**. If the first one dies, the second takes the address (VRRP, keepalived).
- **DNS** with several addresses.
- **Anycast**: many places in the world have the same IP, and routing brings you to the nearest one.
- In the cloud the provider does this for you.

The algorithms, health checks and sessions are explained in **System Design → Load Balancing**.

## Interview questions
Q: What is the difference between L4 and L7 load balancing?
A: L4 decides by IP and port for each connection, without reading the content. L7 reads the HTTP request and can decide by path, host or cookie.
Q: Why is a long HTTP/2 or gRPC connection a problem for L4?
A: L4 chooses a server only when the connection opens. All requests on this connection go to the same server, so the load is not even. L7 can balance each request.
Q: How do you avoid that the load balancer is a single point of failure?
A: Run at least two of them with a shared virtual IP, DNS or anycast, or use a managed one in the cloud over several zones.

## Remember
L4 = envelope, L7 = letter. Web → L7, everything else → L4.

# latency | Latency
> Latency is the waiting time until something arrives. It depends mostly on distance and on the number of round trips.

## Think of it like this
A water pipe: how long does it take until the first drop comes out? The width of the pipe does not matter. Only the length does.

@anim 1

## Numbers for your feeling
| Action | About |
|---|---|
| Read from RAM | 0.0001 ms |
| Read from an SSD | 0.1 ms |
| Round trip in the same data center | 0.5 ms |
| Round trip in the same country | 10 – 40 ms |
| Round trip India ↔ USA | 200 – 250 ms |

A person feels nothing under 100 ms. After 1 second, the thoughts go away. After 3 seconds, many people leave the page.

## Where does the time come from?
1. **Distance**: the speed of light in glass, 200,000 km per second.
2. **Sending**: pushing the bits onto the cable.
3. **Waiting**: queues in routers and servers. This is the part that explodes under load.
4. **Work**: your code and your database.

## What can you do?
- **Come closer**: CDN, servers in several regions.
- **Fewer round trips**: keep connections open, TLS 1.3, HTTP/3, collect several calls into one.
- **In parallel**: two calls of 100 ms at the same time = 100 ms, not 200.
- **Do not ask at all**: caching.

```bash Where is the time lost?
curl -s -o /dev/null https://shop.com -w \
"dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}  total %{time_total}\n"
```

The numbers are added up. If "first byte" is much bigger than "tls", then the server is slow, and not the network.

## Common mistakes
- Looking only at the average. Look at p95 and p99.
- An app in Mumbai with a database in Virginia. A page with 20 queries needs 20 × 200 ms = 4 seconds!
- Buying more bandwidth against latency. It does not help with small requests.

## Interview questions
Q: What is the difference between latency and bandwidth?
A: Latency is how long one piece needs to arrive. Bandwidth is how much fits through per second.
Q: How do you reduce latency for users around the world?
A: With a CDN for static content, servers or read replicas in several regions, fewer round trips and caching.
Q: What is jitter?
A: The variation of the latency. 20 ms, then 80 ms, then 30 ms. It is bad for calls and games, which therefore use a small buffer.

## Remember
Distance × round trips. Come closer, ask less often, ask in parallel.

# bandwidth-and-throughput | Bandwidth & Throughput
> Bandwidth is what the line can do. Throughput is what you really get.

## Think of it like this
A motorway with four lanes. Bandwidth: how many cars per minute **could** pass. Throughput: how many **really** pass today, with traffic jams and road works. Latency: how long **one** car needs.

@anim 1

## Calculate it
**Mbit and MB:** 8 bits = 1 byte. So 100 Mbit/s = 12.5 MB/s.

| File | 50 Mbit/s | 1 Gbit/s |
|---|---|---|
| Photo, 5 MB | 0.8 s | 0.04 s |
| Film, 5 GB | 13 min | 40 s |
| Backup, 1 TB | 44 hours | 2.2 hours |

An example for an interview: *Your site has 1 million visitors a day, each loads 2 MB. Which bandwidth?*
- 2,000,000 MB per day / 86,400 s ≈ 23 MB/s ≈ **185 Mbit/s** on average.
- At peak time about 3 times as much ≈ **600 Mbit/s**. So use a CDN.

## Why is throughput lower than bandwidth?
- Others use the line too.
- Packets get lost, and TCP slows down.
- **Latency!** TCP sends one window and then waits for the confirmation. With a 64 KB window and 200 ms round trip: 64 KB / 0.2 s = only 2.6 Mbit/s, even on a 1 Gbit line. Modern systems therefore use bigger windows.
- The disk or the server is the slowest part.

The slowest part always decides. This is the **bottleneck**.

```bash Measure
iperf3 -s                 # on computer A
iperf3 -c <address of A>  # on computer B
```

## How to send less
- Compress text: gzip or Brotli make JSON and HTML 70 to 90% smaller.
- Images as WebP or AVIF, in the right size.
- Cache, so nothing is sent twice.
- Send only the fields and pages that are needed.

## Interview questions
Q: What is the difference between bandwidth and throughput?
A: Bandwidth is the maximum capacity of a line. Throughput is the amount of data that really arrives per second. It is always lower.
Q: Can a line have high bandwidth and high latency?
A: Yes, for example a satellite connection: a lot of data per second, but each round trip takes about 600 ms.
Q: A big download over a long distance is slow although the line is fast. Why?
A: Because of the TCP window and packet loss. The sender must wait for confirmations, and with high latency this takes long. Bigger windows, several parallel connections or a CDN help.

## Remember
Bandwidth = could, throughput = does, latency = how long. Divide Mbit by 8.
