import { practiceItems, exam, type Check } from './checkpoints'
import { endQuestions } from './endQuestions'
import type { StudyProgress } from '../hooks/useStudyProgress'

export const bank: Record<string, Check> = { ...practiceItems, ...endQuestions }
export const ids = Object.keys(bank)
export const isWritten = (id: string) => bank[id][2] === -1
export const chapterOf = (id: string) => Number(id.split('-')[0].slice(2))
export const sectionOf = (id: string) => id.split('-').slice(0, 2).join('-')
export const kindOf = (id: string) =>
  exam[id] ? '重点题' : endQuestions[id] ? '章末自测' : '随堂练习'
export const questionLink = (id: string) =>
  '/practice?set=' + (exam[id] ? 'exam' : chapterOf(id)) + '&q=' + id
export const anchorOf = (id: string) => (endQuestions[id] ? id : id + '-check')
export const lessonLink = (id: string) =>
  '/chapter/' + chapterOf(id) + '#' + (exam[id] ? sectionOf(id) : anchorOf(id))
// Relevant lesson for each chapter-end question, in stable question order.
const lessons: Record<number, number[]> = {
  1: [3, 3, 3, 3, 3, 3, 4, 6],
  2: [1, 2, 6, 7, 2, 5, 7],
  3: [2, 2, 3, 6, 5, 6, 7, 5],
  5: [1, 1, 2, 2, 2, 4, 4, 4],
  6: [1, 3, 3, 3, 4, 5, 5, 2],
  7: [2, 3, 2, 4, 2, 3, 4, 6],
  8: [1, 3, 3, 2, 3, 4, 4, 5],
}
export function sourceUnit(id: string) {
  const ch = chapterOf(id)
  return endQuestions[id]
    ? 'ch' + ch + '-s' + lessons[ch][Number(id.split('-q')[1])]
    : sectionOf(id)
}
export function status(id: string, p: StudyProgress) {
  if (isWritten(id))
    return p.ratings[id] ?? (p.drafts[id]?.trim() ? 'draft' : 'new')
  const a = p.answers[id]
  return a === undefined ? 'new' : a === bank[id][2] ? 'correct' : 'review'
}
export function summary(p: StudyProgress, keys = ids) {
  const auto = keys.filter((id) => !isWritten(id))
  const marked = keys.filter((id) => isWritten(id) && p.ratings[id])
  const attempted = auto.filter((id) => p.answers[id] !== undefined)
  const wrong = keys.filter((id) => status(id, p) === 'review')
  const drafts = keys.filter((id) => status(id, p) === 'draft')
  const correct = attempted.filter((id) => status(id, p) === 'correct')
  return {
    auto,
    marked,
    attempted,
    wrong,
    drafts,
    correct,
    total: attempted.length + marked.length,
  }
}

export const variants: Record<string, Check> = {
  'ch2-s1': [
    '将两个非门串联，输出不接回输入。输入为 1 时，输出是多少？',
    ['0', '1', '取决于初态'],
    1,
    '两次取反恢复原值。这里没有反馈路径。',
  ],
  'ch2-s2': [
    '按 AB 排列，输出只在 10 和 11 为 1。化简后为？',
    ['A', 'B', '¬A'],
    0,
    '两行中 A 恒为 1，B 可取任意值。',
  ],
  'ch2-s3': [
    '仍用 Y = ¬A·B + B·C。若 A=0、B=1、C=1，两路与门输出和 Y 依次为？',
    ['0、1、1', '1、0、1', '1、1、1'],
    2,
    '¬A 和 C 都为 1，两路都通过，或门输出 1。',
  ],
  'ch2-s4': [
    '换成 B 有否决权，仍须两票同意。通过条件是什么？',
    ['AC + B', 'B(A + C)', 'ABC'],
    1,
    'B 必须同意，A、C 至少有一人同意。',
  ],
  'ch2-s5': [
    '按格雷码排列，圈住最上和最下两行的全部 8 格，留下什么？',
    ['¬B', '¬A', 'D'],
    0,
    '行号 00 与 10 都满足 B=0，列变量任意。',
  ],
  'ch2-s6': [
    '将数据端改为仅 D1、D3、D5、D7 接 1。ABC 中哪一位决定输出？',
    ['A', 'B', 'C'],
    2,
    '这四个编号都是奇数，二进制最低位 C 为 1。',
  ],
  'ch2-s7': [
    'Y = ¬X·P + X·Q。X 切换时，用哪个冗余项覆盖静态 1 冒险？',
    ['P·Q', 'X·P', '¬X·Q'],
    0,
    'P、Q 同为 1 时两路可能短暂同时为 0，P·Q 独立于 X。',
  ],
  'ch3-s1': [
    '输入一直为 1，输出每拍翻转。需要什么额外信息预测下一拍？',
    ['导线长度', '当前输出', '输入名称'],
    1,
    '需要知道当前保存的位，才能对它取反。',
  ],
  'ch3-s2': [
    'D 原为 1，时钟下降沿后 D 变成 0。下次上升沿前，上升沿触发器输出如何变化？',
    ['立刻归零', '一直翻转', '保持原值'],
    2,
    '下降沿和低电平都不触发上升沿采样。',
  ],
  'ch3-s3': [
    'r9 原为 5，写口选中 r9，WD=23，WE=1。上升沿后读 r9 得到？',
    ['23', '5', '0'],
    0,
    '上升沿使能写入，读端随寄存器内容变化。',
  ],
  'ch3-s4': [
    '初始 Q=1，T 依次为 1、0、1。D=T⊕Q，三拍后的 Q 为？',
    ['0', '1', '不确定'],
    1,
    '每拍结果依次为 0、0、1。',
  ],
  'ch3-s5': [
    '换到 S2，TB 变为 0。从此刻到下一个上升沿刚过，B 灯怎样变化？',
    ['绿 → 黄', '黄 → 红', '绿 → 红'],
    0,
    '在 S2 时 B 仍绿。TB=0 选中 S3，到时钟沿才更新为黄。',
  ],
  'ch3-s6': [
    '最短逻辑延迟 18 ps，最小时钟到 Q 延迟 30 ps，保持时间 45 ps。保持裕量为？',
    ['−3 ps', '3 ps', '93 ps'],
    1,
    '最早变化发生在 48 ps，比 45 ps 多 3 ps。',
  ],
  'ch3-s7': [
    '无停顿的四级流水线连续执行 6 条指令，共需几拍？',
    ['6', '24', '9'],
    2,
    '第一条用 4 拍，其后 5 条各多占 1 拍。',
  ],
}
