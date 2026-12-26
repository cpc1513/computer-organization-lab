import { Fragment, type ReactNode } from 'react'

const keyTerms = [
  '读组合，写同步', '并行路径取大不取和', '时间局部性', '空间局部性', '符号扩展', '零扩展', '建立时间', '保持时间', '关键路径', '传播延迟', '污染延迟', '主译码器', 'ALU 译码器', '寄存器堆', '数据通路', '微体系结构', '体系结构', '单周期', '多周期', '流水线', '直接映射', '组相联', '全相联', '强制 miss', '冲突 miss', '容量 miss', '缺页异常', '内存映射 I/O', '动态功耗', '静态功耗', '补码', '反码', '原码', '卡诺图', '格雷码', '无关项', '毛刺', '亚稳态', '吞吐率', '响应时间', '命中率', '缺失率', '缺失代价', '写回', '写使能', '时钟上升沿', '状态转移', '有限状态机', '存储层次',
  'ALUControl', 'RegWrite', 'RegDst', 'ALUSrc', 'MemtoReg', 'MemWrite', 'PCSrc', 'SignImm', 'PCBranch', 'PCPlus4', 'ReadData', 'ALUResult', 'ALUOp', 'CPI', 'AMAT', 'TLB', 'VPN', 'PPN', 'ISA', 'MIPS', 'PC', 'ALU', 'MUX', 'FSM', 'Cache', 'SRAM', 'DRAM', 'IEEE 754', 'SOP', 'POS', 'NAND', 'NOR', 'XOR', 'AND', 'OR', 'NOT',
]
const termPattern = new RegExp(`(${keyTerms.sort((a, b) => b.length - a.length).map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
const leadingLabel = /^(为什么|直觉|注意|核心|关键|本质|定义|记忆窍门|小例子|推导直觉|经典辨析|新元件|结论|一句话回顾)([^：:]{0,18}[：:])/

function emphasizePlain(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let emphasisCount = 0
  for (const match of text.matchAll(termPattern)) {
    const index = match.index ?? 0
    if (index > lastIndex) nodes.push(text.slice(lastIndex, index))
    if (emphasisCount < 6) {
      nodes.push(<strong className="guide-keyword" key={`${keyPrefix}-${index}`}>{match[0]}</strong>)
      emphasisCount++
    } else nodes.push(match[0])
    lastIndex = index + match[0].length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

export function RichText({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong className="guide-explicit-bold" key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code className="guide-inline-code" key={index}>{part.slice(1, -1)}</code>
    return <Fragment key={index}>{emphasizePlain(part, String(index))}</Fragment>
  })
}

export function RichParagraph({ text, bullet = false, lead = false }: { text: string; bullet?: boolean; lead?: boolean }) {
  const classes = ['guide-rich-paragraph']
  if (bullet) classes.push('guide-bullet')
  if (lead) classes.push('guide-lead-paragraph')
  if (text.length <= 42 && /[：:]$/.test(text)) classes.push('guide-mini-heading')
  if (/^(注意|易错|不要|常见误区)/.test(text)) classes.push('guide-warning-paragraph')
  if (/^(一句话|核心结论|本章最重要)/.test(text)) classes.push('guide-summary-paragraph')
  const label = text.match(leadingLabel)
  return <p className={classes.join(' ')}>
    {label ? <><span className="guide-leading-label">{label[0]}</span><RichText text={text.slice(label[0].length)} /></> : <RichText text={text} />}
  </p>
}
