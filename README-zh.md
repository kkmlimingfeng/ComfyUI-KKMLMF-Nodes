
# ComfyUI KKMLMF Nodes（提示词标签编辑器等）

[English](./README.md) | [中文](./README-zh.md)

ComfyUI 交互式提示词/标签编辑节点，可选本地翻译功能，由腾讯 **Hy-MT2-1.8B**（GGUF，llama.cpp 运行）驱动。

基于新版 `comfy_api.latest` / `ComfyExtension`（V3）节点 API 构建，需要较新版本的 ComfyUI。

![Prompt Tag Editor Plus](images/prompt-tag-editor-plus.png)

![KKMLMF-Nodes](images/kkmlmf-nodes.png)

## 功能特性

- 提示词输入框与标签 chips 双向同步（逗号分隔）
- 悬停标签弹出控制框：直接调整**权重**、**删除**，无需手动改文本
- **双击** chip 编辑标签文本
- **按住拖动**即可调整标签顺序（移动即开始拖动，无需长按等待）
- **单击** chip 停用 / 启用标签——停用后标签变灰保留在列表里，但不再进入提示词和输出
- 翻译结果标签 chips，按语言缓存；未翻译项显示为虚线样式
- **自动翻译**开关：编辑后自动补全缺失的翻译
- **中文（词库）**语言选项（仅 Plus 版）：直接在节点上选中的数据集 CSV 里查
  词条翻译——零加载、不用模型，切到该模式还会自动卸载翻译模型；词库中无对应
  的标签显示红字"无法翻译"。基础版固定使用模型翻译（默认：中文）
- **自动换行**开关（仅 Plus 版）：开启时编辑标签会自动重排提示词的逗号和
  空格；关闭后输入框保持当前文本不动——切换是破坏性的，无法回到之前的格式。
  词库/分隔符/下划线开关不受它影响，开不开都生效
- **自动去重**开关：开启后自动移除重复标签（同义词按第一个保留），勾选时立即
  清理现有重复项
- 分组成员互斥：一个标签只能属于一个分组，已在分组中的标签不能再加入其他分组
- **分组自定义颜色**：在分组编辑页取色，颜色同时作为分组标签和组内标签的背景色，
  随工作流保存
- **下划线转空格**开关：破坏性——勾选后提示词和标签文本中的所有 `_` 立即替换
  为空格；取消勾选不会还原
- **扩展分隔符**开关：可勾选让英文句号 `.` 和/或中文逗号 `，`、句号 `。` 也能分隔标签
- **分区折叠**：原始提示词框、Tags 框、翻译结果框都可以通过各自标题行的 ▸/▾
  按钮独立折叠（状态随工作流保存）
- **标签分组**：Tags 框上方的"＋ 新建分组"按钮打开弹窗——输入分组名、点选成员
  标签即可成组；分组条上的分组显示成员数量，单击整组显示/隐藏。悬停分组出现
  ✎（重命名 / 增删成员）和 ✕（删除分组，标签保留仅移出分组）。也可以在标签
  悬停弹窗的"分组"输入框单独设置；隐藏的组等同于停用，组内标签仍可单独编辑
- 8 种模型翻译目标语言：中文 / 日语 / 韩语 / 英语 / 法语 / 德语 / 西班牙语 / 俄语（按需加载，与之前一致）
- 懒加载 `Hy-MT2-1.8B-Q4_K_M` GGUF，完整 GPU offload（`n_gpu_layers=-1`），批量翻译请求 + 逐条回退 + 翻译缓存

### 输出

| 输出 | 内容 |
|---|---|
| `Prompt` | 带权重的序列化提示词，如 `(white dress:1.2), long hair` |
| `Translated Prompt` | 逗号分隔的翻译结果 |
| `Tags JSON` | 完整标签列表（text / translation / weight / disabled）的 JSON |

## 安装

### 通过 ComfyUI-Manager（不推荐，因为审核过不去）

自定义节点管理器 → 搜索 **KKMLMF** 或 **Prompt Tag Editor** → 安装。

### 手动安装

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/kkmlimingfeng/ComfyUI-KKMLMF-Nodes
```

重启 ComfyUI。

### 翻译模型

不装模型节点也能正常用，只有翻译按钮需要模型。

首次使用时会自动下载 `Hy-MT2-1.8B-Q4_K_M.gguf`（约 1.1 GB）到
`ComfyUI/models/text_translation/Hy-MT2-1.8B-GGUF/` —— 主源为 Hugging Face，
失败自动切换 hf-mirror.com。下载期间编辑器状态栏会显示进度。

手动放置也可以 —— 把 GGUF 放到下面目录即可（任意 `*.gguf` 均可识别，推荐 `Q4_K_M`）：

```
ComfyUI/
  models/
    text_translation/
      Hy-MT2-1.8B-GGUF/
        Hy-MT2-1.8B-Q4_K_M.gguf
```

- Hugging Face：<https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF>
- 国内镜像：<https://hf-mirror.com/tencent/Hy-MT2-1.8B-GGUF>

`requirements.txt` 故意不声明硬依赖：`llama-cpp-python` 是懒加载的，不装它编辑器也能用。

GPU offload 需要 CUDA 版 `llama-cpp-python`。推荐到
<https://github.com/JamePeng/llama-cpp-python/releases>
下载与自己 CUDA 版本（cu124 / cu128 / ...）和 Python 版本（cp310 / cp311 / cp312 / ...）
匹配的预编译 wheel，然后：

```bash
pip install llama_cpp_python-<版本号>+cu128-cp312-cp312-win_amd64.whl
```

其他方式：

```bash
# 通过官方 wheel 索引安装 CUDA 版
pip install llama-cpp-python --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cu128

# CPU 版（哪儿都能装，就是慢）
pip install llama-cpp-python
```

## 使用方法

1. 从 **KKMLMF-Nodes → Prompt Tag Editor** 添加节点（或直接在输入框里粘贴提示词）。
2. 以 chip 形式编辑标签；在输入框里输入即可新增标签。
3. 悬停 chip → 弹窗显示标题 / 权重 / 删除。
4. 打开**自动**开关可在编辑后自动翻译，或点击 **↻** 按钮手动翻译。
5. 将输出连接到下游节点。

## 词库数据集（联想 / 词库直译）

词库 CSV（`tags_merged.csv`、`tags_merged_anima.csv`）**不随插件包发布**（registry
内容审核会标记原始 danbooru 词表）。数据集下拉框始终显示这两个名字；使用时请到
[GitHub Releases](https://github.com/kkmlimingfeng/ComfyUI-KKMLMF-Nodes/releases)
下载 CSV，放入 `ComfyUI/custom_nodes/ComfyUI-KKMLMF-Nodes/data/` 目录（没有就新建），
然后重启 ComfyUI。

## 许可证

[MIT](LICENSE)
