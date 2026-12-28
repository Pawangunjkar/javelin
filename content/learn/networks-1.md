# osi-model | OSI Model
> Seven layers, each with one job. Together they bring data from one program to another.

## Think of it like this
You send a present by post. You write the card, wrap it, put it in a box, write the address, the post office loads it into a truck, the truck drives. The receiver does everything in the opposite order. The truck driver does not read your card.

@anim 1

## The seven layers
| Layer | Job | Examples | Name of the data |
|---|---|---|---|
| 7 Application | What the program wants | HTTP, DNS, SSH | Data |
| 6 Presentation | Format, encryption | JSON, UTF-8, (TLS) | Data |
| 5 Session | Start and end a talk | Sessions | Data |
| 4 Transport | Program to program | TCP, UDP, ports | Segment |
| 3 Network | Network to network | IP, routers | Packet |
| 2 Data link | Device to device | Ethernet, MAC, switches | Frame |
| 1 Physical | Bits on the cable | Cable, fibre, radio | Bits |

To remember from 1 to 7: **P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way.

## Why is it useful?
For finding errors. Go from the bottom to the top:
1. Is the cable in? (1)
2. Do I have an IP address? Does ping work? (3)
3. Is the port open? (4)
4. Does the app answer? (7)

Also people say "a layer 4 load balancer" or "a layer 7 firewall". Now you know what they mean.

## Common mistakes
- Thinking that the internet really has 7 layers. The OSI model is for learning and talking. The real internet uses the TCP/IP model with 4 layers.
- TLS is often put into layer 6. In reality it sits between layer 4 and 7.

## Interview questions
Q: What are the 7 layers of the OSI model?
A: Physical, data link, network, transport, session, presentation, application.
Q: On which layer do a switch and a router work?
A: A switch works on layer 2 with MAC addresses. A router works on layer 3 with IP addresses.
Q: What is encapsulation?
A: On the way down, each layer adds its own header around the data. On the other side, each layer removes its header again.

## Remember
Down: pack. Up: unpack. Layer 4 = ports, layer 3 = IP, layer 2 = MAC.

# tcp-ip-model | TCP/IP Model
> The model that the internet really uses: four layers that pack your data like envelopes.

## Think of it like this
A letter in an envelope, this envelope in a bigger envelope, and so on. Each post office opens only its own envelope.

@anim 1

## Four layers
| TCP/IP layer | OSI layers | Protocols | Address |
|---|---|---|---|
| Application | 5, 6, 7 | HTTP, DNS, SMTP, SSH | Name (shop.com) |
| Transport | 4 | TCP, UDP | Port (443) |
| Internet | 3 | IP, ICMP (ping) | IP address |
| Link | 1, 2 | Ethernet, Wi-Fi | MAC address |

## What changes on the way?
This is a favourite question. A packet goes over 10 routers:
- The **MAC addresses** change at every router. They are only for the next step.
- The **IP addresses** stay the same from start to end (except with NAT).
- The **ports** and the data stay the same.

It is like a journey: you change the train in each city, but your destination stays the same.

## Size of a packet
The biggest packet on normal Ethernet is 1500 bytes. This is the **MTU**. Minus 20 bytes for IP and 20 for TCP: 1460 bytes for your data. So a picture of 1 MB needs about 720 packets.

## Interview questions
Q: What is the difference between the OSI and the TCP/IP model?
A: OSI has 7 layers and is a theoretical model. TCP/IP has 4 layers and describes the protocols of the real internet.
Q: Which addresses change when a packet goes through a router?
A: The MAC addresses change at each hop. The IP addresses stay the same, except if NAT is used.
Q: What is the MTU?
A: The biggest packet size that a link can carry, normally 1500 bytes for Ethernet. Bigger data is cut into several packets.

## Remember
Application, Transport, Internet, Link. IP = destination, MAC = next step.

# ip-addressing | IP Addressing
> An IP address is the number of a device in a network, so that packets can find it.

## Think of it like this
A postal address: first the street (network), then the house number (device). The postman first finds the street.

@anim 1

## Public and private
| Range | Kind | Used for |
|---|---|---|
| 10.0.0.0 – 10.255.255.255 | Private | Companies, cloud |
| 172.16.0.0 – 172.31.255.255 | Private | Docker uses a part of it |
| 192.168.0.0 – 192.168.255.255 | Private | Home routers |
| 127.0.0.1 | Loopback | "This computer" (localhost) |
| 169.254.x.x | Link-local | DHCP did not work |
| Most of the rest | Public | Internet |

## Special: 0.0.0.0 and 127.0.0.1
This is important for developers.
- A server on **127.0.0.1**:8080 answers only to programs on the same computer.
- A server on **0.0.0.0**:8080 listens on all network cards. Others can reach it too.

"My app in Docker does not answer from outside" very often means: it listens only on 127.0.0.1.

## IPv4 and IPv6
| | IPv4 | IPv6 |
|---|---|---|
| Length | 32 bits | 128 bits |
| Example | 192.168.1.10 | 2001:db8::1 |
| Number | 4.3 billion | 340 undecillion (39 digits) |
| NAT needed | Yes, usually | No |
| localhost | 127.0.0.1 | ::1 |

In IPv6, `::` means "here are only zeros".

```bash See your address
ip addr            # Linux
ipconfig           # Windows
curl ifconfig.me   # your public address
```

## Interview questions
Q: What is the difference between a public and a private IP address?
A: A public address is unique in the internet and can be reached from everywhere. Private addresses are used inside local networks, many networks use the same ones, and they need NAT to go to the internet.
Q: What does 127.0.0.1 mean?
A: It is the loopback address, the computer itself. The packets never leave the machine.
Q: Why do we need IPv6?
A: IPv4 has only about 4.3 billion addresses, and that is not enough. IPv6 has 128 bits, so every device can have its own public address.

## Remember
Network part + device part. 192.168 / 10 / 172.16–31 = private. 0.0.0.0 = listen everywhere, 127.0.0.1 = only me.

# subnetting-and-cidr | Subnetting & CIDR
> The number after the slash says how big a network is.

## Think of it like this
You have a big field and put up fences. Each fence cuts a piece in half. The more fences, the smaller the pieces.

@anim 1

## The small table
| CIDR | Mask | Addresses | Free for devices |
|---|---|---|---|
| /32 | 255.255.255.255 | 1 | one single computer |
| /30 | 255.255.255.252 | 4 | 2 |
| /28 | 255.255.255.240 | 16 | 14 |
| /27 | 255.255.255.224 | 32 | 30 |
| /26 | 255.255.255.192 | 64 | 62 |
| /25 | 255.255.255.128 | 128 | 126 |
| **/24** | 255.255.255.0 | 256 | 254 |
| /16 | 255.255.0.0 | 65,536 | 65,534 |
| /8 | 255.0.0.0 | 16.7 million | … |
| /0 | 0.0.0.0 | all | "the whole internet" |

**Formula:** addresses = 2^(32 − number). Minus 2 for devices, because the first address is the network and the last one is the broadcast.

## Calculate by head
Question: *In which network is 10.0.1.200/27?*
1. /27 → 2⁵ = **32** addresses in each piece.
2. Steps of 32: 0, 32, 64, 96, 128, 160, **192**, 224.
3. 200 is between 192 and 223.
4. Answer: network **10.0.1.192**, broadcast **10.0.1.223**, devices .193 to .222.

## Where do you need it?
In the cloud. You get for example `10.0.0.0/16` and cut it:

| Subnet | Use |
|---|---|
| 10.0.1.0/24 | public: load balancer |
| 10.0.11.0/24 | private: app servers |
| 10.0.21.0/24 | private: databases |

And in firewall rules: `203.0.113.7/32` means exactly one address, `0.0.0.0/0` means everybody.

## Common mistakes
- A cloud subnet that is too small. AWS keeps 5 addresses in each subnet for itself, so a /28 has only 11 free.
- The same range in two networks that you want to connect later. It will not work.

## Interview questions
Q: How many devices fit into a /26?
A: 2 to the power of 6 is 64, minus network and broadcast address: 62.
Q: What does CIDR mean?
A: Classless Inter-Domain Routing. The slash number says how many bits belong to the network, so networks can have any size and not only the old classes A, B and C.
Q: Why do we use subnets?
A: To separate parts for security, for example databases from the internet, to keep broadcasts small, and to organise the addresses.

## Remember
Slash +1 = half the size. /24 = 256, /25 = 128, /26 = 64, /27 = 32.

# mac-address-and-arp | MAC Address & ARP
> The IP address says where to go in the world. The MAC address says which device is next in the local network.

## Think of it like this
A class with 30 students. The teacher has a letter for "Asha" but does not know who that is. So the teacher calls: "Who is Asha?" One hand goes up. Next time, the teacher knows it.

@anim 1

## MAC and IP
| | MAC address | IP address |
|---|---|---|
| Example | `a4:5e:60:c2:19:07` | `192.168.1.9` |
| Length | 48 bits | 32 bits (IPv4) |
| From where? | From the maker of the network card | From DHCP or by hand |
| Changes when you travel? | No | Yes |
| Works | Only in the local network | In the whole internet |

The first half of the MAC tells you the maker. Modern phones use a random MAC in each Wi-Fi, to protect your privacy.

## ARP step by step
1. Is the target in my own network? The subnet mask tells me.
2. Yes → ARP: "Who has this IP?" to everybody (`ff:ff:ff:ff:ff:ff`).
3. No → ARP for the **router**, and it does the rest.
4. The answer is saved in the ARP table for some minutes.

```bash Look at the table
ip neigh       # Linux
arp -a         # Windows, macOS
```

## A danger: ARP spoofing
ARP believes every answer. An attacker in the same Wi-Fi can say, "I am the router." Then all your traffic goes through this computer. HTTPS protects your data even in this case.

## Interview questions
Q: What does ARP do?
A: It finds the MAC address for an IP address in the local network, with a broadcast question and a direct answer.
Q: Why do we need both MAC and IP addresses?
A: IP addresses are organised by networks, so routers can find the way around the world. MAC addresses identify the next device on the local link.
Q: Does a server on the internet see my MAC address?
A: No. The MAC address is replaced at each router. The server sees only the public IP address.

## Remember
ARP: "Who has this IP?" MAC = only local. For the outside world, ask for the MAC of the router.

# dns | DNS
> DNS turns names like shop.com into IP addresses.

## Think of it like this
The contacts in your phone. You tap "Mum", and the phone dials the number. Nobody remembers numbers.

@anim 1

## The most important records
| Type | Contains | Example |
|---|---|---|
| **A** | IPv4 address | shop.com → 5.6.7.8 |
| **AAAA** | IPv6 address | shop.com → 2001:db8::1 |
| **CNAME** | Another name | www → shop.com |
| **MX** | Mail server | mail for @shop.com |
| **TXT** | Text | Proof that the domain is yours, SPF for mail |
| **NS** | Responsible DNS server | ns1.provider.com |

## Where is the answer saved?
Browser → operating system → resolver. Only if nobody knows it, the long way starts. The `hosts` file on your computer is checked before DNS. This is good for tests.

```bash Ask yourself
dig shop.com +short        # only the address
dig shop.com MX            # mail servers
dig +trace shop.com        # the complete way from the root
nslookup shop.com          # Windows
```

## TTL: how long is it valid?
You want to move your website to a new server tomorrow:
1. Today: set the TTL from 86400 (one day) to 300 (5 minutes).
2. Tomorrow: change the address. After 5 minutes, nearly everybody has the new one.
3. Later: set the TTL back to a bigger value.

## Common mistakes
- "It does not work for me, but it works for others." Often an old answer in a cache.
- A CNAME on the main domain (`shop.com` itself). The standard does not allow it. Providers offer ALIAS or ANAME for this.

DNS uses UDP port 53 for normal questions and TCP for big answers.

## Interview questions
Q: What happens when you ask for www.shop.com?
A: The browser and the system look into their caches. Then the resolver asks a root server, the server for .com, and the server of shop.com, which gives the address. The answer is saved for the TTL.
Q: What is the difference between an A record and a CNAME?
A: An A record points to an IPv4 address. A CNAME points to another name, which is then looked up.
Q: Does DNS use TCP or UDP?
A: Usually UDP on port 53, because it is fast. TCP is used when the answer is too big and for zone transfers.

## Remember
Name → address. Root → .com → shop.com. TTL small before you move.

# dhcp | DHCP
> DHCP gives every new device an IP address automatically.

## Think of it like this
A hotel reception. You arrive and get a room number for three days. When you leave, the next guest gets the room.

@anim 1

## What do you get?
- An IP address, for example 192.168.1.22
- The subnet mask, 255.255.255.0
- The default gateway (router), 192.168.1.1
- DNS servers
- The time of the lease

If one of these is missing, "the internet does not work". No gateway: only local devices are reachable. No DNS: addresses work, names do not.

## Automatic or fixed?
| Device | Better |
|---|---|
| Phones, laptops, guests | DHCP |
| Printers, servers | A fixed address |

The best way for printers: a **reservation**. The DHCP server always gives the same address to this MAC address. So all addresses are still managed in one place.

## What if there is no DHCP server?
Your computer gives itself an address like **169.254.x.x**. If you see this, you know: DHCP did not answer. Check the cable, the Wi-Fi and the router.

```bash Get a new address
sudo dhclient -r && sudo dhclient     # Linux with dhclient
ipconfig /release                     # Windows
ipconfig /renew
```

## Interview questions
Q: Explain the DHCP process.
A: DORA: Discover, the client looks for a server. Offer, the server offers an address. Request, the client asks for this address. Acknowledge, the server confirms it with a lease time.
Q: Why is Discover a broadcast?
A: The client has no address yet and does not know where the server is. So it asks everybody in the network.
Q: Which ports does DHCP use?
A: UDP 67 on the server and 68 on the client.

## Remember
DORA. Address + mask + gateway + DNS. 169.254 = DHCP did not work.

# tcp-vs-udp | TCP vs UDP
> TCP makes sure that everything arrives in order. UDP just sends, and is faster.

## Think of it like this
**TCP**: a registered letter. You get a confirmation, and if it is lost, it is sent again. **UDP**: a radio. It talks, and does not know who is listening.

@anim 1

## Side by side
| | TCP | UDP |
|---|---|---|
| Connection first? | Yes, handshake | No |
| Everything arrives? | Yes, or you get an error | No guarantee |
| Correct order? | Yes | No |
| Too fast for the receiver? | Slows down | Does not care |
| Header | 20 bytes or more | 8 bytes |
| Used for | HTTP/1 and 2, SSH, databases, mail | DNS, video calls, games, HTTP/3 |

## How TCP keeps control
- **Sequence numbers**: each byte has a number, so the order can be restored.
- **ACK**: "I have everything up to here."
- **Flow control**: the receiver says how much it can take (window).
- **Congestion control**: TCP starts slowly, gets faster, and slows down when packets are lost. So all users share the network fairly.

## Head-of-line blocking and QUIC
With HTTP/2 many files share one TCP connection. If **one** packet is lost, **all** files wait. **HTTP/3** therefore uses QUIC on top of UDP: each file has its own stream, and only one waits. QUIC adds the missing safety itself.

## Common mistakes
- "UDP is bad because data is lost." For live video, an old picture is useless. Nobody wants it again.
- "TCP keeps my messages separate." No! TCP is a stream of bytes. Two messages can arrive together or cut in the middle. Your protocol must say where a message ends.

## Interview questions
Q: What is the difference between TCP and UDP?
A: TCP is connection-oriented and reliable: it confirms, repeats and orders the data. UDP sends single packets without any guarantee, with less overhead and less delay.
Q: Why does DNS use UDP?
A: One small question and one small answer. A handshake would take longer than the question itself. If nothing comes back, the client just asks again.
Q: Which one does HTTP/3 use?
A: UDP, with the QUIC protocol on top. QUIC brings reliability, encryption and independent streams.

## Remember
TCP = complete and in order. UDP = quick and careless. Files → TCP, live → UDP.

# three-way-handshake | 3-Way Handshake
> Before TCP sends data, both sides exchange three short messages to open the connection.

## Think of it like this
A radio call:
"Can you hear me?" (SYN)
"Yes! Can you hear me too?" (SYN-ACK)
"Yes!" (ACK)
Now both know it works.

@anim 1

## The numbers
| Message | Meaning |
|---|---|
| SYN, seq = 100 | I want to connect. My numbers start at 100 |
| SYN, ACK, seq = 500, ack = 101 | OK. Mine start at 500. From you I expect 101 |
| ACK, ack = 501 | OK. From you I expect 501 |

The start numbers are **random**. Otherwise an attacker could guess them and put wrong data into the connection.

## The end: four messages
Closing needs four messages, because each direction is closed separately:
1. A: FIN ("I am finished")
2. B: ACK ("OK", but B may still send the rest)
3. B: FIN ("Now I am finished too")
4. A: ACK

After that, A waits some time in the state **TIME_WAIT** (on Linux 60 seconds), in case old packets are still on the way.

## Why a developer should know this
- Each new connection costs **one round trip** before the first byte. With TLS even two. So use **connection pools** and keep-alive.
- `Connection refused`: the computer answered, but no program listens on this port.
- `Connection timed out`: no answer at all. Often a firewall, or a wrong address.
- Thousands of `TIME_WAIT`: your app opens a new connection for each request. Use a pool.
- Many `CLOSE_WAIT`: your app forgets to close connections. That is a bug in your code.

```bash Count the connection states
ss -tan | awk 'NR>1 {print $1}' | sort | uniq -c
```

## Interview questions
Q: Explain the TCP three-way handshake.
A: The client sends SYN with its start number. The server answers with SYN-ACK, which confirms it and contains its own number. The client confirms with ACK. Then the connection is established.
Q: Why are two messages not enough?
A: With two, the server would not know if the client received its answer and its start number. Both directions must be confirmed.
Q: What is the difference between "connection refused" and "timeout"?
A: Refused: the host is reachable, but nothing listens on the port, so it sends a reset. Timeout: no answer at all, for example because a firewall drops the packets.

## Remember
SYN, SYN-ACK, ACK. Refused = nobody at the door. Timeout = no answer from the house.

# ports-and-sockets | Ports & Sockets
> The IP address finds the computer, the port finds the program.

## Think of it like this
A big building with one address. The port is the number of the flat. The letter needs both.

@anim 1

## Ports that you should know
| Port | Service | Port | Service |
|---|---|---|---|
| 22 | SSH | 3306 | MySQL |
| 25 / 587 | Mail (SMTP) | 5432 | PostgreSQL |
| 53 | DNS | 6379 | Redis |
| 80 | HTTP | 8080 | Tomcat, Spring Boot |
| 443 | HTTPS | 9092 | Kafka |
| 3389 | Windows Remote Desktop | 27017 | MongoDB |

- 0 – 1023: well-known ports. On Linux, normally only root may open them.
- 1024 – 49151: registered.
- 49152 – 65535: for short use by clients (Linux uses 32768 – 60999).

## How many clients can one port serve?
Many people say 65,535. **Wrong!** A connection is identified by four values: client IP, client port, server IP, server port. So one server port can have hundreds of thousands of clients. The limits are memory and open files (`ulimit -n`).

## A socket in Java
```java A tiny server
try (var server = new ServerSocket(9000)) {
    while (true) {
        Socket client = server.accept();              // waits for the next client
        Thread.startVirtualThread(() -> {
            try (client; var out = new PrintWriter(client.getOutputStream(), true)) {
                out.println("Hello " + client.getRemoteSocketAddress());
            } catch (IOException e) {
                System.err.println("client is gone: " + e.getMessage());
            }
        });
    }
}
```

## "Port 8080 is already in use"
```bash Who is it?
ss -ltnp 'sport = :8080'                        # Linux
lsof -i :8080                                   # macOS
Get-NetTCPConnection -LocalPort 8080            # Windows PowerShell
```

## Interview questions
Q: What is the difference between a port and a socket?
A: A port is a number for a program on a computer. A socket is an endpoint of a communication: IP address, port and protocol, and in code an object to read and write.
Q: Can two programs listen on the same port?
A: Normally not on the same address and protocol. But one can use TCP and the other UDP, or they use different IP addresses.
Q: How can a web server have many clients on port 443?
A: Each connection has another combination of client IP and client port. The server has one listening socket and one more socket for each connection.

## Remember
IP = house, port = door. Four values make a connection unique. 443, 22, 5432: know them.
