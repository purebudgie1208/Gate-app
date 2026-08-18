/**
 * Official GATE 2027 CS & IT Syllabus
 * Source: CS_GATE2027_Syllabus.pdf (IIT Madras)
 * Hours: Calibrated by user from personal study plan
 */

export interface SyllabusTopic {
  id: string;
  name: string;
  subCategory?: string;
}

export interface GateSyllabusSubject {
  id: string;
  sectionNumber: string;
  name: string;
  shortCode: string;
  estimatedTotalHours: number;
  topics: SyllabusTopic[];
}

export const GATE2027_SYLLABUS: GateSyllabusSubject[] = [
  {
    id: 'em',
    sectionNumber: '1',
    name: 'Engineering Mathematics',
    shortCode: 'EM',
    estimatedTotalHours: 80,
    topics: [
      // Discrete Mathematics
      { id: 'em-dm-prop', name: 'Propositional and First Order Logic', subCategory: 'Discrete Mathematics' },
      { id: 'em-dm-sets', name: 'Sets, Relations, Functions, Partial Orders and Lattices', subCategory: 'Discrete Mathematics' },
      { id: 'em-dm-groups', name: 'Monoids, Groups', subCategory: 'Discrete Mathematics' },
      { id: 'em-dm-graphs', name: 'Graphs: Connectivity, Matching, Coloring', subCategory: 'Discrete Mathematics' },
      { id: 'em-dm-combinatorics', name: 'Combinatorics: Counting, Recurrence Relations, Generating Functions', subCategory: 'Discrete Mathematics' },
      // Linear Algebra
      { id: 'em-la-matrices', name: 'Matrices, Determinants, System of Linear Equations', subCategory: 'Linear Algebra' },
      { id: 'em-la-eigenvalues', name: 'Eigenvalues and Eigenvectors', subCategory: 'Linear Algebra' },
      { id: 'em-la-lu', name: 'LU Decomposition', subCategory: 'Linear Algebra' },
      // Calculus
      { id: 'em-calc-limits', name: 'Limits, Continuity and Differentiability', subCategory: 'Calculus' },
      { id: 'em-calc-maxmin', name: 'Maxima and Minima', subCategory: 'Calculus' },
      { id: 'em-calc-mvt', name: 'Mean Value Theorem', subCategory: 'Calculus' },
      { id: 'em-calc-integral', name: 'Integration', subCategory: 'Calculus' },
      // Probability & Statistics
      { id: 'em-prob-distributions', name: 'Probability Distributions: Uniform, Normal, Exponential, Poisson, Binomial', subCategory: 'Probability & Statistics' },
      { id: 'em-prob-stats', name: 'Mean, Median, Mode, Standard Deviation', subCategory: 'Probability & Statistics' },
      { id: 'em-prob-conditional', name: 'Conditional Probability and Bayes Theorem', subCategory: 'Probability & Statistics' },
    ],
  },
  {
    id: 'dl',
    sectionNumber: '2',
    name: 'Digital Logic',
    shortCode: 'DL',
    estimatedTotalHours: 76,
    topics: [
      { id: 'dl-bool-algebra', name: 'Boolean Algebra', subCategory: 'Foundations' },
      { id: 'dl-minimization', name: 'Minimization: Algebraic, K-Map, Tabular Method', subCategory: 'Foundations' },
      { id: 'dl-combinational', name: 'Combinational Circuits: Adders, Multiplexers, Decoders', subCategory: 'Circuit Design' },
      { id: 'dl-sequential', name: 'Sequential Circuits: Latches, Flip-Flops, Counters, Registers', subCategory: 'Circuit Design' },
      { id: 'dl-number-rep', name: 'Number Representation: Signed, Unsigned, 2\'s Complement', subCategory: 'Arithmetic' },
      { id: 'dl-fp-arithmetic', name: 'Fixed and Floating Point Arithmetic', subCategory: 'Arithmetic' },
    ],
  },
  {
    id: 'coa',
    sectionNumber: '3',
    name: 'Computer Organization & Architecture',
    shortCode: 'COA',
    estimatedTotalHours: 74,
    topics: [
      { id: 'coa-isa', name: 'Instruction Set Architectures & Addressing Modes', subCategory: 'ISA' },
      { id: 'coa-alu', name: 'ALU Design', subCategory: 'Datapath' },
      { id: 'coa-cu-hardwired', name: 'Control Unit: Hardwired', subCategory: 'Control Unit' },
      { id: 'coa-cu-microprogrammed', name: 'Control Unit: Microprogrammed', subCategory: 'Control Unit' },
      { id: 'coa-memory-perf', name: 'Memory Interfacing & Hierarchy: Performance Metrics', subCategory: 'Memory' },
      { id: 'coa-cache', name: 'Cache Memory: Mapping, Replacement, Write Policies', subCategory: 'Memory' },
      { id: 'coa-io', name: 'I/O Interface: Interrupts, DMA', subCategory: 'I/O' },
      { id: 'coa-pipeline', name: 'Instruction Pipelining', subCategory: 'Pipelining' },
      { id: 'coa-hazards', name: 'Pipeline Hazards: Data, Control, Structural', subCategory: 'Pipelining' },
    ],
  },
  {
    id: 'pds',
    sectionNumber: '4',
    name: 'Programming & Data Structures',
    shortCode: 'PDS',
    estimatedTotalHours: 154,
    topics: [
      { id: 'pds-c', name: 'Programming in C: Pointers, Arrays, Strings, Functions, Storage Classes', subCategory: 'Programming' },
      { id: 'pds-recursion', name: 'Recursion', subCategory: 'Programming' },
      { id: 'pds-arrays', name: 'Arrays', subCategory: 'Data Structures' },
      { id: 'pds-stacks', name: 'Stacks', subCategory: 'Data Structures' },
      { id: 'pds-queues', name: 'Queues', subCategory: 'Data Structures' },
      { id: 'pds-linkedlist', name: 'Linked Lists: Singly, Doubly, Circular', subCategory: 'Data Structures' },
      { id: 'pds-trees', name: 'Trees: Binary Trees, Tree Traversals', subCategory: 'Data Structures' },
      { id: 'pds-bst', name: 'Binary Search Trees: Operations, Balancing (AVL)', subCategory: 'Data Structures' },
      { id: 'pds-heaps', name: 'Binary Heaps: Min/Max Heap, Heapify', subCategory: 'Data Structures' },
      { id: 'pds-graphs', name: 'Graphs: Representation (Adjacency Matrix, List)', subCategory: 'Data Structures' },
    ],
  },
  {
    id: 'algo',
    sectionNumber: '5',
    name: 'Algorithms',
    shortCode: 'Algo',
    estimatedTotalHours: 96,
    topics: [
      { id: 'algo-complexity', name: 'Asymptotic Worst Case Time & Space Complexity', subCategory: 'Foundations' },
      { id: 'algo-searching', name: 'Searching: Linear, Binary', subCategory: 'Basic Algorithms' },
      { id: 'algo-sorting', name: 'Sorting: Bubble, Selection, Insertion, Merge, Quick, Heap, Counting, Radix', subCategory: 'Basic Algorithms' },
      { id: 'algo-hashing', name: 'Hashing: Chaining, Open Addressing', subCategory: 'Basic Algorithms' },
      { id: 'algo-greedy', name: 'Greedy Algorithms: Activity Selection, Huffman, Fractional Knapsack', subCategory: 'Design Techniques' },
      { id: 'algo-dp', name: 'Dynamic Programming: LCS, LIS, Knapsack, Matrix Chain, Bellman-Ford', subCategory: 'Design Techniques' },
      { id: 'algo-dc', name: 'Divide and Conquer: Merge Sort, Strassen\'s, Closest Pair', subCategory: 'Design Techniques' },
      { id: 'algo-graph-traversal', name: 'Graph Traversals: BFS, DFS, Topological Sort, SCC', subCategory: 'Graph Algorithms' },
      { id: 'algo-mst', name: 'Minimum Spanning Trees: Prim\'s, Kruskal\'s', subCategory: 'Graph Algorithms' },
      { id: 'algo-shortest', name: 'Shortest Paths: Dijkstra\'s, Floyd-Warshall', subCategory: 'Graph Algorithms' },
    ],
  },
  {
    id: 'toc',
    sectionNumber: '6',
    name: 'Theory of Computation',
    shortCode: 'TOC',
    estimatedTotalHours: 86,
    topics: [
      { id: 'toc-re-fa', name: 'Regular Expressions & Finite Automata (DFA, NFA, ε-NFA)', subCategory: 'Regular Languages' },
      { id: 'toc-pumping-regular', name: 'Pumping Lemma for Regular Languages', subCategory: 'Regular Languages' },
      { id: 'toc-cfg', name: 'Context-Free Grammars (CFG): CNF, GNF, Ambiguity', subCategory: 'Context-Free Languages' },
      { id: 'toc-pda', name: 'Push-Down Automata (PDA)', subCategory: 'Context-Free Languages' },
      { id: 'toc-pumping-cfl', name: 'Pumping Lemma for Context-Free Languages', subCategory: 'Context-Free Languages' },
      { id: 'toc-tm', name: 'Turing Machines: Variants, Decidability', subCategory: 'Computability' },
      { id: 'toc-undecidability', name: 'Undecidability: Halting Problem, Rice\'s Theorem, Reductions', subCategory: 'Computability' },
    ],
  },
  {
    id: 'cd',
    sectionNumber: '7',
    name: 'Compiler Design',
    shortCode: 'CD',
    estimatedTotalHours: 50,
    topics: [
      { id: 'cd-lexical', name: 'Lexical Analysis: Tokens, Patterns, Lexemes, RE to DFA', subCategory: 'Front End' },
      { id: 'cd-parsing-ll', name: 'Parsing: LL(1), FIRST, FOLLOW, Parsing Table', subCategory: 'Front End' },
      { id: 'cd-parsing-lr', name: 'Parsing: LR(0), SLR, LALR, CLR', subCategory: 'Front End' },
      { id: 'cd-sdt', name: 'Syntax-Directed Translation: Inherited & Synthesized Attributes', subCategory: 'Front End' },
      { id: 'cd-runtime', name: 'Runtime Environments: Activation Records, Stack Frame', subCategory: 'Back End' },
      { id: 'cd-ic', name: 'Intermediate Code Generation: TAC, Quadruples', subCategory: 'Back End' },
      { id: 'cd-opt', name: 'Local Optimisation: Dead Code Elimination, Constant Folding', subCategory: 'Optimisation' },
      { id: 'cd-dataflow', name: 'Data Flow Analyses: Liveness, Constant Propagation, CSE', subCategory: 'Optimisation' },
    ],
  },
  {
    id: 'os',
    sectionNumber: '8',
    name: 'Operating Systems',
    shortCode: 'OS',
    estimatedTotalHours: 68,
    topics: [
      { id: 'os-syscalls', name: 'System Calls', subCategory: 'Basics' },
      { id: 'os-processes', name: 'Processes & Threads: PCB, States, Context Switch', subCategory: 'Process Management' },
      { id: 'os-ipc', name: 'Inter-Process Communication: Pipes, Semaphores, Message Queues', subCategory: 'Process Management' },
      { id: 'os-sync', name: 'Concurrency & Synchronization: Mutex, Monitors, Producer-Consumer', subCategory: 'Synchronization' },
      { id: 'os-deadlock', name: 'Deadlock: Detection, Avoidance (Banker\'s), Prevention, Recovery', subCategory: 'Synchronization' },
      { id: 'os-cpu-sched', name: 'CPU Scheduling: FCFS, SJF, RR, Priority, MLFQ', subCategory: 'Scheduling' },
      { id: 'os-io-sched', name: 'I/O Scheduling: SSTF, SCAN, C-SCAN', subCategory: 'Scheduling' },
      { id: 'os-memory', name: 'Memory Management: Paging, Segmentation, Fragmentation', subCategory: 'Memory' },
      { id: 'os-vm', name: 'Virtual Memory: Page Replacement (FIFO, LRU, Optimal), Thrashing', subCategory: 'Memory' },
      { id: 'os-fs', name: 'File Systems: Allocation (Contiguous, Linked, Indexed), Free Space', subCategory: 'File Systems' },
    ],
  },
  {
    id: 'dbms',
    sectionNumber: '9',
    name: 'Databases (DBMS)',
    shortCode: 'DBMS',
    estimatedTotalHours: 110,
    topics: [
      { id: 'dbms-er', name: 'ER-Model: Entities, Relationships, Specialization, Generalization', subCategory: 'Data Modelling' },
      { id: 'dbms-relational', name: 'Relational Model: Keys, Schemas, Constraints', subCategory: 'Relational Model' },
      { id: 'dbms-algebra', name: 'Relational Algebra: Select, Project, Join, Division', subCategory: 'Relational Model' },
      { id: 'dbms-calculus', name: 'Relational Calculus: Tuple, Domain', subCategory: 'Relational Model' },
      { id: 'dbms-sql', name: 'SQL: DDL, DML, Joins, Aggregates, Subqueries, Views', subCategory: 'SQL' },
      { id: 'dbms-integrity', name: 'Integrity Constraints: Keys, Foreign Keys, Check, Not Null', subCategory: 'Constraints' },
      { id: 'dbms-normalization', name: 'Normalization: 1NF, 2NF, 3NF, BCNF, 4NF', subCategory: 'Normalization' },
      { id: 'dbms-fd', name: 'Functional Dependencies, Attribute Closure, Canonical Cover', subCategory: 'Normalization' },
      { id: 'dbms-file-org', name: 'File Organization: Heap, Sequential, Indexed', subCategory: 'Storage' },
      { id: 'dbms-indexing', name: 'Indexing: B-Trees, B+-Trees, Dense & Sparse Indexes', subCategory: 'Storage' },
      { id: 'dbms-transactions', name: 'Transactions: ACID Properties, Serializability', subCategory: 'Transactions' },
      { id: 'dbms-concurrency', name: 'Concurrency Control: 2PL, Timestamp, MVCC', subCategory: 'Transactions' },
    ],
  },
  {
    id: 'cn',
    sectionNumber: '10',
    name: 'Computer Networks',
    shortCode: 'CN',
    estimatedTotalHours: 86,
    topics: [
      { id: 'cn-layering', name: 'Principles of Layering: OSI & TCP/IP Models', subCategory: 'Foundations' },
      { id: 'cn-switching', name: 'Switching: Circuit, Packet, Virtual Circuit', subCategory: 'Foundations' },
      { id: 'cn-metrics', name: 'Performance Metrics: Bandwidth, Latency, Throughput', subCategory: 'Foundations' },
      { id: 'cn-error', name: 'Error Detection & Correction: Parity, CRC, Hamming', subCategory: 'Data Link Layer' },
      { id: 'cn-mac', name: 'MAC Protocols: TDMA, FDMA, CDMA, CSMA/CD, CSMA/CA', subCategory: 'Data Link Layer' },
      { id: 'cn-ethernet', name: 'Ethernet: Frame Format, Switching', subCategory: 'Data Link Layer' },
      { id: 'cn-routing', name: 'Routing: Distance Vector (RIP), Link State (OSPF), BGP basics', subCategory: 'Network Layer' },
      { id: 'cn-ipv4', name: 'IPv4: Fragmentation, Subnetting, CIDR, NAT', subCategory: 'Network Layer' },
      { id: 'cn-icmp', name: 'ICMP, ARP, DHCP', subCategory: 'Network Layer' },
      { id: 'cn-tcp', name: 'TCP: Connection Setup/Teardown, Flow Control, Congestion Control', subCategory: 'Transport Layer' },
      { id: 'cn-udp', name: 'UDP & Socket API', subCategory: 'Transport Layer' },
      { id: 'cn-dns', name: 'DNS: Hierarchy, Resolution, Record Types', subCategory: 'Application Layer' },
      { id: 'cn-http', name: 'HTTP: Methods, Status Codes, Cookies, HTTPS basics', subCategory: 'Application Layer' },
    ],
  },
  {
    id: 'ga',
    sectionNumber: 'GA',
    name: 'General Aptitude',
    shortCode: 'GA',
    estimatedTotalHours: 52,
    topics: [
      { id: 'ga-quant-arithmetic', name: 'Arithmetic: Percentages, Ratios, Profit/Loss, Simple/Compound Interest', subCategory: 'Quantitative Aptitude' },
      { id: 'ga-quant-numbers', name: 'Number Theory: LCM, HCF, Divisibility', subCategory: 'Quantitative Aptitude' },
      { id: 'ga-quant-algebra', name: 'Algebra: Equations, Inequalities, Progressions', subCategory: 'Quantitative Aptitude' },
      { id: 'ga-quant-geometry', name: 'Geometry & Mensuration', subCategory: 'Quantitative Aptitude' },
      { id: 'ga-quant-data', name: 'Data Interpretation: Tables, Charts, Graphs', subCategory: 'Quantitative Aptitude' },
      { id: 'ga-analytical-logical', name: 'Analytical & Logical Reasoning: Syllogisms, Blood Relations, Puzzles', subCategory: 'Analytical & Logical' },
      { id: 'ga-spatial', name: 'Spatial Aptitude: Folding, Mirror Images, Pattern Completion', subCategory: 'Spatial Aptitude' },
      { id: 'ga-verbal-vocab', name: 'Verbal Ability: Vocabulary, Analogies, Reading Comprehension', subCategory: 'Verbal Ability' },
      { id: 'ga-verbal-grammar', name: 'English Grammar: Sentence Correction, Fill in the Blanks', subCategory: 'Verbal Ability' },
    ],
  },
];

/** Total calibrated study hours: EM 80 + DL 76 + COA 74 + PDS 154 + Algo 96 + TOC 86 + CD 50 + OS 68 + DBMS 110 + CN 86 + GA 52 = 932 */
export const TOTAL_GATE_HOURS = GATE2027_SYLLABUS.reduce(
  (sum, s) => sum + s.estimatedTotalHours,
  0,
);
