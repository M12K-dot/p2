import { fiches } from "../cep/fiches";

export const COMPUTER_L6 = fiches("COMPUTER_SCIENCE", String.raw`
# Computer architecture
@ k01 The processor at work
= cs6-cycle The fetch-decode-execute cycle
i Fetch: MAR ← PC, the word read arrives in the MDR, then CIR ← MDR; the PC moves on to the next instruction. Decode: the control unit reads the op-code. Execute: the operation is carried out.
i In the von Neumann architecture, instructions and data share one memory and one set of buses; this is the stored program concept. In the Harvard architecture they are separate.
O The current instruction is ADD 200: add the content of address 200 to the accumulator. | Put the steps in order.
The address held in the PC is copied into the MAR > The control unit sends a read signal to the memory > The instruction arrives in the MDR > The instruction is copied from the MDR into the CIR > The control unit decodes the op-code ADD > The address 200 is copied into the MAR > The number stored at address 200 arrives in the MDR > The ALU adds the number to the accumulator
G In a pipeline of k stages, the first instruction takes k cycles and each following one ends one cycle later. | Set each answer.
Pipeline of 5 stages, 10 instructions, no conflict: cycles => 14 cycles | 0 100 1
Same 10 instructions of 5 stages without a pipeline: cycles => 50 cycles | 0 100 1
Pipeline of 4 stages, 97 instructions, no conflict: cycles => 100 cycles | 0 200 1
PC holds 40. After the fetch of a one-word instruction, PC holds => 41 | 0 100 1
PC holds 41 and the instruction executed is JUMP 12. PC now holds => 12 | 0 100 1
Processor at 2 GHz, 4 cycles per instruction: millions of instructions per second => 500 | 0 1000 10
T Two philosophies of design, two families of processors. | Sort each statement.
RISC :: small set of simple instructions ; instructions of one fixed length ; most instructions take one cycle in the pipeline ; only LOAD and STORE reach the memory ; many general registers
CISC :: large set of powerful instructions ; instructions of variable length ; one instruction may take many cycles ; an arithmetic instruction may read the memory itself ; shorter programs, but a more complex control unit
V Performance is never the business of one single number. | Complete each sentence.
More bits carried at each transfer: the [data bus] is wider.
More places in memory can be reached: the [address bus] is wider.
Recently used data are kept close to the processor: the [cache] is larger.
Several instructions are handled at once at different stages: this is [pipelining].
Several processors or cores work on parts of the same task: this is [parallel processing].
Instructions and data travel on separate paths: this is the [Harvard] architecture.
A jump empties the stages already filled: this is a pipeline [hazard].
+ resolution ; parity ; compiler
= cs6-addressing Instruction formats and addressing modes
i An instruction has an op-code and one or more operands. With n bits for the address, 2 to the power n addresses are possible, from 0 to 2 to the power n, minus 1.
i Immediate: the operand is the value. Direct: it is the address of the value. Indirect: it is the address of the address. Indexed: the index register is added to the address.
R The same number 10 can mean very different things. | Match each instruction with what is loaded.
LOAD #10 (immediate) => the number 10 itself
LOAD 10 (direct) => the content of address 10
LOAD (10) (indirect) => the content of the address that is written at address 10
LOAD 10, X (indexed) => the content of the address given by 10 + X
LOAD R2 (register) => the content of register R2
LOAD +10 (relative) => the content of the address found 10 places after the PC
G Memory: address 10 holds 25, address 12 holds 40, address 25 holds 7, address 40 holds 3. The index register X holds 2. | Set the value placed in the accumulator.
LOAD #10 => 10 | 0 100 1
LOAD 10 => 25 | 0 100 1
LOAD (10) => 7 | 0 100 1
LOAD 10, X => 40 | 0 100 1
LOAD (12) => 3 | 0 100 1
LOAD #12, then ADD 25 => 19 | 0 100 1
LOAD 12, then ADD #5 => 45 | 0 100 1
B Six machines have the instruction formats below. 1: 3-bit op-code. 2: 16 bits, 12 for the address. 3: 8 bits, 3 for the address. 4: 12 bits, 10 for the address. 5: 32 bits, 26 for the address. 6: 24 bits, 17 for the address. | Raise each bar to the number of different op-codes.
Machine 1 = 8
Machine 2 = 16
Machine 3 = 32
Machine 4 = 4
Machine 5 = 64
Machine 6 = 128
P An accumulator machine: LDA loads, STA stores, ADD, SUB and MUL work on the accumulator, OUT displays it. | Put the instructions in order.
D ← (A + B) * C: > LDA A > ADD B > MUL C > STA D
D ← (A - B) * C: > LDA A > SUB B > MUL C > STA D
D ← A * B, then display D: > LDA A > MUL B > STA D > OUT
double A, then store it in D: > LDA A > ADD A > STA D
D ← A - (B + C), with the temporary place T: > LDA B > ADD C > STA T > LDA A > SUB T > STA D
D ← A + 1, without reading any other place: > LDA A > ADD #1 > STA D
@ k02 Signed numbers and Boolean algebra
= cs6-complement Two's complement
i To write a negative number: write the positive number on the given bits, invert every bit, add 1. The bit on the left then has a negative weight: -128 on 8 bits.
i On n bits, the range goes from -(2 to the power n - 1) to (2 to the power n - 1) - 1. Overflow: the true result is outside this range.
O We write -38 on 8 bits. | Put the steps in order.
Write 38 as a sum of powers of 2: 32 + 4 + 2 > Write 38 on 8 bits: 00100110 > Invert every bit: 11011001 > Add 1 to the inverted pattern: 11011010 > Check: the bits of weight -128, 64, 16, 8 and 2 are set > Add the positive weights: 64 + 16 + 8 + 2 = 90 > Add the negative weight: -128 + 90 = -38
V Everything is on 4 bits, in two's complement; a carry out of the fourth bit is dropped. | Complete with the 4-bit pattern.
The number 5 is [0101].
The number -4 is [1100].
The result of 5 - 4 is [0001].
The number -3 is [1101].
The result of -3 + 6 is [0011].
The smallest number, -8, is [1000].
The number -1 is [1111].
+ 1011 ~ This is -5. ; 10001 ~ It has 5 bits: the carry must be dropped. ; 1110 ~ This is -2.
G Read the pattern in two's complement. | Set the value in base 10.
11111111 on 8 bits => -1 | -60 60 1
11111011 on 8 bits => -5 | -60 60 1
11110000 on 8 bits => -16 | -60 60 1
00011001 on 8 bits => 25 | -60 60 1
10000000 on 8 bits => -128 | -140 0 1
Largest number on 8 bits => 127 | 0 200 1
Smallest number on 6 bits => -32 | -60 60 1
S On 4 bits, only the numbers from -8 to 7 exist. | On each line, touch every operation that causes an overflow.
{3 + 4} [5 + 6] {-2 + 7}
[7 + 1] {-8 + 7} {0 + 7}
{-4 - 4} [-4 - 5] {-4 + 5}
[-8 - 1] [4 + 4] {-1 - 1}
{6 + 1} {-3 - 5} [-6 - 3]
[2 + 6] {2 + 5} {-7 + 7}
{-6 - 2} {5 - 8} [-5 - 7]
= cs6-boolean Boolean algebra and De Morgan
i Useful laws: A + 1 = 1, A.0 = 0, A + NOT A = 1, A.NOT A = 0, A + AB = A, A + (NOT A)B = A + B.
i De Morgan: NOT (AB) = NOT A + NOT B, and NOT (A + B) = (NOT A)(NOT B).
R Fewer gates mean a cheaper circuit. | Match each expression with its simplest form.
A + AB => A
A.0 + 0 => 0
B + NOT B => 1
B(A + NOT A) => B
A + (NOT A)B => A + B
NOT (AB) => NOT A + NOT B
NOT (A + B) => (NOT A)(NOT B)
(A + B)(A + C) => A + BC
O We simplify AB + A(NOT B) + (NOT A)B. | Put the lines of the calculation in order.
AB + A(NOT B) + (NOT A)B > A(B + NOT B) + (NOT A)B > A.1 + (NOT A)B > A + (NOT A)B > (A + NOT A)(A + B) > 1.(A + B) > A + B
V Any circuit can be built with NAND gates alone, or with NOR gates alone. | Complete each sentence.
A NAND A gives [NOT A].
(A NAND B) followed by a NAND used as an inverter gives [A AND B].
(NOT A) NAND (NOT B) gives [A OR B].
A circuit that adds two single bits is a half [adder].
Because it can build all the others, NAND is a [universal] gate.
A [Karnaugh] map groups the 1s of the truth table to simplify the expression.
+ XNOR ; parallel ; serial ; hexadecimal
S One step of each calculation is false. | Touch the false equality.
{A + 0 = A} {A.1 = A} [A + 1 = A]
{A + A = A} [A.A = 2A] {A + NOT A = 1}
[NOT (A + B) = NOT A + NOT B] {NOT (NOT A) = A} {A.0 = 0}
{A(B + C) = AB + AC} [A + BC = AB + C] {A + AB = A}
{NOT (AB) = NOT A + NOT B} {A.NOT A = 0} [A(A + B) = B]
[NOT (ABC) = (NOT A)(NOT B)(NOT C)] {A + B = B + A} {1.B = B}
{A XOR A = 0} [A XOR 1 = A] {A XOR 0 = A}
# Operating systems
@ k03 Processes and scheduling
= cs6-process Process states and deadlock
i A process is a program being executed. States: new, ready (waits for the processor), running, blocked (waits for an event), terminated. The process control block (PCB) keeps its identity, state, registers and priority.
i Deadlock: each process holds a resource and waits for one held by another. Four conditions are needed together: mutual exclusion, hold and wait, no preemption, circular wait.
R Only some transitions are possible. | Match each event with the change of state.
The operating system admits a new process => from new to ready
The dispatcher gives it the processor => from ready to running
Its time slice is over => from running to ready
It asks for data from the disk => from running to blocked
The data from the disk have arrived => from blocked to ready
Its last instruction has been executed => from running to terminated
T Deadlock is as simple as two lorries facing each other on a narrow bridge. | Sort each statement under the condition it describes.
Mutual exclusion :: only one process at a time can use the printer ; a file open for writing is closed to the others ; a narrow bridge takes one lorry at a time
Hold and wait :: P1 keeps the scanner while it asks for the printer ; each lorry stays on its half and waits for the other half
No preemption :: a resource cannot be taken away by force ; the printer is released only when the job ends ; nobody can push a lorry back
Circular wait :: P1 waits for P2, P2 for P3 and P3 for P1 ; each lorry waits for the one in front to move ; the chain of requests closes on itself
S A PCB describes a process and nothing else. | On each line, touch what is kept in the PCB of the process.
[value of the program counter] {brand of the monitor}
{price of the program} [state of the process]
[priority of the process] {number of keys on the keyboard}
{name of the network cable} [identifier of the process]
[list of open files] {colour of the icon}
[contents of the registers] {size of the desk}
O The running process P1 loses the processor to P2: this is a context switch. | Put the steps in order.
The timer interrupts process P1 > The processor stops executing P1 > The registers of P1 are saved in the PCB of P1 > The state of P1 changes to ready > The scheduler chooses P2 in the ready queue > The state of P2 changes to running > The registers of P2 are loaded from the PCB of P2 > The processor executes the next instruction of P2
= cs6-scheduling Scheduling algorithms
i FCFS: first come, first served. SJN: shortest job next. Round robin: each process receives a time slice (quantum) in turn.
i Turnaround time = finishing time - arrival time. Waiting time = turnaround time - time spent on the processor.
G P1 needs 7 ms, P2 needs 1 ms and P3 needs 4 ms. All arrive at time 0, in this order. | Set each time.
FCFS: waiting time of P3 => 8 ms | 0 20 1
FCFS: average waiting time => 5 ms | 0 20 1
SJN: average waiting time => 2 ms | 0 20 1
FCFS: average turnaround time => 9 ms | 0 20 1
SJN: average turnaround time => 6 ms | 0 20 1
Round robin, quantum 2 ms: P2 finishes at time => 3 ms | 0 20 1
Round robin, quantum 2 ms: P3 finishes at time => 9 ms | 0 20 1
O Round robin with a quantum of 2 ms: P1 needs 7 ms, P2 needs 1 ms, P3 needs 4 ms, all present at time 0 in this order. | Put the turns in order.
P1 runs for the first time > P2 runs and ends > P3 runs for the first time > P1 runs for the second time > P3 runs for the second time and ends > P1 runs for the third time > P1 uses its last millisecond and ends
B P1 needs 7 ms, P2 needs 1 ms, P3 needs 4 ms. All arrive at time 0, in this order. | Raise each bar to the finishing time of the process, in ms.
FCFS, P1 = 7
FCFS, P2 = 8
FCFS, P3 = 12
SJN, P1 = 12
SJN, P2 = 1
SJN, P3 = 5
T Can the processor be taken away from a running process? | Sort each statement.
Preemptive scheduling :: round robin ; shortest remaining time ; a more urgent process may interrupt the current one ; suits a system with many users in front of screens ; needs a timer
Non-preemptive scheduling :: first come, first served ; shortest job next ; a process keeps the processor until it ends or blocks ; one very long job delays everybody behind it ; suits simple batch processing
@ k04 Memory, devices and files
= cs6-memory Allocation, paging and virtual memory
i First fit takes the first hole that is large enough; best fit the smallest that is large enough; worst fit the largest.
i Paging: a program is cut into pages, the memory into frames of the same size. Physical address = frame number * page size + offset.
S The free holes, in order of address, measure 120, 400, 180, 250 and 500 KB. Each line starts from this same state. | Touch the hole that is chosen.
First fit, 170 KB: {120} [400] {180} {250} {500}
Best fit, 170 KB: {120} {400} [180] {250} {500}
Worst fit, 170 KB: {120} {400} {180} {250} [500]
Best fit, 200 KB: {120} {400} {180} [250] {500}
First fit, 100 KB: [120] {400} {180} {250} {500}
First fit, 450 KB: {120} {400} {180} {250} [500]
Best fit, 300 KB: {120} [400] {180} {250} {500}
G Page size: 100 words. Page 0 is in frame 3, page 1 in frame 5, page 2 in frame 0, page 3 in frame 7. | Set each address or number.
Logical address 125: page number => 1 | 0 10 1
Logical address 125: physical address => 525 | 0 800 5
Logical address 40: physical address => 340 | 0 800 5
Logical address 260: physical address => 60 | 0 800 5
Logical address 315: physical address => 715 | 0 800 5
Pages needed for a program of 430 words => 5 pages | 0 20 1
Words wasted in the last page of this program of 430 words => 70 words | 0 100 1
T Cut into equal slices or into logical parts? | Sort each statement.
Paging :: all the pieces have the same size ; the cut is invisible to the programmer ; it causes internal fragmentation in the last piece ; a piece fits into any free frame
Segmentation :: the pieces follow the parts of the program: code, data, stack ; their sizes differ ; it causes external fragmentation between the pieces ; each piece has its own limit
Swapping :: a whole process is moved to the disk ; the process comes back later to continue ; it frees room for another complete process
V Virtual memory lets programs larger than the RAM run. | Complete each sentence.
The part of the processor that translates logical addresses is the [MMU].
The page needed is not in RAM: this is a [page fault].
The page that has not been used for the longest time leaves: this policy is [LRU].
The page that entered first leaves first: this policy is [FIFO].
The system spends more time moving pages than computing: this is [thrashing].
Free memory is cut into holes too small to be useful: this is external [fragmentation].
The table that gives the frame of each page is the [page table].
+ parity ; bandwidth ; topology
= cs6-io Interrupts, transfers and file systems
i Polling: the processor asks each device in turn. Interrupt: the device calls the processor when it is ready.
i DMA moves blocks between a device and memory without passing through the processor. Spooling keeps jobs in a queue on the disk for a slow device.
O You press a key while a calculation is running. | Put the steps in order.
The keyboard controller sends an interrupt signal > The processor finishes the current instruction > The processor saves its registers on the stack > The processor finds the address of the interrupt service routine > The interrupt service routine reads the code of the key > The interrupt service routine ends > The processor restores its registers > The calculation goes on where it stopped
R Input and output have their own vocabulary. | Match each term with its example.
Polling => a guard who knocks at every door every five minutes
Interrupt => a telephone that rings when somebody calls
DMA => a porter who unloads the lorry while the manager goes on working
Spooling => letters waiting in a tray for the only typist
Buffering => a basin that evens out a tap that flows by fits and starts
Device driver => an interpreter who speaks the language of one device
T Each organisation of a file suits a way of using it. | Sort each statement.
Serial :: records are stored in order of arrival ; a journal of all logins ; to find one record, all the earlier ones are read, in no useful order
Sequential :: records are sorted on a key field ; well suited to a payroll that treats everybody ; a new record in the middle forces the file to be copied again
Indexed sequential :: a table of keys leads near the record ; both full listings and quick look-ups are possible
Direct or random :: the address is worked out from the key by a hash function ; one record is reached at once ; two keys may give the same address: a collision
G Hash function: address = key MOD 11. If the place is taken, the next free place is used. The table starts empty. | Set each number.
Address given to the key 25 => 3 | 0 10 1
Address given to the key 44 => 0 | 0 10 1
Address given to the key 109 => 10 | 0 10 1
Keys 25, then 14: place finally used by 14 => 4 | 0 10 1
Keys 25, then 14, then 36: place finally used by 36 => 5 | 0 10 1
Number of different addresses possible => 11 | 0 20 1
# Networks and security
@ k05 Layers and addresses
= cs6-osi The OSI model
i Seven layers, from bottom to top: physical, data link, network, transport, session, presentation, application.
i Going down, each layer adds its own header (encapsulation): segment, then packet, then frame, then bits.
O A message leaves the application of the sender and goes down to the cable. | Put the seven layers in the order in which it crosses them.
Application > Presentation > Session > Transport > Network > Data link > Physical
R Each layer offers one service to the layer above. | Match each layer with its main job.
Physical => sends bits as signals on the medium
Data link => carries frames between two neighbours and detects errors, using MAC addresses
Network => chooses the route of packets, using IP addresses
Transport => checks the end-to-end delivery and puts the segments in order
Session => opens, controls and closes the dialogue
Presentation => converts formats, compresses and encrypts
Application => offers network services to the user's programs
T A network engineer in Garoua labels his cupboard by layer. | Sort each device, unit or protocol under its layer.
Physical :: a hub ; a repeater ; an optical fibre
Data link :: an ordinary switch ; a bridge ; the MAC address ; the frame
Network :: a router ; the IP address ; the packet
Transport :: TCP ; UDP ; the port number ; the segment
S TCP is careful, UDP is quick, and each machine has two kinds of address. | On each line, touch the right word.
Protocol that asks again for lost segments: [TCP] {UDP}
Protocol without connection, faster but without guarantee: {TCP} [UDP]
Better for a live voice call: {TCP} [UDP]
Better for sending a contract as a file: [TCP] {UDP}
Unit handled by a router: {frame} [packet]
Address changed by moving to another network: {MAC address} [IP address]
Address given by the maker of the network card: [MAC address] {IP address}
= cs6-ip IP addressing and subnets
i Class A: first number 1 to 126, mask 255.0.0.0. Class B: 128 to 191, mask 255.255.0.0. Class C: 192 to 223, mask 255.255.255.0. Private ranges: 10.x.x.x, 172.16 to 172.31, 192.168.x.x.
i With n bits for the host part there are 2 to the power n addresses, minus 2 for the machines: the first names the network, the last is for broadcast.
T The first number gives the class, but not everything. | Sort each address.
Class A, private :: 10.0.0.5 ; 10.200.1.7 ; 10.8.8.1
Class A, public :: 41.202.207.1 ; 8.1.2.3 ; 120.4.4.4
Class B, private :: 172.16.4.1 ; 172.31.0.9 ; 172.20.10.10
Class C, private :: 192.168.8.5 ; 192.168.0.254 ; 192.168.100.3
V The host 192.168.4.70 has the mask 255.255.255.192, that is /26. The subnets therefore start at 0, 64, 128 and 192. | Complete the description.
Network address of this subnet: [192.168.4.64]
First address for a machine in this subnet: [192.168.4.65]
Last address for a machine in this subnet: [192.168.4.126]
Broadcast address of this subnet: [192.168.4.127]
Network address of the next subnet: [192.168.4.128]
Class of this address under the old system: class [C]
+ 192.168.4.0 ~ This is the first of the four subnets. ; 192.168.4.255 ~ This is the broadcast address of the last subnet. ; B
G Example: /29 leaves 3 bits for the hosts, so 8 addresses and 6 machines. | Set each number.
Mask /24: largest number of machines => 254 machines | 0 400 2
Mask /27: largest number of machines => 30 machines | 0 200 1
Mask /28: largest number of machines => 14 machines | 0 200 1
Network /24 cut into /26 subnets: number of subnets => 4 | 0 40 1
Bits borrowed from the host part to make 8 subnets => 3 bits | 0 10 1
Last number of the mask for /28 => 240 | 100 260 1
Bits in an IPv6 address => 128 bits | 0 200 1
S The mask is 255.255.255.0 everywhere. Two machines talk without a router only if they are in the same network. | On each line, touch the machine that needs a router to reach the other two.
{192.168.1.2} {192.168.1.77} [192.168.11.2]
[10.0.50.1] {10.0.5.1} {10.0.5.200}
{172.16.9.4} [172.16.4.9] {172.16.9.40}
{200.1.1.1} {200.1.1.254} [200.11.1.1]
[192.186.0.10] {192.168.0.10} {192.168.0.100}
{41.202.7.3} [41.220.7.3] {41.202.7.30}
@ k06 Reliable and secret communication
= cs6-errors Transmission and error detection
i Asynchronous: each character travels with a start bit and a stop bit. Synchronous: long blocks travel to the beat of a common clock.
i Even parity: the parity bit makes the total number of 1s even. It detects one wrong bit, but not two, and it cannot tell which one.
V The sender adds a parity bit on the right of 7 data bits. | Complete with the byte that is sent.
Data 1010001, even parity: [10100011]
Data 1100110, even parity: [11001100]
Data 0000111, even parity: [00001111]
Data 1111111, odd parity: [11111110]
Data 1000001, odd parity: [10000011]
Data 0101010, odd parity: [01010100]
+ 10100010 ~ It holds three 1s: this is odd. ; 11111111 ~ It holds eight 1s: this is even. ; 00001110
S Each line gives three bytes received with even parity. | Touch the byte that certainly holds an error.
{11000011} [11000010] {11110000}
[00000001] {00000011} {10000001}
{10101010} {01100110} [01101110]
{11111111} [01111111] {00111100}
{10010110} [10010100] {00000000}
{10111101} {11011011} [11011001]
G Asynchronous transmission: 1 start bit, 8 data bits, 1 stop bit. | Set each answer.
Bits sent for one character => 10 bits | 0 40 1
Line at 9,600 bits per second: characters per second => 960 | 0 2000 10
Text of 480 characters at 9,600 bits per second: time in tenths of a second => 5 | 0 40 1
Useful share of the bits sent, in per cent => 80 | 0 100 1
Four signal levels: bits carried by each signal => 2 bits | 0 10 1
Line at 2,400 bauds with 4 signal levels: bits per second => 4800 | 0 10000 100
R From a single bit to complete checks, there are several methods. | Match each method with its description.
Parity bit => one bit added so that the number of 1s is even or odd
Checksum => the sum of the blocks is sent along and worked out again on arrival
Cyclic redundancy check => remainder of a division of the message by a fixed binary number
Hamming code => several check bits that show which bit is wrong
Echo checking => the receiver sends the data back to be compared
Automatic repeat request => a damaged block is sent again
Block parity => parity in rows and columns, which locates one wrong bit
= cs6-crypto Cryptography and attacks
i Symmetric encryption: one shared secret key, fast. Asymmetric encryption: a public key to encrypt, a private key to decrypt, slower.
i Digital signature: the sender encrypts the hash of the message with his or her private key; everyone can check it with the public key.
T Three tools, three purposes. | Sort each statement.
Symmetric encryption :: the same key locks and unlocks ; the key must first be sent in secret ; fast enough for a whole film ; the Caesar cipher is an ancient example
Asymmetric encryption :: the keys come in pairs ; one key can be published ; used to exchange a small session key ; only the private key of the receiver opens the message
Hashing :: it gives a digest of fixed length ; the message cannot be found again from the result ; it is used to store passwords without keeping them
O Abena signs a contract electronically and sends it to Ngoh. | Put the steps in order.
Abena writes the contract > Abena's program works out the hash of the contract > The hash is encrypted with Abena's private key > The contract and the signature are sent to Ngoh > Ngoh's program decrypts the signature with Abena's public key > Ngoh's program works out the hash of the contract received > The two hashes are compared > The equality proves that the contract is authentic
R To defend a system, learn how it is attacked. | Match each attack with its principle.
Brute force => every possible password is tried
Man in the middle => an intruder relays and reads the exchange between two people
SQL injection => a command for the database is hidden in a form
Distributed denial of service => thousands of machines flood one server
Social engineering => a person is persuaded to reveal a secret
Keylogger => every key pressed is recorded
Zero-day attack => a fault is used before any patch exists
V XOR gives 1 when two bits are different. Applying the same key twice gives the message back. | Complete each result.
Message 1010 XOR key 0110 = [1100]
Message 1111 XOR key 0101 = [1010]
Message 0011 XOR key 0100 = [0111]
Message 1001 XOR key 1001 = [0000]
Message 0110 XOR key 1111 = [1001]
Ciphertext 1101 XOR key 0110 = [1011]
+ 1110 ; 0010 ; 0100
# Information systems
@ k07 Designing a relational database
= cs6-er Entity-relationship modelling
i An entity is something we keep data about; its attributes describe it; the key attribute identifies it.
i One-to-many: the key of the "one" side goes into the table of the "many" side. Many-to-many: a new table holds the two keys.
T An agency books bands for snack bars. Read its description, then underline nouns and verbs. | Sort each word of the future model.
Entity :: BAND ; MANAGER ; SNACK BAR ; BOOKING
Attribute :: name of the band ; telephone of the manager ; date of the evening ; fee agreed
Relationship :: a band is managed by a manager ; a band makes bookings ; a snack bar receives bookings
R Two sentences, one for each direction, are enough to find the degree. | Match each situation with its translation into tables.
A class has many students, a student has one class => STUDENT receives ClassCode
A student sits many papers, a paper is sat by many students => new table RESULT (StudentNo, PaperCode, Mark)
An author writes many books, a book has many authors => new table WRITES (AuthorNo, ISBN)
A customer places many orders, an order has one customer => ORDER receives CustomerNo
A region has many towns, a town is in one region => TOWN receives RegionCode
A doctor sees many patients, a patient sees many doctors => new table VISIT (DoctorNo, PatientNo, VisitDate)
G Each entity gives one table. Only a many-to-many relationship adds a table. | Set each number.
3 entities, 2 one-to-many relationships: tables => 3 | 0 20 1
3 entities, 1 many-to-many relationship: tables => 4 | 0 20 1
5 entities, 2 many-to-many and 3 one-to-many: tables => 7 | 0 20 1
Many-to-many between two entities: foreign keys in the new table => 2 | 0 20 1
40 students, 6 papers each, one row per result: rows in RESULT => 240 | 0 400 5
2 entities, 1 one-to-many relationship: foreign keys in all => 1 | 0 20 1
S On each line, a table is followed by its fields. | Touch every foreign key.
STUDENT: {StudentNo} {Surname} [ClassCode]
BOOKING: {BookingNo} {EveningDate} [BandNo] [SnackBarNo]
ORDER: {OrderNo} {OrderDate} [CustomerNo]
TOWN: {TownCode} {TownName} [RegionCode]
RESULT: [StudentNo] [PaperCode] {Mark}
BAND: {BandNo} {BandName} [ManagerNo]
= cs6-normalisation Normalisation: 1NF, 2NF, 3NF
i 1NF: one single value in each cell, no repeating group. 2NF: 1NF, and every field depends on the whole key. 3NF: 2NF, and no field depends on another field that is not a key.
i Normalising removes redundancy and avoids insertion, update and deletion anomalies.
R Each rule cures one disease. | Match each problem with its name or its cure.
A cell contains "Maths, Physics, Biology" => not in 1NF: repeating values
Key (StudentNo, PaperCode): PaperTitle needs only PaperCode => not in 2NF: partial dependency
In STUDENT, ClassRoom depends on ClassCode => not in 3NF: transitive dependency
A teacher moves house and 30 rows must be changed => update anomaly
A new subject cannot be recorded before a student takes it => insertion anomaly
Removing the last student of a club also erases the club => deletion anomaly
O The register of a library is written in one large table. | Put the steps of the normalisation in order.
Start from the table that is not normalised > Remove the repeating groups so that each cell holds one value > The table is in 1NF > Move the fields that depend on part of the key into new tables > The tables are in 2NF > Move the fields that depend on a non-key field into new tables > The tables are in 3NF
S The primary key is given in brackets after the name of the table. | On each line, touch the field that should be moved to another table.
ORDER (OrderNo): {OrderDate} {CustomerNo} [CustomerTown]
RESULT (StudentNo, PaperCode): {Mark} [PaperTitle]
LOAN (BookNo, LoanDate): {MemberNo} [BookTitle]
EMPLOYEE (EmpNo): {EmpName} {DeptCode} [DeptPhone]
LINE (OrderNo, ProductNo): {Quantity} [ProductColour]
TOWN (TownCode): {TownName} {RegionCode} [RegionCapital]
V Before the examination, check the vocabulary. | Complete each sentence.
A field, or group of fields, that could serve as primary key is a [candidate] key.
A key made of several fields is a [composite] key.
A row of a relation is also called a [tuple].
A column of a relation is also called an [attribute].
No part of a primary key may be empty: this is [entity] integrity.
A foreign key must match an existing primary key: this is [referential] integrity.
The same fact stored several times is [redundancy].
+ parity ; analogue ; compiled
`, { classe: { curriculum: "CM-EN", level: "LOWER_SIXTH" } });
