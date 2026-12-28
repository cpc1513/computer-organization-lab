const original = [
  [
    '数组求和',
    `int main(void) {
    int a[] = {17, 5, 42};
    int sum = 0;
    for (int i = 0; i < 3; i++) {
        sum += a[i];
    }
    return sum;
}`,
  ],
  [
    '分支与最大值',
    `int a[] = {-2, 9, 4, 16};
int best = a[0];
for (int i=1; i<4; ++i) {
    if (a[i] > best) {
        best = a[i];
    }
}
return best;`,
  ],
  [
    '循环写数组',
    `int a[4];
int i = 0;
while (i < 4) {
    a[i] = i * i;
    i++;
}
return a[3];`,
  ],
  [
    '按位运算',
    `int x = 0x35;
int y = (x << 2) ^ 3;
return y & 0xff;`,
  ],
  [
    '排查越界',
    `int a[] = {17, 5, 42};
int sum = 0;
for(int i=0; i<=3; i++) {
    sum += a[i];
}
return sum;`,
  ],
]
export const beginner = [
  [
    '两数相加',
    `int main(void) {
    int a = 3;
    int b = 5;
    int sum = a + b;
    return sum;
}`,
    '观察 a 和 b 进入加法器，再看 sum 写入哪个寄存器。',
  ],
  [
    '交换两个数',
    `int main(void) {
    int a = 3, b = 7;
    int temp = a;
    a = b;
    b = temp;
    return a;
}`,
    '单步观察 temp 怎样保存 a 的原值。最后 a 和 b 分别是多少？',
  ],
  [
    '判断奇偶',
    `int main(void) {
    int n = 7;
    int odd = n & 1;
    return odd;
}`,
    '最低位为 1 表示奇数。把 7 改成 8，比较两次结果。',
  ],
  [
    '比较大小',
    `int main(void) {
    int a = 6, b = 9;
    int max;
    if (a > b) {
        max = a;
    } else {
        max = b;
    }
    return max;
}`,
    '观察分支指令跳过了哪一段赋值。试着让 a 大于 b。',
  ],
  [
    '1 到 5 求和',
    `int main(void) {
    int sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
    }
    return sum;
}`,
    '观察每轮结束时 sum 的变化，以及循环何时退出。',
  ],
  [
    '读取数组元素',
    `int main(void) {
    int a[] = {2, 4, 6};
    int x = a[1];
    return x;
}`,
    '下标从 0 开始。观察读取第二个元素时，地址比数组起点多了几个字节。',
  ],
] as const

export const samples = [...original, ...beginner]
export const beginnerStart = original.length
export const key = 'co-c-source-v1'
export function initial() {
  try {
    return localStorage.getItem(key) ?? samples[0][1]
  } catch {
    return samples[0][1]
  }
}
