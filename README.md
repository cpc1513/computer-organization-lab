[README.md](https://github.com/user-attachments/files/36883708/README.md)
# 计组实验室 · 计算机组成原理

基于课程 Ch1–Ch8 课件与《计算机组成原理自学指南》构建的大体量交互教材。使用清新亮色 UI 和统一 SVG 工程图语言，不依赖 3D。

## 运行

```bash
npm ci
npm run dev
```

生产构建与预览：

```bash
npm run build
npm run preview
```

## 内容规模

- 7 个课程章节、77 个完整知识单元。
- 1,746 个正文、代码和表格内容块，来自用户提供的完整自学指南。
- 52 张课件复刻或自制 SVG 图表，包含电路、卡诺图、真值表、时序图、存储结构与地址翻译。
- 56 张结构化表格，以及各章导览、例题、常见误区、自测和小结。

## 章节与图库

1. 二进制、补码、扩展、噪声容限、CMOS、功耗。
2. 布尔代数、逻辑门、卡诺图、MUX、译码器、七段显示、传播延迟与毛刺。
3. SR 锁存器、D 触发器、寄存器堆、FSM、建立/保持时间、流水线。
4. 全加器、行波进位、ALU、移位器、IEEE 754、计数器、存储阵列、SRAM/DRAM。
5. MIPS 寄存器、R/I/J 编码、大小端、编译链、分支地址、栈帧与寻址方式。
6. 单周期 MIPS 完整数据通路、两级译码、CPU 时间与 lw 关键路径。
7. 存储层级、AMAT、Cache、组相联、LRU、TLB/页表、MMIO、SPI/UART/PWM。

## 发布

项目使用 React、TypeScript 和 Vite，本次构建使用 Node.js 24。将 `npm run build` 生成的 `dist/` 目录内容部署到站点根目录，入口为 `index.html`。本地使用 `npm run preview` 预览。请通过 HTTP 访问。

网站使用浏览器历史路由。静态托管需将未匹配到文件的路径回退到 `/index.html`，并返回 200。构建产物附带 `_redirects`，供支持该文件的托管服务使用。若用 Nginx，在站点根目录对应的 server 中加入以下配置。

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

上线后直接打开并刷新 `/chapter/2#kmap`、`/library?chapter=7` 和 `/review`，检查能否定位卡诺图、保留章节筛选和打开进度页。若部署在子路径，需要同步调整 Vite base、BrowserRouter basename 和公共资源路径。

课程编号沿用课件的 1、2、3、5、6、7、8。公开发布前请确认课件、指南及图示的使用许可。

## 学习体验

- 点击章节标题进入阅读，右侧箭头展开小节。支持 Ctrl K 或 ⌘ K 搜索单元和图示标题。
- 阅读位置自动记到当前小节，完成状态手动标记。沿用 localStorage 的 computer-guide-progress-v2，仅在同一浏览器、同一站点来源保存。存储不可用时页面会提示。
- 图库按章节筛选，点击卡片进入单图实验，选择“查看教材”定位到对应交互区。全屏时支持放大、适宽和 Esc 退出。
- 小屏阅读可以从顶部下拉列表切换单元。

## 主要结构

- `src/content/guide.json`：完整自学指南结构化内容。
- `src/content/course.ts`：章节、图库和知识点映射。
- `scripts/extract-guide.py`：DOCX 内容提取脚本，可重新生成指南 JSON。
- `src/pages`：主页、章节阅读、图库与进度页。
- `src/diagrams`：统一 SVG 图库和共享工程符号。
- `src/prototype/CircuitDiagram.tsx`：完整单周期 MIPS 矢量总图。
- `src/simulation`：补码、ALU、MIPS、Cache、虚拟内存和单周期 CPU 模拟器。

- `vite.config.ts` 在构建时提取目录。正文随阅读页加载，修改 guide.json 后重启开发服务器。
- `public/previews/` 下的 WebP 是教材图示的静态预览。更改图示后应同步更新同名预览。
- `src/site.css` 管理页面布局和主题，`src/course.css` 提供阅读和图示样式。

## 验证

```bash
npm run lint
npm run build
npm run preview
```

在独立浏览器环境中检查 320px、390px 和桌面视口。展开全部目录应出现 77 个小节，图库应有 52 项。搜索 CMOS NAND，标记当前单元完成，刷新并从进度页继续学习，应返回第 1 章第 5 节。检查单周期 CPU 的单步按钮和卡诺图全屏缩放。


## 交互实验

- 打开 `/library?lab=logic-gates` 选择门型，改变输入后观察信号逐级传播。阶段以教学节奏播放，不代表实际器件延迟。真值表显示稳定结果。毛刺实验另有可调的纳秒时间轴。
- `/library?lab=sr-latch` 提供 SR 和门控 D 两种电路。SR 非法输入同时撤销后用 X 标记不确定状态。D 触发器在 `/library?lab=d-flipflop`，波形按操作顺序记录。
- `/library?lab=fsm` 采用第 3 章状态转移表的四状态规则。两个 01 检测器可用相同输入比较 Moore 和 Mealy 输出。绿色路径指示待执行转移，蓝色标出刚执行的转移。
- 实验状态在重置或离开页面时清除。页面标记完成与实验数据相互独立。
使用 Playwright CLI 回归测试时，先运行本地生产预览，并在项目根目录创建 output/playwright 截图目录。测试使用独立浏览器会话，预览地址为 http://127.0.0.1:4173/。

```sh
playwright-cli open http://127.0.0.1:4173/
playwright-cli run-code --filename=scripts/all-labs.js
playwright-cli run-code --filename=scripts/check-logic.js
playwright-cli run-code --filename=scripts/anchors.js
```
## 课件对照与练习中心

课程沿用第 1、2、3、5、6、7、8 章编号。章内参考范围见 `src/content/sources.json`。页面按 PDF 阅读器的物理页序显示主题所在范围，正文中保留的课件页码可能是幻灯片页脚编号。两套 PDF 并非逐页一一对应。

- `/practice` 统一收录 42 道随堂题、7 道重点题和 55 道章末题。68 道选择题按最新答案统计，36 道书面题对照解析后由学生自评。练习中心、教材和进度页共享题号与记录，阅读完成状态独立。
- 草稿和自评存于当前浏览器。修改草稿后需要重新评价。答错或自评还需复习的题进入待复习，原题答对或自评已理解后移出。变式单独记录，不改变原题判定。
- 从 `/chapter/2#ch2-s6-predict` 或 `/chapter/3#ch3-s5-predict` 开始 C 代码预测与电路实验，两章随堂题另配 14 道变式。
- `src/content/checkpoints.ts` 与 `src/content/endQuestions.ts` 分别维护随堂和重点题、章末题。章末自测不再从 guide.json 的文本拆分，更新题目请修改结构化题库，保留旧题 ID 和选项位置。`src/content/practice.ts` 维护题目与教材的对应关系。
- `/library?lab=fsm` 提供交通灯状态图与道路传感器、编码、硬件和时序联动。`/library?lab=fsm&case=candy` 使用五状态 Moore 方案。`/library?lab=mux&case=wide` 对应第 2 章原版第 107 页的组合逻辑实现。
- `output/课件逐页索引.csv` 仅用于本地备课。使用图像相似度和页序对齐候选页，未配对的页面仍可按主题查找。配对结果不能证明页面中的所有例题、公式、图示均已覆盖。网站发布包不包含原始课件、题库和本地索引。

在新的 Playwright CLI 测试会话中运行 `scripts/lessons.js` 和 `scripts/drills.js` 可检查随堂题、自测、专项训练、错题恢复和教材跳转。这些脚本会产生测试作答记录。

生产预览启动后运行 `playwright-cli run-code --filename=scripts/phase-one.js`，使用独立浏览器上下文检查旧记录迁移、草稿、自评、随堂预测、变式及 104 道题的教材链接。
## 第二阶段 · 知识地图、分步实验和考试

- `/map` 展示七章的 42 个核心小节、术语、前置小节和关联选择题。入口问题和阅读进度独立，答错选择题后可按知识点查漏。第 2、3 章原有 C 代码预测保留。
- `/chapter/5#ch5-s1-walk` 演示 4 位进位和补码溢出。`/chapter/5#ch5-s4-walk` 使用 16K×4 芯片，按字编址演示位扩展、字扩展、字位扩展。三种模式分别保存本页内的写入值。
- `/chapter/7#ch7-s6-walk` 对比加载冒险和独立指令。`/chapter/8#ch8-s3-walk` 用 8 位字节地址和 4 行直接映射演示 Cache。
- `/exam/1` 等章节测试覆盖该章全部自动判分题。`/exam/all` 按章随机抽两题，14 题等权，不限时。作答自动保存，交卷后更新练习记录。每类试卷只保存最近一次，重新组卷会替换旧卷。复习时订正不会改写试卷。
- 生产预览运行时执行 `playwright-cli run-code --filename=scripts/phase-two.js` 检查导入题、实验、章节测试、交卷、错题回访和历史分数。测试使用独立浏览器上下文。
## 第三阶段 · 自由电路实验室

从首页、图库或 `/circuit` 进入。页面默认展示全加器，之后恢复上一次画布。点击“新建 / 打开”可切换到空白画布、接线挑战、全加器示例、两级触发器或命名存档。使用同一浏览器和来源下的 `co-circuits-v1` 存储，独立于练习记录。

- 点击元件或拖到画布添加，拖动元件调整位置。先点右侧输出，再点左侧输入。点导线可断开，点元件可改名、改位宽。切换 IN 数值可查看稳态输出。百分比按钮将元件缩放至画布内。
- 组合电路真值表支持 1 至 6 个单比特输入。全加器使用 3 个输入、2 个输出，按添加顺序将第一个 OUT 作为和、第二个作为进位。接错时在表中载入失败行，点击中间元件查看输入来源及波形。
- 信号按操作采样，最多显示最近 24 个采样点，不模拟器件物理延迟。时钟共用节拍，半拍翻转一次，DFF 与 REG 在上升沿同步采样。REG 写入还需使能。波形及撤销历史不写入存档。
- `src/simulation/workbench.ts` 实现逻辑与连线校验，`src/simulation/routing.ts` 负责网格走线，`src/pages/Workbench.tsx` 负责画布操作。
- 使用 Node 24 运行 `node scripts/circuit-model.mjs` 检查逻辑与时钟模型。生产预览运行后，在独立的 Playwright CLI 会话运行 `playwright-cli run-code --filename=scripts/phase-three.js`，覆盖空画布搭建、8 组输入、错误接线、撤销、存档重载、时序采样、桌面与手机布局。
## 第四阶段 · FSM 设计工作台

从首页或 `/fsm` 进入，支持最多 8 个状态、1 或 2 位输入、1 至 4 位输出。当前设计、编码与序列保存在浏览器的 `co-fsm-v1` 中，载入新示例将替换当前草稿，可在本次编辑过程中撤销。仿真历史不写入存档。

- 选择状态，点击连接转移，再选择目标。点回自身生成自环。条件中的短横线匹配 0 和 1。转移表可单独编辑具体输入，不改变通配符覆盖的其他组合。
- 控制器会检查遗漏、冲突、不可达状态和重名。设计练习会逐一检查从初态可达的状态对，找到不匹配时可载入反例。Moore 的输出在节点上定义，Mealy 的输出在转移上定义。
- 编码与逻辑电路按有效编码生成与或式，未使用的编码视为无关项。使用启发式合并与冗余项消除，不保证全局最简。状态位不超过两位时可查看格雷码卡诺图。
- 每拍先稳定输入，再由上升沿更新状态。波形显示最近 16 拍，单次序列最多 64 拍。Moore / Mealy 对照页使用固定的 01 检测器。
- 模型回归使用 `node scripts/fsm-model.mjs`。浏览器回归使用 `playwright-cli run-code --filename=scripts/phase-four.js`，通过独立浏览器上下文访问本地生产预览。
## 第五阶段 · 从 C 到 CPU

在首页或 `/program` 打开实验，修改 C 代码后点击“编译并复位”。源码存于浏览器的 `co-c-source-v1`，载入示例会替换当前草稿。进度为 0 时展示第一条指令的预期效果，此后每个位置显示刚执行完的指令及其提交后的状态。

- 支持单个 int main(void) 或直接书写语句。支持 32 位有符号 int、一维数组、嵌套作用域、赋值、独立 ++/--、算术、按位、逻辑短路、条件表达式、if/else、for、while、break、continue 和 return。不支持预处理、库调用、指针、浮点数、其他函数和递归。
- 这是教学用语言子集。未初始化的对象按零演示，负数右移采用算术右移。最多 16 个标量和 256 个数组元素，源码上限 16000 字符。以无延迟槽的 MIPS 模型演示，运行上限 10000 条动态指令。不使用宿主环境运行输入的源码。
- `src/simulation/teachingC.ts` 负责词法、语法、指令生成、PC 取指、解码和执行。编译后生成有界的执行轨迹，保留每次执行前后的机器状态。不同视图共用指令位置。单步以 C 语句或循环控制步骤为单位，一行可对应多次单步。
- `src/pages/ProgramLab.tsx` 与 `src/pages/CpuViews.tsx` 显示源码、指令、机器码、简化数据通路和位级运算。数据通路中的五步用于讲解同一条指令。全加器逐位演示加减、地址计算与比较时的减法，逻辑门演示按位操作。乘除、移位等只显示部件结果位。
- 在默认示例中点击“观察第二轮累加”，单步查看临时寄存器向 sum 的写回。预期三次加载的字节地址依次为 0x1000、0x1004、0x1008，累加值依次为 17、22、64。
- 用 Node 24 执行 `node scripts/program-model.mjs`，运行生产预览后用 `playwright-cli run-code --filename=scripts/phase-five.js` 检查五层切换、程序替换、错误提示、播放、回退及移动端布局。
## 第六阶段 · 组装 CPU 与运行 C 程序

访问 `/assemble`。也可从首页、自由电路实验室、第 7 章单周期图示或编程实验室进入。首次打开提供标准接线与控制配置。选择“运行并对照”执行当前源码，点击访存记录可跳转到对应指令。使用“从首条单步”查看每拍输入与提交后的寄存器、内存及 PC。

- 选择“从空线开始”保留模块和控制规则。点击实心输出及空心输入，或者在接线表中选择信号。点击输入端可展开该端口的用途提示。窄屏可选择“放大接线”，横向滚动查看局部。
- 预置 PC、指令存储器、控制与扩展、寄存器堆、操作数选择器、ALU、数据存储器、写回选择器和下一地址模块。模块位置、内部电路、功能码译码与时钟固定，15 个信号入口和 8 类控制规则可编辑。切换或修改接线后重新运行。
- 使用与 `/program` 相同的 C 子集、源码草稿和模型限制。当前接线与控制规则单独保存在浏览器的 `co-assembled-v1`。修改程序会同步覆盖上一次本地源码草稿，撤销与重做只作用于本页 CPU 配置。
- 组装模型按端口拓扑、控制表和当前 PC 独立执行，标准模型只用于比较。每一步检查下一地址、访存、寄存器写回与 HI/LO。比较在首个差异处停止，能定位的线路显示提示。通过某段程序只表示其实际执行路径的可观察结果一致。
- `node scripts/assembly-model.mjs` 对比两套模型，`playwright-cli run-code --filename=scripts/phase-six.js` 在 4173 预览上验证接线、逐拍回放、存档、源码传递和自编程序。发布包解压至 output/phase6-release 后，使用 `npm run preview -- --host 127.0.0.1 --port 4187 --outDir output/phase6-release`，再运行 `playwright-cli run-code --filename=scripts/release-check.js` 检查主要路由和旧进度。
