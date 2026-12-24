@id infosec | code CS-401 | sem 7 | credits 3+0
# Information Security
Protect data and systems by knowing how attacks work and how defences stop them.
## Security goals and cryptography
### CIA triad
**Confidentiality** (only allowed people read), **Integrity** (nobody changes it unnoticed), **Availability** (it works when needed).

### Symmetric and asymmetric encryption
| | Symmetric | Asymmetric |
|---|---|---|
| Keys | one shared | public + private |
| Speed | fast | slow |
| Examples | AES, ChaCha20 | RSA, ECC |
| Problem | sharing the key | speed |

HTTPS uses both: an asymmetric method agrees on a key, then symmetric encryption protects the data.

- To send a **secret** to Sara, encrypt with *Sara's public key*.
- To **sign**, use *your own private key*; everyone can check with your public key.

### Hashing
One way, fixed size, no key. A tiny change in the input changes the whole output. Use SHA-256 for files. For passwords use a **slow, salted** hash (bcrypt, scrypt, Argon2). A **salt** makes equal passwords look different and defeats rainbow tables. MD5 and SHA-1 are broken for signatures.

### RSA with small numbers
p = 3, q = 11 → n = 33, φ = 20. Choose e = 7, then d = 3 because 7 × 3 mod 20 = 1. Encrypt 2: 2⁷ mod 33 = 29. Decrypt: 29³ mod 33 = 2.
?? To send a private message to Sara you encrypt with:
+ Sara's public key
- Sara's private key
- Your private key
- Your public key
= Only Sara's private key can open it.
?? A salt is added to a password hash to:
+ Defeat precomputed (rainbow) tables
- Make hashing faster
- Allow decryption
- Shorten the hash
= Equal passwords get different hashes, so ready-made tables are useless.
?? A DDoS attack harms:
+ Availability
- Confidentiality
- Integrity
- Authentication
= Real users cannot reach the service because it is flooded.
!! Differentiate between encryption and hashing. :: Encryption is reversible with a key and protects confidentiality. Hashing is one-way, needs no key, gives a fixed size and checks integrity or stores passwords. Data that must be read again is encrypted; data that only needs comparing is hashed.
?? A digital signature is made with:
+ The sender's private key
- The receiver's public key
- The receiver's private key
- A shared password
= Anyone can check it with the sender's public key.
?? Which is symmetric encryption?
+ AES
- RSA
- ECC
- Diffie-Hellman
= The same key locks and unlocks. The others use key pairs or exchange keys.
!! Explain the CIA triad with an example of each. :: Confidentiality: only allowed people can read data, as with encryption. Integrity: data is not changed secretly, as with hashes and signatures. Availability: the system works when needed, as with backups and protection from DDoS.
!! Compare symmetric and asymmetric encryption. :: Symmetric uses one shared key. It is fast and suits large data, but the key must be shared safely. Asymmetric uses a public and a private key. It solves key sharing and allows signatures, but is slow. HTTPS uses asymmetric methods to agree on a symmetric key.
## Common attacks and defences
| Attack | How it works | Defence |
|---|---|---|
| Phishing | a fake message steals a login | training, two-factor login, passkeys |
| SQL injection | input becomes part of a query | parameterized queries |
| XSS | a script runs in another user's page | escape output, CSP |
| CSRF | a site makes your browser send a request | CSRF token, SameSite cookies |
| Man in the middle | reads or changes traffic | TLS with valid certificates |
| Brute force | tries many passwords | rate limits, long passwords, 2FA |
| Broken access control | changing `/orders/7` to `/orders/8` | check ownership on the server |

### Malware
A **virus** needs a host file and a user action. A **worm** spreads by itself. A **trojan** pretends to be useful. **Ransomware** encrypts files and asks for money; offline backups are the best protection.

### Principles
- **Least privilege:** give only the access that is needed.
- **Defence in depth:** many layers, so one failure is not the end.
- **Fail securely:** on an error, deny access.

Test only systems that you own or have written permission to test. In Pakistan, unauthorized access is a crime under PECA 2016.
?? The best defence against SQL injection is:
+ Parameterized queries
- A longer password
- Antivirus
- Hiding error pages only
= Input stays data and can never become part of the command.
?? Malware that spreads without a user action is a:
+ Worm
- Virus
- Trojan
- Adware
= A virus needs a file to be opened. A trojan pretends to be a useful program.
?? Giving a user only the access they need is:
+ Least privilege
- Defence in depth
- Open design
- Hashing
= If the account is stolen, the damage stays small.
!! Explain the difference between stored and reflected XSS. :: Stored XSS: the attacker's script is saved on the server, for example in a comment, and runs for everyone who opens that page. Reflected XSS: the script is in a link or request and returned at once in the response, so the victim must click a prepared link. Both are stopped by escaping output for its context.
?? A fake bank email that asks for your password is:
+ Phishing
- SQL injection
- A worm
- Brute force
= It tricks the person and not the computer.
?? CSRF is prevented mainly by:
+ A secret token in forms and SameSite cookies
- Longer passwords
- A bigger server
- Hashing the page
= The attacker's page cannot know the token, so its forged request fails.
!! What is SQL injection? Show an example and the fix. :: If a query is built as `"... WHERE name = '" + input + "'"`, the input `' OR '1'='1` makes the condition always true. Fix: `WHERE name = ?` with the value passed separately. Also give the database account only the rights it needs.
!! What is a man-in-the-middle attack? :: The attacker sits between two parties and reads or changes messages while both think they talk directly, often on open Wi-Fi. HTTPS prevents it, because the server proves its identity with a certificate and the traffic is encrypted. Never ignore certificate warnings.
## Network security and access control
### Firewalls
- **Packet filter:** checks IP and port.
- **Stateful:** also remembers connections.
- **Application (WAF):** understands HTTP.

An **IDS** detects and alerts; an **IPS** detects and blocks. A **DMZ** is a separate zone for public servers, so a hacked web server does not open the inner network. A **VPN** makes an encrypted tunnel over a public network.

### Authentication factors
Something you **know** (password), **have** (phone, key) and **are** (fingerprint). Two-factor needs two *different* kinds; a password plus a PIN is still one kind.

### Access control models
| Model | Who decides | Example |
|---|---|---|
| DAC | the owner | file permissions |
| MAC | the system, by labels | military |
| RBAC | your role | student, teacher, admin |
| ABAC | rules on attributes | "only in office hours" |

### Digital certificates
A **certificate authority** signs a statement that a public key belongs to a domain. Your browser trusts a list of authorities. TLS uses this so that you know you are talking to the real bank.

### Risk
Risk = likelihood × impact. You may reduce, transfer (insurance), avoid or accept it.
?? A password and a fingerprint together are:
+ Two-factor authentication
- One factor
- Authorization
- Encryption
= They are of two different kinds: something you know and something you are.
?? A system that detects and blocks attacks is an:
+ IPS
- IDS
- VPN
- DMZ
= An IDS only warns. An IPS sits in the path and stops the traffic.
?? Access based on job position is:
+ RBAC
- DAC
- MAC
- ABAC
= Rights are given to roles, and people get roles.
!! Why is a DMZ used? :: Public servers (web, mail) can be attacked from the internet. Placing them in a separate zone between two firewalls means that if one is hacked, the attacker still faces a second firewall before the internal network and its databases.
?? A firewall that remembers open connections is:
+ Stateful
- Stateless
- A proxy
- A hub
= It lets replies in only if they belong to a connection from inside.
?? What does a VPN do?
+ Encrypts traffic through a tunnel
- Removes viruses
- Speeds up the internet
- Stores passwords
= Others on the network cannot read what is sent through it.
!! Differentiate between authentication and authorization. :: Authentication checks who you are, for example with a password. Authorization checks what you may do, for example whether you may edit marks. Authentication comes first. A failure gives 401 and 403 respectively on the web.
!! Compare DAC, MAC and RBAC. :: DAC: the owner of a file decides who gets access, as in normal file permissions. MAC: the system decides by labels such as Secret, as in the military. RBAC: rights follow a person's role, as in companies, and are easy to manage when people change jobs.
