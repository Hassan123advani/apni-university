// Runs one real program in every language. Needs internet: node --test test/compilers.test.js
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helper.js';

const P = {
  c: '#include <stdio.h>\nint main(){int a,b;scanf("%d%d",&a,&b);printf("%d\\n",a+b);}',
  cpp: '#include <iostream>\nusing namespace std;int main(){int a,b;cin>>a>>b;cout<<a+b<<endl;}',
  python: 'a,b=map(int,input().split())\nprint(a+b)',
  java: 'import java.util.*;\npublic class Main { public static void main(String[] x){ Scanner s=new Scanner(System.in); System.out.println(s.nextInt()+s.nextInt()); } }',
  javascript: 'const [a,b]=require("fs").readFileSync(0,"utf8").split(/\\s+/).map(Number);console.log(a+b)',
  sql: 'select 20+22;',
  csharp: 'using System;public class P{public static void Main(){var s=Console.ReadLine().Split(\' \');Console.WriteLine(int.Parse(s[0])+int.Parse(s[1]));}}',
  go: 'package main\nimport "fmt"\nfunc main(){var a,b int;fmt.Scan(&a,&b);fmt.Println(a+b)}',
  php: '<?php [$a,$b]=explode(" ",trim(fgets(STDIN)));echo $a+$b;',
  rust: 'use std::io;fn main(){let mut s=String::new();io::stdin().read_line(&mut s).unwrap();let t:i32=s.split_whitespace().map(|x|x.parse::<i32>().unwrap()).sum();println!("{}",t);}',
};
let app, u;
before(async () => { app = await start(4102); u = await app.signup('Coder'); });
after(() => app.stop());
for (const [lang, code] of Object.entries(P)) test(lang, async () => {
  const r = await u.post('/code/run', { lang, code, stdin: '20 22\n' });
  assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.stdout.trim(), '42', JSON.stringify(r.data)); assert.equal(r.data.ok, true);
});
test('compile error is reported as one', async () => {
  const r = await u.post('/code/run', { lang: 'cpp', code: 'int main(){ return x; }' });
  assert.equal(r.data.ok, false); assert.equal(r.data.stage, 'compile'); assert.match(r.data.stderr, /x/);
});
test('an endless loop is stopped', async () => {
  const r = await u.post('/code/run', { lang: 'python', code: 'while True: pass' }); assert.equal(r.data.ok, false, JSON.stringify(r.data));
});
test('a crash is reported', async () => {
  const r = await u.post('/code/run', { lang: 'python', code: 'print("hi")\nprint(1/0)' }); assert.equal(r.data.ok, false); assert.equal(r.data.stdout.trim(), 'hi'); assert.match(r.data.stderr, /ZeroDivision/);
});
test('a lab is marked, and paid only once', async () => {
  const code = 'a,b=map(int,input().split())\nprint(a+b)';
  const bad = await u.post('/labs/sum-two/submit', { lang: 'python', code: 'print(1)' }); assert.equal(bad.data.ok, false);
  const a = await u.post('/labs/sum-two/submit', { lang: 'python', code }); assert.equal(a.data.ok, true, JSON.stringify(a.data)); assert.equal(a.data.gain, 10);
  const b = await u.post('/labs/sum-two/submit', { lang: 'python', code }); assert.equal(b.data.gain, 0);
});
