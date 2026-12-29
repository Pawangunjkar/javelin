# file-system-hierarchy | File System Hierarchy
> "Disk full" has four different reasons. Know how to tell them apart within one minute.

## Used space without files
@anim 1

## Four kinds of full
| Sign | Reason | Repair |
|---|---|---|
| `df` full, `du` small | Deleted files that are still open | `lsof +L1`, restart or empty through `/proc` |
| `df -i` at 100% | No inodes, millions of tiny files | Delete, or a file system like XFS |
| Only normal users get the error | 5% reserved for root (ext4) | `tune2fs -m 1` on data disks |
| `du` and `df` differ after mounting | Files hidden **under** a mount point | `mount --bind / /mnt` and look there |

## Folders that seniors use
- `/proc/PID/`: `fd`, `environ`, `limits`, `status`, `cwd` of each process.
- `/sys/fs/cgroup/`: limits and use of containers.
- `/run`: in memory, empty after a reboot. `/tmp` is often in memory too, so big files there use RAM.
- `/etc` belongs into Git or into a tool like Ansible.
- `/var/lib/docker` or `/var/lib/containerd`: give it an own disk, so that images cannot fill the root.

## Containers
Each write in the container goes into a thin layer on top (overlayfs) and is lost at the end. The first change of a large file copies it **completely**. So databases need a volume. Logs that go into files inside a container fill the node, and Kubernetes throws the pod out (`ephemeral-storage`).

## Interview questions
Q: How do you stop logs from filling the disk?
A: Write to stdout and let the platform rotate. On classic servers: logrotate with a size limit, `SystemMaxUse=` for journald, an own partition for logs, and an alarm at 80% that also looks at the trend.
Q: What is an inode?
A: The entry for a file: owner, rights, times, size, and where the blocks are. The name is **not** in it. The name is in the folder. That is why one file can have several names, and an open file can live without any.
Q: Read-only root file system in a container: what breaks?
A: Everything that writes to `/tmp`, logs, or caches. I give an `emptyDir` for these places. The gain: an attacker cannot store tools there.

## Remember
`df`, `df -i`, `lsof +L1`. Name and file are two things. Write only into volumes.

# ls-cd-pwd | ls · cd · pwd
> Simple commands, with precise answers: which inode, which time, which real place?

## Links, inodes and real places
@anim 1

## Three times, and one more
| Time | Changes when |
|---|---|
| `mtime` | The content changes. Can be set with `touch -d` |
| `ctime` | Content, rights, owner or name change. Cannot be set |
| `atime` | Read. With `relatime` only about once a day |
| `birth` | Created (`stat`, not on every file system) |

After a break-in, compare: `mtime` old, but `ctime` from last night? Then somebody faked it.

## Releases with a link
```bash Switch atomically, go back in a second
ln -s /opt/app/releases/2026-12-29 /opt/app/current.new
mv -T /opt/app/current.new /opt/app/current       # rename = one step
# ln -sfn deletes first and creates then: a tiny gap without a link
systemctl restart shop                             # the old process still has the old folder
```

## Faster at the keyboard
`cd -` goes back, `pushd` and `popd` keep a stack, `Ctrl-R` searches the history (`fzf` makes it great), `ls -lhtr` shows the newest at the bottom, and `ls -d */` only folders.

## Never read ls in a script
Names can have spaces and even line breaks. Use `for f in *.log` with quotes, or `find -print0`.

## Interview questions
Q: Hard link or symbolic link?
A: A hard link is a second name for the same inode, only within one file system and not for folders. A symbolic link is a small file with a path, and it can be broken. Backups with `rsync --link-dest` use hard links: each day looks complete, but only changed files use space.
Q: `ls` hangs. What can it be?
A: A dead network drive, NFS. `ls` waits in state D. `mount` and `cat /proc/mounts` still work. Or a giant folder. Then I use `ls -U`.
Q: "Stale file handle"?
A: On NFS, the file or folder was replaced on the server while I had it open. `cd` out and in again, or mount again.

## Remember
`stat`, `readlink -f`, `mv -T` for the link. ctime tells the truth.

# cp-mv-rm | cp · mv · rm
> Every safe write in Linux is the same pattern: write next to it, fsync, rename.

## Atomic replace
@anim 1

## In Java
```java Never overwrite a file that others read
Path tmp = Files.createTempFile(target.getParent(), ".cfg", ".tmp");   // same file system!
try (FileChannel ch = FileChannel.open(tmp, WRITE)) {
    ch.write(ByteBuffer.wrap(bytes));                                  // loop for big data
    ch.force(true);                                                    // fsync
}
Files.move(tmp, target, ATOMIC_MOVE, REPLACE_EXISTING);
```

After a power loss, the rename itself can also be lost. Databases therefore call `fsync` on the **folder** too.

## Copy like a professional
| Task | Command |
|---|---|
| Copy with all rights, links, times | `cp -a` |
| Large copy with a restart | `rsync -aHAX --info=progress2 --partial` |
| Copy without using space (XFS, Btrfs) | `cp --reflink=auto` |
| Move many files to another server | `tar cf - dir \| zstd \| ssh host 'zstd -d \| tar xf -'` |
| rsync: contents or folder? | `src/` = contents, `src` = the folder |

`rsync --delete` with an empty source (disk not mounted!) empties your backup. Check first that a marker file exists.

## rm with a net
- `rm -rf "${DIR:?}/"*` stops when the variable is empty.
- First `mv` to a trash folder, delete a week later.
- `chattr +i file`: not even root can delete it, until `chattr -i`.
- Deleting a 500 GB file blocks some file systems for seconds. Shrink it in steps with `truncate`.

## Interview questions
Q: Somebody deleted a log or a database file, but the process is still running. Can you rescue it?
A: Yes. `ls -l /proc/PID/fd` shows it as deleted, and `cp /proc/PID/fd/7 /safe/place` copies it. Do not stop the process before.
Q: A ConfigMap changed, but the pod does not see it. Why?
A: Mounted as a folder, Kubernetes switches a symbolic link, and it arrives after about a minute. Mounted with `subPath`, it **never** arrives. And the app must read it again.
Q: Why is copying a million small files so slow?
A: For each file: open, create, rights, close, and over the network a round trip. One tar stream does it in one go, or rsync several times in parallel.

## Remember
Temp, fsync, rename. `rsync -a` with care for the slash. `/proc/PID/fd` rescues files.

# mkdir-touch | mkdir · touch
> Between "does it exist?" and "create it" is a gap. Use operations that do both in one step.

## From touch to flock
@anim 1

## Check and act: the same bug everywhere
| Place | Race | One step |
|---|---|---|
| Shell | `[ -f x ] \|\| touch x` | `flock`, `mkdir`, `set -o noclobber` |
| Java | `if (!Files.exists(p)) Files.createFile(p)` | `CREATE_NEW` and catch the exception |
| SQL | SELECT, then INSERT | Unique constraint |
| Redis | GET, then SET | `SET key v NX PX 30000` |

A lock with `flock` works on **one** machine. For several machines you need a database or etcd, and a fencing token.

## Inside a script
```bash The usual start of a job that may run only once
exec 9>/run/lock/backup.lock
flock -n 9 || { echo "already running"; exit 0; }
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
```

## umask
New files get 666 minus umask, folders 777 minus umask. With `022`: 644 and 755. For services use `027`, in systemd `UMask=0027`. "My colleague cannot write into the shared folder": set the setgid bit (`chmod g+s`), so new files get the group of the folder.

## touch in practice
`touch -d '2 hours ago' mark` and `find -newer mark` finds what changed since then. `touch` on a file on a read-only disk shows quickly if it is writable: after disk errors, Linux often mounts a disk as read-only.

## Interview questions
Q: Why are fixed names in `/tmp` dangerous?
A: Everybody can write there. An attacker creates `/tmp/report.txt` as a link to a file of root, and the root script overwrites it. So `mktemp`, or in systemd `PrivateTmp=yes`.
Q: What happens to a lock when the server crashes?
A: `flock` lives in the kernel, so it is gone. A lock file or folder stays. Then you need the PID inside, and a check if this process still lives, and also that is a race.
Q: 10 million files in one folder: good or bad?
A: Creating works, but listing, backup and delete are slow. I split by hash: `ab/cd/abcd1234.pdf`, or better, use object storage.

## Remember
One atomic step and never check first. `flock` and `mktemp`. setgid for shared folders.

# cat-less-head-tail | cat · less · head · tail
> The first ten minutes of an incident are reading logs. Do it in streams, by time window, and count before you read.

## A log bigger than the memory
@anim 1

## Small recipes
| Question | Command |
|---|---|
| Errors per minute | `grep ERROR app.log \| cut -c1-16 \| uniq -c` |
| Slowest requests | `awk '$NF>1000 {print $NF, $7}' access.log \| sort -rn \| head` |
| Requests per IP | `awk '{print $1}' access.log \| sort \| uniq -c \| sort -rn \| head` |
| p99 of the last column | `awk '{print $NF}' f \| sort -n \| awk '{a[NR]=$1} END {print a[int(NR*.99)]}'` |
| Jump into the middle | `less +50% app.log`, `less +/ERROR app.log` |
| Service log by time | `journalctl -u shop --since '13:40' --until '13:45'` |

`less +F` follows like tail. Ctrl-C stops, you can search, and `F` goes on.

## Rotation
- **create** (default): rename the old file, and the app must open a new one (signal). If not, it writes into the renamed one for ever.
- **copytruncate:** copy, then empty. Works without a signal, but lines between both steps are lost.
- Logback rotates itself. Do not let logrotate work on the same file.

## Logs for machines
JSON, one line per event, with `traceId`, `orderId`, `level`, and UTC time. Then a tool like Loki or Elasticsearch finds it across 50 pods. Never log passwords, tokens or complete cards: masking belongs into the logger.

## Interview questions
Q: Logging makes the app slow. How can that be?
A: Synchronous writing waits for the disk or for a full pipe. If the log collector hangs, `stdout` blocks, and all threads stand still. I use an async appender with a limited queue, and decide what is dropped when it is full.
Q: `cat file | grep x`: is this bad?
A: Useless, but harmless. `grep x file` saves a process and can skip in the file. What is really bad: `cat` for a binary file on the terminal, or a full file into a variable.
Q: How do you see what a process writes without its log?
A: `strace -f -e trace=write -s 200 -p PID`. It slows the process down, so only for seconds. Gentler with eBPF tools.

## Remember
Count, then read. `tail -F`, `less`, awk with exit, `jq` for JSON.

# permissions-chmod | Permissions (chmod)
> Permission denied has five levels: the path, the bits, the ACL, SELinux and capabilities. Go through them in this order.

## The whole path counts
@anim 1

## Beyond rwx
| Level | See | Set |
|---|---|---|
| Bits | `stat -c %A` | `chmod` |
| ACL (a `+` in `ls -l`) | `getfacl` | `setfacl -m u:nginx:rx` |
| SELinux / AppArmor | `ls -Z`, `ausearch -m avc` | `restorecon`, profile |
| Capabilities | `getcap`, `getpcaps PID` | `setcap` |
| Mount options | `findmnt` | `noexec`, `nosuid`, `ro` |

## Capabilities: root in slices
Port 443 without root: `setcap cap_net_bind_service=+ep /usr/bin/app`, or in systemd `AmbientCapabilities=CAP_NET_BIND_SERVICE`. In containers, drop all and add what is missing:

```yaml A pod as closed as possible
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false        # setuid programs do not help an attacker any more
  readOnlyRootFilesystem: true
  capabilities: { drop: [ALL] }
  seccompProfile: { type: RuntimeDefault }
```

## Details that surprise
- Delete a file: you need `w` and `x` on the **folder**, not on the file. The sticky bit (`/tmp`, 1777) limits it to the owner.
- `chmod -R 755` makes every file executable. Use `chmod -R u=rwX,go=rX`: the big X counts only for folders.
- The rights are checked in the order owner, group, others, and the first fit counts. An owner with `---` has no access, even when others have `r`.
- setuid does not work on scripts.

## Interview questions
Q: `chmod 777` solved it. Why do you not accept that?
A: Now any hacked service can change this file, and we do not know the real reason. I find out who needs which right with `namei -l` and `sudo -u`, and give exactly this.
Q: The rights are checked at opening. What follows from that?
A: A process that has a file open keeps its access after `chmod 000`. After removing rights, the process must be restarted.
Q: How does `sudo` become root, if I start it as a normal user?
A: It has the setuid bit and belongs to root. So it runs as root from the start and decides itself, by its rules, if I may go on. A bug in it is therefore critical.

## Remember
`namei -l`, ACL and not 777, `restorecon`, drop ALL capabilities.

# ownership-chown | Ownership (chown)
> The kernel compares numbers and not names. Nearly all volume problems with containers come from this one sentence.

## The same number, two worlds
@anim 1

## A clean Dockerfile
```dockerfile Fixed number, and no chown layer
FROM eclipse-temurin:21-jre
RUN useradd --system --uid 10001 --no-create-home app
COPY --chown=10001:10001 target/app.jar /app/app.jar
USER 10001                       # the number, so that runAsNonRoot can check it
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
```

`RUN chown -R` in its own line copies all files into a second layer, so the image doubles in size. `COPY --chown` does not.

## Where numbers bite
| Situation | Problem | Solution |
|---|---|---|
| Docker on the laptop writes into the project | Files belong to root | `--user $(id -u):$(id -g)` |
| NFS | Number 1000 is another person on each machine | Common directory (LDAP), or `all_squash` |
| `root_squash` | root of the client is `nobody` on the server | Wanted. Write as the right user |
| Restored backup | Other numbers on the new server | `rsync --numeric-ids`, same numbers by Ansible |
| tar as root | Restores strange owners | `--no-same-owner` |

## chown is dangerous
- `chown -R app /` by a typing error breaks sudo and ssh. `chown` also deletes the setuid bit.
- With `-R` and links: `-h` changes the link itself, `-L` follows. In folders of other users, an attacker can use links to get files of root.

## Interview questions
Q: A pod with a volume of 2 TB needs 20 minutes to start. Why?
A: `fsGroup` changes the group of every file at each mount. With `fsGroupChangePolicy: OnRootMismatch` it happens only when the top folder is wrong. Some CSI drivers do it by a mount option without touching files.
Q: OpenShift starts my image, and it cannot write. Why?
A: OpenShift takes a random number per project, always with group 0. So files must belong to group 0 with the same rights as for the owner: `chgrp -R 0 /app && chmod -R g=u /app`.
Q: What do user namespaces change?
A: Root in the container is mapped to a powerless number on the host. If somebody breaks out, they are nobody. In Kubernetes: `hostUsers: false`.

## Remember
Fixed numeric user, `COPY --chown`, `fsGroup` with OnRootMismatch, numbers and not names.

# users-and-groups | Users & Groups
> The question in an audit is not "who is an administrator". It is "who can become one, by any way".

## Ways to root
@anim 1

## Quiet ways to become root
| Right | Why it is root |
|---|---|
| Group `docker`, `lxd` | Mount the host disk |
| Group `disk` | Read the raw device |
| sudo for `vim`, `less`, `find`, `awk`, `tar`, `git` | They can start a shell (see GTFOBins) |
| sudo for a script that the user can write | They write what they want |
| Write access to a unit file or a cron script | root runs it |
| `ALL, !/bin/su` | Copy the program under another name |

## A good sudo rule
```bash /etc/sudoers.d/deploy, always edited with visudo -f
Cmnd_Alias SHOP = /usr/bin/systemctl restart shop, /usr/bin/systemctl status shop
%deploy ALL=(root) NOPASSWD: SHOP
Defaults:%deploy log_output, !requiretty
Defaults use_pty, timestamp_timeout=5
```

Full paths, no star. `systemctl status` opens `less`, and a shell from there. Modern sudo with `NOEXEC:` stops it, or set `SYSTEMD_PAGER=cat`.

## People and machines
- People: central login (SSO, LDAP with SSSD), MFA, and an own account for each. Never a shared `admin`.
- Somebody leaves: disable in **one** place, end running sessions (`loginctl terminate-user`), and check keys, tokens, cron jobs.
- Services: own user without a shell, or `DynamicUser=yes` in systemd. Then the user exists only while the service runs.

## Interview questions
Q: A new group does not work, although `id asha` shows it.
A: `id asha` reads the database. The running session has the old list, `id` without a name shows it. A new login helps, or `newgrp`. A service must be restarted.
Q: How do you find out what somebody did as root?
A: `sudo` logs commands, but not what happens in a shell opened by it. `auditd` records program starts with the original login (`auid`), also after `sudo`. The logs must go to another server at once, because root can delete local ones.
Q: PAM: what is it for?
A: Modules for login: password, MFA, limits, creating the home folder. If a limit in `limits.conf` does not count for a service, the reason is that systemd services do not go through PAM. There I use `LimitNOFILE`.

## Remember
docker = root, vim with sudo = root. Own accounts, small rules, logs on another machine.

# grep | grep
> At large scale, speed comes from three things: fixed text, less data and all cores.

## Fast and exact
@anim 1

## How fast? (10 GB, one hit)
| Command | Time, about |
|---|---|
| `grep -i 'x.*y'` in UTF-8 | 60 s and more |
| `grep 'text'` | 10 s |
| `LC_ALL=C grep -F 'text'` | 5 s |
| `rg -F 'text'` | 1 to 2 s with many cores |
| Index (Loki, Elasticsearch) | Under 1 s, but you pay when writing |

The numbers depend on the disk. What is not in the page cache must be read first.

## Forms that save time
```bash For everyday work
grep -c ERROR *.log                              # hits per file
grep -v -e DEBUG -e healthcheck app.log          # remove noise
grep -F -f ids.txt orders.csv                    # 10,000 search words at once
grep -Pzo '(?s)BEGIN.*?END' file                 # over several lines
git grep -n 'TODO' $(git rev-list --all -- src | head -50)   # also in old versions
git log -S 'maxRetries' --oneline                # which commit added or removed this text?
```

## In scripts
Exit code: 0 = found, 1 = not found, 2 = error. With `set -e` write `grep -q x f || true`. And `ps aux | grep java` finds itself. Take `pgrep -af java`.

## Interview questions
Q: Search a stack trace over several services.
A: With a trace id that all services log and hand on in the `traceparent` header. Then it is one search in the log system. If there is no id, I narrow it by time, user or order number, and note: add the trace id.
Q: Why is `grep -F -f` with 10,000 words still fast?
A: It uses Aho-Corasick, all words in one automaton, and goes once through the text. A loop with 10,000 greps would read the file 10,000 times.
Q: Find secrets in a repository.
A: Not by grep alone. Tools like gitleaks know the forms and go through the history. A found secret counts as stolen: change it first, and clean the history afterwards.

## Remember
`-F`, `LC_ALL=C`, `rg`, exit code 1, `git log -S`.

# find | find
> find is a small program that is read from left to right. The order decides if you delete old files or all files.

## A million files
@anim 1

## Fast and safe
| Need | Use |
|---|---|
| Stay on this disk | `-xdev` |
| Do not go into a folder | `-path ./node_modules -prune -o -name '*.ts' -print` |
| Many files per call | `-exec cmd {} +` and not `\;` |
| Names with spaces | `-print0 \| xargs -0` |
| Parallel | `xargs -P 8 -n 50` |
| Own output | `-printf '%T@ %s %p\n'` |

`{} \;` starts one process per file. For a million files, that is an hour, `+` needs seconds.

**`-mtime +30`** counts full days: 31 days and older. For exact limits: `! -newermt '2026-11-29'`.

```bash The questions you will really have
find / -xdev -type f -size +1G -printf '%s %p\n' 2>/dev/null | sort -rn | head        # biggest files
find /etc -newermt '2026-12-29 13:00' ! -newermt '2026-12-29 14:00'                   # changed in this hour
find . -type f -printf '%h\n' | sort | uniq -c | sort -rn | head                       # folders with most files
find . -type f -exec sha256sum {} + | sort | uniq -w64 -D                              # double files
```

## When find is the wrong tool
Walking through 50 million files takes hours and cleans the page cache. Then: systemd-tmpfiles with an age, names with a date so that a whole folder can go, or object storage with lifecycle rules.

## Interview questions
Q: A cleanup job makes the database slow at night. What do you do?
A: It fights for the disk and for the cache. `ionice -c3` helps only with some schedulers, so I also limit it with systemd (`IOReadBandwidthMax`) or make pauses. Better: delete whole day folders.
Q: How can `find ... -exec rm` in a folder of other users be dangerous?
A: Between finding and deleting, an attacker can replace a folder with a link. `-delete` and `-execdir` work relative to the folder and are safer.
Q: `xargs` with an empty input?
A: GNU xargs runs the command once without arguments. With `-r` it does not. With `rm` harmless, with `ls` or `kill` surprising.

## Remember
Print first, delete last. `-print0`, `-exec +`, `-xdev`, `-prune`.

# pipes-and-redirection | Pipes & Redirection
> A pipe gives you parallel work, constant memory and backpressure for free. It only hides errors, if you allow it.

## The buffer between programs
@anim 1

## A backup you can trust
```bash Stream, check, then rename
set -euo pipefail
pg_dump -Fc shop | zstd -T0 | aws s3 cp - "s3://bk/shop-$(date +%F).dump.zst.part"
aws s3 mv "s3://bk/shop-$(date +%F).dump.zst.part" "s3://bk/shop-$(date +%F).dump.zst"
# no local disk is used, and a broken dump never gets the final name
```

`"${PIPESTATUS[@]}"` shows the result of each part of the last pipe.

## Redirections
| Form | Effect |
|---|---|
| `> f 2>&1` or `&> f` | Both into the file |
| `2>&1 >f` | Errors to the screen, output into the file |
| `sudo echo x > /etc/f` | **Fails:** your own shell opens the file. `echo x \| sudo tee /etc/f` |
| `cmd < f > f` | The file is empty before it is read. Use `sponge` or a temp file |
| `cmd \| while read x; do n=$((n+1)); done` | `n` is lost, because the loop runs in a child. Use `done < <(cmd)` |

## The same idea elsewhere
Reactive streams, Kafka consumers, Go channels, TCP windows: a small limited buffer, and the writer waits. If a buffer has no limit, it is a memory leak that only waits for a slow day.

**Broken pipe in Java:** the client went away while you were writing. Normal at small numbers. If there are many, your answers are too slow.

## Interview questions
Q: How does a program know that nobody reads any more?
A: The kernel sends SIGPIPE at the next write, and the default is to end. If the signal is ignored, as in Java, `write` gives the error EPIPE, "Broken pipe".
Q: A pipe is slow, but no process uses 100% CPU.
A: `pv` between the parts shows the rate. Often one part waits for disk or network. Or the program writes its output only in blocks of 4 KB, because it is no terminal: `stdbuf -oL`.
Q: Sort 100 GB on a machine with 16 GB?
A: `LC_ALL=C sort -S 8G --parallel=8 -T /fast/tmp`. It sorts parts, writes them to disk, and merges them: an external merge sort.

## Remember
`pipefail`, output then `2>&1`, `tee` with sudo, limited buffers everywhere.

# processes | Processes (ps · top)
> A high load is a question and not an answer. Is it CPU, disk, a lock, or a limit of the container?

## Load without CPU
@anim 1

## The first 60 seconds on a sick server
| Command | You see |
|---|---|
| `uptime` | Is the load going up or down? (1, 5, 15 min) |
| `dmesg -T \| tail` | OOM, disk errors |
| `vmstat 1` | `r` over the number of cores: CPU. `b`, `wa`: disk. `si`, `so`: swapping |
| `mpstat -P ALL 1` | One core at 100%: a single hot thread |
| `iostat -xz 1` | `await` and queue per disk |
| `free -m` | Only "available" counts |
| `sar -n DEV 1` | Network |
| `cat /proc/pressure/{cpu,io,memory}` | PSI: how much time is lost by waiting |

`st` (steal) in `top` on a VM: the neighbour takes your CPU, or your credits are empty.

## Java in a container
```bash What does the JVM see, and where is the memory?
java -XshowSettings:system -version | head            # CPUs and memory from the cgroup
jcmd 1 VM.native_memory summary                       # needs -XX:NativeMemoryTracking=summary
jcmd 1 Thread.print > dump1.txt; sleep 5; jcmd 1 Thread.print > dump2.txt
```

RSS = heap + metaspace + threads (up to 1 MB each) + direct buffers + code cache. With `-Xmx` equal to the container limit, the kernel **will** kill it. Plan with 70 to 75%.

`OutOfMemoryError` comes from Java, and you get a heap dump. `OOMKilled` (137) comes from the kernel, and there is nothing. These are two different problems.

The `nid` in the thread dump is the thread number of Linux. Newer JDKs print it as a normal number, older ones as hex (`printf '%x' 4177`).

## Interview questions
Q: Why can nobody kill a process in state D?
A: It waits inside the kernel for a device, and signals are only seen when it comes back. Repair the cause: the NFS server or the disk. Sometimes only a reboot helps.
Q: Zombies: a problem?
A: They use no memory, only an entry in the process table. Many of them show a parent that does not collect its children. I repair or restart the parent, because a zombie cannot be killed.
Q: How do you find out what a process is doing right now?
A: Java: several thread dumps, or async-profiler as a flame graph. General: `perf top -p`, `strace -c -p`, and `cat /proc/PID/wchan`.

## Remember
`vmstat` first, D means disk or network drive, PSI, RSS is more than the heap.

# kill-and-signals | kill & Signals
> A clean end is a feature. Test it like every other feature, because it runs with every deploy.

## Process number 1
@anim 1

## Signals that matter
| Signal | Number | Java and nginx |
|---|---|---|
| SIGTERM | 15 | Shutdown hooks run |
| SIGINT | 2 | Same, from Ctrl-C |
| SIGKILL | 9 | Nobody is asked. No hooks, no flush |
| SIGQUIT | 3 | Java: thread dump. nginx: finish requests, then end |
| SIGHUP | 1 | nginx, sshd: read the config again |
| SIGSTOP / SIGCONT | 19 / 18 | Freeze and go on, good for tests of failures |

Exit code = 128 + number: 137 is KILL (often OOM), 143 is TERM, 139 is a crash (SEGV).

## The order of a good shutdown
1. Readiness goes to "no", wait 5 to 10 seconds.
2. Take no new requests and no new messages.
3. Finish the running ones, with a limit.
4. Kafka: commit and leave the group, so that others take over at once.
5. Close pools, flush logs and traces.
6. End **before** the kill comes.

```java Own work must join in
@PreDestroy
void stop() throws InterruptedException {
    executor.shutdown();                                  // nothing new
    if (!executor.awaitTermination(20, SECONDS))
        executor.shutdownNow().forEach(this::saveForLater);  // interrupt, and keep the rest
}
```

And still: **design for kill -9**. Power can fail. Every job must be able to go on after a hard end: idempotent, with a saved position.

## Interview questions
Q: Each deploy gives a few 502 errors. How do you go on?
A: I check the order: is there a preStop pause, is graceful shutdown on, is the total time shorter than the grace period, is Java really process 1? Then I test it with constant load during a rollout.
Q: Why is `kill -9` as the first step bad?
A: Half written files, locks and temporary files stay, messages come twice, and the database sees broken connections. First 15, wait, take a thread dump with 3, and then 9.
Q: What may be in a signal handler in C?
A: Nearly nothing: only async-signal-safe functions, best only setting a flag. In Java, a shutdown hook is a normal thread, but it must be short and must not wait for a lock that may never come.

## Remember
Exec form, 143 good and 137 bad, pause, finish, close. And survive kill -9.

# package-managers | Package Managers
> Installing is easy. The work is: patch fast, know what runs, and build the same thing again tomorrow.

## A security patch
@anim 1

## From patching to replacing
| | Classic server | Image |
|---|---|---|
| Patch | `apt upgrade` on each one | Build a new image, roll out |
| Way back | Difficult | Old image |
| Drift between servers | Yes | No |
| Danger | Restart is forgotten | Base image is never renewed |

So: rebuild images **every week**, also without code changes. Otherwise old holes stay.

## A build that can be repeated
```dockerfile Pinned base, small, no cache
FROM eclipse-temurin:21-jre-noble@sha256:3f1c...        # digest and not only a tag
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl=8.5.* \
 && rm -rf /var/lib/apt/lists/*                         # same line, otherwise it stays in the layer
```

Renovate or Dependabot changes the digest by pull request, so you get pinned **and** fresh.

## Supply chain
- **SBOM** (`syft image`): a list of all that is inside. When the next Log4Shell comes, you search the lists and not the servers.
- **Scanner** (Trivy, Grype): block only what can be fixed and is reachable. 400 warnings without order are read by nobody.
- **Dependency confusion:** an internal package name exists publicly with a higher version. Use one internal repository as the only source.
- Sign images (cosign) and check it in the cluster.
- `curl | bash` runs what a server says today. Download, check the hash, read it, and then run it.

## Interview questions
Q: A critical CVE this evening. What are your steps?
A: Are we affected (SBOM), is it reachable from outside, is there a workaround (WAF, switch)? Then patch in the order of danger, restart, and **prove** it: which processes still have the old library? Then write down what slowed us down.
Q: Distroless or Alpine?
A: Distroless: no shell, few holes, debugging with `kubectl debug`. Alpine is small but uses musl, so there are differences in DNS and in native libraries. For Java, I take distroless or a slim Debian or Ubuntu image.
Q: apt says "held broken packages".
A: Versions do not fit together, often because of a foreign repository. `apt-cache policy PACKAGE` shows where each version comes from.

## Remember
Patch, restart, prove. Pinned digest plus automatic updates. SBOM before the next incident.

# environment-variables | Environment Variables
> The environment is a copy, made at the start of a process. This explains why a change does not arrive, and how secrets get out.

## Console against service
@anim 1

## Who reads what?
| Start | Files |
|---|---|
| Login (ssh) | `/etc/profile`, `~/.bash_profile` |
| New terminal window | `~/.bashrc` |
| `ssh host cmd` | Mostly only the top of `.bashrc` |
| cron | Nearly nothing: `PATH=/usr/bin:/bin` |
| systemd | Only `Environment=` and `EnvironmentFile=` |
| Docker | `ENV`, `-e`, `--env-file` (no quotes allowed there!) |

`EnvironmentFile` is not a shell script: no `export`, no `$(...)`.

## Order in Spring Boot
From strong to weak: command line → `SPRING_APPLICATION_JSON` → system properties → **environment** → `application-{profile}.yml` → `application.yml`. The variable `SPRING_DATASOURCE_URL` becomes `spring.datasource.url`. For lists: `MY_LIST_0_`.

Surprise: Kubernetes adds variables for each service. A service with the name `server` gives `SERVER_PORT=tcp://10.96.3.1:80`, and Spring cannot start. Set `enableServiceLinks: false`.

## Secrets
1. Not in Git, not in the image, not in the command line (`ps` shows it to all).
2. Variables: better, but they are in `/proc/PID/environ`, in `docker inspect`, in crash reports and in all child processes.
3. Files in memory (`/run/secrets`), by the CSI driver or the External Secrets Operator.
4. **Best: none at all.** Workload identity (IRSA, managed identity) gives short tokens that renew themselves.

```yaml Spring reads a folder of secret files
spring.config.import: optional:configtree:/run/secrets/
```

## Interview questions
Q: Change a log level without a restart?
A: The environment cannot be changed from outside. I use `/actuator/loggers` with POST, or a mounted config file with reload, or feature flags for business switches.
Q: The secret was rotated, but the app uses the old one.
A: A variable is read only at the start. So either restart the pods (a tool like Reloader does it), or read from a file again and renew the pool. For the change itself: two valid passwords for a short time.
Q: Twelve-factor says config in variables. Do you agree?
A: The idea is right: config separate from code. For secrets, I prefer files or identities, and for complex settings, a file with a check at the start. The app must refuse to start if something is missing.

## Remember
Copy at the start. systemd reads no bashrc. Fail early. Identities and not passwords.

# bash-scripting | Bash Scripting
> Bash is great for 50 lines and dangerous at 500. Know its traps, and know when to change the language.

## What set -e does not catch
@anim 1

## A solid frame
```bash Copy this
#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit nullglob
trap 'echo "error in line $LINENO: $BASH_COMMAND" >&2' ERR
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT

retry() {                                            # retry 5 curl ...
    local max=$1 n=1; shift
    until "$@"; do
        (( n >= max )) && return 1
        sleep $(( (2 ** n) + RANDOM % 3 )); (( ++n ))
    done
}

main() {
    local version=${1:?usage: deploy.sh VERSION}
    retry 5 curl -fsS --max-time 20 -o "$work/app.jar" "https://repo/app-$version.jar"
    echo "$(<"expected.sha256")  $work/app.jar" | sha256sum -c -
    install -m 640 -o app "$work/app.jar" /opt/app/app.jar.new
    mv /opt/app/app.jar.new /opt/app/app.jar
    systemctl restart shop
    retry 6 curl -fsS http://localhost:8080/actuator/health
}
main "$@"
```

`main "$@"` at the end: bash reads a script piece by piece. If the file changes while it runs, only a complete function is safe.

## Traps
| Code | Problem |
|---|---|
| `rm $file` | Spaces, stars. Always `"$file"` |
| `curl url` | A 500 is "success". Use `-f` |
| `(( n++ ))` with n = 0 | Result 0 means "false", so `set -e` ends the script |
| `cd dir; rm -rf *` | `cd` can fail. `cd dir && ...` |
| `ssh` in a `while read` loop | It eats the input. `ssh -n` |
| `eval "$x"` | Runs what a user writes |

## Interview questions
Q: When do you stop writing Bash?
A: Data structures, JSON with logic, parallel work with errors, or over 100 to 200 lines. Then Python or Go, or Java as a single file with `java Script.java`. Also when it needs tests, although `bats` exists for Bash.
Q: What does idempotent mean for a script?
A: Running it twice gives the same result as once. `mkdir -p`, `ln -sfn`, `install`, checking before adding a line. So after a crash in the middle, I simply start it again.
Q: How do you run a command on 200 servers?
A: Not in a loop by hand. Ansible with `serial: 10%` and a stop at the first errors. If I need it often, the servers should be replaced by images.

## Remember
`-Eeuo pipefail`, quotes, trap, retry with a pause, shellcheck in the pipeline.

# cron-jobs | cron Jobs
> A job that does not run makes no noise. So watch the success, not the errors.

## Silent failures
@anim 1

## Which tool?
| | cron | systemd timer | Kubernetes CronJob | Workflow (Airflow, Temporal) |
|---|---|---|---|---|
| Log | None | journal | Pod log | Yes, with history |
| Missed runs after downtime | Lost | `Persistent=true` | `startingDeadlineSeconds` | Catch-up |
| Parallel runs | Possible | No | `Forbid` | Configurable |
| Steps, retries | No | Little | Retry of the pod | **Yes** |
| Several servers | Twice! | Twice! | Once (nearly) | Once |

## In a Spring Boot app with 3 pods
`@Scheduled` runs in **every** pod. Use ShedLock, or a table with `FOR UPDATE SKIP LOCKED`:

```java One pod does it, and at most for 10 minutes
@Scheduled(cron = "0 30 2 * * *", zone = "UTC")
@SchedulerLock(name = "dailyInvoice", lockAtMostFor = "10m", lockAtLeastFor = "1m")
public void run() { invoices.createFor(LocalDate.now(UTC).minusDays(1)); }
```

If the job takes longer than 10 minutes, a second one starts. So the work itself must be safe too: a unique key on (customer, day).

## Good jobs
- **Pass the day as a parameter.** Then you can run last Tuesday again.
- Save the position, so a restart goes on in the middle.
- Send start, end, number of rows. "0 rows" can be an error as well.
- No jobs at exactly 00:00. Everybody does this.
- `@Scheduled` uses **one** thread by default. One hanging job stops all others.

## Interview questions
Q: A nightly job now needs 7 hours and will soon be too slow. What do you do?
A: Measure first, often it is row by row. Then batches, parallel by key range, and only changed data. In the end the question: why nightly? With events during the day, the big run disappears.
Q: Can a Kubernetes CronJob run twice?
A: Yes, the documentation says that in rare cases two jobs or none can be started. Therefore idempotent and with a lock, and `Forbid` is only a first help.
Q: How do you alarm for a missing run?
A: The job writes "last success" as a metric, and the alarm is `time() - last_success > 26h`. It also rings when the server is gone.

## Remember
UTC, flock, delay, idempotent by day, alarm on missing success.

# ssh | SSH
> Keys that never leave the laptop, certificates that end after hours, and at best no SSH at all.

## Jump, tunnel, sign
@anim 1

## A useful config
```text ~/.ssh/config
Host prod-*
    User deploy
    ProxyJump asha@bastion.example.com
    IdentityFile ~/.ssh/id_ed25519_prod
    IdentitiesOnly yes                 # do not offer all keys ("Too many authentication failures")
    ForwardAgent no                    # an admin there could use your keys
    ControlMaster auto                 # second login in 20 ms
    ControlPath ~/.ssh/cm-%r@%h:%p
    ControlPersist 10m
    ServerAliveInterval 30             # NAT does not forget the connection
```

## Three tunnels
| Option | Meaning | Example |
|---|---|---|
| `-L 5433:db:5432` | A remote port comes to me | Look into the database |
| `-R 9000:localhost:8080` | My port is offered there | Receive a webhook |
| `-D 1080` | SOCKS proxy | Browse in the private network |

They also go around firewalls. For companies: `AllowTcpForwarding` only where it is needed.

## Harden the server
`PermitRootLogin no`, `PasswordAuthentication no`, `AllowGroups ssh-users`, and only modern algorithms. Changing the port makes the logs quiet, but it is no protection. **Keep a second session open** while you change `sshd_config`, and test with `sshd -t`.

**Host key warning:** "REMOTE HOST IDENTIFICATION HAS CHANGED" means a new server, or somebody in the middle. Never switch the check off in scripts. Host certificates solve it for all servers at once.

## Interview questions
Q: Somebody leaves the company. 300 servers with `authorized_keys`. What now?
A: Today: search and delete with Ansible, and I am never sure to find all. So: certificates with a life of 8 hours after SSO. When the account is closed, there is no new certificate, and that is all.
Q: Is SSH needed in the cloud?
A: Often not. AWS Session Manager or a similar tool: no open port, login by IAM, each session recorded. For containers `kubectl debug`. Changes go through the pipeline, so SSH is only for emergencies, with an alarm.
Q: The key works, but `git push` from the server fails.
A: No key is there. Do not turn on agent forwarding for that. A deploy key with read rights only for this repository, or a short-lived token in the pipeline.

## Remember
ProxyJump and no forwarding of the agent, `IdentitiesOnly`, certificates, a second session open.

# curl-ping-netstat | curl · ping · netstat
> Go from the outside to the inside: phases, path, packets, sockets. Each tool answers exactly one question.

## Three seconds, found
@anim 1

## Which tool for which question?
| Question | Tool |
|---|---|
| Where is the time? | `curl -w` with the phases |
| Is the port open? | `nc -vz host 443`, `curl telnet://host:443` |
| Loss, and where? | `mtr -T -P 443` (TCP and not ICMP) |
| What is really on the wire? | `tcpdump -w x.pcap`, then Wireshark |
| Who has the port, which states? | `ss -ltnp`, `ss -tan state close-wait` |
| Sent again, window, RTT? | `ss -ti dst HOST` |
| Counters of the kernel | `nstat -az`, `ethtool -S eth0` |

**Ping** tells little today: many firewalls block it, and it uses another way than TCP. No ping does not mean dead.

## tcpdump in practice
```bash Small, safe in production
tcpdump -ni any -s 96 -G 60 -W 5 -w /tmp/cap-%H%M%S.pcap 'host 10.0.2.9 and port 5432'
# only headers (96 bytes), 5 files of 60 seconds, then stop
```

- SYN again and again with no answer: dropped on the way.
- SYN, then RST: nobody listens.
- RST in the middle after minutes of silence: a NAT or firewall forgot the connection.
- A long gap before the first answer packet: the application thinks.
- The content is personal data. Only with permission, and delete it afterwards.

## Steps in the time
The kernel repeats a lost SYN after 1, 3, 7, 15 seconds. Lost data after 200 ms and then double. The DNS resolver after 5 s. If your latency has hills at exactly these places, it is **loss** and not slow code.

## Interview questions
Q: curl is fast, and the Java app is slow for the same URL.
A: Differences: IPv6 is tried first, the proxy setting, DNS cache, no connection reuse, waiting for a free connection in the pool, or other headers. A thread dump during the wait shows which one.
Q: How do you test one server behind the balancer?
A: `--resolve host:443:IP`, so that SNI and the certificate are right. With only an `/etc/hosts` change you easily forget to undo it. `-H Host:` is not enough for HTTPS.
Q: Thousands of TIME_WAIT. A problem?
A: Only if ports run out for one target. Then connection reuse. `tcp_tw_recycle` was dangerous and does not exist any more.

## Remember
`curl -w`, `mtr -T`, `tcpdump`, `ss -ti`. Steps of 1, 3, 5 seconds mean loss.

# systemd-and-services | systemd & Services
> A good unit file is documentation, supervision and security in 25 lines.

## Why does it not start again?
@anim 1

## A unit for production
```ini /etc/systemd/system/shop.service
[Unit]
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=300
StartLimitBurst=10

[Service]
User=shop
EnvironmentFile=/etc/shop/env
ExecStart=/usr/bin/java -XX:MaxRAMPercentage=70 -jar /opt/app/app.jar
SuccessExitStatus=143
Restart=on-failure
RestartSec=5
TimeoutStopSec=45
MemoryMax=2G
LimitNOFILE=65535
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=/var/lib/shop

[Install]
WantedBy=multi-user.target
```

143 is the normal end of Java after SIGTERM. Without `SuccessExitStatus`, each stop looks like a failure.

## What the words mean
| Word | Meaning |
|---|---|
| `After=` | Only the order |
| `Requires=` / `Wants=` | Must / should also start. Without `After`, at the same time! |
| `Type=notify` | The service says itself when it is ready |
| `enable` / `start` | At boot / now |
| `mask` | Cannot be started at all |
| `edit` | Your changes in an extra file, safe at updates |

"After the database" does not mean "the database is ready". Your app must repeat the connection.

## journald
`journalctl -u shop --since -1h -p warning -o json-pretty`, `-k` for the kernel, `-b -1` for the boot before the crash. Over 10,000 lines in 30 seconds per service are **thrown away** by default, and you see "Suppressed N messages".

## Interview questions
Q: Restart=always and the app crashes each time. Good or bad?
A: Without a pause it is an endless loop that hits the database. `RestartSec` with a limit, in newer versions with `RestartSteps` a growing pause. And an alarm for restarts, otherwise nobody notices.
Q: How is this related to containers?
A: The same kernel tools: cgroups for limits, namespaces for a private view. `ProtectSystem` or `PrivateTmp` are parts of a container without an image. The kubelet itself is a systemd service.
Q: Boot takes three minutes.
A: `systemd-analyze blame` and `critical-chain`. Typical: waiting for a network drive or for `network-online`. I set `nofail` and `x-systemd.device-timeout` in fstab for drives that are not important.

## Remember
Limits, pause, 143, `ProtectSystem`, `journalctl -b -1`. The order is not readiness.
