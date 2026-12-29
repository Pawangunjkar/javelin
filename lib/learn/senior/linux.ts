import { scene, term, type Anim } from '../stage';

export const linux: Record<string, Anim[]> = {
  'file-system-hierarchy': [
    term('Disk full, but the files are small', [
      ['The app cannot write any more. First question: which file system is full?', 'df -h /var', 'Filesystem  Size  Used Avail Use% Mounted on\n/dev/sda2    50G   50G     0 100% /var'],
      ['Which folder is it? With x, du stays on this one file system.', 'du -xh --max-depth=1 /var | sort -h | tail -3', '1.1G  /var/lib\n2.3G  /var/log\n3.6G  /var'],
      ['Strange. 50 gigabytes are used, but the files are only 3.6. The rest has no name any more.', 'lsof +L1', 'COMMAND  PID USER  FD  SIZE/OFF NLINK NAME\njava    4121 app   7w  46G          0 /var/log/app.log (deleted)'],
      ['Somebody deleted the log, but Java still has it open. The space is free only when the last one closes it. Empty it through the process.', ': > /proc/4121/fd/7', ''],
      ['Space is back, without a restart.', 'df -h /var | tail -1', '/dev/sda2    50G  3.6G   46G   8% /var'],
      ['The other riddle: there is space, but still no space left on device. Then the inodes are used up, by millions of tiny files.', 'df -i /var', 'Filesystem   Inodes   IUsed IFree IUse%\n/dev/sda2   3276800 3276800     0  100%'],
    ]),
  ],

  'ls-cd-pwd': [
    term('What ls really tells you', [
      ['Look at one file closely. The first number after the rights is the number of names, the hard links.', 'ls -li app.jar', '9181 -rw-r--r-- 2 app app 48M Dec 29 10:02 app.jar'],
      ['Two names, one inode, 9181. So there is a second name somewhere, for the same data.', 'find / -xdev -inum 9181', '/opt/app/app.jar\n/opt/backup/app.jar'],
      ['stat shows all three times. mtime is the content, ctime is content or rights. ctime cannot be faked easily.', 'stat -c "%y | %z" app.jar', '2026-12-29 10:02:11 | 2026-12-29 14:40:03'],
      ['A release folder with a symbolic link. pwd shows the way that you came.', 'cd /opt/app/current && pwd', '/opt/app/current'],
      ['With P you see the real place. A process that started here keeps the old release, even when the link has moved.', 'pwd -P', '/opt/app/releases/2026-12-28'],
      ['So ask the process where it lives, not the link.', 'readlink /proc/4121/cwd', '/opt/app/releases/2026-12-21'],
      ['And ls in a folder with a million files hangs, because it sorts and asks each file. Without sorting it is fast.', 'ls -U /spool | wc -l', '1048212'],
    ]),
  ],

  'cp-mv-rm': [
    scene('Why mv is atomic, and cp is not', 320, (s) => {
      s.node('r', 70, 60, 'Reader', 'eye', { s: 'config.yml', tone: 'blue', w: 106 });
      s.node('n', 210, 60, 'config.yml', 'file', { s: 'name', tone: 'gray', w: 106 });
      s.node('o', 350, 60, 'inode 11', 'disk', { s: 'old, 4 KB', tone: 'green', w: 106 });
      s.node('w', 350, 180, 'inode 12', 'disk', { s: '-', tone: 'gray', w: 106, o: 0 });
      s.node('t', 210, 180, 'config.tmp', 'file', { s: 'name', tone: 'gray', w: 106, o: 0 });
      s.link('r>n', 'n>o', 't>w');
      s.text('x', 210, 280, '', { fs: 14.5 });
      s.step('A name points to an inode, and the inode has the data. The app reads its configuration by name.', 'r>n', 'n>o');
      s.step('cp over the file empties it first and then writes piece by piece. In this moment, the reader gets half of a file.', { o: 'red|half written', x: { t: 'cp new.yml config.yml', tone: 'red' } }, 'r>n', 'n>o !red', { r: 'red|parse error' });
      s.step('Better: write a new file next to it, on the same file system, and force it to the disk with fsync.', { o: 'green|old, 4 KB', r: 'blue|config.yml', t: 'show', w: 'show green|new, 5 KB', x: { t: 'write config.tmp + fsync', tone: 'cyan' } });
      s.link('n>w');
      s.step('Now rename. The kernel changes only the name, in one step. Everybody sees the old file or the new one, and nothing between.', { t: 'hide', 'n-o': 'hide', 'n-w': 'green', o: 'gray|no name', x: { t: 'mv config.tmp config.yml', tone: 'green' } }, 'r>n', 'n>w !green');
      s.step('Who had the old file open reads it to the end. Its space is free when the last one closes it.', { o: 'gray|open by 1' });
      s.step('Across two file systems, mv is a copy plus delete, so it is not atomic. And in containers, a mounted single file cannot be replaced by rename.', { x: { t: 'other file system: copy + delete', tone: 'amber' } });
    }),
  ],

  'mkdir-touch': [
    term('A lock for scripts', [
      ['The backup must never run twice at the same time. Many people test a file and then make it. Between both steps is a gap.', '[ -f /run/bk.lock ] || touch /run/bk.lock', ''],
      ['mkdir is atomic: only one wins. The second one gets an error.', 'mkdir /run/bk.d && echo got it', 'got it'],
      ['The second process tries the same.', 'mkdir /run/bk.d && echo got it', "mkdir: cannot create directory '/run/bk.d': File exists"],
      ['But if the script crashes, the folder stays, and the backup never runs again. The kernel can do it better: flock.', 'flock -n /run/bk.lock ./backup.sh', 'backup started'],
      ['The lock belongs to the open file. If the process dies, the kernel gives it free. Nothing to clean up.', 'flock -n /run/bk.lock ./backup.sh; echo $?', '1'],
      ['Temporary files: never with a fixed name in tmp. An attacker can put a link there. mktemp makes a random one with rights only for you.', 'mktemp -d', '/tmp/tmp.X7a9QkLw2b'],
      ['A folder with the right owner and mode in one step, good for install scripts.', 'install -d -o app -g app -m 750 /var/lib/shop', ''],
    ]),
  ],

  'cat-less-head-tail': [
    term('Read a 40 GB log without hurting the server', [
      ['Never open it with an editor. That loads everything into memory. less reads only what you see.', 'ls -lh app.log', '-rw-r--r-- 1 app app 40G Dec 29 14:05 app.log'],
      ['Follow by name, with big F. After the rotation at midnight, small f would read the old file forever.', 'tail -F app.log', '14:05:01 INFO  order 5512 ok\n14:05:02 ERROR pool: timeout after 30000 ms'],
      ['You need the minutes around 13:40. The log is sorted by time, so stop as soon as the time is over.', "awk '$1>=\"13:40\" && $1<\"13:42\"; $1>=\"13:42\"{exit}' app.log | wc -l", '18231'],
      ['Which errors are the most frequent ones?', "grep ERROR app.log | cut -d' ' -f3- | sort | uniq -c | sort -rn | head -3", '  9120 pool: timeout after 30000 ms\n   411 order not found\n    12 disk quota'],
      ['JSON logs: do not use grep for fields, use jq.', "tail -n 5000 app.json | jq -r 'select(.ms > 1000) | .path' | sort | uniq -c", '  212 /api/report\n    9 /api/order'],
      ['Old logs are compressed. The z tools read them directly.', 'zgrep -c "OutOfMemory" app.log.3.gz', '4'],
    ]),
  ],

  'permissions-chmod': [
    term('Permission denied, although the rights look right', [
      ['nginx gives a 403. The file is readable for everybody. So why?', 'ls -l /srv/shop/img/logo.png', '-rw-r--r-- 1 app app 9120 Dec 29 /srv/shop/img/logo.png'],
      ['The whole path counts. namei shows each folder. Here is the reason: srv shop has no x for others.', 'namei -l /srv/shop/img/logo.png', 'drwxr-xr-x root root /\ndrwxr-xr-x root root srv\ndrwxr-x--- app  app  shop\ndrwxr-xr-x app  app  img\n-rw-r--r-- app  app  logo.png'],
      ['Do not open it for the world. Give only nginx the right to walk through, with an access list.', 'setfacl -m u:nginx:x /srv/shop', ''],
      ['Test it as this user.', 'sudo -u nginx cat /srv/shop/img/logo.png | wc -c', '9120'],
      ['On Red Hat it can still fail: SELinux. The rights are fine, but the label is wrong.', 'ausearch -m avc -ts recent | tail -1', 'denied { read } comm="nginx" tcontext=user_home_t'],
      ['Set the right label. Never switch SELinux off for this.', 'restorecon -Rv /srv/shop', 'Relabeled /srv/shop/img/logo.png'],
      ['And look for dangerous files: programs with the setuid bit run as root for everybody.', 'find / -xdev -perm -4000 -type f', '/usr/bin/passwd\n/usr/bin/sudo\n/opt/old/run-as-root'],
    ]),
  ],

  'ownership-chown': [
    scene('User 1000 in the container, user 1000 on the host', 320, (s) => {
      s.zone('c', 14, 20, 180, 140, 'container', { tone: 'blue' });
      s.zone('h', 226, 20, 180, 140, 'host', { tone: 'violet' });
      s.node('p', 104, 95, 'Java', 'cpu', { s: 'app = 1000', tone: 'blue', w: 112 });
      s.node('v', 316, 95, '/data', 'folder', { s: 'owner 0 (root)', tone: 'gray', w: 124 });
      s.link('p>v');
      s.text('x', 210, 200, '', { fs: 14.5 });
      s.text('y', 210, 250, '', { fs: 14 });
      s.step('The kernel knows no names. It knows only numbers. The name app is only a line in etc passwd, and the container has its own one.');
      s.step('The image runs as user 1000, which is good. But the mounted folder belongs to root. Writing fails.', 'p>v write !red', { v: 'red|owner 0 (root)', x: { t: 'Permission denied', tone: 'red' } });
      s.step('The bad repair: run as root in the container. Without user namespaces, this is the real root of the host for every mounted file.', { p: 'red|root = 0', x: { t: 'root in = root out', tone: 'red' } });
      s.step('Good: Kubernetes sets the group of the volume at start, with fsGroup.', { p: 'green|app = 1000', v: 'green|group 2000', x: { t: 'fsGroup: 2000', tone: 'green' } }, 'p>v write !green');
      s.step('With a million files this takes minutes at every start, because all are changed. Tell it to do so only if the top folder is wrong.', { y: { t: 'fsGroupChangePolicy: OnRootMismatch', tone: 'cyan' } });
      s.step('Best of all: user namespaces. Root in the container is a powerless number like 100000 on the host.', { p: 'cyan|host: 100000', y: { t: 'hostUsers: false', tone: 'green' }, x: { t: '' } });
    }),
  ],

  'users-and-groups': [
    term('Who may become root?', [
      ['After an audit you must say who has root rights. First: every user with the number 0 is root, whatever the name is.', "awk -F: '$3==0{print $1}' /etc/passwd", 'root\nbackup2'],
      ['backup2 is a back door. Next: who is in the groups with power? Being in the docker group is the same as root.', 'getent group sudo docker', 'sudo:x:27:asha\ndocker:x:998:asha,ci'],
      ['Why the same? Anybody there can mount the whole disk into a container.', 'docker run --rm -v /:/host alpine head -1 /host/etc/shadow', 'root:$y$j9T$...:20451::::::'],
      ['Which commands may this user run with sudo?', 'sudo -l -U deploy', '(root) NOPASSWD: /usr/bin/systemctl restart shop\n(root) NOPASSWD: /usr/bin/vim /etc/shop.conf'],
      ['The first line is fine. The second one is root for everything, because vim can start a shell. Use sudoedit for this.', 'grep -r NOPASSWD /etc/sudoers.d/', '/etc/sudoers.d/deploy:deploy ALL=(root) NOPASSWD: ...'],
      ['A service user needs no login, no password and no home.', 'useradd --system --shell /usr/sbin/nologin shop', ''],
      ['A changed group counts only after a new login. The running service still has the old groups.', "grep Groups /proc/$(pgrep -f shop.jar)/status", 'Groups:\t1001'],
    ]),
  ],

  grep: [
    term('Search 200 GB of logs in seconds', [
      ['Which hosts and files have this trace id? l prints only the names, and stops at the first hit.', 'grep -rl "4bf92f3577b34da6" /var/log/shop/', '/var/log/shop/gateway.log\n/var/log/shop/orders.log'],
      ['A fixed text and no pattern: F is faster and safe for dots. And the C locale skips the work for Unicode.', 'LC_ALL=C grep -F "10.0.3.7" access.log | wc -l', '48210'],
      ['Show lines around it. A stack trace needs many lines after the hit.', 'grep -A 12 "NullPointerException" app.log | head -4', 'java.lang.NullPointerException: order is null\n  at com.shop.Tax.of(Tax.java:41)\n  at com.shop.Cart.total(Cart.java:88)'],
      ['Only the fitting part: pull all times out and find the slow ones.', "grep -oP 'took \\K[0-9]+' app.log | sort -n | tail -3", '8812\n9120\n30001'],
      ['For source code use ripgrep. It uses all cores and skips what git ignores.', 'rg -tjava "@Transactional\\(readOnly" -c | head -2', 'src/OrderReader.java:4\nsrc/Report.java:9'],
      ['In a script: grep ends with 1 if nothing is found. With set e, this kills your script.', 'grep -q FATAL app.log || echo clean', 'clean'],
      ['In a pipe with tail it holds the output back. line buffered shows it at once.', 'tail -F app.log | grep --line-buffered ERROR', '14:31:07 ERROR pool: timeout'],
    ]),
  ],

  find: [
    term('Clean up a million files safely', [
      ['The folder has a million old exports. The star is too long for one command line.', 'rm /spool/*.csv', 'bash: /usr/bin/rm: Argument list too long'],
      ['find goes through them one by one. First always look, never delete at once.', "find /spool -xdev -name '*.csv' -mtime +30 | head -2", '/spool/a/2026-10-01 report.csv\n/spool/a/2026-10-02.csv'],
      ['A name with a space! xargs would make two names from it. print0 and 0 use the null byte as the border.', "find /spool -name '*.csv' -mtime +30 -print0 | xargs -0 -n 500 ls -l | wc -l", '912044'],
      ['Now delete, with low priority, so that the database on the same disk does not suffer.', "ionice -c3 nice find /spool -xdev -name '*.csv' -mtime +30 -delete", ''],
      ['Careful with the order. This one deletes everything, because delete comes before the name.', "echo \"find /spool -delete -name '*.csv'\"", "find /spool -delete -name '*.csv'"],
      ['What changed on this server in the last hour? The first question after an incident.', 'find /etc /opt -xdev -mmin -60 -type f', '/etc/nginx/conf.d/shop.conf\n/opt/app/app.jar'],
      ['And many jobs in parallel: compress with 8 processes.', "find logs -name '*.log' -print0 | xargs -0 -P 8 -n 1 zstd -q --rm", ''],
    ]),
  ],

  'pipes-and-redirection': [
    scene('A pipe is a buffer of 64 KB', 320, (s) => {
      s.node('a', 65, 70, 'zcat', 'file', { s: 'fast', tone: 'blue', w: 92 });
      s.node('b', 210, 70, 'pipe', 'queue', { s: '0 of 64 KB', tone: 'gray', w: 104 });
      s.node('c', 355, 70, 'sort', 'cpu', { s: 'slow', tone: 'violet', w: 92 });
      s.link('a>b', 'b>c');
      s.text('x', 210, 160, '', { fs: 15 });
      s.text('y', 210, 210, '', { fs: 14 });
      s.text('z', 210, 260, '', { fs: 14 });
      s.step('All programs of a pipe run at the same time. Between them is a small buffer in the kernel, 64 kilobytes.', 'a>b *3', 'b>c *2');
      s.step('sort is slower, and the buffer is full. Now the kernel puts zcat to sleep. This is backpressure, for free, and with constant memory.', 'a>b !red *4', { b: 'red|64 of 64 KB', a: 'gray|sleeps' });
      s.step('head takes 10 lines and ends. The next write from the left gets the signal SIGPIPE, and zcat ends too. So it does not read 40 gigabytes for nothing.', { c: 'green|done|head', b: 'gray|closed' }, 'b>a SIGPIPE !red', { a: 'red|exit 141' });
      s.step('The trap: the result of a pipe is the result of the last command. If pg_dump fails, gzip is still happy. The backup is empty, and the job is green.', { a: 'red|error|pg_dump', b: 'gray|empty', c: 'green|ok|gzip', x: { t: 'exit code 0', tone: 'red' }, y: { t: 'empty backup, nobody knows', tone: 'red' } });
      s.step('With pipefail, one error makes the complete pipe fail.', { x: { t: 'set -o pipefail', tone: 'green' }, y: { t: 'exit code 1', tone: 'green' } });
      s.step('The order of redirections counts, they go from left to right. First the file, then errors to the same place.', { y: { t: '> all.log 2>&1 : right', tone: 'green' }, z: { t: '2>&1 > all.log : errors on the screen', tone: 'red' }, x: { t: '' } });
      s.step('And compare two commands without temporary files. The shell gives each output as a file name.', { x: { t: 'diff <(ssh a cat app.yml) <(ssh b cat app.yml)', tone: 'cyan', fs: 13 }, 'y,z': { t: '' } });
    }),
  ],

  processes: [
    term('Load 40 on 8 cores, and the CPU is idle', [
      ['An alarm: the load is 40. On Linux, load counts those who run and those who wait for the disk.', 'uptime', ' 14:02:11 up 91 days, load average: 40.12, 38.70, 21.03'],
      ['The CPU is nearly idle, but b is 37: that many processes are blocked. wa is the time of waiting for the disk.', 'vmstat 1 2 | tail -1', ' r  b   swpd   free  ...  us sy id wa st\n 1 37      0 812044  ...   4  2 11 83  0'],
      ['Who is in state D? You cannot kill them, not even with 9, because they wait inside the kernel.', "ps -eo state,pid,wchan:20,cmd | awk '$1==\"D\"' | head -2", 'D  8812 nfs_wait_bit_killable java -jar report.jar\nD  8813 nfs_wait_bit_killable java -jar report.jar'],
      ['They wait for a network drive. The storage server is the problem, not this machine. Now the other case: Java at 100 percent CPU. Which thread?', 'top -H -b -n1 -p 4121 | head -9 | tail -2', '  4177 app  99.9  java  GC Thread#0\n  4190 app  12.0  java  http-exec-7'],
      ['This thread number is the nid in the thread dump. Old JDKs print it in hex.', 'jstack 4121 | grep nid=4177', '"GC Thread#0" os_prio=0 nid=4177 runnable'],
      ['The garbage collector eats the CPU, so memory is the real problem. In a container also look at throttling.', 'grep throttled /sys/fs/cgroup/cpu.stat', 'nr_throttled 91822\nthrottled_usec 5512009113'],
      ['And who was killed by the kernel?', 'dmesg -T | grep -i "killed process" | tail -1', '[Tue Dec 29 13:58] Killed process 3991 (java) anon-rss:4190220kB'],
    ]),
  ],

  'kill-and-signals': [
    scene('Your app is process 1 and never hears SIGTERM', 330, (s) => {
      s.node('k', 65, 75, 'Kubernetes', 'gear', { s: 'delete pod', tone: 'blue', w: 112 });
      s.node('h', 210, 75, 'sh', 'terminal', { s: 'PID 1', tone: 'amber', w: 92 });
      s.node('j', 350, 75, 'java', 'cpu', { s: 'PID 7', tone: 'green', w: 96 });
      s.link('k>h', 'h>j');
      s.text('x', 210, 165, 'CMD java -jar app.jar', { fs: 14.5 });
      s.text('y', 210, 215, '', { fs: 14 });
      s.text('z', 210, 270, '', { fs: 14 });
      s.step('A Dockerfile with CMD as a simple text. Docker starts a shell, and some shells start Java as a child. The shell is process 1.');
      s.step('The pod is deleted. SIGTERM goes to process 1, the shell. It does not hand it on.', 'k>h SIGTERM', { h: 'red|ignores it', y: { t: 'Java knows nothing', tone: 'red' } });
      s.step('For process 1 there is a special rule: signals without a handler do nothing. So 30 seconds of silence, and then the kernel kills everything.', 'k>h SIGKILL !red', { 'h,j': 'down|killed', y: { t: '30 s wait, open requests lost', tone: 'red' }, z: { t: 'exit code 137 = 128 + 9', tone: 'amber' } });
      s.step('Write it as a list, or use exec in the start script. Now Java itself is process 1.', { h: 'hide', j: 'up green|PID 1', x: { t: 'CMD ["java", "-jar", "app.jar"]', tone: 'green' }, 'y,z': { t: '' } });
      s.link('k>j');
      s.step('SIGTERM reaches Java. The shutdown hooks run, Spring finishes the open requests and closes the pools.', 'k>j SIGTERM !green', { j: 'amber|graceful', y: { t: 'exit code 143 = 128 + 15', tone: 'green' } });
      s.step('Child processes that end must be collected by process 1, otherwise they stay as zombies. If your app starts programs, put tini in front.', { z: { t: 'docker run --init', tone: 'cyan' } });
      s.step('Useful signals for Java: SIGQUIT prints a thread dump and does not stop it.', { y: { t: 'kill -3 PID: thread dump', tone: 'cyan' }, j: 'green|PID 1' });
    }),
  ],

  'package-managers': [
    term('An emergency patch, and where does this file come from?', [
      ['A new hole in OpenSSL. Which version is installed here?', "dpkg -l openssl | tail -1 | awk '{print $3}'", '3.0.13-0ubuntu3.4'],
      ['Distributions bring the repair into the old version. So the number looks old, but the change log says if the hole is closed.', 'apt changelog openssl | grep -m1 CVE-2026', '  - CVE-2026-1188: fix buffer overread in ASN.1 parser'],
      ['Install only this one. No full upgrade during an incident.', 'apt-get install --only-upgrade openssl libssl3t64', 'Setting up libssl3t64 (3.0.13-0ubuntu3.5) ...'],
      ['Done? No. Running programs still use the old library from memory. Find those that must be restarted.', 'lsof -n | grep libssl | grep DEL', 'nginx  911 root  DEL  REG  /usr/lib/x86_64-linux-gnu/libssl.so.3'],
      ['Which package owns this file?', 'dpkg -S /usr/bin/curl', 'curl: /usr/bin/curl'],
      ['Did somebody change files of a package? The 5 means another content.', 'dpkg -V nginx-common', '??5?????? c /etc/nginx/nginx.conf'],
      ['Hold a version, so that no automatic update restarts your database at 3 in the morning.', 'apt-mark hold postgresql-17', 'postgresql-17 set on hold.'],
    ]),
  ],

  'environment-variables': [
    term('Works on the console, not in the service', [
      ['By hand the app starts. As a service it says: DB_URL is missing. The console reads bashrc, systemd does not.', 'systemctl show shop -p Environment -p EnvironmentFiles', 'Environment=\nEnvironmentFiles='],
      ['What does the running process really have? The kernel shows the environment from its start.', "tr '\\0' '\\n' < /proc/4121/environ | grep -E 'JAVA|DB'", 'JAVA_HOME=/usr/lib/jvm/21'],
      ['Give it a file, readable only for root. systemd reads it before it changes the user.', 'systemctl edit shop --stdin <<< $\'[Service]\\nEnvironmentFile=/etc/shop/env\'', ''],
      ['A changed variable needs a restart. Nobody can change the environment of a running process from outside.', 'systemctl restart shop && systemctl is-active shop', 'active'],
      ['Secrets in variables are not really secret. Child processes get them, and crash reports print them.', 'docker inspect shop | grep -i password', '"DB_PASSWORD=s3cr...",'],
      ['Better as a file with mode 400. Spring Boot reads a whole folder of them.', 'ls -l /run/secrets/', '-r-------- 1 app app 24 spring.datasource.password'],
      ['One variable that all should know: the JVM reads this one alone, without any change in the start script.', 'JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75" java -version', 'Picked up JAVA_TOOL_OPTIONS: -XX:MaxRAMPercentage=75'],
    ]),
  ],

  'bash-scripting': [
    term('set -euo pipefail, and where it does not help', [
      ['A script with an empty variable. This is how servers get deleted.', 'DIR=; echo rm -rf "$DIR/"*', 'rm -rf /bin /boot /dev /etc /home ...'],
      ['With u, an unknown variable stops the script. But empty is not unknown. This form stops both.', 'echo "${DIR:?is empty}"', 'bash: DIR: is empty'],
      ['With e, the script stops at the first error. But not inside of an if, or before two ampersands.', "bash -ec 'f(){ false; echo still here; }; if f; then :; fi'", 'still here'],
      ['And local hides the error, because local itself is successful. Declare first, assign later.', "bash -ec 'f(){ local x=$(false); echo hidden; }; f'", 'hidden'],
      ['Clean up always, also after an error or Control C.', "bash -c 'T=$(mktemp); trap \"rm -f $T; echo cleaned\" EXIT; exit 3'", 'cleaned'],
      ['Let a tool read your script. shellcheck finds most of these traps, so put it into the pipeline.', 'shellcheck deploy.sh', 'SC2086: Double quote to prevent globbing and word splitting.'],
      ['And debug with x: every command is shown with its real values.', "bash -x deploy.sh 2>&1 | head -2", '+ VERSION=1.4.2\n+ curl -fsS https://repo/app-1.4.2.jar'],
    ]),
  ],

  'cron-jobs': [
    scene('Five ways how a cron job fails quietly', 330, (s) => {
      s.node('c', 75, 65, 'cron', 'clock', { s: '02:30 daily', tone: 'blue', w: 104 });
      s.node('j', 215, 65, 'backup.sh', 'terminal', { s: '-', tone: 'gray', w: 108 });
      s.node('s', 355, 65, 'Storage', 'disk', { s: 'last: today', tone: 'green', w: 104 });
      s.link('c>j', 'j>s');
      s.node('m', 215, 180, 'Watcher', 'bell', { s: 'waits for a ping', tone: 'gray', w: 122, o: 0 });
      s.link('j>m~');
      s.text('x', 210, 260, '', { fs: 14.5 });
      s.text('y', 210, 300, '', { fs: 14 });
      s.step('A backup runs each night. Everybody trusts it. Now see how it can fail, and nobody notices.', 'c>j', 'j>s !green');
      s.step('One: cron has a tiny PATH and no profile. The program is not found. The error goes into a local mail that nobody reads.', { j: 'red|not found', x: { t: 'aws: command not found', tone: 'red' }, s: 'amber|last: 9 days ago' }, 'c>j');
      s.step('Two: the night when the clock changes. 02:30 does not exist in March, and comes twice in October. Use UTC.', { j: 'gray|-', x: { t: 'TZ: UTC', tone: 'cyan' } });
      s.step('Three: it takes longer than its interval. The second starts beside the first, and both destroy each other. Use flock.', { j: 'red|runs twice', x: { t: 'flock -n /run/bk.lock', tone: 'cyan' } }, 'c>j', 'c>j');
      s.step('Four: all servers start at the same second and hit the same API. Add a random delay.', { j: 'gray|-', x: { t: 'RandomizedDelaySec=15min', tone: 'cyan' } });
      s.step('Five, the worst: the server does not exist any more, so there is not even an error. Turn it around. The job reports success, and the alarm rings when the message is missing.', { m: 'show green', j: 'green|done', s: 'green|last: today' }, 'j>m ping !green', { x: { t: 'dead man\'s switch', tone: 'green' } });
      s.step('In Kubernetes, a CronJob has the same questions: forbid parallel runs, set a deadline, and keep the job idempotent, because it can start twice.', { y: { t: 'concurrencyPolicy: Forbid', tone: 'green' } });
    }),
  ],

  ssh: [
    term('Through the bastion, without leaving a key there', [
      ['The database is in a private network. Many people copy their key to the bastion. Then every admin there can steal it.', 'ssh bastion ls -l .ssh/id_ed25519', '-rw------- 1 asha asha 411 .ssh/id_ed25519'],
      ['With J, the bastion only passes bytes on. The key stays on your laptop, and the bastion cannot read anything.', 'ssh -J asha@bastion asha@10.0.4.12 hostname', 'db-1'],
      ['A tunnel: port 5433 on your laptop is the database behind the bastion.', 'ssh -fNL 5433:db.internal:5432 bastion && ss -ltn | grep 5433', 'LISTEN 0 128 127.0.0.1:5433'],
      ['It asks for a password, although the key is there. v shows what was offered and refused.', 'ssh -v web-1 2>&1 | grep -E "Offering|Authentications"', 'debug1: Offering public key: id_ed25519\ndebug1: Authentications that can continue: publickey'],
      ['Now the other side. The reason is nearly always in this log.', 'ssh bastion sudo journalctl -u ssh -n 1', 'Authentication refused: bad ownership or modes for directory /home/asha'],
      ['Keys on 300 servers are chaos. Better: a CA signs your key for 8 hours. The servers trust only the CA.', 'ssh-keygen -s ca -I asha -n deploy -V +8h id_ed25519.pub', 'Signed user key id_ed25519-cert.pub: valid for 8 hours'],
      ['What does the server allow in the end? This prints the settings that really count.', 'sudo sshd -T | grep -E "passwordauth|permitroot"', 'permitrootlogin no\npasswordauthentication no'],
    ]),
  ],

  'curl-ping-netstat': [
    term('Why does this call need 3 seconds?', [
      ['Measure each phase. The numbers count from the start.', "curl -so /dev/null -w '%{time_namelookup} %{time_connect} %{time_appconnect} %{time_starttransfer}\\n' https://api.pay.com", '0.004 3.021 3.049 3.090'],
      ['DNS is fast, and the connect needs 3 seconds. That is the sign of lost SYN packets: repeated after 1 and after 2 more seconds.', 'nstat -az TcpExtListenOverflows TcpRetransSegs', 'TcpExtListenOverflows  0\nTcpRetransSegs         8812'],
      ['Which way do we take, and where is the loss?', 'mtr -rwnc 50 -T -P 443 api.pay.com | tail -3', '  3. 10.0.0.1     0.0%  0.4 ms\n  4. 81.2.69.1   24.0%  8.1 ms\n  5. 151.101.1.6 24.0%  9.0 ms'],
      ['24 percent loss from hop 4 to the end. So it is on the line of the provider. Proof with a recording.', "tcpdump -ni eth0 'host 151.101.1.6 and tcp[tcpflags] & tcp-syn != 0' -c 3", '14:20:01.10 > 151.101.1.6.443: Flags [S]\n14:20:02.12 > 151.101.1.6.443: Flags [S]\n14:20:04.14 > 151.101.1.6.443: Flags [S]'],
      ['The live view of all connections, by state. netstat is old and slow, use ss.', 'ss -s | sed -n 2p', 'TCP: 1840 (estab 212, closed 1590, timewait 1588)'],
      ['Test one server behind the load balancer, with the right name for TLS.', 'curl -s --resolve api.pay.com:443:10.0.4.7 https://api.pay.com/version', '{"version":"1.4.2"}'],
      ['No curl in the container? Bring your tools along, into the same network.', 'kubectl debug -it orders-7d9 --image=nicolaka/netshoot', 'Defaulting debug container name to debugger-x2p.'],
    ]),
  ],

  'systemd-and-services': [
    term('A service that repairs itself, and knows its limits', [
      ['The shop service is dead. Not started again, although Restart is set. Why?', 'systemctl status shop | sed -n 3,4p', '   Active: failed (Result: start-limit-hit)\n  Process: 5120 ExecStart=/usr/bin/java -jar app.jar (code=exited, status=1)'],
      ['It crashed 5 times in 10 seconds, so systemd gave up. The reason is in the journal. b means since the last boot.', 'journalctl -u shop -b -p err -n 2 -o cat', 'Failed to bind to port 8080\nAddress already in use'],
      ['Somebody else has the port.', 'ss -ltnp sport = :8080', 'LISTEN 0 100 *:8080 users:(("java",pid=3977,fd=12))'],
      ['Which service does this process belong to?', 'systemctl status 3977 | head -1', 'shop-old.service - Old shop'],
      ['The old one was only stopped, not disabled. After the reboot it came back.', 'systemctl disable --now shop-old && systemctl reset-failed shop && systemctl start shop', 'Removed "/etc/systemd/system/multi-user.target.wants/shop-old.service".'],
      ['Which limits does it have? Memory and tasks count for the service with all its children.', 'systemctl show shop -p MemoryMax -p MemoryCurrent -p LimitNOFILE', 'MemoryCurrent=1288490188\nMemoryMax=2147483648\nLimitNOFILE=524288'],
      ['How open is it for an attacker? 10 is bad. Some lines in the unit file bring it down to 2.', 'systemd-analyze security shop | tail -1', 'Overall exposure level for shop.service: 9.2 UNSAFE'],
    ]),
  ],
};
