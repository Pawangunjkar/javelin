# osi-model | OSI Model
> For a senior, the layers are a search plan. Each error text belongs to one layer, and rules out all layers below it.

## From the error to the layer
@anim 1

## The search plan
| Error in Java | Layer | What it proves | First command |
|---|---|---|---|
| `UnknownHostException` | DNS | Nothing sent yet | `dig +short host` |
| `connect timed out` | 3 / 4 | Dropped on the way | `nc -vz host 443` |
| `Connection refused` | 4 | Host is reachable | `ss -ltnp` there |
| `Connection reset` | 4 | Somebody ended it: crash, LB, idle limit | `tcpdump` on both sides |
| `SSLHandshakeException` | TLS | TCP is good | `openssl s_client -connect host:443 -servername host` |
| 502 / 503 / 504 | 7 | A proxy answered | Log of the proxy, `response_flags` |
| `Read timed out` | 7 | Sent, no answer yet | Trace, thread dump of the other side |

## Bottom up or top down?
- **One user, one client:** start at the bottom (cable, address, route, DNS).
- **All users since the deploy:** start at the top.
- **Middle first** is mostly the fastest: `curl -v https://host`. It shows DNS, connect, TLS and HTTP in one output.

```bash One curl, all layers with times
curl -s -o /dev/null https://api.pay.com/health \
  -w 'dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}  total %{time_total}\n'
```

The numbers add up from the start. Large step at `dns`: resolver. At `tcp`: distance or loss. At `first byte`: the application.

## Where the model does not fit
TLS is between 4 and 7. QUIC puts transport and encryption together. VXLAN carries layer 2 inside of UDP. A service mesh works on 4 and 7 at once. In an interview, say "layer 4 or 7 balancer" and nobody needs the other names.

## Interview questions
Q: "The network is slow", says a team. What do you do?
A: I ask for one concrete call with time and target. Then the curl timing from the same pod. In nine of ten cases the time is in "first byte", so in the application. If it is TCP connect, I look at loss with `ss -ti` (retransmissions) and `mtr`.
Q: It works from my laptop but not from the pod. What is different?
A: DNS server, route, firewall or network policy, the proxy setting, trusted certificates (own truststore in the image) and IPv6. I test from inside: `kubectl debug` with a network image in the same pod.
Q: How do you prove that a packet left your side?
A: `tcpdump -ni any host X and port 443` on both ends. SYN seen here but not there: it is lost between. Seen there with no answer: their firewall.

## Remember
The error names the layer. Refused is good news, timeout means dropped, 5xx means the network works.

# tcp-ip-model | TCP/IP Model
> Every layer adds a header. Tunnels add more. When the sum is over 1,500 bytes, the strangest bugs start.

## The MTU black hole
@anim 1

## Bytes on the wire
| Part | Bytes |
|---|---|
| Ethernet header and checksum | 18 |
| IPv4 / IPv6 | 20 / 40 |
| TCP (with timestamps) | 32 |
| TLS record | about 22 |
| VXLAN tunnel | 50 |
| WireGuard | 60 to 80 |

A request with 10 bytes of JSON needs over 100 bytes of headers per packet, plus some hundred bytes of HTTP headers. So many small calls are expensive, and batches are cheap.

**Jumbo frames:** 9,001 bytes inside an AWS VPC. Good for storage and replication. To the internet it is always 1,500.

## What the kernel does before your packet leaves
1. Your `write()` only copies into the **send buffer**. It says nothing about arrival.
2. **Nagle** waits to fill a packet, **delayed ACK** waits 40 ms to answer. Together: 40 ms steps in latency. Set `TCP_NODELAY` (Netty and most clients do).
3. The network card cuts big blocks into packets by itself (TSO). So `tcpdump` can show 64 KB "packets".

## Interview questions
Q: A small answer comes, a big one hangs. Where do you look?
A: MTU. I test with `ping -M do -s 1472` and go down until it works. Then I look at tunnels, VPN and the network plugin, and whether ICMP "fragmentation needed" is blocked. MSS clamping on the router repairs it at once.
Q: The write was successful, but the other side never got the data. How?
A: The write only filled the kernel buffer. After that the connection broke. Only an answer from the application proves that it was processed. That is why Kafka has acks, and why messages need ids.
Q: IPv6 instead of IPv4: what changes for you?
A: No NAT, so firewalls are really needed. Routers never cut packets, so ICMP must work. In code: addresses are longer, so columns, log parsers and rate limits must fit. I limit per /64 and not per address.

## Remember
1,460 bytes of data per packet. Tunnels take 50 more. Never block all ICMP. `write` is not "arrived".

# ip-addressing | IP Addressing
> In a cluster, addresses change every minute. Understand who changes the address on the way, and never store one.

## A service address that nobody owns
@anim 1

## The special ranges
| Range | Meaning |
|---|---|
| `10/8`, `172.16/12`, `192.168/16` | Private |
| `100.64.0.0/10` | Provider NAT, used for pods |
| `169.254.169.254` | **Cloud metadata**, gives credentials |
| `127.0.0.0/8` | This machine, in a pod: this pod |
| `0.0.0.0` | Listen on all addresses |

**SSRF:** your app loads a URL that a user gave. The user gives `http://169.254.169.254/...` and gets the cloud keys of your server. Defence: IMDSv2 with a hop limit of 1, allow only known hosts, resolve the name **once**, check the address, and connect to exactly this address (otherwise DNS rebinding).

```java Block internal targets
InetAddress ip = InetAddress.getByName(host);       // connect to THIS address later
if (ip.isLoopbackAddress() || ip.isLinkLocalAddress() || ip.isSiteLocalAddress() || ip.isAnyLocalAddress())
    throw new ForbiddenTargetException(host);
// also check redirects, and 100.64.0.0/10 and IPv6 fc00::/7 yourself
```

## Kubernetes: four kinds of addresses
- **Pod IP:** real, but short-lived.
- **ClusterIP:** virtual, only a rule in iptables, IPVS, nftables or eBPF.
- **Headless service:** no virtual address, DNS gives all pod IPs. For Kafka, databases and gRPC clients.
- **LoadBalancer / node IP:** from outside. `externalTrafficPolicy: Local` keeps the real client address.

## Interview questions
Q: gRPC calls all go to one of ten pods. Why, and what do you do?
A: The service chooses per connection, and gRPC keeps one. Solutions: a headless service with client side balancing (`round_robin`), a service mesh that balances per request, or `max_connection_age` on the server, so clients connect again sometimes.
Q: A partner wants to allow our address. We run in Kubernetes.
A: All traffic goes out through a NAT gateway with a fixed address. We give them this one, better two for failover. Best is not to trust addresses only, but mTLS.
Q: The app listens on `127.0.0.1` in the container. What happens?
A: It is not reachable from outside of the pod. It must listen on `0.0.0.0` or `::`.

## Remember
Balancing per connection, not per request. Never store addresses. Protect against the metadata address.

# subnetting-and-cidr | Subnetting & CIDR
> Address plans are nearly impossible to change later. Plan big, without overlap, and with a separate range for pods.

## No addresses left
@anim 1

## A plan that lasts
| Block | Size | For |
|---|---|---|
| `10.0.0.0/8` | Whole company | Written down in one place (IPAM) |
| `10.20.0.0/16` | One account and region | 65,536 |
| `10.20.0.0/24` ×3 | Public, one per zone | Load balancers, NAT |
| `10.20.16.0/20` ×3 | App, one per zone | 4,091 usable each |
| `10.20.8.0/24` ×3 | Data | No route to the internet |
| `100.64.0.0/16` | Pods | Same block may repeat in each cluster |

"Public" means only one thing: the route table has `0.0.0.0/0 → internet gateway`.

## Calculate in your head
- Addresses = 2^(32 - prefix). /24 = 256, /20 = 4,096, /16 = 65,536.
- One more in the prefix = half the size.
- The start must be a multiple of the size: `10.0.8.0/21` is right (8 blocks), `10.0.4.0/21` is wrong.
- Do two ranges overlap? Only if one contains the start of the other.

## EKS: how many pods per node?
Without prefix mode, the network cards limit it: an `m5.large` has 3 cards × 10 addresses, so **29 pods**. With prefix delegation (/28 per slot) it is 110. The machine can have CPU left, and still no pod fits.

## Interview questions
Q: Two companies merge, both use 10.0.0.0/16. How do you connect them?
A: Not by routing. Short term: PrivateLink or a proxy for single services, so only one address is visible. Or NAT on both sides, which makes debugging hard. Long term: new ranges, and services move step by step.
Q: Why do load balancers need free addresses?
A: An ALB grows with more nodes under load, and each one takes addresses in each subnet. AWS asks for at least 8 free ones. If the subnet is full, it cannot grow on Black Friday.
Q: How do you separate test and production?
A: Separate accounts and VPCs, and no peering between them. Common services come by PrivateLink or a transit gateway with separate route tables.

## Remember
2^(32 - n), minus 5 on AWS. /16 per environment, own range for pods, no overlap in the company.

# mac-address-and-arp | MAC Address & ARP
> ARP trusts everybody. That makes failover simple and attacks simple too.

## An address moves
@anim 1

## The states of a neighbour
```bash ip neigh shows the table
$ ip neigh
10.0.0.1 dev eth0 lladdr 0a:58:a9:fe REACHABLE     # used and confirmed
10.0.0.9 dev eth0 lladdr 0a:58:c1:02 STALE         # old, will be checked at the next use
10.0.0.7 dev eth0  FAILED                          # no answer: host is gone or VLAN is wrong
```

`FAILED` in the same subnet means: the problem is **below** IP. A firewall for ports has nothing to do with it.

## What breaks in production
| Symptom | Reason |
|---|---|
| `neighbour table overflow` in dmesg | Over 1,024 neighbours, large flat pod network. Raise `gc_thresh3` |
| Connection works every second time | Two machines with the same IP |
| Failover works, but some clients wait 5 minutes | They ignore gratuitous ARP |
| VM clone does not get an address | Cloned MAC or machine id |

## Security
**ARP spoofing:** an attacker in the same network says "the gateway is me" and reads everything. Defence: dynamic ARP inspection and port security in the switch, 802.1X, and TLS everywhere, so that reading gives nothing. Containers with `NET_RAW` can do it as well, so drop this capability.

In the cloud, ARP is answered by the hypervisor and no broadcast exists. So spoofing does not work, and classic VRRP does not either.

## Interview questions
Q: How do you build a floating address in AWS?
A: Move an Elastic IP or a secondary address by API, change the route table to the new instance, or simply use a network load balancer in front. The last one is what I would take.
Q: How do you prevent split brain with two nodes?
A: Two nodes cannot decide it alone. I need a third voice (quorum), or fencing: the new one switches the old one off before it takes over.
Q: What is a random MAC and whom does it disturb?
A: Phones use another MAC per WLAN, for privacy. This breaks access lists by MAC and fixed DHCP reservations. A MAC was never a proof of identity.

## Remember
Gratuitous ARP for failover, FAILED means layer 2, quorum against split brain.

# dns | DNS
> "It is always DNS" is a joke with a reason. Know the search list, the caches and the timeouts.

## One name, eight questions
@anim 1

## All the caches between you and the truth
| Cache | Time |
|---|---|
| JVM | 30 s (good), 10 s (bad). Set `networkaddress.cache.ttl=5` for failover |
| Connection pool | **As long as the connection lives.** A new DNS entry changes nothing |
| Node cache, CoreDNS | 30 s by default |
| Provider's resolver | TTL, some keep it longer |

So for a database failover: `maxLifetime` in HikariCP of some minutes, a short TTL, and the driver with several hosts (`targetServerType=primary`).

## Debug
```bash From the pod
dig +short orders.shop.svc.cluster.local          # full name: is the entry there?
dig +search orders                                 # with the search list, like the app
dig +trace api.pay.com                             # from the root down: who is wrong?
cat /etc/resolv.conf                               # nameserver, search, ndots
```

`dig` does not use `/etc/hosts` and not the search list. `getent hosts name` asks like most programs do. Alpine uses musl, which behaves differently from glibc.

## Records for seniors
- **CNAME** is not allowed at the root of a domain. Use ALIAS or ANAME of the provider.
- **SRV:** port and weight. **HTTPS record:** tells the browser about HTTP/3 before it connects.
- **CAA:** which CA may issue certificates.
- **Dangling CNAME:** the entry points to a deleted cloud resource, and somebody else registers it. Subdomain takeover. Delete DNS first, then the resource.

## Interview questions
Q: Every 100th call takes exactly 5 seconds longer. What is it?
A: A lost DNS packet: the resolver waits 5 seconds and asks again. In Kubernetes often a conntrack race with parallel A and AAAA questions. NodeLocal DNSCache repairs it, or `single-request-reopen`.
Q: You move an API to a new address without downtime.
A: Days before: lower the TTL to 60 s, and wait for the old TTL. Switch. Keep the old address working until its traffic is zero, because some clients ignore TTLs. Then raise the TTL again.
Q: DNS as a load balancer?
A: Coarse only, between regions. Clients cache, there is no knowledge of load, and dead addresses stay for the TTL. In one region a real balancer.

## Remember
ndots, dot at the end, pool lifetime, TTL down before a move, 5 s means a lost DNS packet.

# dhcp | DHCP
> DHCP fails quietly and late. Knowing the lease times tells you when the problem really started.

## The life of a lease
@anim 1

## More than an address
| Option | Content | If wrong |
|---|---|---|
| 1, 3 | Mask, gateway | Only the own network works |
| 6 | DNS servers | "Internet is broken", but ping to 1.1.1.1 works |
| 26 | MTU | Big packets hang |
| 42 | Time servers | Kerberos and TLS errors |
| 66, 67 | Boot server | PXE installation fails |
| 121 | Extra routes | VPN traffic goes the wrong way |

**TunnelVision (2024):** an attacker in the same WLAN gives route option 121 and pulls traffic out of a VPN. A reason to use TLS inside the VPN too.

## In the cloud and in Kubernetes
- A VPC has a DHCP service that you cannot see. The **DHCP option set** decides about DNS and domain name. A change arrives only with the next lease.
- Instances keep their private address until they are deleted.
- Pods do not use DHCP. The network plugin (CNI) gives the address in some milliseconds.

## Two servers
Two DHCP servers with the same range and no knowledge of each other give one address twice. Either split the range (50/50), or real failover with common leases. In networks with several VLANs, a **relay** on the router forwards the broadcast to one central server.

## Interview questions
Q: Some laptops get addresses like 192.168.0.x, but the office uses 10.x. Reason?
A: Somebody connected a home router: a rogue DHCP server, and it answered first. DHCP snooping on the switches allows answers only from known ports.
Q: Fixed addresses for servers: by hand or by DHCP reservation?
A: A reservation, because the data is in one place and DNS or gateway changes reach all. By hand only for the DHCP and DNS servers themselves. In the cloud neither, there I use names.
Q: How do you plan the lease time?
A: From the change of devices and from how long an outage may be. Office: 8 hours to days. Guests: 1 hour. Before a network change I lower it days earlier, like a DNS TTL.

## Remember
Renew at 50%, rebind at 87.5%. 169.254 means no DHCP. Options carry DNS and MTU too.

# tcp-vs-udp | TCP vs UDP
> The question is not "safe or fast". The question is: who handles loss and order, the kernel or your application?

## Head-of-line blocking
@anim 1

## Side by side
| | TCP | UDP | QUIC |
|---|---|---|---|
| Order | One order for all | None | Per stream |
| Until first data (with encryption) | 2 round trips | 0 | 1, or 0 when coming back |
| Changing networks | Breaks | – | Goes on (connection id) |
| Where the code lives | Kernel | – | Library, so easy to update |
| CPU cost | Low | Low | Higher |

## Inside TCP
- **Flow control:** the receiver says how much space is left. `window 0` means the other **application** does not read. It is not a network problem.
- **Congestion control:** the sender guesses what the network can carry. CUBIC reacts to loss, BBR to bandwidth and delay.
- **Fast retransmit** after three double ACKs. Otherwise a timeout of at least 200 ms, which doubles.
- **Slow start:** starts with 10 packets, about 14 KB. So the first 14 KB of a web page are the most valuable ones.

```bash Look into a live connection
$ ss -ti dst 10.0.2.9
 cubic rtt:1.2/0.4 cwnd:10 retrans:0/37 rcv_space:14480 delivery_rate 95Mbps
#                                 ^^ 37 packets sent again: loss on the way
```

## UDP in practice
DNS, voice, games, metrics (StatsD), QUIC. Keep it below 1,200 bytes, so it is never cut into parts. Losses are silent: `netstat -su` shows `receive buffer errors` when your process is too slow. And limit the answers: UDP senders can be faked, so a small question with a big answer is an amplification attack.

## Interview questions
Q: When do you switch on HTTP/3?
A: At the CDN, for mobile users. The CDN does it with one switch. Inside the data centre there is no loss, so HTTP/2 is cheaper for the CPU.
Q: Consumers are slow, and suddenly the producers are slow too. How does TCP do this?
A: Backpressure. The reader does not read, its window goes to 0, the send buffer of the writer fills, and `write()` blocks. Good, if it is wanted. In reactive code I must handle it myself.
Q: Is there TCP without loss of data?
A: TCP guarantees order and repeats, but not that the application has processed the data. If the connection breaks, I do not know which bytes arrived. So: ids and application acks.

## Remember
QUIC: order per stream. Window 0 is the application. First 14 KB. Losses with `ss -ti`.

# three-way-handshake | 3-Way Handshake
> The handshake costs one round trip and passes two queues. Both are reasons for strange delays.

## SYN queue and accept queue
@anim 1

## See the queues
```bash For a listening socket, Recv-Q is the fill level and Send-Q the limit
$ ss -ltn sport = :8080
State   Recv-Q  Send-Q  Local Address:Port
LISTEN  101     100     *:8080                    # full
$ nstat -az TcpExtListenOverflows TcpExtListenDrops
TcpExtListenOverflows   48211                     # counts up: connections get lost
```

Real limit = min(`accept-count` of Tomcat, `net.core.somaxconn`). In Tomcat, `max-connections` (8192) comes first. After that, connections wait in this queue.

## The price of a connection
| | Round trips | Frankfurt ↔ New York (85 ms) |
|---|---|---|
| TCP | 1 | 85 ms |
| TCP + TLS 1.3 | 2 | 170 ms |
| TCP + TLS 1.2 | 3 | 255 ms |
| Existing connection | 0 | 0 ms |
| QUIC, coming back | 0 | 0 ms |

So: pools, keep-alive, and TLS ending near the user (CDN).

## The end of a connection
- **FIN:** polite. Each direction ends alone.
- **RST:** hard. The process crashed, a port is closed, or data came for a closed socket.
- **CLOSE_WAIT** that grows: the other side has closed, but **your code** never calls `close()`. This is a leak in your program, for example a response body that is never closed.
- **TIME_WAIT:** normal, on the side that closes first.

## Interview questions
Q: 5,000 connections in CLOSE_WAIT. What do you do?
A: It is our bug. I look with `ss -tnp state close-wait` to which target they go. Then I search the client code for this target: missing try-with-resources around the response. A restart helps only for some hours.
Q: How does a load balancer notice a dead machine?
A: No RST comes from a machine without power. So only by health checks and connect timeouts. I set the connect timeout to 1 to 2 seconds. In a data centre a handshake takes under a millisecond.
Q: Why three steps and not two?
A: Both sides must prove that they can send and receive, and both starting numbers must be confirmed. With two steps, an old delayed SYN would open a connection that nobody wants.

## Remember
min(accept-count, somaxconn). CLOSE_WAIT is my leak, TIME_WAIT is normal. Reuse connections.

# ports-and-sockets | Ports & Sockets
> A connection is a set of four numbers plus a file in your process. Both can run out.

## Ports run out
@anim 1

## Limits on the way
| Limit | Default | Sign |
|---|---|---|
| Source ports per target | 28,232 | `Cannot assign requested address` |
| Open files per process | 1,024 (soft) | `Too many open files` |
| conntrack table | By memory | `table full, dropping packet` |
| NAT gateway per target | 55,000 per address | `ErrorPortAllocation` |
| Tomcat `max-connections` | 8,192 | New ones wait |

A **server** has no port problem: 100,000 clients on port 443 are possible, because each has another address or source port. Memory is the limit: about 10 to 50 KB per connection, and more with TLS.

## Size a connection pool
**Little's law:** calls per second × time per call = connections in use. 500 per second × 40 ms = 20. Add a reserve of 50%, so 30.

```java Apache HttpClient 5: the default of 5 per target is a classic trap
var pool = PoolingHttpClientConnectionManagerBuilder.create()
    .setMaxConnTotal(200)
    .setMaxConnPerRoute(30)
    .setDefaultConnectionConfig(ConnectionConfig.custom()
        .setConnectTimeout(Timeout.ofSeconds(1))
        .setTimeToLive(TimeValue.ofMinutes(5))              // sees DNS changes
        .setValidateAfterInactivity(TimeValue.ofSeconds(2)) // no dead connections
        .build())
    .build();
```

And always set a **connection request timeout**: how long a thread waits for a free one from the pool.

## One thread for 10,000 sockets
`epoll` (Netty, nginx, virtual threads below) asks the kernel once: which of my sockets have data? `select` had to go through all. **io_uring** goes further and needs hardly any system calls.

## Interview questions
Q: `Too many open files` in production. How do you go on?
A: `ls /proc/PID/fd | wc -l` and `lsof -p PID` show what they are. Growing sockets: a leak. Stable but high: raise the limit with `LimitNOFILE` in systemd. Raising the limit for a leak only moves the crash.
Q: "Address already in use" after a restart?
A: Old connections are still in TIME_WAIT. `SO_REUSEADDR` solves it, and most servers set it. If another process really listens, `ss -ltnp` shows it.
Q: Two processes on the same port?
A: With `SO_REUSEPORT` yes. The kernel distributes new connections. nginx uses it per worker, and it allows a change of the process without a gap.

## Remember
Little's law for the pool, 5 per target is too few, a leak is not solved with a higher limit.

# http-and-https | HTTP & HTTPS
> Between browser and app there are three or four HTTP hops. Bugs live where two hops understand the same request differently.

## Request smuggling
@anim 1

## Versions in practice
| | 1.1 | 2 | 3 |
|---|---|---|---|
| Parallel requests | 6 connections in browsers | Streams on one connection | Streams on QUIC |
| Headers | Text, again and again | HPACK | QPACK |
| Loss | One connection waits | **All** streams wait | One stream waits |
| Good for | Simple, debugging | Service to service, gRPC | Mobile |

With HTTP/2, one connection carries 100 streams (the usual limit). For more load per target you need several connections.

## Timeouts must fit together
From outside to inside **shorter**: client 10 s > gateway 8 s > service 5 s > database 3 s. Otherwise the outside gives up while the inside still works, and the retry doubles the load.

For **idle** connections it is the other way: the backend must keep them **longer** than the proxy. ALB: 60 s idle, so Tomcat `keep-alive-timeout = 75s`. If not, you get rare 502 errors that nobody can repeat.

## Security headers
```http The useful minimum
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Set-Cookie: __Host-sid=...; Secure; HttpOnly; SameSite=Lax; Path=/
```

HSTS `preload` is nearly impossible to undo. First all subdomains, then the switch.

## Interview questions
Q: 0.1% of the requests end with a 502, and the backend has no log entry.
A: The keep-alive race: the backend closes an idle connection at the moment when the proxy sends on it. I raise the keep-alive of the backend above the one of the proxy. For idempotent requests, a retry in the proxy helps too.
Q: What do `Expect: 100-continue` and early hints do?
A: With the first, the client asks if it may send a big body, so a 413 comes before 2 GB are sent. `103 Early Hints` tells the browser which files to load while the server still calculates.
Q: Compression with HTTPS: any danger?
A: BREACH: if a secret and text from the user are in the same compressed answer, the size leaks the secret. So change CSRF tokens per answer, or do not compress such pages.

## Remember
Backend keep-alive longer than the proxy's, timeouts shorter to the inside, one meaning of length.

# tls-ssl | TLS / SSL
> The handshake gives three things: a fresh key, proof of the server, and protection of old recordings. Most outages come from certificates.

## TLS 1.3 step by step
@anim 1

## Outages by certificates
| Error | Reason |
|---|---|
| `certificate has expired` | Nobody watches the date |
| `PKIX path building failed` | Intermediate certificate missing on the server, or an own CA not in the truststore |
| Browser works, Java does not | The browser loads the missing intermediate, Java does not |
| `No subject alternative names matching` | Wrong name. CN is ignored today |
| `handshake_failure` | No common version or cipher, or a client certificate is missing |
| Only old clients fail | New root CA that they do not know |

```bash Check before the users do
openssl s_client -connect api.pay.com:443 -servername api.pay.com </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -enddate -ext subjectAltName
java -Djavax.net.debug=ssl:handshake -jar app.jar         # full story in Java
```

## Life of a certificate gets short
Public certificates: at most 200 days since March 2026, 100 days from March 2027, and **47 days** from March 2029. By hand this is over. Use ACME (cert-manager, Certbot, Caddy, ACM), and an alarm at a third of the rest time. Your app must **load a new certificate without a restart**: Spring Boot SSL bundles with `reload-on-update: true`.

## mTLS
Both sides show a certificate. Inside a mesh it is automatic, with a life of hours. With partners: own CA per partner, map the subject to an account, and agree on the renewal process on the first day. Certificates only prove who it is. You still need authorisation.

## Interview questions
Q: TLS ends at the load balancer. Is that enough?
A: For many yes, if the network behind is private. For card or health data I encrypt again to the backend. Zero trust says: always. The cost is small, because modern CPUs have AES built in.
Q: The private key was stolen. What now?
A: New key, new certificate, revoke the old one, look for misuse. Old recordings are safe thanks to forward secrecy. Revocation works badly in browsers, and this is the reason for short lives.
Q: Certificate pinning in the mobile app?
A: Risky. If the pin does not fit any more, the app is dead until users update. If it is needed, pin the public key of the CA plus a backup key, and be able to change it from the server.

## Remember
Fresh keys, complete chain, automatic renewal with reload, alarm early.

# nat | NAT
> NAT has a memory with a time limit. When it forgets a connection, nobody tells your application.

## Forgotten connections
@anim 1

## Idle limits on the way
| Device | Limit | At the end |
|---|---|---|
| AWS NAT gateway, NLB | 350 s (NLB can be changed) | RST at the next packet |
| AWS ALB | 60 s (can be changed) | Closes politely |
| Azure load balancer | 4 min | Silent, RST optional |
| Company firewalls | 30 to 60 min | Mostly silent |
| Home routers, UDP | 30 to 120 s | Silent |

**The rule:** pool idle time < smallest limit on the way.

```yaml HikariCP and TCP keepalive
spring.datasource:
  url: jdbc:postgresql://db:5432/shop?tcpKeepAlive=true&socketTimeout=30
  hikari:
    max-lifetime: 240000        # 4 min, shorter than every device on the way
    keepalive-time: 60000       # tests idle connections each minute
```

## NAT and money
A NAT gateway costs per hour **and** about 4.5 cents per GB. Typical surprises: images pulled from public registries, S3 without a gateway endpoint, logs to a SaaS. One gateway per zone: otherwise you pay for traffic between zones, and one zone outage takes all.

## Other kinds of NAT
- **SNAT** in Kubernetes: pod → node address when leaving.
- **DNAT:** service address → pod.
- **Hairpin:** a pod calls its own service and lands at itself.
- **CGNAT:** thousands of mobile users share one public address. So a limit or a block per IP hits innocent people.

## Interview questions
Q: Every Monday morning the first calls to the partner fail. Why?
A: The connections in the pool were idle over the weekend, and a firewall forgot them. I set a maximum idle time and lifetime, and validate before use. A retry for idempotent calls as a second net.
Q: How do WebRTC or a VPN work through two NATs?
A: STUN tells both sides their public address and port. Then both send at the same time and open the way (hole punching). If the NATs use another port per target, a TURN server must relay everything.
Q: Is NAT a security function?
A: It blocks incoming connections as a side effect, but it is not a firewall. It does not check outgoing traffic. With IPv6 it does not exist, so real rules are needed.

## Remember
Pool idle below 350 s, keepalive at 60 s, S3 endpoint, one NAT per zone.

# routing | Routing
> The most exact route wins, always. This one rule explains VPC tables, VPN problems and hijacks on the internet.

## Longest prefix, world wide
@anim 1

## The order of decisions
1. **Longest prefix:** /24 before /16 before /0.
2. Same length: lower administrative distance (direct, static, OSPF, BGP).
3. Same source: lower metric. Several equal ones: ECMP, by hash.

```bash Ask the kernel, do not read the table yourself
$ ip route get 10.0.5.9
10.0.5.9 via 10.8.0.1 dev tun0 src 10.8.0.6          # surprise: it goes into the VPN
$ mtr -rwzc 50 api.pay.com                             # loss and time per hop, with AS numbers
```

Loss at **one** hop in the middle that is not there at the end means nothing: this router only answers slowly to pings. Only loss that goes on to the last hop is real.

## Asymmetric ways
The way there and the way back can be different. That is normal on the internet, but a **stateful firewall** that sees only one direction drops the packets. Typical with two VPN tunnels or a server with two network cards (`rp_filter`).

## BGP for application people
- Big outages came from BGP: Facebook 2021 took back its own routes, and with them its DNS servers.
- Change of routes takes seconds to minutes. **Anycast** for DNS and CDN, not for long TCP connections without care.
- Multi-homing: your own range (/24 or bigger) with two providers. Or you leave it to the cloud.

## Interview questions
Q: Two VPCs are peered, but the ping does not work.
A: Routes on **both** sides, security groups on both sides, NACL, overlapping ranges, and DNS for the private zone. Peering is also not transitive: A–B and B–C does not give A–C. For many VPCs I use a transit gateway.
Q: Only users of one provider have problems. What do you do?
A: Probably the way through the internet. I measure from outside with several places (RIPE Atlas or a monitoring service) and `mtr` in both directions. Then I tell my cloud provider with these data, or change the way by CDN or another transit.
Q: How do you send traffic to the nearest region?
A: DNS by latency or geography, or anycast with an edge network (Global Accelerator, Cloudflare). DNS is simple but cached. Anycast switches faster.

## Remember
Most exact first, `ip route get`, both directions, only loss up to the end counts.

# switches-vs-routers | Switches vs Routers
> Small layer 2 areas, and routing everywhere else. That is what 30 years of broadcast storms taught us.

## Spine and leaf
@anim 1

## Why large layer 2 networks are dangerous
- Frames have **no TTL**. A loop runs forever and kills the network within seconds.
- A broadcast reaches everybody, so 5,000 hosts disturb each other.
- One wrong cable is enough. Protection: BPDU guard, storm control, loop detection.

| | Layer 2 | Layer 3 |
|---|---|---|
| Loops | Spanning tree blocks links | TTL, all links used |
| Failure | Seconds, up to 30 s with old STP | Under a second with BGP and BFD |
| Moving a VM with its address | Simple | Needs an overlay |
| Size | Up to some hundred hosts | No limit |

## Oversubscription
A rack with 40 servers × 25 Gbit = 1,000 Gbit, but only 6 × 100 Gbit to the spines. That is 1.7 : 1. Traffic **inside** the rack is fast, between racks it can get narrow. Kafka, Cassandra and Spark know "rack awareness" for this reason, and to survive the loss of a rack.

In the cloud you do not see this, but you pay for it: traffic between **zones** costs about 1 cent per GB in each direction, and 0.5 to 1 ms. `trafficDistribution: PreferSameZone` (older name: `PreferClose`) in a Kubernetes service keeps calls in the zone.

## VLAN, VXLAN, VRF
- **VLAN:** separates a switch, 4,094 possible.
- **VXLAN:** layer 2 in UDP, 16 million networks. The base of cloud VPCs and many Kubernetes plugins.
- **VRF:** several separate route tables in one router.

## Interview questions
Q: One Kafka broker has much higher latency than the others.
A: Besides disk and leader distribution, I look at the network: retransmissions, errors on the interface (`ip -s link`, `ethtool -S`), a link with 1 Gbit instead of 10, or an elephant flow on its ECMP path.
Q: Why do packets of one connection take the same way?
A: So the order stays. Different ways would mean different delays, and TCP would think that packets are lost.
Q: Where does the network plugin in Kubernetes fit in?
A: Either overlay (VXLAN, Geneve: works everywhere, 50 bytes extra), or native routing (Calico with BGP, AWS VPC CNI: faster, but it needs real addresses). Cilium does it with eBPF and can replace kube-proxy.

## Remember
Layer 2 small, layer 3 big. ECMP per connection. Rack and zone awareness save money and data.

# firewalls | Firewalls
> Ask two questions about each firewall: does it remember connections, and what does it do when it says no?

## The way back
@anim 1

## Which one where?
| | Layer | Memory | Rules |
|---|---|---|---|
| Security group | 4, per machine | Yes | Only allow. Can point to other groups |
| NACL | 4, per subnet | **No** | Allow and deny, in order of numbers |
| Kubernetes NetworkPolicy | 4, per pod | Yes | Only allow. The first policy closes the rest |
| Service mesh policy | 7 | Yes | By service identity, method, path |
| WAF | 7 | Per request | SQL injection, bots, rate |

```yaml Default: nothing. Then open single ways
kind: NetworkPolicy
metadata: { name: orders }
spec:
  podSelector: { matchLabels: { app: orders } }
  policyTypes: [Ingress, Egress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: gateway } } }]
      ports: [{ port: 8080 }]
  egress:
    - to: [{ podSelector: { matchLabels: { app: postgres } } }]
      ports: [{ port: 5432 }]
    - to: [{ namespaceSelector: {} }]          # forgotten very often: DNS
      ports: [{ port: 53, protocol: UDP }, { port: 53, protocol: TCP }]
```

If the network plugin does not support policies, they are accepted and **do nothing**. Test with a call that must fail.

## Outgoing traffic counts too
An attacker in your pod wants to load tools and send data out. Log4Shell needed an outgoing connection. A list of allowed names at an egress gateway stops most of this.

## Interview questions
Q: After a load test, new connections fail, and old ones work.
A: The conntrack table is full. `conntrack -S` and `dmesg` show it. I raise `nf_conntrack_max`, lower the time for closed connections, and use connection reuse. Also security groups on AWS have such a limit per instance type.
Q: WAF in front, so SQL injection is solved?
A: No. A WAF knows patterns and can be bypassed. It buys time for an update. The real solution is prepared statements. I start a WAF in count mode, look at false alarms, and then block.
Q: How do you find rules that nobody needs?
A: Flow logs over some weeks against the rules. Rules in code (Terraform) with an owner and a reason, and an end date for exceptions.

## Remember
Stateless needs the way back. Default deny, do not forget DNS. Control outgoing traffic too.

# proxies-and-vpn | Proxies & VPN
> Each proxy hides something: the client, the protocol or an error. Know what is lost at each hop, and what must be handed on.

## The real client address
@anim 1

## Do it right in Spring Boot
```yaml Trust only your own proxies
server:
  forward-headers-strategy: native
  tomcat.remoteip:
    remote-ip-header: x-forwarded-for
    protocol-header: x-forwarded-proto       # otherwise redirects go to http://
    internal-proxies: '10\.\d+\.\d+\.\d+'    # everything else in the header is a lie
```

At the outermost proxy: **overwrite** the header, do not add to it.

## Three kinds, three tasks
| | Forward proxy | Reverse proxy | Sidecar |
|---|---|---|---|
| Works for | Clients | Servers | One service |
| Tasks | Allow list, log, cache | TLS, cache, routing, limits | mTLS, retries, metrics |
| Example | Squid, company proxy | nginx, Envoy, CDN | Istio, Linkerd |

**CONNECT:** for HTTPS the client asks the forward proxy only for a tunnel to `host:443`. The proxy sees the name, but not the content. Companies that "look inside" install their own CA. Then Java needs this CA in its truststore, and `git`, `npm`, `pip` and Docker each need their own setting.

## Buffering
nginx buffers requests and answers. That protects slow backends from slow clients, but it breaks **SSE and streaming**: the text comes in one block at the end. Use `proxy_buffering off` or the header `X-Accel-Buffering: no`.

## VPN or zero trust?
- **Site to site:** IPsec, about 1.25 Gbit per tunnel at AWS. For more: Direct Connect.
- **WireGuard:** small, fast, one key pair per device. The base of Tailscale.
- **Zero trust (ZTNA):** no network access at all, only single applications after a check of person and device.

## Interview questions
Q: Rate limiting by IP address does not work behind the CDN. Why?
A: All requests come from the CDN's addresses. I take the client address from the trusted header and allow connections to the origin only from the CDN, otherwise somebody goes around it. For logged-in users I limit by user.
Q: WebSockets through a proxy fail after 60 seconds.
A: Idle timeout. A ping every 30 seconds, a longer timeout for this path, and `Upgrade` headers must be passed on.
Q: How does somebody reach an internal admin tool safely?
A: Identity-aware proxy with SSO and MFA, device check, short sessions, and a log per person. No public address, and no shared VPN password.

## Remember
Count from the right, overwrite at the edge, buffering off for streams, applications and not networks.

# load-balancers | Load Balancers (L4 & L7)
> A balancer must know three things: who is healthy, who is busy, and who is just leaving.

## Choose, throw out, say goodbye
@anim 1

## L4 or L7?
| | L4 (NLB, IPVS) | L7 (ALB, Envoy, nginx) |
|---|---|---|
| Decides per | Connection | Request |
| gRPC, HTTP/2 | All calls go to one pod | Balanced |
| Latency | Microseconds | 1 to 2 ms |
| Fixed address | Yes | Mostly not |
| Retries, canary, path routing | No | Yes |
| Client address | Kept, or PROXY protocol | `X-Forwarded-For` |

## Algorithms
- **Round robin:** only for equal requests and equal machines.
- **Least requests with two random choices:** the best default.
- **Consistent hashing** by key: warm caches. With "bounded load", so that one hot key does not kill one pod.
- **Slow start:** a new JVM gets little traffic for 30 to 60 seconds, until the JIT is warm.

## A deploy without errors
```yaml Both sides need time
terminationGracePeriodSeconds: 60
containers:
  - lifecycle: { preStop: { sleep: { seconds: 10 } } }     # the balancers must learn it first
    readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 }, periodSeconds: 5 }
# application.yaml: server.shutdown=graceful, spring.lifecycle.timeout-per-shutdown-phase=40s
```

The order: 10 s + 40 s < 60 s. In Kubernetes "remove from the service" and "SIGTERM" happen **at the same time**. Without preStop, some requests reach a closed door.

## Interview questions
Q: Traffic is equal, but one pod has double the CPU. Why?
A: Unequal requests (one large customer), long connections that stay after scaling, sticky sessions, or a slower node. I look at requests per second and at open connections per pod. Repairs: least requests, a maximum age for connections.
Q: New pods after scaling get no load.
A: Existing keep-alive connections stay on the old ones. `max_connection_age` or balancing per request in L7 solves it.
Q: What should a health check test?
A: Only this instance: is the process working and ready? No common dependencies, otherwise one slow database throws out all pods. Many balancers "fail open": if all are sick, they send to all anyway.

## Remember
Two random choices, outlier detection, preStop plus graceful, health without shared dependencies.

# latency | Latency
> Averages lie, and fan-out makes rare things normal. Think in percentiles and in round trips.

## One slow of a hundred
@anim 1

## Numbers for estimates
| Way | Time |
|---|---|
| Main memory | 100 ns |
| SSD read | 50 to 100 µs |
| Same zone, round trip | 0.2 to 0.5 ms |
| Between zones | 0.5 to 2 ms |
| Frankfurt ↔ London | 12 ms |
| Frankfurt ↔ New York | 85 ms |
| Frankfurt ↔ Sydney | 280 ms |

Light in glass travels 200 km per millisecond. No optimisation changes this. Only **fewer round trips** or **shorter ways** help.

## Tools against the tail
1. **Hedged requests** after the p95 time, with a budget of 5%.
2. **Good enough:** answer after 200 ms with 98 of 100 shards.
3. **Queues short:** at 80% load the waiting time is about 4 times the service time, at 95% it is 19 times (M/M/1). So do not plan with over 60 to 70%.
4. **Separate** fast and slow work: own pools for reports.
5. **ZGC** (generational): pauses below 1 ms. Check safepoints and CPU throttling too.

## CPU throttling
A pod with `limits.cpu: 1` and 8 threads uses its 100 ms budget in 12 ms and then stands still for 88 ms. The mean CPU looks low, the p99 is terrible. See `container_cpu_cfs_throttled_periods_total`. Many teams set only requests for latency-critical services and no CPU limit.

## Measure honestly
- Histograms and no averages. Merge buckets, never percentiles.
- **Coordinated omission:** use tools with a constant arrival rate.
- Measure at the client. The server does not see its own queue.

## Interview questions
Q: p50 is 20 ms and p99 is 2 s. Where do you begin?
A: Traces from the slowest 1%: what is common? Often: GC, throttling, waiting for the pool, cache miss, one large tenant, retries after a timeout (steps at exactly 1 s or 5 s). The form of the histogram helps: two hills mean two different ways.
Q: You have a budget of 200 ms for a page from Sydney with a backend in Frankfurt.
A: One round trip is already too much. So the content must come from a CDN in Sydney, reads from a replica there, and only writes go to Frankfurt, in the background if possible.
Q: Is p99 of 100 ms good?
A: It depends on calls per user. With 50 calls per page, 40% of the pages have at least one slow call. I look at the p99 of the complete user action.

## Remember
0.99^100 = 37%. Fewer round trips, 70% load at most, hedging with a budget, constant rate in tests.

# bandwidth-and-throughput | Bandwidth & Throughput
> A wide line does not make a fast transfer. Window, loss, disk and CPU decide what really arrives.

## Fill the long line
@anim 1

## Find the limit
| Question | Tool |
|---|---|
| Can the network do more? | `iperf3 -c host -P 8 -R` |
| Window too small, or loss? | `ss -ti`: `cwnd`, `rcv_space`, `retrans` |
| Network card full? | `sar -n DEV 1` |
| Disk is the limit? | `iostat -x 1`: `%util`, `await` |
| One CPU core at 100%? | `mpstat -P ALL 1`: TLS, gzip, one-thread copy |

**Loss and distance** (Mathis): throughput ≈ MSS ÷ (RTT × √loss). With 280 ms and 0.01% loss, one CUBIC stream gets only about 4 Mbit per second. That is why parallel streams or BBR help so much.

## Hidden limits in the cloud
- "Up to 12.5 Gbit" is a **credit**. After some minutes under load it falls to the base, for a small instance maybe 0.75 Gbit. The load test was fast, the nightly copy is slow.
- One connection on AWS: at most 5 Gbit outside of a placement group.
- EBS has its own bandwidth limit per instance.
- **Egress costs:** about 9 cents per GB to the internet. 100 TB per month are about 8,000 dollars. A CDN is cheaper and faster.

## Move a lot of data
```bash Compress, in parallel, with a restart point
zstd -T0 -3 dump.sql -o dump.sql.zst                       # often 4 to 6 times smaller
aws configure set default.s3.max_concurrent_requests 32
aws s3 cp dump.sql.zst s3://backup/ --expected-size 400000000000
rsync -a --partial --info=progress2 /data/ host:/data/     # goes on after a break
```

500 TB over 1 Gbit takes 46 days. Then a truck with disks is faster.

## Interview questions
Q: Kafka replication between regions falls behind. What do you do?
A: Bandwidth delay product: larger `socket.receive.buffer.bytes` and send buffers, more fetcher threads and tasks, bigger batches and zstd. Then look at the limits of the instance.
Q: More throughput or lower latency, what is the conflict?
A: Batches. `linger.ms = 20` gives larger packets and better compression, but each message waits up to 20 ms. For payments I take 0 to 5, for logs 50 to 100.
Q: How many machines do you need for 2 million requests per second with 2 KB answers?
A: 4 GB per second = 32 Gbit, plus headers about 40. With 5 Gbit base per machine at 60% load: 14 machines for the network. Then I calculate the same for CPU, and the larger number wins.

## Remember
Bandwidth × RTT = window. Loss hurts on long ways. Credits run out. Parallel, compressed, restartable.
