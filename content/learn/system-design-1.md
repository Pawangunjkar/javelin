# vertical-vs-horizontal-scaling | Vertical vs Horizontal Scaling
> When one server is not enough, you can buy a bigger server (vertical) or use more servers (horizontal).

## Think of it like this
A small restaurant has one cook. More guests come. You can hire a super cook who works four times faster, or you can hire three more normal cooks. The super cook is simple, but if they are sick, the kitchen is closed. Four cooks need a manager who shares the orders, but one sick cook is no problem.

@anim 1

## How it works
**Vertical scaling (scale up)** means more CPU, more RAM or a faster disk in the same machine. Your code does not change.

**Horizontal scaling (scale out)** means more machines that run the same program. A load balancer in front shares the requests.

For horizontal scaling, your app must be **stateless**. That means a server does not keep anything about the user in its own memory. If the login session is only in the memory of server 1, then server 2 does not know the user. So we put sessions in a shared place like Redis, or in a token (JWT) that the client sends each time.

| | Vertical | Horizontal |
|---|---|---|
| What you do | Bigger machine | More machines |
| Code change | None | App must be stateless |
| Limit | The biggest machine you can buy | Almost none |
| If one machine dies | Everything is down | The others continue |
| Typical use | Databases at the beginning | Web and API servers |

## A real example
A shop app runs on one server with 4 CPUs. Before a big sale the team does two things. The database moves to a machine with 32 CPUs (vertical, because splitting a database is hard). The web app goes from 1 to 8 servers behind a load balancer (horizontal, because it is stateless). After the sale they go back to 2 web servers and save money.

In the cloud this can be automatic. It is called **autoscaling**: "if CPU is over 70% for 5 minutes, add one server".

## Common mistakes
- Keeping sessions or uploaded files on one server and then adding a second server. Users are suddenly logged out, or their files are missing.
- Adding ten web servers when the slow part is the database. Always find the bottleneck first.

## Interview questions
Q: What is the difference between vertical and horizontal scaling?
A: Vertical scaling makes one machine bigger. It is simple, but it has a hardware limit and it is a single point of failure. Horizontal scaling adds more machines behind a load balancer. It needs a stateless app, but it can grow almost without limit and survives the crash of one machine.
Q: Why must an app be stateless for horizontal scaling?
A: Because the next request of the same user can go to a different server. If the user data is only in the memory of the first server, the second one cannot continue. So shared data goes to a database, to Redis, or into a token.
Q: Would you scale a database vertically or horizontally?
A: Usually vertically first, because it needs no code change. Then I add read replicas for reads. Sharding, which is real horizontal scaling for writes, comes last because it makes the system much more complex.

## Remember
Up = a bigger machine. Out = more machines. Scaling out needs a load balancer and stateless servers.

# load-balancing | Load Balancing
> A load balancer stands in front of your servers, shares the requests between them and avoids servers that are broken.

## Think of it like this
At a bank there is one person at the entrance who says "please go to counter 3". You do not choose the counter yourself. If a counter closes, this person simply stops sending people there.

@anim 1

## How it works
Users know only one address: the load balancer. For every request it picks one healthy server with a rule (the **algorithm**):

| Algorithm | Rule | Good when |
|---|---|---|
| Round robin | Take turns: 1, 2, 3, 1, 2, 3 | All requests cost about the same |
| Weighted round robin | A stronger server gets more turns | Servers have different sizes |
| Least connections | The server with the fewest open requests | Some requests take much longer |
| IP hash | The same client always goes to the same server | You need "sticky" users |

Round robin counts requests, but it does not see how heavy they are. That is where least connections is better:

@anim 2

## Layer 4 and Layer 7
- **Layer 4** balancers look only at IP address and port. They are very fast, but they do not understand the request.
- **Layer 7** balancers read the HTTP request. They can send `/images` to one group of servers and `/api` to another one.

```nginx Nginx as a Layer 7 load balancer
upstream shop {
    least_conn;               # algorithm: least connections
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
    server 10.0.0.13:8080 max_fails=3 fail_timeout=10s;
}
server {
    listen 80;
    location / { proxy_pass http://shop; }
}
```

## Common mistakes
- Only one load balancer. Then it is the new single point of failure. Real setups have two, and the second one takes over when the first one dies.
- A health check that only says "the process is running". It should also check what the app needs, for example the database connection.

## Interview questions
Q: What does a load balancer do?
A: It gives clients one address, shares requests between many servers, checks which servers are healthy, and stops sending traffic to broken ones. It often also handles HTTPS.
Q: Round robin or least connections: when do you use which?
A: Round robin when all requests need similar time. Least connections when some requests are much heavier, like reports or file uploads, because it looks at the real load.
Q: What if the load balancer itself fails?
A: I run at least two. They share one virtual IP, or DNS points to both. If the active one stops sending heartbeats, the other takes the IP. Cloud load balancers do this for you.

## Remember
One address in front, many servers behind. The algorithm picks the server, the health check removes the broken ones.

# caching | Caching
> A cache keeps a copy of data you need often in a very fast place, so you do not ask the slow database every time.

## Think of it like this
You cook every day. The salt is on the table next to you (cache). The big storage room is in the basement (database). You do not walk to the basement for salt each time.

@anim 1

## How it works
The most common way is **cache-aside** (also called lazy loading). The app does the work:

1. Look in the cache.
2. Found it: a **hit**. Return it.
3. Not found: a **miss**. Read from the database, save a copy in the cache with an expiry time, then return it.

The expiry time is called **TTL** (time to live). After it, the copy is deleted automatically, so old data cannot stay forever.

```java Cache-aside with Redis in Spring
public Product getProduct(long id) {
    String key = "product:" + id;
    Product cached = redis.opsForValue().get(key);
    if (cached != null) return cached;                 // hit

    Product fresh = repository.findById(id).orElseThrow(); // miss
    redis.opsForValue().set(key, fresh, Duration.ofSeconds(60));
    return fresh;
}

public void updatePrice(long id, BigDecimal price) {
    repository.updatePrice(id, price);
    redis.delete("product:" + id);   // the next read loads the new price
}
```

### When the cache is full
Memory is small, so something must go. The usual rule is **LRU** (least recently used): remove what nobody has used for the longest time.

### Other write styles
| Style | What happens on a write | Trade-off |
|---|---|---|
| Cache-aside | Write to the DB, delete the cache entry | Simple, the first read is slow |
| Write-through | Write to cache and DB together | Cache is always fresh, writes are slower |
| Write-behind | Write to cache, save to DB later | Very fast, but data can be lost in a crash |

## Three famous problems
- **Stampede:** a popular entry expires and 1000 requests go to the database together. Fix: let only one request reload it, the others wait.
- **Penetration:** people ask for ids that do not exist, so the cache never helps. Fix: cache the "not found" answer for a short time, or use a Bloom filter.
- **Avalanche:** many entries expire in the same second. Fix: add a random extra time to each TTL.

## Interview questions
Q: Explain the cache-aside pattern.
A: The app checks the cache first. On a hit it returns the value. On a miss it reads the database, stores the value in the cache with a TTL, and returns it. On an update it changes the database and deletes the cache entry.
Q: Why delete the cache entry on update instead of writing the new value?
A: Deleting is safer. If two updates run at the same time, the older value could be written to the cache last and stay there. After a delete, the next read always loads the current value from the database.
Q: What should you not cache?
A: Data that changes all the time, data that must be exactly right at this moment (like the balance during a payment), and data that is almost never read twice.

## Remember
Hit = fast copy. Miss = go to the database and save a copy. TTL protects you from very old data.

# cdn | CDN (Content Delivery Network)
> A CDN keeps copies of your files on servers all over the world, so each user downloads from a place nearby.

## Think of it like this
A bakery in New York sells bread to India. Sending each bread by plane is slow. So it opens small shops in Mumbai and Delhi that already have bread. Customers go to the nearest shop.

@anim 1

## How it works
Light needs time to travel. India to New York and back takes about 200 ms, and no fast server can change that. The only solution is to be closer.

- **Origin**: your real server.
- **Edge server** (also PoP, point of presence): a CDN server near the users.
- DNS or anycast routing sends each user to the nearest edge automatically.

The **first** user in a region has a cache miss, and the edge fetches the file from the origin. Everybody after that gets it from the edge.

Your server tells the CDN how long it may keep a file:

```http Response from the origin
HTTP/1.1 200 OK
Content-Type: image/png
Cache-Control: public, max-age=31536000, immutable
```

`max-age=31536000` is one year in seconds. This is safe when the file name changes with every new version, like `app.3f9a2c.js`.

## What goes on a CDN
| Good for a CDN | Not good |
|---|---|
| Images, videos, CSS, JavaScript | The cart of one user |
| Downloads, fonts | A bank balance |
| Public pages that change rarely | Pages behind a login |

A CDN also protects you. A huge attack (DDoS) hits thousands of edge servers instead of your one origin.

## Common mistakes
- Changing `logo.png` but keeping the same name. Users see the old logo until the time is over. Use a new file name, or "purge" the file on the CDN.
- Caching a page that contains private data. Then another user can see it. Use `Cache-Control: private, no-store` for such pages.

## Interview questions
Q: How does a CDN make a website faster?
A: It keeps static files on edge servers near the users, so the distance and the round-trip time are much smaller. It also takes most of the traffic away from the origin server.
Q: Push CDN or pull CDN?
A: With pull, the edge fetches a file from the origin when the first user asks for it. That is simple and common. With push, you upload files to the CDN before anybody asks, which is good for big files like videos or a game release.
Q: How do you update a file that is cached on a CDN?
A: Best is versioned file names, for example with a hash in the name, because the new name is a new file. The other way is to purge the old file in the CDN.

## Remember
Distance costs time. A CDN brings the file near the user. New version = new file name.

# database-sharding | Database Sharding
> Sharding splits one very big table over several databases, so each one holds only a part of the rows.

## Think of it like this
One phone book for a whole country is too heavy to use. So it is split: one book for A–H, one for I–P, one for Q–Z. You look at the first letter and take the right book.

@anim 1

## How it works
Each database is a **shard**. All shards have the same tables but different rows. A **shard key**, for example `user_id`, decides where a row lives.

| Strategy | Rule | Good | Bad |
|---|---|---|---|
| Hash | `hash(user_id) % N` | Even spread | Range queries ask all shards |
| Range | users 1–1M here, 1M–2M there | Range queries are easy | The newest range gets all the traffic |
| Geo / directory | India here, Europe there | Data is near the user | One region can become too big |

With the simple `% N`, adding a new shard moves almost all rows. **Consistent hashing** (a later lesson) solves this.

## How to choose the shard key
A good key has three qualities:
1. **Many different values**: `user_id` is good, `country` is not.
2. **Even traffic**: no single value gets most of the requests.
3. **It is in most queries**: then a query needs only one shard.

## What becomes difficult
- **Joins** between shards: you must do them in your code.
- **Transactions** over two shards: slow and complex.
- **Unique ids**: a normal auto-increment gives the same id on two shards. Use UUIDs or Snowflake ids.
- **Reports** over all data: ask every shard and combine, or copy the data to a separate analytics database.

## Do this first
Sharding is the last step, not the first. Try these before: good indexes, a cache, read replicas, a bigger machine, moving old data to an archive.

## Interview questions
Q: What is the difference between sharding and partitioning?
A: Partitioning splits a table into parts, often inside the same database server. Sharding is partitioning over several servers, so storage and write load are shared too.
Q: What is a hot shard and how do you fix it?
A: One shard gets much more traffic than the others, for example because a celebrity lives there. Fixes are a better shard key, splitting this shard again, putting that data in a cache, or adding a suffix to the key to spread it.
Q: How do you run a query without the shard key?
A: The router sends it to all shards and merges the answers. This is called scatter-gather. It is slow, so I design the shard key around the most common queries.

## Remember
Same tables, different rows. The shard key decides everything, so choose it from your most common query.

# replication | Replication
> Replication keeps the same data on several machines, so you can read faster and survive a crash.

## Think of it like this
A teacher writes on the main board. Helpers copy everything to boards in other rooms. Many students can read at the same time. But only the teacher writes, and a helper's board can be a few seconds behind.

@anim 1

## How it works
The most common setup is **leader and followers** (older words: master and slaves):
- All **writes** go to the leader.
- The leader sends its change log to the followers.
- **Reads** can go to any follower.

Most apps read far more than they write. So five followers can give about five times more read power.

### Synchronous or asynchronous
| | Synchronous | Asynchronous |
|---|---|---|
| Leader waits for the follower | Yes | No |
| Write speed | Slower | Fast |
| If the leader crashes | No data lost | The last changes can be lost |

Many teams choose the middle: one follower synchronous, the others asynchronous.

## The replication lag problem
A user changes their profile picture (write to the leader) and reloads the page (read from a follower). The follower is 200 ms behind, so the user sees the old picture and thinks it is broken.

Fixes:
- Read **your own** fresh data from the leader for a few seconds after a write.
- Always send the same user to the same follower.

## Replication or sharding?
They solve different problems. Replication: the **same** data on many machines, good for reads and safety. Sharding: **different** data on each machine, good for writes and size. Big systems use both: every shard has its own followers.

## Interview questions
Q: What is replication lag?
A: The time between a write on the leader and the moment a follower has it. During this time a read from the follower returns old data.
Q: What happens when the leader crashes?
A: A failover. The system notices missing heartbeats, chooses the follower with the newest data, promotes it to leader, and sends writes there. With asynchronous replication the last few writes can be lost.
Q: What is split brain?
A: The old leader comes back, or the network is cut, and two nodes both think they are the leader. Both accept writes and the data becomes different. To avoid it, a node needs votes from the majority (a quorum) to be leader.

## Remember
Writes to the leader, reads from the followers. Followers can be a little behind.

# cap-theorem | CAP Theorem
> When the network between your machines breaks, you must choose: give a correct answer or give an answer at all.

## Think of it like this
Two people sell tickets for the same show in two shops, and they call each other after every sale. Now the phone line is dead and one seat is left. A customer comes. Either you say "sorry, I cannot sell now" (correct, but not available), or you sell the seat and hope the other shop did not sell it too (available, but maybe wrong).

@anim 1

## The three letters
- **C, Consistency**: every read sees the newest write, on every node.
- **A, Availability**: every working node gives an answer, not an error.
- **P, Partition tolerance**: the system continues when the network between nodes is broken.

People say "choose 2 of 3". That is a little wrong. Networks **do** break, so you cannot say no to P. The real question is: **during a partition, do you choose C or A?**

| | CP | AP |
|---|---|---|
| During the break | Refuses some requests | Always answers, maybe with old data |
| Good for | Payments, locks, stock of the last item | Likes, feeds, shopping carts |
| Examples | ZooKeeper, etcd, HBase | Cassandra, DynamoDB (default settings) |

Some databases let you choose per request. In Cassandra you can ask "wait for one copy" or "wait for the majority".

## PACELC: the missing half
CAP speaks only about the broken network. PACELC adds the normal day: **E**lse, when everything is fine, you still choose between **L**atency (fast) and **C**onsistency (wait for all copies).

## Common mistakes
- Saying "our database is CA". A system on many machines cannot ignore partitions. Only a single machine is "CA", and that is not a distributed system.
- Mixing up the C of CAP with the C of ACID. In ACID it means "the data follows all rules". In CAP it means "all copies show the same newest value".

## Interview questions
Q: Explain the CAP theorem in simple words.
A: In a distributed system the network can break. While it is broken, a node must either refuse requests to stay correct (CP), or answer with maybe old data to stay available (AP). It cannot do both.
Q: Would you choose CP or AP for a payment system? And for Instagram likes?
A: CP for payments, because a wrong balance is worse than "please try again". AP for likes, because nobody is hurt by an old number for a few seconds.
Q: Is CAP also important when the network is fine?
A: Then you can have both consistency and availability. But there is still a trade-off with speed: waiting for all copies is slower. This is what PACELC describes.

## Remember
P is not a choice. When the network breaks: CP says "sorry, try later", AP says "here is what I know".

# consistency-models | Consistency Models
> A consistency model is a promise about how fresh your data is when you read it.

## Think of it like this
You change your phone number. **Strong**: you wait until every friend has saved the new number, and only then the change counts. **Eventual**: you post the number in the group, and sooner or later all friends have it. In between, somebody may call the old number.

@anim 1

## The main models, from strict to relaxed
| Model | The promise | Example |
|---|---|---|
| Strong (linearizable) | After a write, everybody reads the new value | Bank balance, last seat |
| Read-your-writes | You always see your own changes | Your profile picture |
| Monotonic reads | You never go back in time | A chat does not lose messages on reload |
| Causal | Cause comes before effect | A reply never appears before its question |
| Eventual | All copies become equal, some time later | Like counter, DNS |

Strong is the easiest for programmers, because it behaves like one single machine. But it is slower, and it can refuse to work when the network has a problem.

## Quorum: choose your own strength
Imagine **N** copies. A write waits for **W** copies. A read asks **R** copies. The rule:

**If R + W > N, a read always meets at least one copy with the newest value.**

With N = 3, W = 2, R = 2: 2 + 2 = 4, which is more than 3. So reads are fresh, and one node may be down.
With N = 3, W = 1, R = 1: very fast, but a read can be old.

## A real example
In an online shop:
- **Payment and stock**: strong.
- **"You added a review"**: read-your-writes, so the author sees it immediately.
- **Number of views**: eventual.

One system can use different models for different data. That is a very good point to say in an interview.

## Interview questions
Q: What is eventual consistency?
A: If nobody writes any more, all copies will have the same value after some time. Until then different users may see different values. In return the system is faster and more available.
Q: What does R + W > N mean?
A: N is the number of copies, W the copies that confirm a write, R the copies that are asked in a read. If R + W is bigger than N, the two groups always share at least one node, so the read finds the newest value.
Q: A user edits a post and does not see the change. What is wrong?
A: The read went to a follower that is behind. The system needs read-your-writes consistency, for example by reading from the leader for this user for a short time after the write.

## Remember
Strong = always fresh, but slower. Eventual = fast, but maybe old. Choose per kind of data.

# consistent-hashing | Consistent Hashing
> A way to share keys between servers so that adding or removing one server moves only a few keys.

## Think of it like this
Children sit around a round table and each one takes the sweets on their left until the next child. If one more child sits down, only the neighbour gives some sweets away. All other children keep theirs.

First, why the simple way is a problem:

@anim 1

With `hash(key) % N`, the result depends on N. If N changes from 3 to 4, almost every key gets a new home. For a cache this is a disaster: nearly everything is a miss at the same moment, and the database gets the full traffic.

@anim 2

## How it works
1. Imagine a circle with numbers from 0 to 2³²−1.
2. Put every **server** on it at the position `hash(server name)`.
3. Put every **key** on it at the position `hash(key)`.
4. The owner of a key is the **first server clockwise**.

When a server is added or removed, only the keys between it and the server before it change. That is about **1/N** of all keys.

**Virtual nodes:** with only 3 points on the ring, one server can get a very big piece. So each real server gets, for example, 150 points (A#1, A#2, …). The pieces become small and mixed, and the load is even. When a server dies, its work spreads over all others, not only over one neighbour.

```java The ring is just a sorted map
class HashRing {
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private static final int VIRTUAL = 150;

    void add(String server) {
        for (int i = 0; i < VIRTUAL; i++) ring.put(hash(server + "#" + i), server);
    }
    void remove(String server) {
        for (int i = 0; i < VIRTUAL; i++) ring.remove(hash(server + "#" + i));
    }
    String ownerOf(String key) {
        var next = ring.ceilingEntry(hash(key));         // first server clockwise
        return (next != null ? next : ring.firstEntry()).getValue(); // wrap around
    }
}
```

## Where it is used
Amazon's Dynamo and Cassandra (which node stores a row), Memcached clients (which server has the key), and load balancers that want the same user on the same server.

## Interview questions
Q: What problem does consistent hashing solve?
A: With hash % N, changing the number of servers moves almost all keys. With consistent hashing only about 1/N of the keys move, so a cache stays warm and little data must be copied.
Q: Why do we need virtual nodes?
A: With few points on the ring the pieces have very different sizes. Many virtual points per server make the load even. Also, when a server fails, its keys are shared between all remaining servers.
Q: Which Java data structure would you use for the ring?
A: A `TreeMap`. `ceilingEntry(hash)` finds the next server clockwise in O(log n). If it returns null, I wrap around with `firstEntry()`.

## Remember
Servers and keys on one circle. Walk clockwise to the first server. One change moves only about 1/N of the keys.

# message-queues | Message Queues
> A queue is a waiting line between two services: one drops messages in, the other takes them out when it has time.

## Think of it like this
At a coffee shop the cashier does not make your coffee. They write your order on a cup and put it in a line. The cashier can serve the next guest immediately, and the barista works through the line at their own speed.

@anim 1

## How it works
- **Producer**: puts messages in, for example the order service.
- **Queue / broker**: stores them safely, for example RabbitMQ, Amazon SQS, Kafka.
- **Consumer**: takes them out and does the work, for example the email service.
- **ACK**: the consumer says "done". Without an ACK, the message is delivered again.

## Why we use queues
1. **Faster answers**: the user does not wait for slow work.
2. **Protection from peaks**: 10,000 orders in one minute wait in line and do not kill the email service.
3. **Independence**: if the consumer is down, messages wait. Nothing is lost.
4. **Easy scaling**: is the line too long? Start more consumers.

## Delivery promises
| Promise | Meaning | Risk |
|---|---|---|
| At most once | Send and forget | A message can be lost |
| At least once | Repeat until there is an ACK | A message can come twice |
| Exactly once | Every message counts one time | Hard, only in special setups |

Most systems use **at least once**. So the consumer must be **idempotent**: handling the same message twice must not hurt. For example, save the message id and skip it if you have seen it before.

**Dead letter queue (DLQ):** a message that fails, say, 5 times goes to a separate queue. A person can look at it later, and it does not block the others.

## Queue or Kafka?
In a classic queue a message is **deleted** after it is processed, and one consumer gets it. Kafka is a **log**: messages stay for days, and many different services can read the same messages, each at its own position.

## Interview questions
Q: Why would you put a message queue between two services?
A: So the first service can answer quickly and does not depend on the speed or health of the second one. The queue also absorbs traffic peaks, and I can add consumers to work faster.
Q: A message is processed twice. Why, and how do you handle it?
A: The consumer finished the work but crashed before the ACK, so the queue delivered the message again. I make the consumer idempotent, for example by storing processed message ids in the same transaction as the work.
Q: What is a dead letter queue?
A: A separate queue for messages that failed too many times. It keeps the main queue moving, and we can check and repair the bad messages later.

## Remember
Drop the message, answer the user, do the work later. Expect duplicates and make the consumer idempotent.
