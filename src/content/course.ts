export type MipsLab =
  | 'parts'
  | 'fetch'
  | 'pc'
  | 'extend'
  | 'load'
  | 'store'
  | 'select'
  | 'branch'
export type GuideBlock =
  | { type: 'mips'; lab: MipsLab | 'full' }
  | { type: 'text' | 'bullet' | 'code'; text: string }
  | { type: 'heading'; level: number; text: string }
  | { type: 'table'; rows: string[][] }

export type GuideSection = { id: string; title: string; blocks: GuideBlock[] }
export type GuideChapter = {
  id: number
  slug: string
  title: string
  english: string
  summary: string
  sections: GuideSection[]
}

type ChapterSummary = Omit<GuideChapter, 'sections'> & {
  sections: Omit<GuideSection, 'blocks'>[]
}
declare const __COURSE_CATALOG__: ChapterSummary[]
export const chapters = __COURSE_CATALOG__
export const getChapter = (id: string | undefined) =>
  chapters.find((chapter) => String(chapter.id) === id || chapter.slug === id)

export const visualSectionMap: Record<string, string[]> = {
  'ch1-s2': ['abstraction'],
  'ch1-s3': ['number-base', 'signed-bits', 'sign-extension'],
  'ch1-s4': ['noise-margin'],
  'ch1-s5': ['cmos-not', 'cmos-nand'],
  'ch1-s6': ['dynamic-power'],
  'ch2-s1': ['logic-gates'],
  'ch2-s2': ['boolean-algebra'],
  'ch2-s3': ['truth-circuit'],
  'ch2-s5': ['kmap'],
  'ch2-s6': ['mux', 'decoder', 'seven-segment'],
  'ch2-s7': ['delay-glitch'],
  'ch3-s2': ['sr-latch', 'd-flipflop'],
  'ch3-s3': ['register-file'],
  'ch3-s4': ['synchronous-loop'],
  'ch3-s5': ['fsm'],
  'ch3-s6': ['setup-hold'],
  'ch3-s7': ['pipeline'],
  'ch5-s1': ['full-adder', 'ripple-carry', 'alu', 'shifter'],
  'ch5-s2': ['ieee754'],
  'ch5-s3': ['counter-shift'],
  'ch5-s4': ['memory-array', 'ram-cell'],
  'ch6-s2': ['mips-registers'],
  'ch6-s3': ['instruction-encoding', 'endian'],
  'ch6-s4': ['compile-pipeline'],
  'ch6-s5': ['branch-address', 'stack-frames'],
  'ch6-s6': ['addressing-modes'],
  'ch7-s1': ['implementation-levels'],
  'ch7-s2': ['single-cycle'],
  'ch7-s3': ['control-decoder'],
  'ch7-s4': ['performance-equation'],
  'ch7-s5': ['critical-path'],
  'ch8-s1': ['memory-hierarchy'],
  'ch8-s2': ['amat'],
  'ch8-s3': ['cache-mapping', 'set-associative', 'lru'],
  'ch8-s4': ['virtual-memory', 'page-replacement'],
  'ch8-s5': ['mmio'],
  'ch8-s6': ['uart-spi-pwm'],
}

export const visualTitles: Record<string, string> = {
  abstraction: '计算机系统的抽象层次',
  'number-base': '位模式与数制转换器',
  'signed-bits': '补码位权与有符号数',
  'sign-extension': '零扩展与符号扩展',
  'noise-margin': '逻辑电平与噪声容限',
  'cmos-not': 'CMOS 反相器开关模型',
  'cmos-nand': 'CMOS NAND 的串并联结构',
  'dynamic-power': '动态功耗与电压/频率',
  'logic-gates': '七种逻辑门与信号传播',
  'boolean-algebra': '布尔代数与德摩根变换',
  'truth-circuit': '表达式—真值表—电路互换',
  kmap: '四变量卡诺图与圈组化简',
  mux: '2 选 1 MUX 的门级实现',
  decoder: '2→4 译码器与独热输出',
  'seven-segment': 'BCD 到七段显示译码',
  'delay-glitch': '传播延迟、关键路径与毛刺',
  'sr-latch': 'SR 锁存器与门控 D 锁存器',
  'd-flipflop': '主从 D 触发器与上升沿采样',
  'register-file': '寄存器堆的读写端口',
  'synchronous-loop': '组合逻辑与状态寄存器闭环',
  fsm: 'FSM · 交通灯与 01 序列检测',
  'setup-hold': '建立时间、保持时间与采样窗口',
  pipeline: '五级流水线时空图',
  'full-adder': '一位全加器的门级电路',
  'ripple-carry': '4 位行波进位加法器',
  alu: 'ALU 运算与标志位',
  shifter: '逻辑/算术移位器',
  ieee754: 'IEEE 754 单精度位段',
  'counter-shift': '计数器与移位寄存器',
  'memory-array': '地址译码与存储阵列',
  'ram-cell': 'SRAM 与 DRAM 位单元',
  'mips-registers': 'MIPS 32 个程序员可见寄存器',
  'instruction-encoding': 'R / I / J 型指令编码器',
  endian: '字节编址与大小端',
  'compile-pipeline': '从 C 到可执行程序',
  'branch-address': 'PC 相对分支地址计算',
  'stack-frames': '函数调用与栈帧变化',
  'addressing-modes': '五种 MIPS 寻址方式',
  'implementation-levels': '同一 ISA 的三种硬件实现',
  'single-cycle': '完整单周期 MIPS 数据通路',
  'control-decoder': '主译码器与 ALU 译码器',
  'performance-equation': 'CPU 时间三因子',
  'critical-path': 'lw 关键路径与最小时钟周期',
  'memory-hierarchy': '速度—容量—成本的存储层级',
  amat: '平均访存时间 AMAT',
  'cache-mapping': '直接映射 Cache 地址拆解',
  'set-associative': '组相联与块替换',
  lru: 'LRU 替换过程',
  'virtual-memory': 'TLB 与页表地址翻译',
  'page-replacement': '页面访问与置换序列',
  mmio: '内存映射 I/O 地址译码',
  'uart-spi-pwm': 'SPI、UART 与 PWM 时序',
}

export const allVisuals = Object.entries(visualSectionMap).flatMap(
  ([sectionId, ids]) => {
    const chapterId = Number(sectionId.slice(2, sectionId.indexOf('-s')))
    return ids.map((id) => ({
      id,
      chapterId,
      sectionId,
      title: visualTitles[id] ?? id,
    }))
  },
)
