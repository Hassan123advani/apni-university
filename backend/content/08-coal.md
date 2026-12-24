@id coal | code CS-202 | sem 3 | credits 3+1
# Computer Organization and Assembly Language
What the processor really does with your program, down to registers and instructions.
## Processor, registers and the instruction cycle
The CPU repeats one cycle: **fetch → decode → execute → store**.

1. The instruction pointer (IP) holds the address of the next instruction.
2. The CPU fetches it from memory and moves IP forward.
3. The control unit decodes it, and operands are read.
4. The ALU executes it, and the result is written back.

### Registers of the 8086
| Group | Registers | Use |
|---|---|---|
| General | AX, BX, CX, DX | accumulator, base, counter, data |
| Index/pointer | SI, DI, BP, SP | strings, stack |
| Segment | CS, DS, SS, ES | code, data, stack, extra |
| Special | IP, FLAGS | next instruction, status |

AX is 16 bits and splits into AH and AL. In 32-bit it is EAX, in 64-bit RAX.

### Address calculation in real mode
Physical address = segment × 16 + offset. For `1234h:0010h`: 12340h + 0010h = **12350h**.

### Flags
**ZF** the result is zero, **CF** unsigned carry, **SF** negative sign, **OF** signed overflow.
?? The physical address of 1000h:0020h is:
+ 10020h
- 1020h
- 10200h
- 1002h
= Shift the segment one hex digit left and add the offset: 10000h + 0020h.
?? Which register holds the address of the next instruction?
+ IP
- SP
- AX
- DS
= The instruction pointer moves forward as each instruction is fetched.
?? Which flag is set when a result is zero?
+ ZF
- CF
- SF
- OF
= The zero flag becomes 1 when the result is zero, which JZ and JE test.
!! Differentiate between Von Neumann and Harvard architecture. :: Von Neumann uses one memory and one bus for both instructions and data, so it is simpler but they compete (the Von Neumann bottleneck). Harvard has separate memories and buses, so both can be read at once; it is used in microcontrollers, DSPs and the split L1 caches of modern CPUs.
?? AX is made of:
+ AH and AL
- AL and BL
- EAX and EBX
- CS and IP
= AH is the high byte and AL is the low byte.
?? The correct order of the instruction cycle is:
+ Fetch, decode, execute
- Decode, fetch, execute
- Execute, fetch, decode
- Fetch, execute, decode
= An instruction must be read and understood before it can run.
!! Name the general-purpose registers of the 8086 and their usual jobs. :: AX: arithmetic and I/O. BX: base address. CX: counter for loops and shifts. DX: data, and the high part in multiply and divide. Each is 16 bits and splits into two 8-bit halves.
!! Why does the 8086 use segments? :: Its registers are 16 bits and can address only 64 KB, but the address bus has 20 lines and can reach 1 MB. A segment register times 16 plus an offset gives a 20-bit address. Code, data and stack also stay in separate areas.
## Assembly instructions and addressing modes
```asm
mov ax, 5        ; immediate: the value is in the instruction
mov bx, ax       ; register
mov cx, [1234h]  ; direct: memory at 1234h
mov dx, [bx]     ; register indirect
mov al, [bx+si+4]; base + index + displacement
```

You cannot move memory to memory in one `mov`; use a register in between.

### Common instructions
- Data: `mov`, `xchg`, `lea`, `push`, `pop`
- Arithmetic: `add`, `sub`, `inc`, `dec`, `mul`, `div`
- Logic: `and`, `or`, `xor`, `not`, `shl`, `shr`

`xor ax, ax` is a short way to make AX zero. `shl ax, 1` multiplies by 2.

### A loop: the sum of 1 to 5
```asm
    mov cx, 5
    mov ax, 0
again:
    add ax, cx
    loop again      ; CX = CX - 1, jump if CX is not 0
```

AX ends with 15.
?? `mov ax, [bx]` uses which addressing mode?
+ Register indirect
- Immediate
- Direct
- Register
= BX holds the address, and the value is read from that memory cell.
?? `shl ax, 1` normally:
+ Multiplies AX by 2
- Divides AX by 2
- Clears AX
- Adds 1
= Moving all bits one place left doubles the number, as long as no bit is lost.
?? Which instruction is not allowed?
+ mov [var1], [var2]
- mov ax, bx
- mov ax, 5
- mov [var1], ax
= The 8086 cannot use two memory operands in one MOV. Go through a register.
!! What does the LOOP instruction do? :: LOOP decreases CX by 1 and jumps to the label if CX is not zero. If CX is 0 before the loop starts, it wraps to FFFFh and repeats 65536 times, so check with JCXZ first.
?? `mov ax, 5` uses which addressing mode?
+ Immediate
- Direct
- Register indirect
- Indexed
= The value 5 is part of the instruction itself.
?? After `mov al, 0FFh` and `add al, 1`, AL is:
+ 00h, with the carry flag set
- 100h
- FFh
- 01h
= AL holds only 8 bits, so the ninth bit goes to the carry flag.
!! Name the main addressing modes with examples. :: Immediate: `mov ax, 5`. Register: `mov ax, bx`. Direct: `mov ax, [1234h]`. Register indirect: `mov ax, [bx]`. Indexed: `mov ax, [si+4]`. Based indexed: `mov ax, [bx+si]`.
!! How does DIV work with a 16-bit divisor? :: The number being divided is in DX:AX. `div bx` puts the quotient in AX and the remainder in DX. Clear DX first with `xor dx, dx`, otherwise old data in it gives a wrong answer or a divide error.
## Jumps, stack and procedures
`cmp a, b` subtracts without saving the result; it only sets flags. Then a jump tests them.

| Meaning | Signed | Unsigned |
|---|---|---|
| greater | `jg` | `ja` |
| less | `jl` | `jb` |
| equal | `je` | `je` |

Using `ja` for signed numbers is a common bug: −1 looks like 65535.

### Stack
The stack grows **downwards**. `push ax` decreases SP by 2 and then writes. `pop ax` reads and then increases SP by 2.

### Procedures
`call` pushes the return address and jumps. `ret` pops it into IP. Pushes and pops inside a procedure must balance, or `ret` jumps to a wrong address.

```asm
square:
    push bp
    mov  bp, sp
    mov  ax, [bp+4]   ; first parameter
    mul  ax           ; DX:AX = AX * AX
    pop  bp
    ret  2            ; also removes the parameter
```

### Interrupts
An interrupt pauses the program and runs a handler found through the interrupt vector table. Hardware examples: keyboard, timer. A software example is `int 21h` for DOS services.
?? What does CALL save on the stack?
+ The return address
- All registers
- The flags only
- Nothing
= RET pops this address and continues there.
?? After `push ax` in 16-bit mode, SP:
+ Decreases by 2
- Increases by 2
- Does not change
- Becomes 0
= The stack grows toward lower addresses, and AX is 2 bytes.
?? Which jump is for signed "greater than"?
+ JG
- JA
- JB
- JC
= JG checks the sign and overflow flags. JA is the version for unsigned numbers.
!! Differentiate between a procedure call and an interrupt. :: A call is made by the program at a known point and saves the return address. An interrupt can come at any time from hardware or by INT, saves FLAGS, CS and IP, finds its handler through the vector table and returns with IRET.
?? Which instruction compares without saving the result?
+ CMP
- SUB
- ADD
- MOV
= CMP subtracts, sets the flags and throws the result away.
?? The stack works in which order?
+ Last in, first out
- First in, first out
- By address
- By size
= POP always returns the value pushed most recently.
!! What is a stack frame? :: The part of the stack used by one procedure call. It holds parameters, the return address, the saved BP and local variables. With `push bp` and `mov bp, sp` the procedure can reach them at fixed distances from BP, even while SP moves.
!! Differentiate between conditional and unconditional jumps. :: `JMP` always goes to its target. Conditional jumps such as JZ, JNE, JG and JB look at flags, usually set by CMP, and jump only if the condition is true. High-level if statements and loops are built from both.
## Pipelining, cache and performance
### Pipelining
Different instructions use different CPU stages at the same time, like a washing line. An ideal k-stage pipeline finishes n instructions in **k + (n − 1)** cycles in place of k × n.

*5 stages, 100 instructions:* 104 cycles against 500, a speed-up of about 4.8.

**Hazards** stop the pipeline from being ideal:
- **Structural:** two instructions need the same hardware.
- **Data:** an instruction needs a result that is not ready. Solved by *forwarding* or *stalling*.
- **Control:** a branch is not decided yet. Reduced by *branch prediction*.

### Cache
Cache works because of **locality**: temporal (used now, used again soon) and spatial (neighbours are used next).

Average access time = hit time + miss rate × miss penalty
*Example:* 1 ns + 5% × 100 ns = **6 ns**

Mapping: direct (one place), fully associative (any place), set associative (a few places).

### RISC and CISC
RISC has few, simple, fixed-length instructions (ARM). CISC has many complex ones of variable length (x86).
?? Ideal cycles for 100 instructions in a 5-stage pipeline:
+ 104
- 500
- 100
- 105
= k + (n − 1) = 5 + 99 = 104 cycles.
?? Hit time 1 ns, miss rate 10%, penalty 50 ns. The average is:
+ 6 ns
- 5 ns
- 51 ns
- 1.1 ns
= AMAT = hit time + miss rate × penalty = 1 + 0.1 × 50 = 6 ns.
?? A branch causes which hazard?
+ Control
- Data
- Structural
- Memory
= The CPU does not know the next instruction until the branch is decided.
!! Explain spatial and temporal locality with an example. :: In `for(i) sum += a[i]`, `sum` and `i` are used again and again (temporal locality), and a[0], a[1], a[2] lie next to each other (spatial locality). A cache line brings neighbours together, so most accesses become hits.
?? An instruction that needs the result of the one just before it causes:
+ A data hazard
- A control hazard
- A cache miss
- An interrupt
= Forwarding or a stall is used to solve it.
?? In direct-mapped cache, a memory block can go to:
+ Exactly one line
- Any line
- Any line of a set
- Two lines
= The line is block number mod number of lines, so it is simple but causes conflicts.
!! Name the three pipeline hazards and their solutions. :: Structural: two instructions need the same hardware, solved with extra hardware. Data: an instruction needs a result that is not ready, solved with forwarding or stalls. Control: a branch changes the path, solved with branch prediction.
!! Compare RISC and CISC. :: RISC has few simple instructions of fixed length, many registers, and only load and store touch memory, so pipelining is easy (ARM, RISC-V). CISC has many complex instructions of varying length that can work on memory directly, so programs are shorter (x86).
