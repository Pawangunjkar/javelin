# file-system-hierarchy | File System Hierarchy
> In Linux everything hangs on one tree that starts with a slash.

## Think of it like this
A big house with fixed rooms. The kitchen is always the kitchen. So you find things in every Linux server, even if you have never seen it before.

@anim 1

## The rooms
| Folder | What is inside |
|---|---|
| `/home` | Personal folders of the users |
| `/root` | Home of the root user |
| `/etc` | Settings, for example `/etc/nginx/nginx.conf` |
| `/var` | Things that grow: `/var/log`, databases |
| `/usr/bin` | Installed programs |
| `/opt` | Extra software, often your own app |
| `/tmp` | Short-lived files, may be deleted at any time |
| `/dev` | Devices as files, for example disks |
| `/proc` | Live information from the kernel |

"Everything is a file": also a disk, a keyboard, or the information about your CPU (`cat /proc/cpuinfo`).

## Names
- `/` root of the tree
- `~` my home folder
- `.` this folder, `..` one folder up
- Files with a dot at the beginning are hidden: `.bashrc`
- Big and small letters are different: `App.log` and `app.log` are two files.

## Disk is full?
```bash Find the biggest folder
df -h                                  # how full are the disks?
sudo du -xh --max-depth=1 /var | sort -h
```

## Interview questions
Q: Where do you find the logs and where the settings?
A: Logs are in /var/log or in the systemd journal, and settings are in /etc.
Q: What is /proc?
A: A virtual file system. It is not on the disk. The kernel shows information about processes and the system there.

## Remember
`/etc` = settings, `/var/log` = logs, `/home` = people, `/tmp` = can disappear.

# ls-cd-pwd | ls · cd · pwd
> Where am I, what is here, and how do I go somewhere else?

## Think of it like this
You walk through a dark house. `pwd`: which room is this? `ls`: switch on the light. `cd`: go through a door.

@anim 1

## Read the long list
```text ls -l
-rw-r--r-- 1 asha dev   812 May  2 notes.txt
│└──┬───┘  │  │    │     │     │       └ name
│ rights   │ owner group size  date
└ - file, d folder, l link
```

## Useful options
| Command | Shows |
|---|---|
| `ls -la` | Everything, also hidden files |
| `ls -lh` | Sizes like 4.2M |
| `ls -lt` | Newest first |
| `ls -lS` | Biggest first |

The **Tab** key completes names. Use it all the time: it is faster, and you make no typing errors. The up arrow shows old commands, and **Ctrl + R** searches in them.

## Interview questions
Q: What is the difference between an absolute and a relative path?
A: An absolute path starts with / and works from everywhere. A relative path starts at the current folder.
Q: How do you see hidden files?
A: With ls -a. Their names start with a dot.

## Remember
`pwd` where, `ls -lah` what, `cd ..` up, `cd -` back.

# cp-mv-rm | cp · mv · rm
> Copy, move or rename, and delete.

## Think of it like this
`cp` is a photocopier. `mv` carries the paper to another desk. `rm` is a shredder, not a paper basket.

@anim 1

## Examples
```bash Daily use
cp app.jar app.jar.bak            # a quick backup
cp -r config/ /backup/            # -r for folders
cp -a src/ dst/                   # also keep rights and dates
mv *.log logs/                    # move many files
mv -n a.txt b.txt                 # -n: do not overwrite
rm old.txt
rm -r oldfolder/
```

## Before you delete
1. Replace `rm` by `ls` first: `ls *.log`. Is it the right list?
2. Then run `rm *.log`.
3. Be careful with variables in scripts: `rm -rf "$DIR/"*` with an empty `DIR` deletes everything from the root! Write `"${DIR:?}"`, which stops if it is empty.

`cp` and `mv` overwrite existing files **without asking**. `-i` makes them ask.

## Interview questions
Q: How do you rename a file in Linux?
A: With mv old.txt new.txt. Renaming is moving to a new name.
Q: Why is mv in the same file system so fast, even for big files?
A: Only the name entry is changed. The data stays where it is. To another disk, the data must be copied and then deleted.

## Remember
No recycle bin. First `ls`, then `rm`.

# mkdir-touch | mkdir · touch
> Make folders and empty files.

## Think of it like this
`mkdir` puts an empty box on the shelf. `touch` puts an empty sheet of paper into it.

@anim 1

## Examples
```bash Create and check
mkdir -p project/{src,test}/java     # four levels in one command
touch .gitignore README.md           # several files at once
echo "hello" > note.txt              # file with content
rmdir empty                          # deletes only EMPTY folders
```

## What is touch really for?
Its real job is to change the date of a file. If the file does not exist, it is created. This is useful for:
- Marker files: `touch /tmp/backup.done`
- Build tools that look at the date (make)

## Interview questions
Q: What does mkdir -p do?
A: It creates all missing parent folders too, and gives no error if the folder already exists. So it is ideal in scripts.
Q: What happens if you use touch on an existing file?
A: The content stays the same. Only the access and change time are set to now.

## Remember
`mkdir -p` for scripts. `touch` = create or set the date.

# cat-less-head-tail | cat · less · head · tail
> Four ways to look into a file.

## Think of it like this
A long book. `cat` throws all pages on the table. `head` reads the first page, `tail` the last one. `less` is reading in the book page by page.

@anim 1

## Which one when?
| Situation | Command |
|---|---|
| Short config file | `cat app.yml` |
| Big log file | `less app.log` |
| What happened last? | `tail -n 100 app.log` |
| Watch live | `tail -f app.log` |
| Live, also after log rotation | `tail -F app.log` |
| Names of the columns in a CSV | `head -n 1 data.csv` |
| Lines 200 to 220 | `sed -n '200,220p' app.log` |

The best combination in daily life:

```bash Only errors, live
tail -F app.log | grep --line-buffered ERROR
```

## Interview questions
Q: How do you watch a log file live?
A: With tail -f. With tail -F it also continues when the log is rotated and a new file starts.
Q: Why should you not use cat for a 5 GB log?
A: It prints everything and floods the terminal. less loads only what is shown, and tail reads only the end.

## Remember
Logs: `tail -F` and `less`. In less: `/` search, `G` end, `q` quit.

# permissions-chmod | Permissions (chmod)
> Three groups of people, three rights: read, write, execute.

## Think of it like this
A shared flat. You (owner) may do everything in your room. Your flatmates (group) may come in. Guests (others) may only look through the door.

@anim 1

## Common numbers
| Number | Letters | For |
|---|---|---|
| 755 | rwxr-xr-x | Scripts, programs, folders |
| 644 | rw-r--r-- | Normal files |
| 600 | rw------- | Private keys, passwords |
| 700 | rwx------ | Private folder, `~/.ssh` |
| 777 | rwxrwxrwx | **Almost never!** Everybody may change it |

With letters: `chmod u+x run.sh` (owner may run it), `chmod g-w file` (group may not write), `chmod o= file` (others nothing). u = user, g = group, o = others, a = all.

## On a folder the letters mean something else
- **r**: list the names
- **w**: create and delete files in it
- **x**: go into it

So a surprise: you can **delete** a file that you may not write, if you may write in the folder.

## Interview questions
Q: What does chmod 755 mean?
A: The owner may read, write and execute. Group and others may read and execute, but not write.
Q: "Permission denied" when starting ./run.sh. What do you do?
A: The x right is missing. chmod +x run.sh, or start it with bash run.sh.
Q: Why is chmod 777 a bad idea?
A: Every user and every hacked service can change the file, for example put bad code into a script that root runs later.

## Remember
r = 4, w = 2, x = 1. 755 programs, 644 files, 600 secrets.

# ownership-chown | Ownership (chown)
> Every file belongs to one user and one group.

## Think of it like this
The name on a lunch box in the office fridge. `chown` changes the name on the box.

@anim 1

## Examples
```bash Change the owner
sudo chown app app.log                 # only the user
sudo chown app:dev app.log             # user and group
sudo chown -R app:dev /opt/app         # the whole folder
sudo chgrp dev notes.txt               # only the group
stat -c '%U:%G %a %n' app.log          # app:dev 640 app.log
```

## A typical problem in Docker
The container runs as user 1000, but the folder on your computer belongs to root. The app cannot write: "Permission denied". Solution: `sudo chown -R 1000:1000 ./data`. Only the **number** counts, not the name.

## Interview questions
Q: What is the difference between chmod and chown?
A: chmod changes what is allowed: read, write, execute. chown changes who the file belongs to.
Q: Why can only root give files away?
A: Otherwise a user could hide files under another name, or get around disk limits.

## Remember
`chown user:group file`. `chmod` = what, `chown` = who.

# users-and-groups | Users & Groups
> Users say who you are. Groups give rights to several users at once.

## Think of it like this
A school. Each student has a number. The key for the music room is given to the group "band", not to each single student.

@anim 1

## Commands
```bash Manage users
id                                 # who am I, and which groups?
sudo useradd -m -s /bin/bash asha  # new user with a home folder
sudo passwd asha
sudo usermod -aG dev asha          # add to a group (-a is important!)
sudo userdel -r asha               # delete, with the home folder
```

**Attention:** `usermod -G dev` without `-a` **removes** the user from all other groups. After a change, log in again, or the new group is not active.

## Where is it saved?
| File | Contains |
|---|---|
| `/etc/passwd` | Users, uid, home, shell (no passwords!) |
| `/etc/shadow` | Password hashes, only for root |
| `/etc/group` | Groups and members |

## sudo or root?
`sudo` is better. You see in the log who did what, nobody needs the root password, and you can allow only some commands. For your apps create a user without login:

```bash A user for a service
sudo useradd --system --no-create-home --shell /usr/sbin/nologin shop
```

The group **docker** is as powerful as root. Give it only to people you trust.

## Interview questions
Q: Why should an app not run as root?
A: If somebody breaks into the app, the attacker has all rights on the server. With its own user, the damage stays small.
Q: What is the difference between su and sudo?
A: su changes to another user and needs the password of that user. sudo runs one command with other rights, uses your own password, and writes it to a log.

## Remember
Rights to groups, people into groups. `usermod -aG`, never without `-a`.

# grep | grep
> grep finds lines that contain a word or a pattern.

## Think of it like this
A yellow marker that goes through 10,000 pages in one second and shows you only the marked lines.

@anim 1

## The options you need
| Option | Meaning |
|---|---|
| `-i` | Big and small letters are the same |
| `-n` | With line numbers |
| `-r` | All files in a folder |
| `-v` | Lines WITHOUT the word |
| `-c` | Only count |
| `-l` | Only the file names |
| `-w` | Only the whole word |
| `-A 3` `-B 3` `-C 3` | Lines after, before, around |
| `-E` | Patterns: `"ERROR\|WARN"` |
| `-o` | Only the matching part |

```bash From daily work
grep -rn "TODO" src/                                  # where is it in my code?
grep -A 20 "NullPointerException" app.log | less      # with the stack trace
ps aux | grep [j]ava                                  # trick: grep does not find itself
grep -oE 'orderId=[0-9]+' app.log | sort | uniq -c | sort -rn | head
```

The last line shows which order appears most often. Such small chains are the real power of Linux.

Faster for code: **ripgrep** (`rg`). It leaves out `.git` and everything in `.gitignore`.

## Interview questions
Q: How do you find all files that contain a word?
A: grep -rl "word" folder/. The option -r searches in subfolders, and -l prints only the names.
Q: How do you find lines with ERROR but without "timeout"?
A: grep ERROR app.log | grep -v timeout.

## Remember
`grep -rn "word" .` and `grep -i -C 3`. Text in files → grep.

# find | find
> find looks for files by name, type, size or date.

## Think of it like this
A dog that runs through all the rooms and looks for exactly what you described: "a red ball, bigger than 10 cm".

@anim 1

## The pattern
`find WHERE CONDITION ACTION`

| Condition | Meaning |
|---|---|
| `-name "*.log"` | Name (put it in quotes!) |
| `-iname` | Big and small letters are the same |
| `-type f` / `-type d` | Files / folders |
| `-size +100M` | Bigger than 100 MB |
| `-mtime -1` | Changed in the last 24 hours |
| `-mtime +30` | Older than 30 days |
| `-user app` | Belongs to app |
| `-not` | The opposite |

```bash From daily work
find /etc -name "nginx.conf" 2>/dev/null             # without "Permission denied"
find . -name "*.java" -not -path "*/target/*" | wc -l # how many classes?
find /var/log -name "*.gz" -mtime +30 -delete        # clean up
find . -name "*.sh" -exec chmod +x {} +              # an action for all
```

## Why the quotes?
Without them, the shell replaces `*.log` **before** find starts, with the files in the current folder. Then find gets something completely different.

## Interview questions
Q: What is the difference between find and grep?
A: find looks for files by name, size or date. grep looks for text inside files.
Q: How do you delete all logs older than 30 days?
A: First look: find /var/log/app -name "*.log" -mtime +30. If the list is right, add -delete.

## Remember
Where, what, action. First look, then `-delete`. Names in quotes.
