@id ict | code CS208 | sem 4 | credits 2
# Application of Information & Communication Technologies
How computers represent data, what is inside them and how software sits on top.
## Computer organization basics
Every general-purpose computer follows the same cycle: **input → process → output**, with **storage** for later.

- **CPU:** the control unit directs, the ALU calculates, and registers hold the values in use.
- **RAM:** fast working memory that is lost when power goes (*volatile*).
- **ROM / flash:** keeps the start-up program (firmware).
- **SSD / HDD:** permanent storage, much slower than RAM.
- **Bus:** the wires that carry data, addresses and control signals.

### Memory hierarchy
Registers → Cache → RAM → SSD → HDD. Going down the list, memory gets **larger, cheaper per byte and slower**.

### What happens at power-on
1. Firmware (BIOS/UEFI) tests the hardware: POST.
2. It finds the boot device and loads the boot loader.
3. The boot loader loads the operating system kernel into RAM.
?? Which memory loses its data when power is off?
+ RAM
- ROM
- SSD
- Hard disk
= RAM is volatile. ROM and disks keep their data without power.
?? Which is the fastest?
+ Registers
- Cache
- RAM
- SSD
= Registers sit inside the CPU itself, so no bus or lookup is needed.
?? Which CPU part performs addition?
+ ALU
- Control unit
- Program counter
- Bus
= The ALU does arithmetic and logic. The control unit only directs the work.
!! Differentiate between RAM and ROM. :: RAM is volatile, readable and writable, and holds running programs and their data. ROM is non-volatile, normally only read during use, and holds firmware such as the start-up program.
?? Which order is from fastest to slowest?
+ Register, cache, RAM, SSD
- RAM, cache, register, SSD
- Cache, register, SSD, RAM
- SSD, RAM, cache, register
= Memory gets slower, larger and cheaper as it moves away from the CPU.
?? Which device is both input and output?
+ Touch screen
- Keyboard
- Printer
- Scanner
= It shows a picture and also senses your touch.
!! What is the role of the control unit? :: It fetches instructions from memory, decodes them and sends signals that tell the ALU, registers, memory and devices what to do and when. It does not calculate anything itself.
!! Why do computers use a memory hierarchy? :: Fast memory is expensive and small, while cheap memory is slow. A hierarchy keeps data in use close to the CPU (registers, cache) and the rest in RAM and on disk. Because programs reuse nearby data, most accesses are fast and the total cost stays low.
## Number systems and data representation
Computers store everything as bits. The same number can be written in different bases.

| Decimal | Binary | Octal | Hex |
|---|---|---|---|
| 10 | 1010 | 12 | A |
| 25 | 11001 | 31 | 19 |
| 255 | 11111111 | 377 | FF |

### Decimal to binary
Divide by 2 repeatedly and read the remainders upwards. 13 → 13/2 r1, 6/2 r0, 3/2 r1, 1/2 r1 → `1101`.

### Binary to decimal
Add the place values: `1101` = 8 + 4 + 0 + 1 = 13.

### Binary to hex
Group bits in fours from the right: `1011 1110` → `BE`.

### Negative numbers: two's complement
Invert all bits, then add 1. For −5 in 8 bits: `00000101` → `11111010` → `11111011`. With n bits the range is −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1, so 8 bits hold −128 to 127.

Text uses codes: **ASCII** has 128 characters (`'A'` = 65). **Unicode** covers all scripts, including Urdu, usually stored as UTF-8.
?? What is 1101 in decimal?
+ 13
- 11
- 15
- 26
= 8 + 4 + 0 + 1 = 13.
?? Range of an 8-bit two's complement number?
+ -128 to 127
- -127 to 128
- 0 to 255
- -256 to 255
= One bit pattern is used for zero, so the negative side has one extra value: −2⁷ to 2⁷ − 1.
?? Hex of binary 10111110?
+ BE
- EB
- B14
- AE
= Split into groups of four: 1011 = B and 1110 = E.
!! Find the 8-bit two's complement of -18. :: 18 = 00010010. Invert: 11101101. Add 1: 11101110. So -18 is 11101110.
?? What is decimal 25 in binary?
+ 11001
- 10101
- 11010
- 10011
= 16 + 8 + 1 = 25.
?? How many different values can 1 byte hold?
+ 256
- 255
- 128
- 8
= 8 bits give 2⁸ patterns, such as 0 to 255.
!! Why do computers use two's complement for negative numbers? :: It has only one zero, and the same adder circuit works for addition and subtraction: a − b becomes a + (−b). Sign-magnitude has two zeros and needs separate rules for signs.
!! What is the difference between ASCII and Unicode? :: ASCII uses 7 bits and covers 128 characters, enough for English. Unicode gives a number to characters of almost every script, including Urdu. UTF-8 is a way to store Unicode in 1 to 4 bytes, and it keeps ASCII text unchanged.
## Software, operating systems and networks
**System software** runs the machine (operating system, drivers, utilities). **Application software** does the user's work (browser, Word, games).

### Jobs of an operating system
Process management, memory management, file management, device management, security and the user interface.

### Program translators
- **Assembler:** assembly to machine code.
- **Compiler:** the whole program at once.
- **Interpreter:** one statement at a time.

### Networks in one page
- **LAN** covers a building, **MAN** a city, **WAN** a country or the world.
- The **Internet** is the network of networks; the **Web** is one service that runs on it.
- An **IP address** identifies a device, and **DNS** turns `example.com` into an IP address.

### Licences
**Open source** software lets you read, change and share the code under its licence. **Freeware** costs nothing but keeps the code closed.
?? Which is system software?
+ Device driver
- Spreadsheet
- Browser
- Photo editor
= A driver helps the system control hardware. The others are for the user's own tasks.
?? What does DNS do?
+ Turns domain names into IP addresses
- Encrypts web pages
- Assigns MAC addresses
- Blocks viruses
= Computers connect by IP address, so a name must be looked up first.
?? Internet and Web are:
+ Different: the Web is a service on the Internet
- The same thing
- Two companies
- Two types of LAN
= The Internet is the network of networks. The Web, email and others run on top of it.
!! Differentiate between open source software and freeware. :: Open source gives access to source code with rights to use, modify and redistribute under a licence (Linux). Freeware is free of cost but its source code is closed and changing it is not allowed (many free utilities).
?? Which network covers one building?
+ LAN
- WAN
- MAN
- Internet
= A Local Area Network serves a small area such as a lab or an office.
?? Which is the job of an operating system?
+ Managing memory and processes
- Writing essays
- Editing photos
- Designing web pages
= The OS shares the hardware between programs. The rest are jobs of application software.
!! Differentiate between system software and application software. :: System software runs the machine and supports other programs: operating systems, drivers, compilers. Application software does a task for the user: browsers, Word, games. Applications need system software to run.
!! What is the difference between client-server and peer-to-peer networks? :: In client-server, a central server holds data and answers clients. It is easy to manage and secure, but it can fail as one point. In peer-to-peer, every computer shares directly with the others. It is cheap, but harder to control and secure.
