import type { Chapter } from '../types/course'

export const chapters: Chapter[] = [
  {
    id: 1,
    slug: 'binary',
    title: '从零到一',
    english: 'From Zero to One',
    subtitle: '信息如何成为电路里的确定状态',
    description: '从数制、补码和逻辑电平出发，向下抵达 CMOS 晶体管。理解有限位宽如何同时带来表达能力与运算边界。',
    duration: '35 分钟',
    labName: '比特与 CMOS 实验',
    source: 'Ch1 · From Zero to One',
    objectives: ['在任意进制与位模式之间转换', '解释补码范围、符号扩展和溢出', '用开关级模型分析 CMOS 反相器'],
    mission: '把位宽设为 4，观察 +7 + 1 为何变成 −8；再切换 CMOS 输入，追踪输出电平。',
    topics: [
      {
        title: '位模式与数制', english: 'Number Systems', pages: '27–59',
        summary: '计算机存储的是位模式；十进制、十六进制和二进制只是观察同一信息的不同坐标系。',
        details: ['无符号 n 位整数可表示 0 到 2ⁿ−1。十六进制每一位恰好对应四个二进制位，因此适合阅读机器状态。', '除基取余法得到从低位到高位的数字；按位权展开则把任意进制还原为数值。位宽必须始终和问题一起给出。'],
        formula: 'N = \\sum_{i=0}^{n-1} b_i 2^i',
        example: '8 位模式 1010 1100₂ = ACH = 172（按无符号解释）。'
      },
      {
        title: '补码与扩展', english: "Two's Complement", pages: '62–108',
        summary: '补码让加法和减法复用同一套硬件，最高位携带 −2ⁿ⁻¹ 的负权。',
        details: ['n 位补码范围是 −2ⁿ⁻¹ 到 2ⁿ⁻¹−1。求相反数采用按位取反再加 1，最小负数没有同位宽正相反数。', '符号扩展复制最高位以保持补码数值；零扩展用于无符号量。溢出看真实数学结果是否超出范围，不能只看最高位。'],
        formula: 'N = -b_{n-1}2^{n-1} + \\sum_{i=0}^{n-2} b_i 2^i',
        example: '4 位 0111₂ = +7，加 0001₂ 得 1000₂；作为补码它是 −8，因此发生正溢出。'
      },
      {
        title: '逻辑电平与 CMOS', english: 'Logic Levels & CMOS', pages: '111–143',
        summary: '数字抽象把连续电压划分为逻辑区间，并用噪声容限保证再生后的信号仍可辨识。',
        details: ['静态约束要求合法输出比合法输入判断留出噪声余量。实验里的 0 V / 5 V 是理想化逻辑电平，真实芯片需查阅具体器件规格。', 'CMOS 反相器由互补的 PMOS 上拉和 NMOS 下拉组成。输入低时 PMOS 导通，输出高；输入高时 NMOS 导通，输出低。这里使用开关级模型。'],
        formula: 'P_{dynamic} = \\alpha C V_{DD}^{2} f',
        example: '提高电压会按平方增加动态功耗；降低翻转率 α 或频率 f 也能降低它。'
      }
    ],
    quiz: [
      { question: '8 位补码 1111 1111 表示什么？', options: ['−1', '+255', '−0', '溢出'], answer: 0, explanation: '最高位负权为 −128，其余位合计 127，因此结果是 −1。' },
      { question: '把 4 位补码 1011 扩展到 8 位，正确结果是？', options: ['0000 1011', '1111 1011', '1011 0000', '0111 1011'], answer: 1, explanation: '符号扩展复制最高位 1，数值 −5 保持不变。' },
      { question: '理想 CMOS 反相器输入为高电平时，哪个路径导通？', options: ['PMOS 上拉', 'NMOS 下拉', '两者都不导通', '两者始终导通'], answer: 1, explanation: '高输入使 NMOS 导通、PMOS 截止，输出被拉到低电平。' }
    ]
  },
  {
    id: 2,
    slug: 'combinational',
    title: '组合逻辑设计',
    english: 'Combinational Logic Design',
    subtitle: '输出只由当前输入决定',
    description: '在布尔表达式、真值表、电路和时序之间自由转换。看见逻辑正确之外，传播延迟与毛刺同样决定电路能否工作。',
    duration: '45 分钟',
    labName: '门电路与传播延迟实验',
    source: 'Ch2 · Combinational Logic Design',
    objectives: ['从真值表写出并化简布尔式', '区分 MUX、译码器和编码器', '根据路径延迟判断毛刺与关键路径'],
    mission: '切换 A、B、C，观察 AND–OR 网络的每一级；开启非均衡延迟，找出输出短暂出错的时刻。',
    topics: [
      {
        title: '布尔式与真值表', english: 'Boolean Equations', pages: '4–47',
        summary: '组合电路没有状态；每个输入组合唯一决定稳定输出。表达式、真值表和原理图是等价的功能描述。',
        details: ['最小项包含全部变量，SOP 把输出为 1 的最小项相或；POS 则把输出为 0 的最大项相与。', '组合电路的每个节点只能由一个输出驱动，并且不能存在组合环。德摩根定理帮助在与非/或非实现之间变换。'],
        formula: 'Y(A,B,C) = \\sum m(1,2,3,4,5,6,7) = A + B + C',
        example: 'Y = A′B + AB 可提取公因式化简为 B；两个电路延迟不同，但稳态功能相同。'
      },
      {
        title: '卡诺图与功能模块', english: 'K-maps & Building Blocks', pages: '50–125',
        summary: '卡诺图利用相邻格只差一个变量的特点消去冗余项；MUX 和译码器则把规则结构复用到更宽电路。',
        details: ['圈组必须覆盖 2ⁿ 个相邻的 1，允许跨越地图边界；无关项 X 可按需要视作 0 或 1，以获得更小表达式。', '2ⁿ 选 1 MUX 用 n 根选择线决定数据通路。n→2ⁿ 译码器把二进制编号变为独热选择信号。'],
        formula: 'Y = \\overline{S}D_0 + SD_1',
        example: '七段显示译码器把 4 位 BCD 输入映射为 a–g 七路输出，真值表比逐段画门更利于验证。'
      },
      {
        title: '延迟、关键路径与毛刺', english: 'Timing & Glitches', pages: '127–146',
        summary: '输入变化后输出不会瞬间稳定；不同路径到达时间的差异可能产生短暂的非预期脉冲。',
        details: ['传播延迟 tpd 描述输入到有效输出的最长延迟，污染延迟 tcd 描述输出开始变化的最短时间。', '关键路径决定稳定结果的最坏等待时间。单个输入变化时，若两条重构路径延迟不同，即使稳态布尔式正确也可能出现毛刺。'],
        formula: 't_{clk} \\geq t_{critical\\ path}',
        example: '一路信号经过 2 级门、另一路经过 1 级门，二者在 OR 输入端不同时到达，就可能形成窄脉冲。'
      }
    ],
    quiz: [
      { question: '组合逻辑最关键的性质是什么？', options: ['输出取决于当前输入', '必须含有时钟', '必须存在反馈环', '输出永远不变'], answer: 0, explanation: '组合逻辑无记忆，稳定输出由当前输入唯一决定。' },
      { question: '卡诺图中一个合法圈组可以包含多少格？', options: ['任意数量', '只能 2 格', '2ⁿ 格', '只能覆盖四个角'], answer: 2, explanation: '每次合并消去一个变量，所以圈组大小必须是 2 的幂。' },
      { question: '稳态真值表正确，输出仍可能出现毛刺的原因是？', options: ['电源一定断电', '不同路径延迟不一致', '寄存器未复位', '指令未对齐'], answer: 1, explanation: '重构路径的到达时间不同会让输出在稳定前短暂经过错误状态。' }
    ]
  },
  {
    id: 3,
    slug: 'sequential',
    title: '时序逻辑设计',
    english: 'Sequential Logic Design',
    subtitle: '时钟为状态变化建立秩序',
    description: '引入记忆后，电路可以保存状态、按协议行动。关键是分清电平敏感与边沿触发，并满足动态时序约束。',
    duration: '50 分钟',
    labName: 'D 触发器与状态实验',
    source: 'Ch3 · Sequential Logic Design',
    objectives: ['比较 D 锁存器和 D 触发器', '从状态图推导次态与输出', '计算并检查建立/保持时间约束'],
    mission: '在时钟上升沿附近移动 D 的变化时刻，观察正常采样、建立时间违例和保持时间违例。',
    topics: [
      {
        title: '锁存器、触发器与寄存器', english: 'State Elements', pages: '8–40',
        summary: '双稳态电路能保存一位信息；透明锁存器受电平控制，边沿触发器只在有效时钟边沿采样。',
        details: ['D 锁存器在使能有效时透明，使能关闭后保持。主从结构的 D 触发器把采样与输出隔离，形成边沿触发行为。', '寄存器并行保存多位；寄存器堆通常提供多个读端口与受写使能控制的写端口。'],
        formula: 'Q_{next} = D \\quad \\text{at active clock edge}',
        example: 'D 在时钟低电平期间反复变化不会改变边沿触发器输出；只有上升沿采样值决定次态。'
      },
      {
        title: '有限状态机', english: 'Finite State Machines', pages: '43–98',
        summary: 'FSM 由状态寄存器、次态逻辑和输出逻辑构成，把协议拆成可穷举的状态与转移。',
        details: ['Moore 输出只依赖当前状态；Mealy 输出同时依赖当前状态和当前输入，因此可能在时钟边沿之间变化。', '设计顺序是明确状态含义、画转移图、列状态表、选择编码、推导次态/输出逻辑，最后检查未使用状态的恢复行为。'],
        formula: 'S_{next} = f(S, I), \\qquad O = g(S) \\; \\text{(Moore)}',
        example: '交通灯控制器的状态编码可以任意，但编码会改变次态逻辑规模，不会改变可观察协议。'
      },
      {
        title: '动态时序与并行', english: 'Timing & Parallelism', pages: '99–129',
        summary: '时钟周期既要容下最长数据路径，也要避免最短路径破坏保持时间；流水线用更多状态换取吞吐率。',
        details: ['建立时间要求数据在有效边沿前稳定；保持时间要求边沿后继续稳定。两者共同定义可靠采样窗口。', '吞吐率是单位时间完成的任务数，延迟是单个任务耗时。流水线可提高吞吐率，但单条指令延迟通常不会等比例下降。'],
        formula: 'T_c \\geq t_{pcq} + t_{pd} + t_{setup}',
        example: '若 tpcq=50 ps、组合逻辑 300 ps、setup=60 ps，则时钟周期至少 410 ps。'
      }
    ],
    quiz: [
      { question: '边沿触发型 D 触发器何时更新 Q？', options: ['D 每次变化时', '有效时钟边沿', '时钟为高整个期间', '复位后永不更新'], answer: 1, explanation: '边沿触发器只在指定有效边沿采样 D 并更新状态。' },
      { question: 'Moore 状态机的输出取决于什么？', options: ['仅当前状态', '仅当前输入', '当前状态和输入', '下一状态'], answer: 0, explanation: 'Moore 输出函数只以当前状态为输入。' },
      { question: '增加组合逻辑延迟而时钟周期不变，首先可能违反什么？', options: ['保持时间', '建立时间', '噪声容限', '字节对齐'], answer: 1, explanation: '最长路径变长会挤压有效边沿前的数据稳定窗口。' }
    ]
  },
  {
    id: 4,
    slug: 'blocks',
    title: '数字模块',
    english: 'Digital Building Blocks',
    subtitle: '把门电路组织成可复用的计算能力',
    description: '以层次化方式构建加法器、ALU、移位器和存储阵列。模块化让 32 位数据通路从数百万个晶体管变成可理解的系统。',
    duration: '55 分钟',
    labName: 'ALU 与进位链实验',
    source: 'Ch5 · Digital Building Blocks',
    objectives: ['设计并分析加减法与 ALU', '判断无符号进位和有符号溢出', '拆解 IEEE 754 与存储阵列访问'],
    mission: '选择 ADD/SUB/AND/OR/SLT，比较结果、进位和溢出；尝试 0x7FFFFFFF + 1。',
    topics: [
      {
        title: '加法、减法与溢出', english: 'Arithmetic Circuits', pages: '5–55',
        summary: '全加器把两位输入和进位输入映射为和与进位输出；多级串联形成行波进位加法器。',
        details: ['A−B 可通过 A + ~B + 1 实现。无符号运算关注最终进位，补码加法关注同号相加产生异号结果。', '行波进位结构规则但进位逐级传播；先行进位用生成 G 和传播 P 信号并行计算进位，以额外逻辑换取更短延迟。'],
        formula: 'S=A\\oplus B\\oplus C_{in},\\quad C_{out}=AB+AC_{in}+BC_{in}',
        example: '32 位 0x7FFFFFFF + 1 得 0x80000000：无进位输出，但补码从最大正数变为最小负数，溢出为 1。'
      },
      {
        title: 'ALU 与移位器', english: 'ALU & Shifters', pages: '56–97',
        summary: 'ALU 用控制信号复用算术与逻辑结果，SLT 把补码比较也纳入同一数据通路。',
        details: ['零标志只表示结果各位全为 0，并不等同于无借位或无溢出。', '逻辑移位补 0，算术右移复制符号位。左移一位相当于乘 2，但固定位宽下仍需检查溢出。'],
        formula: 'SLT(A,B) = \\begin{cases}1 & A<B\\text{（有符号）}\\\\0 & \\text{其他}\\end{cases}',
        example: '比较 −1 与 1 时不能直接把 0xFFFFFFFF 当作巨大的无符号数；SLT 必须采用有符号语义。'
      },
      {
        title: '浮点与存储阵列', english: 'Floating Point & Memory Arrays', pages: '133–214',
        summary: 'IEEE 754 用符号、偏置阶码和尾数表示科学计数法式数值；存储阵列用地址译码选择行列。',
        details: ['单精度包含 1 位符号、8 位阶码和 23 位显式尾数。规格化数隐含前导 1，阶码全 0/全 1 用于次正规数、零、无穷和 NaN 等特殊情况。', 'SRAM 用双稳态单元保存状态，DRAM 用电容电荷并需刷新。寄存器堆强调多端口和低延迟，主存更强调密度。'],
        formula: 'N=(-1)^S\\times(1.F)_2\\times2^{E-127}',
        example: '0x3F800000 对应 S=0、E=127、F=0，因此数值为 +1.0。'
      }
    ],
    quiz: [
      { question: '补码加法何时发生溢出？', options: ['只要有进位', '同号相加结果异号', '异号相加', '结果为零'], answer: 1, explanation: '两个同号数相加却得到异号结果，说明真实结果超出补码范围。' },
      { question: 'A−B 在二进制补码硬件中通常如何实现？', options: ['A+B+1', 'A+~B+1', '~A+B', 'A 与 B 相或'], answer: 1, explanation: '−B 的补码是 ~B+1，因此减法可复用加法器。' },
      { question: '单精度 0x3F800000 是？', options: ['0', '0.5', '1.0', 'NaN'], answer: 2, explanation: '阶码 127 对应指数 0，尾数全 0 对应隐含 1.0，所以是 +1.0。' }
    ]
  },
  {
    id: 5,
    slug: 'architecture',
    title: '计算机体系结构',
    english: 'Computer Architecture',
    subtitle: '指令集是软件与硬件的契约',
    description: '以 MIPS 为例理解汇编、机器码、寄存器和内存。高级语言结构最终被分解为有限而规则的指令序列。',
    duration: '50 分钟',
    labName: 'MIPS 指令编码实验',
    source: 'Ch6 · Computer Architecture',
    objectives: ['读写常用 MIPS 汇编', '手工编码 R/I/J 型指令', '解释字节寻址、大小端和栈帧'],
    mission: '在 add、lw、beq 之间切换，修改寄存器编号和立即数，观察 32 位机器码各字段如何变化。',
    topics: [
      {
        title: '汇编与机器语言', english: 'Assembly & Machine Language', pages: '9–45',
        summary: 'ISA 规定指令语义和可见状态；微体系结构可以用不同方式实现同一 ISA。',
        details: ['MIPS 有 32 个 32 位通用寄存器，$zero 恒为 0。R 型以 funct 区分运算，I 型含 16 位立即数，J 型提供跳转目标字段。', '规整的操作数与固定 32 位指令长度简化译码。立即数字段的有符号/无符号解释取决于具体指令。'],
        formula: '\\text{R-type}=op\\,|\\,rs\\,|\\,rt\\,|\\,rd\\,|\\,shamt\\,|\\,funct',
        example: 'add $t0,$t1,$t2 编码为 op=0、rs=9、rt=10、rd=8、shamt=0、funct=0x20。'
      },
      {
        title: '内存、立即数与寻址', english: 'Memory & Addressing', pages: '15–34, 104–109',
        summary: 'MIPS 内存按字节编址，一个字占 4 字节；lw/sw 的地址由寄存器基值加符号扩展偏移得到。',
        details: ['对齐字地址必须是 4 的倍数。大端把最高有效字节放在低地址，小端把最低有效字节放在低地址。', '寄存器寻址最快；立即数把常量编码在指令里；基址+偏移适合数组和栈；PC 相对寻址让分支代码可重定位。'],
        formula: 'EA = R[rs] + sign\\text{-}extend(immediate)',
        example: '0x12345678 存于地址 0x1000：小端从低地址开始依次是 78 56 34 12。'
      },
      {
        title: '控制流、函数与栈', english: 'Control Flow & Procedures', pages: '47–102',
        summary: '条件分支和跳转实现选择与循环；调用约定让独立编译的函数可靠协作。',
        details: ['jal 保存返回地址到 $ra，jr $ra 返回。栈向低地址增长，$sp 指向当前栈顶，帧中可以保存返回地址和被保存寄存器。', '参数、返回值、caller-saved 与 callee-saved 都是软件约定，硬件只提供基本指令和寄存器。'],
        formula: 'PC_{branch}=PC+4+(sign\\text{-}extend(offset)\\ll2)',
        example: '进入函数时先调整 $sp 再保存 $ra；返回前恢复保存值并还原 $sp，才能支持嵌套调用。'
      }
    ],
    quiz: [
      { question: 'MIPS 一条标准指令长多少？', options: ['16 位', '32 位', '64 位', '长度可变'], answer: 1, explanation: '本课程 MIPS 子集使用固定 32 位指令。' },
      { question: 'lw 的有效地址如何形成？', options: ['rd+funct', 'rs+符号扩展立即数', 'PC 左移 2 位', '两个内存字相加'], answer: 1, explanation: 'lw 是 I 型基址+偏移寻址。' },
      { question: '$zero 的特殊之处是？', options: ['只能写不能读', '始终读出 0', '自动保存返回地址', '只能作为基址'], answer: 1, explanation: '向 $zero 写入不会改变其恒零值。' }
    ]
  },
  {
    id: 6,
    slug: 'microarchitecture',
    title: '微体系结构',
    english: 'Microarchitecture',
    subtitle: '让一条指令穿过真实数据通路',
    description: '把寄存器堆、ALU、存储器、PC 和控制器连成单周期 MIPS。每次取指、译码、执行和写回都可被逐步追踪。',
    duration: '60 分钟',
    labName: '单周期 MIPS 实验',
    source: 'Ch7 · Microarchitecture',
    objectives: ['追踪 lw/sw/R-type/beq 数据流', '解释主译码器与 ALU 控制', '用指令数、CPI 和周期时间分析性能'],
    mission: '执行 lw $t0, 4($t1)，依次观察取指、寄存器读取、地址计算、存储器读取与写回。',
    topics: [
      {
        title: '单周期数据通路', english: 'Single-Cycle Datapath', pages: '5–31',
        summary: '每条指令在一个时钟周期内完成；控制器根据 opcode/funct 选择数据通路中的多路器与写使能。',
        details: ['R 型从寄存器堆读取 rs/rt，ALU 运算后写入 rd。lw 计算地址、读取数据存储器并写入 rt；sw 不写寄存器；beq 比较并选择 PC+4 或分支目标。', '单周期实现中指令存储器和数据存储器分开呈现，避免同一周期两个访问端口冲突。PC、寄存器堆和数据存储器写入在周期末提交。'],
        formula: 'R[rd] \\leftarrow R[rs]\\;op\\;R[rt]',
        example: 'lw $t0,4($t1)：ALU 计算 R[$t1]+4，MemRead=1、MemtoReg=1、RegWrite=1，目的寄存器是 rt。'
      },
      {
        title: '处理器性能', english: 'Processor Performance', pages: '33–56',
        summary: '执行时间由指令数、平均 CPI 和时钟周期共同决定；优化其中一项可能改变另外两项。',
        details: ['响应时间是单个任务完成时间，吞吐率是单位时间完成任务数。比较性能必须明确工作负载。', '单周期 CPI=1，但最慢指令决定全机时钟周期。多周期缩短周期却增加 CPI，流水线则在理想情况下同时保持较短周期和接近 1 的平均 CPI。'],
        formula: 'T_{CPU}=\\frac{IC\\times CPI}{f_{clk}}=IC\\times CPI\\times T_{clk}',
        example: '10⁹ 条指令、CPI=2、时钟 2 GHz，CPU 时间为 1 秒；仅提高频率还需确认时序和存储系统能够配合。'
      },
      {
        title: '多周期与流水线', english: 'Multicycle & Pipelined · 拓展', pages: '57–60',
        summary: '课件在此处引入多周期和流水数据通路；完整控制、冒险与转发需要额外材料。',
        details: ['多周期处理器把一条指令拆成多个较短步骤并复用功能部件；流水线让多条指令处于不同阶段以提高吞吐率。', '流水线冒险分为结构、数据和控制冒险。本站当前聚焦单周期基线，涉及冒险的内容仅作为后续学习指引。'],
        formula: 'Speedup_{ideal}\\approx \\text{pipeline stages}',
        example: '“五级流水线恒快五倍”忽略了冒险、填充/排空、寄存器开销和工作负载差异。'
      }
    ],
    quiz: [
      { question: 'lw 写回的数据来自哪里？', options: ['ALU 结果', '数据存储器', 'PC+4', '指令 opcode'], answer: 1, explanation: 'ALU 只计算有效地址，写回值由数据存储器读出。' },
      { question: '单周期处理器的 CPI 是？', options: ['0', '1', '5', '取决于指令'], answer: 1, explanation: '每条指令一个周期完成，因此 CPI=1；时钟周期由最慢路径决定。' },
      { question: 'beq 的主要 ALU 操作是什么？', options: ['乘法', '减法比较', '读取内存', '符号扩展'], answer: 1, explanation: 'ALU 相减并检查 Zero，以判断两个寄存器是否相等。' }
    ]
  },
  {
    id: 7,
    slug: 'memory',
    title: '存储器与 I/O 系统',
    english: 'Memory & I/O System',
    subtitle: '用层级和局部性掩盖速度与容量的矛盾',
    description: '从一次地址访问出发，穿过 Cache、TLB、页表和主存，再抵达内存映射 I/O。性能来自整个系统的协作。',
    duration: '55 分钟',
    labName: 'Cache 与虚拟内存实验',
    source: 'Ch8 · Memory & I/O System',
    objectives: ['计算 Cache 地址划分与命中率', '分析局部性、miss 类型和 AMAT', '完成 TLB/页表地址翻译并解释 MMIO'],
    mission: '依次访问 0x00、0x04、0x20，观察直接映射 Cache 的命中与冲突；再切换 TLB 命中和缺页路径。',
    topics: [
      {
        title: '存储层级与 Cache', english: 'Memory Hierarchy & Caches', pages: '4–63',
        summary: '时间局部性促使保留最近数据，空间局部性促使按块取入邻近数据。Cache 用较小容量换取更高命中率。',
        details: ['直接映射每块只有一个候选位置；组相联提供多个候选路；全相联可放在任意位置。地址通常拆成 tag、index 和 block offset。', 'miss 可分为强制、容量和冲突 miss。更大块利用空间局部性，但固定容量下块数减少且缺失开销增大。'],
        formula: 'AMAT = t_{hit}+MR\\times t_{miss\\ penalty}',
        example: '命中时间 1 ns、缺失率 5%、缺失代价 40 ns，AMAT=1+0.05×40=3 ns。'
      },
      {
        title: '虚拟内存与 TLB', english: 'Virtual Memory & TLB', pages: '65–99',
        summary: '虚拟内存为进程提供独立地址空间，页表完成虚拟页到物理页的映射，TLB 缓存最近翻译。',
        details: ['页内偏移在翻译前后不变。TLB 命中可直接得到物理页号；TLB miss 需访问页表；有效位为 0 可能触发缺页异常。', '虚拟内存同时提供保护和按需调页。页面置换影响缺页率，LRU 利用近期历史近似预测未来访问。'],
        formula: 'PA = PPN\\times page\\ size + page\\ offset',
        example: '页大小 4 KiB 时低 12 位为页内偏移；VPN=3 映射到 PPN=7，则 0x00003024 → 0x00007024。'
      },
      {
        title: '内存映射 I/O', english: 'Memory-Mapped I/O', pages: '101–116',
        summary: 'MMIO 让处理器用 load/store 访问设备寄存器，地址译码决定请求进入主存还是外设。',
        details: ['设备寄存器可能有读清除、只写或边沿触发等副作用，不能随意按普通 RAM 优化；实际系统需要遵循设备规格与volatile/屏障要求。', 'SPI 是同步串行接口，UART 依赖双方约定波特率；PWM 用占空比编码平均输出能力。它们体现数字系统与物理世界的接口。'],
        formula: 'Duty = \\frac{t_{high}}{T_{PWM}}\\times100\\%',
        example: '向 LED 控制地址写 1 会改变设备状态；这与修改普通内存变量在可见效果上不同。'
      }
    ],
    quiz: [
      { question: 'Cache 主要利用哪两种程序特性？', options: ['递归与多态', '时间与空间局部性', '封装与继承', '并行与中断'], answer: 1, explanation: '最近访问和邻近访问倾向让小块高速存储能够覆盖大多数访问。' },
      { question: '虚拟地址翻译时哪部分保持不变？', options: ['虚拟页号', '物理页号', '页内偏移', 'TLB 标记'], answer: 2, explanation: '映射以页为单位，页内字节位置不变。' },
      { question: 'MMIO 的核心含义是？', options: ['设备通过 load/store 地址空间访问', '所有数据都在 Cache', 'I/O 不需要地址', '只能使用串口'], answer: 0, explanation: '处理器用普通访存指令形式访问被译码到外设的地址。' }
    ]
  }
]

export const getChapter = (id: string | undefined) => chapters.find((chapter) => chapter.slug === id || String(chapter.id) === id)
