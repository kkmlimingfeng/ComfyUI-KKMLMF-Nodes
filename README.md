
# ComfyUI KKMLMF Nodes

[English](./README.md) | [中文](./README-zh.md)

Interactive prompt/tag editor node for ComfyUI, with optional local translation powered by Tencent **Hy-MT2-1.8B** (GGUF via llama.cpp).

Built on the modern `comfy_api.latest` / `ComfyExtension` (V3) node API — requires a recent ComfyUI.

![Prompt Tag Editor Plus](images/prompt-tag-editor-plus.png)

![KKMLMF-Nodes](images/kkmlmf-nodes.png)

## Features

- Prompt textarea kept in sync with tag chips (comma-separated)
- Tag chips with hover popup: adjust **weight** and **delete** without retyping
- **Double-click** a chip to edit its text
- **Press-and-drag** to reorder tags (dragging starts immediately on movement)
- **Single click** a chip to disable / re-enable it — disabled tags stay in the
  list (grayed out) but are excluded from the prompt and outputs
- Translated tag chips with per-language cache; untranslated chips shown dashed
- **Auto-translate** toggle: missing translations are filled automatically after edits
- **Chinese (CSV)** language option (Plus node): translates tags by looking them
  up in the dataset selected in the node — instant, no model, and switching to
  it unloads the translation model; tags with no dataset entry show red
  "untranslatable". The original node always uses the translation model
  (default: Chinese)
- **Auto line-break** toggle (Plus node): when on, tag edits rewrite the prompt box
  with normalized comma/spacing; when off the current text is left untouched —
  the change is destructive (no way back to a former format). The CSV /
  separator / underscore toggles are independent of it and always apply
- **Auto dedup** toggle: when on, repeated tags are removed automatically
  (first occurrence wins); checking it cleans up existing duplicates at once
- Group membership is exclusive: a tag can only belong to one group
- **Custom group color**: pick a color in the group editor — it becomes the
  background of the group chip and all member tags; persisted with the workflow
- **Underscore → space** toggle: destructive — checking converts every `_` in
  the prompt and tag texts to a space for good; unchecking does not restore
- **Extra separators** toggles: optionally split tags on the English period `.`
  and/or the Chinese `，` and `。` as well
- **Fold sections**: the prompt box, the Tags box and the Translated box can
  each be collapsed via the ▸/▾ button in their label row (persisted)
- **Tag groups**: "新建分组" button above the Tags box opens a dialog — name
  the group and click the tags to include; a group chip shows the member count
  and one click shows/hides the whole group. Hovering a chip reveals ✎ (rename
  / add-remove members) and ✕ (ungroup, keeping the tags). Tags can also be
  assigned via the group field in their hover popup; hidden groups act like
  disabled tags and tags remain individually editable
- 8 model-backed target languages: Chinese / Japanese / Korean / English /
  French / German / Spanish / Russian (loaded on demand, as before)
- Lazy-loaded `Hy-MT2-1.8B-Q4_K_M` GGUF, full GPU offload (`n_gpu_layers=-1`), batched request with per-item fallback and translation cache

### Outputs

| Output | Content |
|---|---|
| `Prompt` | Serialized prompt with weights, e.g. `(white dress:1.2), long hair` |
| `Translated Prompt` | Comma-separated translations |
| `Tags JSON` | Full tag list (text / translation / weight / disabled) as JSON |

## Install

### Via ComfyUI-Manager (Not recommended because it has been reviewed and cannot be approved)

Custom Nodes Manager → search **KKMLMF** or **Prompt Tag Editor** → Install.

### Manual

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/kkmlimingfeng/ComfyUI-KKMLMF-Nodes
```

Restart ComfyUI.

### Translation model

The node works without the model; only the translate button needs it.

On first use, `Hy-MT2-1.8B-Q4_K_M.gguf` (~1.1 GB) is downloaded automatically
to `ComfyUI/models/text_translation/Hy-MT2-1.8B-GGUF/` — from Hugging Face,
with hf-mirror.com as a fallback. The editor status line shows download
progress while it runs.

Manual placement also works — put the GGUF here (any `*.gguf` in that folder
is accepted, `Q4_K_M` preferred):

```
ComfyUI/
  models/
    text_translation/
      Hy-MT2-1.8B-GGUF/
        Hy-MT2-1.8B-Q4_K_M.gguf
```

- Hugging Face: <https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF>
- China mirror: <https://hf-mirror.com/tencent/Hy-MT2-1.8B-GGUF>

`requirements.txt` intentionally lists no hard dependency: `llama-cpp-python` is imported lazily so the editor works even without it.

GPU offload needs a CUDA-enabled `llama-cpp-python` build. Recommended: grab a
prebuilt wheel matching your CUDA toolkit (cu124 / cu128 / ...) and Python
version (cp310 / cp311 / cp312 / ...) from
<https://github.com/JamePeng/llama-cpp-python/releases>, then:

```bash
pip install llama_cpp_python-<version>+cu128-cp312-cp312-win_amd64.whl
```

Alternatives:

```bash
# CUDA build via the official wheel index
pip install llama-cpp-python --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cu128

# CPU-only build (works everywhere, slower)
pip install llama-cpp-python
```

## Usage

1. Add the node from **KKMLMF-Nodes → Prompt Tag Editor** (or type prompt directly).
2. Edit tags as chips; type in the textarea to add tags.
3. Hover a chip → popup with title / weight / delete.
4. Toggle **自动 (auto)** to translate automatically after edits, or press the **↻** button.
5. Connect the outputs to downstream nodes.

## Tag datasets (suggestions & CSV translation)

The dataset CSVs (`tags_merged.csv`, `tags_merged_anima.csv`) are **not bundled
with the package** (registry content review flags the raw danbooru vocabulary).
The dataset dropdown always lists both names; when you use one, download the
CSVs from the [GitHub Releases](https://github.com/kkmlimingfeng/ComfyUI-KKMLMF-Nodes/releases)
page and put them into `ComfyUI/custom_nodes/ComfyUI-KKMLMF-Nodes/data/`
(create the folder if needed), then restart ComfyUI.

## License

[MIT](LICENSE)
