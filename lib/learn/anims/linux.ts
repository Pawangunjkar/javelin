import { scene, term, type Anim } from '../stage';

export const linux: Record<string, Anim[]> = {
  'file-system-hierarchy': [
    scene('One tree with one root', 290, (s) => {
      s.node('r', 210, 38, '/', 'folder', { tone: 'amber', w: 88, s: 'the root' });
      const dir = (id: string, x: number, y: number, t: string, sub: string, tone: 'blue' | 'green' | 'violet' | 'cyan' | 'red') => {
        s.node(id, x, y, t, 'folder', { tone, w: 92, s: sub });
      };
      s.step('Linux has no C: and D: drives. Everything hangs on one tree. The top is called root and is written as "/".');
      dir('h', 58, 140, '/home', 'people', 'blue');
      s.link('r-h');
      s.step('/home: here live the people. Asha has /home/asha with all the personal files.', 'r>h');
      dir('e', 160, 140, '/etc', 'settings', 'violet');
      s.link('r-e');
      s.step('/etc: the settings of the system and the programs. Normal text files.', 'r>e');
      dir('v', 262, 140, '/var', 'changes a lot', 'green');
      s.link('r-v');
      s.step('/var: things that change all the time, like logs and databases.', 'r>v');
      dir('u', 364, 140, '/usr', 'programs', 'cyan');
      s.link('r-u');
      s.step('/usr: the installed programs. For example /usr/bin/java.', 'r>u');
      s.node('l', 262, 246, '/var/log', 'file', { tone: 'green', w: 92, s: 'logs' });
      s.node('n', 160, 246, '/etc/hosts', 'file', { tone: 'violet', w: 98, s: 'a file' });
      s.link('v-l', 'e-n');
      s.step('A path is the way from the root to a file: / → var → log. If something is broken, look here first.', { 'r,v,l': 'amber' }, 'r>v', 'v>l');
      s.step('Two more: /tmp is for short use and gets cleaned. /proc is not on the disk at all: it shows the running system as files.');
    }),
  ],

  'ls-cd-pwd': [
    term('Look around and walk', [
      ['pwd means "print working directory": where am I?', 'pwd', '/home/asha'],
      ['ls shows what is in this folder.', 'ls', 'app  notes.txt  photos'],
      ['ls -l shows details: rights, owner, size and date.', 'ls -l', 'drwxr-xr-x 3 asha dev  4096 May  1 app\n-rw-r--r-- 1 asha dev   812 May  2 notes.txt\ndrwxr-xr-x 2 asha dev  4096 Apr 28 photos'],
      ['ls -a also shows hidden files. Their names start with a dot.', 'ls -a', '.  ..  .bashrc  .ssh  app  notes.txt  photos'],
      ['cd means "change directory": go into a folder.', 'cd app'],
      ['We are one step deeper.', 'pwd', '/home/asha/app'],
      ['Two dots mean the folder above. So this goes one step back.', 'cd ..'],
      ['A path that starts with / is absolute. It works from everywhere.', 'cd /var/log && pwd', '/var/log'],
      ['cd without anything brings you home. And "cd -" goes to the last place.', 'cd && pwd', '/home/asha'],
    ]),
  ],

  'cp-mv-rm': [
    scene('Copy, move, delete', 270, (s) => {
      s.zone('a', 14, 14, 180, 170, '~/app', { tone: 'blue' });
      s.zone('b', 226, 14, 180, 170, '~/backup', { tone: 'green' });
      s.cell('f', 104, 74, 'app.jar', { w: 120, h: 38, tone: 'blue' });
      s.cell('c', 210, 226, '$ _', { w: 330, h: 38, tone: 'gray' });
      s.step('Three commands for files. Look at what happens to the original.');
      s.set('c', { t: '$ cp app.jar ~/backup/' });
      s.cell('g', 316, 74, 'app.jar', { w: 120, h: 38, tone: 'green' });
      s.step('cp copies. The original stays, and now there are two files.', 'f>g');
      s.set('c', { t: '$ mv app.jar old.jar' });
      s.step('mv with a new name in the same folder: the file is renamed.', { f: { t: 'old.jar' } });
      s.set('c', { t: '$ mv old.jar ~/backup/' });
      s.step('mv with another folder: the file moves. It is no longer in the first folder.', { f: { x: 316, y: 128 } });
      s.set('c', { t: '$ rm ~/backup/old.jar', tone: 'red' });
      s.step('rm deletes. There is no recycle bin! The file is gone.', { f: 'red' }, { f: 'hide' });
      s.set('c', { t: '$ rm -ri ~/backup' });
      s.step('For folders you need -r (recursive). With -i Linux asks before each file. Never run "rm -rf" without reading the path twice.');
    }),
  ],

  'mkdir-touch': [
    scene('Build a project folder', 304, (s) => {
      s.cell('c', 210, 274, '$ _', { w: 380, h: 36, tone: 'gray' });
      s.node('p', 210, 40, 'shop', 'folder', { tone: 'amber', w: 92 });
      s.set('c', { t: '$ mkdir shop' });
      s.step('mkdir makes a new folder. An error comes if it already exists.');
      s.set('c', { t: '$ mkdir -p shop/src/main/java' });
      s.node('s1', 52, 130, 'src', 'folder', { tone: 'blue', w: 80 });
      s.node('s2', 52, 210, 'main', 'folder', { tone: 'blue', w: 80 });
      s.node('s3', 158, 210, 'java', 'folder', { tone: 'blue', w: 80 });
      s.link('p-s1', 's1-s2', 's2-s3');
      s.step('With -p it makes all the folders on the way: src, main and java. And there is no error if they exist.', 'p>s1', 's1>s2', 's2>s3');
      s.set('c', { t: '$ touch shop/README.md' });
      s.node('r', 158, 130, 'README.md', 'file', { tone: 'green', w: 100, s: '0 bytes' });
      s.link('p-r');
      s.step('touch makes an empty file.', 'p>r');
      s.set('c', { t: '$ touch shop/README.md' });
      s.step('If the file exists already, nothing is lost. Only the date is set to "now". This is what the name means: touch it for a moment.', { r: 'green|date: now' });
      s.set('c', { t: '$ mkdir shop/{test,docs}' });
      s.node('t', 266, 130, 'test', 'folder', { tone: 'violet', w: 80 });
      s.node('d', 366, 130, 'docs', 'folder', { tone: 'violet', w: 80 });
      s.link('p-t', 'p-d');
      s.step('A nice trick: the shell turns {test,docs} into two names. One command, two folders.', 'p>t | p>d');
    }),
  ],

  'cat-less-head-tail': [
    scene('Which part do you see?', 290, (s) => {
      s.zone('f', 14, 10, 236, 270, 'app.log (10 lines here, a million in real life)', { tone: 'gray' });
      for (let i = 0; i < 10; i += 1) s.cell(`l${i}`, 132, 44 + i * 24, `${i + 1}  ${i === 8 ? 'ERROR no space' : 'INFO  request ok'}`, { w: 206, h: 21 });
      const all = Array.from({ length: 10 }, (_, i) => `l${i}`);
      s.cell('c', 338, 40, '$ cat', { w: 140, h: 36, tone: 'blue' });
      s.setAll(all, 'dim');
      s.step('You want to look into a file. There are four tools for it. Watch which lines they show.');
      s.setAll(all, 'show blue');
      s.step('cat prints everything at once. Good for short files, bad for a log with a million lines.');
      s.set('c', { t: '$ head -n 3', tone: 'green' });
      s.setAll(all.slice(3), 'dim');
      s.setAll(all.slice(0, 3), 'green');
      s.step('head shows the beginning. Here the first 3 lines. Without a number: 10.');
      s.set('c', { t: '$ tail -n 3', tone: 'amber' });
      s.setAll(all.slice(0, 7), 'dim');
      s.setAll(all.slice(7), 'show amber');
      s.step('tail shows the end. In logs the newest lines are at the end, so you need this one most often.');
      s.set('c', { t: '$ tail -f', tone: 'red' });
      s.node('a', 338, 220, 'App', 'server', { tone: 'red', w: 100, s: 'is writing' });
      s.step('tail -f stays open and shows new lines at the moment they are written. Stop it with Ctrl + C.', 'a>l9 new !red', { l9: { t: '11 ERROR disk full', tone: 'red' } });
      s.set('a', 'hide');
      s.set('c', { t: '$ less', tone: 'violet' });
      s.setAll(all, 'dim');
      s.setAll(all.slice(2, 6), 'show violet');
      s.step('less opens a window that you can move. It does not load the whole file, so even 10 GB are no problem.', { l2: 'dim', l6: 'show violet' }, { l3: 'dim', l7: 'show violet' });
      s.step('In less: space = next page, /word = search, G = end, g = start, q = quit.');
    }),
  ],

  'permissions-chmod': [
    scene('Read the letters, build the number', 290, (s) => {
      const letters = ['r', 'w', 'x', 'r', '-', 'x', 'r', '-', '-'];
      const x = (i: number) => 50 + i * 36 + Math.floor(i / 3) * 16;
      s.zone('z0', 28, 40, 116, 74, 'owner', { tone: 'blue' });
      s.zone('z1', 152, 40, 116, 74, 'group', { tone: 'green' });
      s.zone('z2', 276, 40, 116, 74, 'others', { tone: 'amber' });
      letters.forEach((l, i) => s.cell(`c${i}`, x(i), 86, l, { w: 32, h: 34, tone: (['blue', 'green', 'amber'] as const)[Math.floor(i / 3)] }));
      s.text('t', 210, 18, '-rwxr-xr--  deploy.sh', { fs: 15, tone: 'gray' });
      s.step('ls -l shows these letters for each file. There are three groups with three letters each.');
      s.step('r = read, w = write, x = execute (run it). A minus means: not allowed.');
      s.step('The owner may do everything. The group may read and run it. All others may only read.', { 'c0,c1,c2': 'violet' }, { 'c0,c1,c2': 'blue', 'c3,c4,c5': 'violet' }, { 'c3,c4,c5': 'green', 'c6,c7,c8': 'violet' }, { 'c6,c7,c8': 'amber' });
      const nums = [4, 2, 1, 4, 0, 1, 4, 0, 0];
      nums.forEach((n, i) => s.cell(`n${i}`, x(i), 140, String(n), { w: 32, h: 28, tone: n ? 'cyan' : 'gray' }));
      s.step('Now the number: r counts 4, w counts 2, x counts 1.');
      s.cell('s0', x(1), 192, '7', { w: 60, h: 40, tone: 'blue' });
      s.cell('s1', x(4), 192, '5', { w: 60, h: 40, tone: 'green' });
      s.cell('s2', x(7), 192, '4', { w: 60, h: 40, tone: 'amber' });
      s.step('Add them for each group: 4+2+1 = 7, 4+0+1 = 5, 4+0+0 = 4.', 'n1>s0 | n4>s1 | n7>s2');
      s.cell('cmd', 210, 256, '$ chmod 754 deploy.sh', { w: 260, h: 38, tone: 'violet' });
      s.step('So "chmod 754 deploy.sh" sets exactly these rights.');
      s.set('cmd', { t: '$ chmod 600 id_ed25519' });
      s.set('t', { t: '-rw-------  id_ed25519' });
      ['r', 'w', '-', '-', '-', '-', '-', '-', '-'].forEach((l, i) => s.set(`c${i}`, { t: l }));
      [4, 2, 0, 0, 0, 0, 0, 0, 0].forEach((n, i) => s.set(`n${i}`, { t: String(n) }));
      s.set('s0', { t: '6' });
      s.set('s1', { t: '0' });
      s.set('s2', { t: '0' });
      s.step('A private key: only the owner may read and write. 600. SSH even refuses to use the key if others can read it.');
    }),
  ],

  'ownership-chown': [
    scene('Who does this file belong to?', 270, (s) => {
      s.node('f', 210, 60, 'app.log', 'file', { tone: 'amber', w: 140, s: 'root : root' });
      s.node('a', 70, 200, 'app user', 'gear', { tone: 'blue', w: 110, s: 'runs the app' });
      s.node('d', 350, 200, 'dev group', 'users', { tone: 'green', w: 110, s: 'Asha, Ben' });
      s.link('a-f', 'd-f');
      s.step('Each file has an owner and a group. This log was created by root, so it belongs to root.');
      s.step('Now the app wants to write into it. It runs as the user "app". Permission denied!', 'a>f write !red', { a: 'red|denied' });
      s.cell('c', 210, 132, '$ sudo chown app:dev app.log', { w: 250, h: 34, tone: 'violet' });
      s.set('f', 'blue|app : dev');
      s.step('chown changes the owner. "app:dev" means: owner app, group dev. Only root may do this, so we need sudo.');
      s.set('c', 'hide');
      s.set('a', 'blue|runs the app');
      s.step('Now the app is the owner and can write.', 'a>f write !green', { a: 'green|works' });
      s.step('And everyone in the dev group can read it, because the group has the r right.', 'f>d read !green', { d: 'green|can read' });
      s.step('For a whole folder use -R: "chown -R app:dev /opt/app". Check the path twice before you press Enter.');
    }),
  ],

  'users-and-groups': [
    scene('Who may do what?', 290, (s) => {
      s.node('a', 60, 50, 'asha', 'user', { tone: 'blue', w: 84, s: 'uid 1001' });
      s.node('b', 60, 145, 'ben', 'user', { tone: 'cyan', w: 84, s: 'uid 1002' });
      s.node('w', 60, 240, 'nginx', 'gear', { tone: 'gray', w: 84, s: 'uid 101' });
      s.zone('g', 160, 40, 116, 100, 'group: dev', { tone: 'green' });
      s.node('p', 350, 90, '/opt/app', 'folder', { tone: 'amber', w: 104, s: 'group dev' });
      s.node('r', 350, 222, 'root', 'lock', { tone: 'red', w: 104, s: 'uid 0: all rights' });
      s.step('Linux knows people and programs as users. For the system, only the number (uid) counts.');
      s.cell('m1', 218, 82, 'asha', { w: 88, h: 26, tone: 'blue' });
      s.cell('m2', 218, 114, 'ben', { w: 88, h: 26, tone: 'cyan' });
      s.step('Asha and Ben work on the same project. So we put both into the group "dev".', 'a>m1 | b>m2');
      s.step('The folder belongs to the group dev. So both can work in it. A new colleague? Only add them to the group.', 'm1>p !green | m2>p !green', { p: 'green|2 may write' });
      s.step('Services have their own users too. If somebody breaks into nginx, the attacker has only the few rights of nginx.', 'w>p !red', { w: 'red|no access' });
      s.step('root has the number 0 and may do everything, also destroy everything. Do not work as root.');
      s.link('a-r~');
      s.step('Use sudo instead: Asha runs ONE command as root. It asks for a password and is written to a log.', 'a>r sudo', { r: 'amber|1 command, logged' });
    }),
  ],

  grep: [
    term('Find lines in files', [
      ['A small log file. Normally it has thousands of lines.', 'cat app.log', '10:01 INFO  start\n10:02 ERROR payment timeout\n10:03 INFO  order 7\n10:04 error mail failed'],
      ['grep shows only the lines that contain the word.', 'grep ERROR app.log', '10:02 ERROR payment timeout'],
      ['-i ignores big and small letters. Now we find both.', 'grep -i error app.log', '10:02 ERROR payment timeout\n10:04 error mail failed'],
      ['-n shows the line number, -c only counts.', 'grep -in error app.log', '2:10:02 ERROR payment timeout\n4:10:04 error mail failed'],
      ['-v turns it around: all lines WITHOUT the word.', 'grep -v INFO app.log', '10:02 ERROR payment timeout\n10:04 error mail failed'],
      ['-A 1 shows one more line after the match. Very useful for stack traces.', 'grep -A 1 ERROR app.log', '10:02 ERROR payment timeout\n10:03 INFO  order 7'],
      ['-r searches in all the files of a folder.', 'grep -rn "jdbc:" src/', 'src/main/resources/application.yml:4:  url: jdbc:postgresql://db/shop'],
      ['-E allows patterns: ERROR or WARN at the same time.', 'grep -cE "ERROR|WARN" app.log', '1'],
    ]),
  ],

  find: [
    term('Find files by name, size or age', [
      ['find walks through all folders. First: WHERE, then: WHAT.', 'find . -name "*.log"', './app.log\n./old/app-1.log\n./old/app-2.log'],
      ['-type d finds only folders, -type f only files.', 'find . -type d', '.\n./old\n./src'],
      ['Which files are bigger than 100 MB? Good when the disk is full.', 'find /var -type f -size +100M', '/var/log/syslog.1\n/var/lib/docker/big.img'],
      ['Which logs are older than 7 days?', 'find . -name "*.log" -mtime +7', './old/app-1.log\n./old/app-2.log'],
      ['-exec runs a command for each file. The {} is the place for the name.', 'find . -name "*.log" -mtime +7 -exec ls -lh {} +', '-rw-r--r-- 1 app dev 88M Apr 11 ./old/app-1.log\n-rw-r--r-- 1 app dev 91M Apr 12 ./old/app-2.log'],
      ['The list is right? Only now delete. Always look first!', 'find . -name "*.log" -mtime +7 -delete'],
      ['Remember: grep looks INSIDE files, find looks FOR files.', 'find . -name "*.log"', './app.log'],
    ]),
  ],

  'pipes-and-redirection': [
    scene('Small tools in a row', 310, (s) => {
      s.cell('cmd', 210, 24, 'cat app.log | grep ERROR | sort | uniq -c', { w: 400, h: 34, tone: 'gray' });
      s.node('a', 56, 96, 'cat', 'file', { tone: 'blue', w: 80, s: '5 lines' });
      s.node('b', 158, 96, 'grep', 'search', { tone: 'amber', w: 80 });
      s.node('c', 260, 96, 'sort', 'chart', { tone: 'violet', w: 80 });
      s.node('d', 362, 96, 'uniq -c', 'gear', { tone: 'green', w: 84 });
      s.link('a>b', 'b>c', 'c>d');
      s.step('The sign | is a pipe. The output of the left command flows into the right one, like water.');
      const lines = ['ERROR disk', 'INFO ok', 'ERROR mail', 'INFO ok', 'ERROR disk'];
      lines.forEach((t, i) => s.cell(`l${i}`, 74, 158 + i * 30, t, { w: 124, h: 26, tone: 'blue' }));
      s.step('cat reads the file and sends all 5 lines.', 'a>b *5');
      s.setAll(['l1', 'l3'], 'hide');
      s.step('grep lets only the lines with ERROR through. 3 lines are left.', { b: 'amber|3 lines' }, { 'l0,l2,l4': { x: 158, tone: 'amber' } }, 'b>c *3');
      s.step('sort puts equal lines next to each other: disk, disk, mail.', { c: 'violet|sorted' }, { l0: { x: 240, y: 158, tone: 'violet' }, l4: { x: 240, y: 188, tone: 'violet' }, l2: { x: 240, y: 218, tone: 'violet' } }, 'c>d *3');
      s.setAll(['l0', 'l2', 'l4'], 'hide');
      s.cell('o1', 346, 158, '2 ERROR disk', { w: 134, h: 26, tone: 'green' });
      s.cell('o2', 346, 188, '1 ERROR mail', { w: 134, h: 26, tone: 'green' });
      s.step('uniq -c counts equal lines that stand together. The answer: "disk" is the biggest problem.', { d: 'green|counted' });
      s.node('f', 150, 250, 'result.txt', 'disk', { tone: 'cyan', w: 116 });
      s.set('cmd', { t: '… | uniq -c > result.txt' });
      s.step('The sign > writes the result into a file instead of the screen. Attention: > overwrites the file, >> adds at the end.', 'o1>f | o2>f', { f: 'cyan|saved' });
      s.step('There are two outputs: 1 = normal, 2 = errors. "2> err.txt" saves only the errors. "> all.txt 2>&1" saves both together.');
    }),
  ],

  processes: [
    scene('A program that runs', 280, (s) => {
      s.node('i', 210, 40, 'systemd', 'gear', { tone: 'amber', w: 100, s: 'PID 1' });
      s.node('n', 76, 140, 'nginx', 'server', { tone: 'green', w: 100, s: 'PID 410' });
      s.node('b', 210, 140, 'bash', 'terminal', { tone: 'blue', w: 100, s: 'PID 902' });
      s.node('j', 344, 140, 'java', 'box', { tone: 'violet', w: 100, s: 'PID 1377' });
      s.link('i-n', 'i-b', 'i-j');
      s.step('A process is a running program. Each one has a number, the PID. The first is number 1, and all others come from it.');
      s.node('l', 210, 240, 'ls', 'folder', { tone: 'cyan', w: 100, s: 'PID 950' });
      s.link('b-l');
      s.step('You type "ls" in bash. Bash starts a child process. It does its work and ends.', 'b>l', { l: 'gray|finished' });
      s.set('l', 'hide');
      s.step('Each process has a state: R = is running, S = sleeps and waits for work. Most of them sleep.', { n: 'green|S: sleeping', j: 'violet|R: running' });
      s.step('One java process suddenly uses 98% of the CPU. How do you find it? With top or ps.', { j: 'red|CPU 98%' });
    }),
    term('Find the hungry process', [
      ['ps aux lists all processes. We sort by CPU and take the first lines.', 'ps aux --sort=-%cpu | head -3', 'USER   PID %CPU %MEM COMMAND\napp   1377 98.2 41.0 java -jar shop.jar\nroot   410  0.3  0.2 nginx: master'],
      ['top shows it live. In top: P sorts by CPU, M by memory, q quits.', 'top -bn1 | head -4', 'top - 10:31:02 up 12 days, load average: 3.92, 2.10, 1.05\nTasks: 143 total, 2 running, 141 sleeping\n%Cpu(s): 97.8 us, 1.2 sy, 1.0 id\nMiB Mem: 7950 total, 310 free'],
      ['Which thread in the Java process is it? -H shows threads.', 'top -H -bn1 -p 1377 | tail -2', '1402 app  97.9  java\n1377 app   0.0  java'],
      ['pgrep finds the number by the name.', 'pgrep -f shop.jar', '1377'],
      ['How much memory is left? Look at "available", not at "free".', 'free -h', '        total   used   free   available\nMem:    7.8Gi  6.9Gi  310Mi   640Mi'],
    ]),
  ],

  'kill-and-signals': [
    scene('Ask politely, then use force', 280, (s) => {
      s.node('u', 60, 70, 'You', 'terminal', { tone: 'blue', w: 88 });
      s.node('k', 205, 70, 'Kernel', 'cpu', { tone: 'amber', w: 92 });
      s.node('p', 354, 70, 'java', 'box', { tone: 'green', w: 104, s: 'PID 1377' });
      s.link('u-k', 'k-p');
      s.zone('z', 236, 130, 172, 132, 'The app is busy with', { tone: 'gray' });
      ['order 7', 'order 8', 'a file'].forEach((t, i) => s.cell(`w${i}`, 322, 172 + i * 32, t, { w: 140, h: 26, tone: 'blue' }));
      s.step('kill does not always kill. It sends a signal, a short message, to a process.');
      s.cell('c', 116, 180, '$ kill 1377', { w: 196, h: 38, tone: 'gray' });
      s.step('"kill 1377" sends SIGTERM (15): "Please stop." The process gets it and can react.', 'u>k', 'k>p TERM', { p: 'amber|shutting down' });
      s.step('A good app finishes its work: it ends the open orders, closes the file, and then it stops.', { w0: 'green' }, { w1: 'green' }, { w2: 'green' }, { p: 'gray|finished, clean' });
      s.set('p', 'red|hangs');
      s.setAll(['w0', 'w1', 'w2'], 'blue');
      s.set('c', { t: '$ kill -9 1377' });
      s.step('Another day the app hangs and does not react to TERM. Then there is SIGKILL (9).');
      s.step('The process never sees this signal. The kernel removes it at once. Open work is lost, and files may be broken.', 'u>k', 'k>p KILL !red', { p: 'down|killed', 'w0,w1,w2': 'red' });
      s.step('So: first TERM, wait some seconds, and only then KILL. Docker and Kubernetes do exactly the same. By the way: Ctrl + C sends SIGINT (2).');
    }),
  ],

  'package-managers': [
    scene('One command, and all the parts come', 280, (s) => {
      s.node('u', 60, 60, 'Your server', 'server', { tone: 'blue', w: 100, s: 'apt install' });
      s.node('r', 340, 60, 'Repository', 'cloud', { tone: 'amber', w: 120, s: '60,000 packages' });
      s.link('u-r');
      s.step('You need nginx. You do not look for it on a website. You ask the package manager.');
      s.step('First "apt update": it gets the newest list of packages. It installs nothing.', 'u>r list?', 'r>u list !cyan', { u: 'blue|list is fresh' });
      s.node('n', 210, 160, 'nginx', 'box', { tone: 'green', w: 96 });
      s.node('a', 110, 242, 'libssl', 'box', { tone: 'violet', w: 96 });
      s.node('b', 310, 242, 'libpcre', 'box', { tone: 'violet', w: 96 });
      s.link('n-a', 'n-b');
      s.step('Then "apt install nginx". The manager sees: nginx needs two more libraries. These are dependencies.', 'n>a needs | n>b needs');
      s.step('It downloads all three and checks the signatures. So nobody can give you a changed package.', 'r>u 3 files !green', { 'n,a,b': 'green|signature OK' });
      s.step('It installs them in the correct order: first the libraries, then nginx.', { 'a,b': 'green|installed' }, { n: 'green|installed' }, { u: 'green|nginx runs' });
      s.step('"apt upgrade" brings all programs to the newest version. This is important for security.');
      s.step('Other Linux systems, same idea: Debian and Ubuntu use apt, Red Hat and Fedora use dnf, Alpine uses apk.');
    }),
  ],

  'environment-variables': [
    scene('Notes that every child process gets', 290, (s) => {
      s.node('b', 90, 60, 'bash', 'terminal', { tone: 'blue', w: 130, s: 'your shell' });
      s.node('j', 330, 60, 'java', 'box', { tone: 'violet', w: 130, s: 'child process' });
      s.link('b-j');
      s.cell('c', 210, 262, '$ _', { w: 380, h: 36, tone: 'gray' });
      s.cell('b1', 90, 126, 'HOME=/home/asha', { w: 156, h: 30, tone: 'blue' });
      s.step('Each process has a small list of names and values. They are called environment variables.');
      s.set('c', { t: '$ PORT=9090' });
      s.cell('b2', 90, 162, 'PORT=9090', { w: 156, h: 30, tone: 'gray' });
      s.step('This makes a variable only for this shell. Children do not get it.');
      s.set('c', { t: '$ java -jar app.jar' });
      s.cell('j1', 330, 126, 'HOME=/home/asha', { w: 156, h: 30, tone: 'violet' });
      s.step('We start java. It gets a COPY of the exported variables. HOME is there, but PORT is missing!', 'b>j start', 'b1>j1', { j: 'red|PORT = ?' });
      s.set('c', { t: '$ export PORT=9090' });
      s.set('b2', 'blue');
      s.step('With export, the variable is given to all children.');
      s.set('c', { t: '$ java -jar app.jar' });
      s.set('j', 'violet|child process');
      s.cell('j2', 330, 162, 'PORT=9090', { w: 156, h: 30, tone: 'violet' });
      s.step('Start it again: now java sees PORT=9090.', 'b>j start', 'b2>j2', { j: 'green|listens on 9090' });
      s.cell('j3', 330, 198, 'PORT=1', { w: 156, h: 30, tone: 'red' });
      s.step('It is only a copy. If java changes its value, your shell does not notice it. Values go only from parent to child.');
      s.set('j3', 'hide');
      s.set('c', { t: "$ echo 'export PORT=9090' >> ~/.bashrc" });
      s.step('When you close the terminal, everything is gone. To keep it, write it into ~/.bashrc.');
    }),
  ],

  'bash-scripting': [
    scene('A script runs line by line', 230, (s) => {
      s.node('a', 70, 60, 'app', 'folder', { tone: 'blue', w: 96, s: '3 files' });
      s.node('b', 340, 60, 'backup', 'disk', { tone: 'green', w: 120, s: 'empty' });
      s.link('a-b');
      s.cell('o', 210, 184, 'output: …', { w: 360, h: 38, tone: 'gray' });
      s.hl = 1;
      s.step('A script is a text file with commands. The first line says which program runs it: bash.');
      s.hl = 2;
      s.step('A safety belt: stop at the first error (-e), at unknown variables (-u), and at errors inside pipes.');
      s.hl = [4, 5];
      s.v = { dir: 'app', target: 'backup' };
      s.step('Variables: no spaces around the "="! $1 is the first word that you give to the script.');
      s.hl = 7;
      s.step('if with [[ ]] tests something. -d means "is this a folder?" It exists, so we go on.', { a: 'green|exists' });
      s.hl = [12, 13, 14];
      const files = ['a.txt', 'b.txt', 'c.txt'];
      files.forEach((f, i) => {
        s.v = { dir: 'app', target: 'backup', file: f };
        s.set('o', { t: `output: saved ${f}`, tone: 'cyan' });
        s.step(i === 0 ? 'The for loop takes one file after another. First a.txt.' : `Next one: ${f}.`, `a>b ${f}`, { b: `green|${i + 1} ${i ? 'files' : 'file'}` });
      });
      s.hl = 16;
      s.set('o', { t: 'output: done, 3 files', tone: 'green' });
      s.step('At the end the script says what it did. $(…) puts the result of a command into the text.');
      s.hl = undefined;
      s.step('Make it runnable with "chmod +x backup.sh", and start it with "./backup.sh app". Exit code 0 means OK, everything else is an error.');
    }, { lang: 'bash', code: `#!/usr/bin/env bash
set -euo pipefail

dir="\${1:-app}"
target="backup"

if [[ ! -d "$dir" ]]; then
  echo "no folder $dir" >&2
  exit 1
fi

for file in "$dir"/*.txt; do
  cp "$file" "$target/"
  echo "saved $(basename "$file")"
done
echo "done, $(ls "$target" | wc -l) files"` }),
  ],

  'cron-jobs': [
    scene('Five fields, one clock', 290, (s) => {
      const names = ['minute', 'hour', 'day', 'month', 'weekday'];
      const show = (v: string[]) => v.forEach((t, i) => s.set(`f${i}`, { t }));
      ['30', '2', '*', '*', '*'].forEach((t, i) => {
        s.cell(`f${i}`, 58 + i * 76, 44, t, { w: 64, h: 44, tone: 'blue' });
        s.text(`n${i}`, 58 + i * 76, 80, names[i], { fs: 12, tone: 'gray' });
      });
      s.node('k', 90, 160, '02:29', 'clock', { tone: 'amber', w: 110, s: 'Monday' });
      s.node('j', 330, 160, 'backup.sh', 'file', { w: 120, s: 'waits' });
      s.link('k>j');
      s.step('cron is an alarm clock for commands. Each job has five fields for the time. A star means "every".');
      s.step('30 2 * * * means: minute 30, hour 2, every day, every month, every weekday.', { f0: 'green' }, { f1: 'green' });
      s.step('It is 02:30. The time fits, so cron starts the script.', { k: { t: '02:30' } }, 'k>j start !green', { j: 'green|is running' });
      show(['*/15', '*', '*', '*', '*']);
      s.set('j', 'plain|waits');
      s.setAll(['f0', 'f1'], 'blue');
      s.step('*/15 * * * * means every 15 minutes: 02:45, 03:00, 03:15…', { k: { t: '02:45' } }, 'k>j !green', { k: { t: '03:00' } }, 'k>j !green', { k: { t: '03:15' } }, 'k>j !green');
      show(['0', '9', '*', '*', '1-5']);
      s.step('0 9 * * 1-5 means at 9:00 from Monday to Friday. (0 and 7 are both Sunday.)', { k: { t: '09:00' } }, 'k>j !green');
      s.cell('l', 210, 254, '>> /var/log/backup.log 2>&1', { w: 300, h: 38, tone: 'violet' });
      s.step('Nobody sees the output of a cron job. So always write it into a log file.', 'j>l');
      s.step('And use full paths: cron does not know your PATH. "java" may not be found, but "/usr/bin/java" is.');
    }),
  ],

  ssh: [
    scene('Log in without sending a secret', 300, (s) => {
      s.node('l', 80, 60, 'Your laptop', 'laptop', { tone: 'blue', w: 126 });
      s.node('v', 340, 60, 'Server', 'server', { tone: 'green', w: 126, s: 'port 22' });
      s.link('l-v');
      s.step('SSH opens a terminal on another computer. Everything is encrypted.');
      s.cell('k', 80, 126, 'private key', { w: 126, h: 32, tone: 'red' });
      s.cell('o', 80, 164, 'public key', { w: 126, h: 32, tone: 'cyan' });
      s.step('"ssh-keygen" makes two keys that belong together. The private one is secret and never leaves your laptop.');
      s.cell('p', 340, 126, 'public key', { w: 126, h: 32, tone: 'cyan' });
      s.step('"ssh-copy-id" puts the public key on the server. It is like a lock: everybody may see it.', 'o>p');
      s.step('Now "ssh asha@server". First your laptop checks: is this really my server? It compares the fingerprint in known_hosts.', 'l>v hello', 'v>l fingerprint !cyan', { l: 'blue|server is OK' });
      s.step('The server says: "Prove that you have the private key." Your laptop signs a message with it. The key itself is never sent!', 'v>l prove it', 'k>l sign !red', 'l>v signature !green');
      s.step('The server checks the signature with the public key. It fits. You are in!', 'p>v check !cyan', { v: 'green|welcome, asha' });
      s.step('Everything you type and see is now encrypted.', 'l>v *5 !green | v>l *5 !green');
      s.node('d', 340, 236, 'Database', 'db', { tone: 'violet', w: 126, s: 'only inside' });
      s.link('v-d');
      s.step('A useful trick: a tunnel. "ssh -L 5433:localhost:5432 asha@server". Your local port 5433 now ends at the database on the server.', 'l>v :5433', 'v>d :5432', 'd>v !green', 'v>l !green');
    }),
  ],

  'curl-ping-netstat': [
    term('Why does the website not work?', [
      ['Step 1: is the computer reachable? ping sends a small packet and waits for the echo.', 'ping -c 2 shop.com', '64 bytes from 5.6.7.8: time=12.1 ms\n64 bytes from 5.6.7.8: time=11.8 ms\n2 packets transmitted, 2 received, 0% packet loss'],
      ['Step 2: does the name give the correct address?', 'dig +short shop.com', '5.6.7.8'],
      ['Step 3: ask the web server. -I shows only the headers.', 'curl -I https://shop.com', 'HTTP/2 502\nserver: nginx'],
      ['502: nginx works, but the app behind it does not. We go to the server. Is the app listening?', 'ss -tlnp', 'State   Local Address:Port  Process\nLISTEN  0.0.0.0:443         nginx\nLISTEN  127.0.0.1:5432      postgres'],
      ['Port 8080 is missing. The app is not running! We start it.', 'sudo systemctl start shop'],
      ['Test directly on the server.', 'curl -s localhost:8080/health', '{"status":"UP"}'],
      ['And from outside. -w prints extra numbers, here the code and the time.', 'curl -s -o /dev/null -w "%{http_code} %{time_total}s" https://shop.com', '200 0.084s'],
      ['A POST with JSON is also easy.', 'curl -X POST localhost:8080/orders -H "Content-Type: application/json" -d \'{"bookId":42}\'', '{"id":71,"status":"NEW"}'],
    ]),
  ],

  'systemd-and-services': [
    scene('A nanny for your app', 290, (s) => {
      s.node('d', 80, 60, 'systemd', 'gear', { tone: 'amber', w: 110, s: 'PID 1' });
      s.node('a', 330, 60, 'shop', 'box', { w: 120, s: 'stopped' });
      s.link('d>a');
      s.cell('c', 210, 262, '$ _', { w: 340, h: 36, tone: 'gray' });
      s.node('j', 210, 180, 'journal', 'book', { tone: 'cyan', w: 120, s: 'all logs' });
      s.link('a-j~');
      s.step('If you start an app in a terminal, it stops when you log out. A real service needs somebody who looks after it: systemd.');
      s.hl = [4, 5, 6];
      s.step('You write a small file: which user, which command, and what to do when it crashes.');
      s.hl = undefined;
      s.set('c', { t: '$ sudo systemctl start shop' });
      s.step('start: run it now.', 'd>a start', { a: 'green|active (running)' });
      s.hl = 10;
      s.set('c', { t: '$ sudo systemctl enable shop' });
      s.step('enable: also start it after each reboot. start and enable are two different things!');
      s.hl = [6, 7];
      s.set('c', { t: '(nobody types anything)' });
      s.step('At night the app crashes. systemd sees it, waits 5 seconds and starts it again.', { a: 'down|crashed' }, 'd>a restart', { a: 'up|active (running)' });
      s.hl = undefined;
      s.set('c', { t: '$ journalctl -u shop -f' });
      s.step('What was the reason? Everything that the app prints is in the journal. -u = which service, -f = live.', 'a>j logs !cyan', { j: 'cyan|OutOfMemoryError' });
      s.set('c', { t: '$ systemctl status shop' });
      s.step('And status shows everything at a glance: is it running, since when, and the last lines of the log.');
    }, { lang: 'ini', code: `[Unit]
Description=Shop API
[Service]
User=app
ExecStart=/usr/bin/java -jar /opt/shop/app.jar
Restart=on-failure
RestartSec=5
EnvironmentFile=/etc/shop.env
[Install]
WantedBy=multi-user.target` }),
  ],
};
