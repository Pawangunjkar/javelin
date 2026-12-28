# pipes-and-redirection | Pipes & Redirection
> Connect small programs into a chain, and send the result into a file.

## Think of it like this
An assembly line. Each worker does one small thing and gives the piece to the next. Alone they are simple, together they build a car.

@anim 1

## The signs
| Sign | Meaning |
|---|---|
| `a \| b` | The output of a is the input of b |
| `> file` | Write into the file (old content is lost!) |
| `>> file` | Add at the end |
| `< file` | Read the input from the file |
| `2> file` | Only the errors |
| `> file 2>&1` | Everything into the file |
| `2>/dev/null` | Throw the errors away |
| `a && b` | b only if a was successful |
| `a \|\| b` | b only if a failed |

The order matters: `> all.txt 2>&1` is right. `2>&1 > all.txt` still shows the errors on the screen.

## A real example
Which 5 IP addresses call our website most often?

```bash Read it from left to right
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5
#  4821 203.0.113.7
#  1203 198.51.100.4
```

`awk` takes the first column, `sort` puts equal ones together, `uniq -c` counts, `sort -rn` puts the biggest on top, `head` takes five.

With **tee** you see the output and save it at the same time: `./build.sh | tee build.log`.

## Interview questions
Q: What is the difference between > and >>?
A: > overwrites the file, >> adds at the end.
Q: What does 2>&1 mean?
A: Send the error output (2) to the same place as the normal output (1).
Q: Why do you need sort before uniq?
A: uniq only compares neighbouring lines. So equal lines must stand together first.

## Remember
`|` to the next program, `>` into a file, `2>` errors. `sort | uniq -c | sort -rn` for every top list.

# processes | Processes (ps · top)
> A process is a program that is running. Each one has a number, the PID.

## Think of it like this
A recipe is a program. Cooking is the process. Two people can cook the same recipe at the same time: one program, two processes.

@anim 1

@anim 2

## What do the numbers mean?
- **%CPU** can be over 100: 100% is **one** core. 350% means 3.5 cores.
- **RES** (in top): the real memory in RAM. VIRT is much bigger and not important.
- **Load average** `3.92, 2.10, 1.05`: work in the last 1, 5 and 15 minutes. Compare it with the number of cores (`nproc`). 3.92 with 4 cores = just full. Here it is going **up**.
- **available** memory counts. "free" is always small, because Linux uses empty RAM as a cache.

## States
| Letter | Meaning |
|---|---|
| R | Running or ready |
| S | Sleeping, waits for work (normal) |
| D | Waits for the disk, cannot be stopped |
| T | Paused |
| Z | Zombie: finished, but the parent has not collected the result |

## Java uses 100% CPU: what now?
```bash From thread to line of code
top -H -p 1377              # which thread? for example 1402
printf '%x\n' 1402          # as hex: 57a
jstack 1377 | grep -A 15 'nid=0x57a'
```

Now you see the line of Java code that is running. In newer Java versions jstack can show `nid` as a decimal number, so look for 1402 too.

## Interview questions
Q: What is the difference between a process and a thread?
A: A process has its own memory. Threads live inside a process and share its memory.
Q: What is a zombie process?
A: It has finished, but the parent has not read its exit code. It uses no memory or CPU, only an entry in the process table. The fix is in the parent process.
Q: A server is slow. What do you look at first?
A: top for CPU, load and memory, df -h for the disk, then the logs of the process that stands out.

## Remember
`ps aux --sort=-%cpu | head`, `top`, `free -h`. 100% = one core.

# kill-and-signals | kill & Signals
> Signals are short messages to a process, for example "please stop".

## Think of it like this
The restaurant closes. SIGTERM: "Please finish your meal, we are closing." SIGKILL: the light goes out, and everybody is on the street, with the fork still in the hand.

@anim 1

## The signals you need
| Signal | Number | Meaning | Can the app react? |
|---|---|---|---|
| SIGHUP | 1 | Terminal closed. Many servers: read the config again | Yes |
| SIGINT | 2 | Ctrl + C | Yes |
| **SIGTERM** | 15 | Please stop (the default of `kill`) | Yes |
| **SIGKILL** | 9 | Stop at once | **No** |

```bash Stop something
kill 1377                 # politely
sleep 10; kill -0 1377    # is it still there?
kill -9 1377              # only if really needed
pkill -f shop.jar         # by name
```

## In your Java app
On SIGTERM the JVM runs the shutdown hooks. Spring Boot then finishes open requests (graceful shutdown), closes the database connections and stops. With `kill -9` nothing of this happens.

**Docker trap:** `ENTRYPOINT java -jar app.jar` (without brackets) starts a shell, and the shell does not pass SIGTERM on. After 10 seconds Docker kills the app hard. Write `ENTRYPOINT ["java", "-jar", "app.jar"]`.

## Exit codes
A process that ends by a signal has the code 128 + number: **137** = 128 + 9 (killed, very often out of memory), **143** = 128 + 15 (normal stop).

## Interview questions
Q: What is the difference between kill and kill -9?
A: kill sends SIGTERM, and the process can clean up. kill -9 sends SIGKILL, the kernel ends the process at once, and it cannot react.
Q: A container stops with exit code 137. What does it mean?
A: It was killed with SIGKILL. Often the memory limit was reached (OOMKilled), or it did not stop in time after SIGTERM.

## Remember
First 15, wait, then 9. Code 137 = killed, think about memory.

# package-managers | Package Managers
> One command installs a program with everything it needs, and keeps it up to date.

## Think of it like this
The app store of your phone, but in the terminal: search, install, update, remove.

@anim 1

## The same job on different systems
| Job | Debian, Ubuntu | Fedora, Red Hat | Alpine |
|---|---|---|---|
| Refresh the list | `apt update` | automatic | `apk update` |
| Install | `apt install nginx` | `dnf install nginx` | `apk add nginx` |
| Update all | `apt upgrade` | `dnf upgrade` | `apk upgrade` |
| Remove | `apt remove nginx` | `dnf remove nginx` | `apk del nginx` |
| Search | `apt search nginx` | `dnf search nginx` | `apk search nginx` |

```bash Useful on Ubuntu
apt list --upgradable          # what is old?
dpkg -L nginx                  # which files belong to it?
dpkg -S /usr/bin/curl          # which package does this file come from?
sudo apt-mark hold docker-ce   # do not update this one
```

## In a Dockerfile
```docker Everything in one layer
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/*
```

If `update` stands in its own line, Docker keeps an old list in the cache, and the install fails some weeks later.

## Common mistake
`curl https://… | sudo bash`: you run unknown code as root. Prefer the official repository.

## Interview questions
Q: What is the difference between apt update and apt upgrade?
A: update refreshes the list of available packages. upgrade installs the new versions.
Q: What are dependencies?
A: Other packages that a program needs to run. The package manager finds and installs them automatically.

## Remember
First `update`, then `install`. Security updates regularly.

# environment-variables | Environment Variables
> Names with values that a process gets from its parent when it starts.

## Think of it like this
Your parents give you a note when you leave home: "Money: 10. Back at: 6 pm." You can change your copy. Their note at home stays the same.

@anim 1

## Commands
```bash Read and set
echo "$HOME"                    # one value
printenv                        # all
export DB_URL="jdbc:postgresql://db/shop"
DB_URL=test java -jar app.jar   # only for this one command
unset DB_URL
```

## PATH: where are the programs?
If you type `java`, the shell looks into each folder of `PATH`, one after another.

```bash "command not found"
echo "$PATH"                               # /usr/local/bin:/usr/bin:/bin
which java                                 # where is it?
export PATH="$PATH:/opt/maven/bin"         # add a folder, keep the old ones
```

## In Spring Boot
`SPRING_DATASOURCE_URL` automatically overwrites `spring.datasource.url`. So one and the same jar runs in test and in production, only with other variables. This is one of the *12-factor app* rules.

## Where do I write it?
| File | When is it read? |
|---|---|
| `~/.bashrc` | Every new terminal |
| `~/.profile` | At login |
| `/etc/environment` | For all users |
| `EnvironmentFile=` in systemd | For a service |

After a change: `source ~/.bashrc`, or open a new terminal.

## Common mistake
Passwords in variables are better than in the code, but not perfect: `docker inspect` shows them, and so does `/proc/<pid>/environ`. For important secrets use a secret manager.

## Interview questions
Q: What does export do?
A: It gives the variable to all child processes. Without export, it exists only in the current shell.
Q: What is PATH?
A: A list of folders, separated by colons, in which the shell looks for programs.

## Remember
`export` for children. Copies go only down. Settings outside the code.

# bash-scripting | Bash Scripting
> Write the commands you type every day into a file, and run them with one word.

## Think of it like this
A recipe card. You wrote it once, and now anybody can cook the same dish again and again.

@anim 1

## The building blocks
```bash All in one place
name="Asha"                          # no spaces around =
echo "Hello $name"                   # double quotes: variables work
echo 'Hello $name'                   # single quotes: exactly this text
today=$(date +%F)                    # result of a command

if [[ -f app.log && $# -gt 0 ]]; then echo "ok"; fi
for i in {1..3}; do echo "$i"; done
while read -r line; do echo "> $line"; done < list.txt

greet() { echo "Hi $1"; }            # a function
greet Ben

echo "$?"                            # exit code of the last command, 0 = OK
```

## Tests
| Test | Meaning |
|---|---|
| `-f x` / `-d x` | File / folder exists |
| `-z "$x"` | Text is empty |
| `"$a" == "$b"` | Texts are equal |
| `$n -gt 5` | Number greater than 5 (`-lt`, `-eq`, `-ge`) |

## Three rules for good scripts
1. Always `set -euo pipefail` at the top.
2. Always quotes around variables: `"$file"`. A name with a space, like `my file.txt`, breaks everything else.
3. Clean up at the end, even after an error: `trap 'rm -f "$tmp"' EXIT`.

The free tool **shellcheck** finds most mistakes. If a script is longer than about 100 lines, use Python instead.

## Interview questions
Q: What does set -euo pipefail do?
A: The script stops at the first error, at unknown variables, and also when a command in the middle of a pipe fails.
Q: What is the difference between $@ and $*?
A: In quotes, "$@" gives each argument separately and keeps spaces. "$*" makes one single text of them. Almost always "$@" is right.
Q: What are $1, $# and $?
A: $1 is the first argument, $# the number of arguments, and $? the exit code of the last command.

## Remember
`#!/usr/bin/env bash`, `set -euo pipefail`, quotes everywhere.

# cron-jobs | cron Jobs
> cron runs commands automatically at fixed times.

## Think of it like this
An alarm clock that does not ring, but does the work itself.

@anim 1

## Examples
| Entry | When |
|---|---|
| `0 * * * *` | Every full hour |
| `*/5 * * * *` | Every 5 minutes |
| `30 2 * * *` | Every day at 02:30 |
| `0 9 * * 1-5` | Monday to Friday at 9:00 |
| `0 0 1 * *` | On the first of each month |
| `@reboot` | After each start |

```bash Edit and look
crontab -e        # edit
crontab -l        # show
# a good entry:
30 2 * * * /usr/bin/flock -n /tmp/backup.lock /opt/scripts/backup.sh >> /var/log/backup.log 2>&1
```

`flock` prevents two backups at the same time, if the first one needs longer than planned.

## Why does my cron job not run?
1. The PATH is short. Use full paths.
2. Your variables from `.bashrc` are missing.
3. The script is not executable (`chmod +x`).
4. The server has another time zone, often UTC.
5. You do not see the error, because the output goes nowhere. Write a log.

## Cron and several servers
A `@Scheduled` method in Spring runs on **each** of your 3 servers. So the mail is sent three times. Use a lock (ShedLock), or a Kubernetes CronJob.

## Interview questions
Q: What does 0 3 * * 0 mean?
A: Every Sunday at 03:00.
Q: The script works by hand, but not with cron. Why?
A: cron has a different environment: a short PATH, no .bashrc, another working folder. I use full paths and write the output into a log.

## Remember
Minute, hour, day, month, weekday. Full paths, log file, lock.

# ssh | SSH
> SSH gives you a safe terminal on another computer.

## Think of it like this
A lock and a key. You can give the lock (public key) to every server. The key (private key) stays in your pocket.

@anim 1

## Set it up
```bash Once
ssh-keygen -t ed25519                    # make the keys, with a passphrase
ssh-copy-id asha@server                  # put the lock on the server
ssh asha@server                          # log in
```

```text ~/.ssh/config: short names
Host prod
    HostName 203.0.113.10
    User asha
    IdentityFile ~/.ssh/id_ed25519
    ProxyJump bastion
```

Now `ssh prod` is enough. **ProxyJump** goes through a jump server (bastion) first. So the real servers do not need an open port to the internet.

## More than a terminal
```bash Files and tunnels
scp app.jar prod:/opt/shop/                 # copy a file
rsync -avz ./dist/ prod:/var/www/           # copy only the changes
ssh prod 'df -h'                            # one command
ssh -L 5433:localhost:5432 prod             # the database on my laptop, port 5433
```

## Make the server safe
In `/etc/ssh/sshd_config`: `PasswordAuthentication no` and `PermitRootLogin no`. Keep your session open and test the login in a **second** window. Otherwise you can lock yourself out.

## Interview questions
Q: How does the login with an SSH key work?
A: The server has my public key. It asks for a proof, my client signs with the private key, and the server checks the signature. The private key never leaves my computer.
Q: "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!" What does it mean?
A: The server has another host key than last time. Either it was newly installed, or somebody is in the middle. First ask or check the fingerprint, only then remove the old entry.
Q: What is port forwarding?
A: A tunnel through the SSH connection. With -L a local port leads to a service that only the server can reach, for example a database.

## Remember
Public key on the server, private key stays with you. `chmod 600`. Passwords off.

# curl-ping-netstat | curl · ping · netstat
> The first tools when "the website does not work".

## Think of it like this
A doctor. First the pulse (ping). Is the door open (port)? Then talk to the patient (curl).

@anim 1

## The order
| Question | Command |
|---|---|
| Is the name right? | `dig +short shop.com` |
| Is the computer reachable? | `ping shop.com` |
| Is the port open? | `nc -zv shop.com 443` |
| Does the web server answer? | `curl -I https://shop.com` |
| Is my app listening? (on the server) | `ss -tlnp` |
| Where does it stop on the way? | `traceroute shop.com` |

No answer to ping does not mean "down". Many firewalls block ping. So also test the port.

## curl for developers
```bash The best options
curl -i  https://api.shop.com/orders/7           # with headers
curl -v  https://api.shop.com                    # everything, also TLS
curl -L  http://shop.com                         # follow redirects
curl -H "Authorization: Bearer $TOKEN" …         # own header
curl -d '{"bookId":42}' -H "Content-Type: application/json" …   # POST
curl --max-time 5 --retry 3 …                    # for scripts
curl -fsS …                                      # exit with an error on 4xx and 5xx
```

## netstat or ss?
`netstat` is old and often not installed. `ss` is its fast successor with nearly the same options:
**t** = TCP, **l** = only listening, **n** = numbers, **p** = program.

Look at the address: `127.0.0.1:8080` can only be reached from the server itself. `0.0.0.0:8080` or `*:8080` is open for all.

## Interview questions
Q: A website is not reachable. How do you look for the problem?
A: Step by step: DNS with dig, reachability with ping, the port with nc, HTTP with curl. Then on the server: is the process running, is it listening on the right address, what do the logs and the firewall say?
Q: How do you find out which process uses port 8080?
A: ss -ltnp | grep 8080, or lsof -i :8080. With sudo you see all processes.

## Remember
dig → ping → nc → curl → ss. From the outside to the inside.

# systemd-and-services | systemd & Services
> systemd starts your services, watches them, and starts them again after a crash.

## Think of it like this
A caretaker in a building. In the morning, everything is switched on in the right order. If something stops, it is started again. And everything is written into a book.

@anim 1

## The commands
| Command | Does |
|---|---|
| `systemctl status shop` | Is it running? Last log lines |
| `systemctl start / stop / restart shop` | Now |
| `systemctl enable --now shop` | Now, and after each reboot |
| `systemctl daemon-reload` | After you changed the unit file |
| `systemctl --failed` | What is broken? |

The file is in `/etc/systemd/system/shop.service`.

## Logs with journalctl
```bash Find the reason
journalctl -u shop -f                        # live
journalctl -u shop --since "10 min ago"
journalctl -u shop -p err -b                 # only errors since the last boot
```

## Good settings for a Java service
- `User=app`: never root.
- `Restart=on-failure`: again after a crash.
- `SuccessExitStatus=143`: Java ends with 143 after SIGTERM, and that is OK.
- Start Java with `-XX:+ExitOnOutOfMemoryError`. Otherwise the process stays alive but broken, and systemd does not notice it.
- `MemoryMax=1G`: so it cannot take all the memory of the server.

## systemd timers
A modern alternative to cron: with logs in the journal, no double start, and it can catch up on a missed run (`Persistent=true`).

## systemd or Docker?
One or two apps on one server: systemd is simple and good. Many services or many servers: containers with Kubernetes. The container program itself is again a systemd service.

## Interview questions
Q: What is the difference between systemctl start and enable?
A: start runs the service now. enable makes it start automatically at boot. enable --now does both.
Q: A service does not start. What do you do?
A: systemctl status for the first look, then journalctl -u name for the error. Typical reasons are a wrong path, missing rights, a port in use, or a mistake in the unit file.

## Remember
`start` = now, `enable` = after reboot. `status` and `journalctl -u` for errors. `daemon-reload` after changes.
