export const samples = [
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
export const key = 'co-c-source-v1'
export function initial() {
  try {
    return localStorage.getItem(key) ?? samples[0][1]
  } catch {
    return samples[0][1]
  }
}
