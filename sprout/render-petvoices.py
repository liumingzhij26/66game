"""按角色制作离线台词。只供配音时使用，运行和打包游戏均不需要 Python。"""
import argparse
import gc
import json
import os
from pathlib import Path
import subprocess

# 只根据原创文字描述设计六个声音，样句也是为游戏写的。
PROFILES = {
    "prince": (671, "开朗顽皮的卡通小龙王子。普通话小男孩童声，明亮清脆，笑意很浓，有小小的得意，像在和好朋友炫耀新招式。音高自然，节奏灵活，语尾俏皮上挑。", "嘿，六六，快看我的小火苗！哈哈，差点把皇冠吹歪啦。咱俩一起去冒险吧！"),
    "rex": (786, "憨厚可爱的卡通大恐龙，普通话成年男低音，厚实圆润，带一点沙沙的颗粒感。慢半拍，乐呵呵，说话时听得出笑容，像在陪小朋友做游戏。", "嘿嘿，火山刚睡醒！暖和吧？我可是个大火炉。轻一点，我怕痒！"),
    "drake": (615, "冰雪精灵少女，标准普通话。年轻清澈的女声，轻柔甜润，声线通透，有自然的呼吸感，像雪地里牵着小伙伴的手，轻声鼓励他。", "六六，来踩新雪吧！慢一点，别着急。看，咱们的脚印连成彩虹啦！"),
    "griffin": (772, "动画里爱飞翔的阳光少年，普通话，青少年男声，气质爽朗，笑意轻快，语速稍快，像小哥哥在邀请好朋友出门玩，口语自然连贯，声音干净。", "六六，风在叫咱们呢！展开金翅膀，咱们飞过那座山吧！哇，飞得真漂亮！"),
    "king": (218, "守护小勇士的威严狮王，标准普通话，中年男性。男中低音沉稳温厚，胸腔共鸣，语速从容，字音清晰，笑意中有温暖踏实的力量。", "小勇士，太阳也来迎接你。沉住气，六六。我为你骄傲！"),
    "cub": (552, "一只奶声奶气的小狮子，稚嫩可爱的小朋友声音，普通话，圆圆软软，带着笑，有些害羞又特别好奇。说话轻快，结尾有撒娇的感觉，柔和不刺耳。", "六六，猜猜我藏在哪儿？嘿，我在这儿呢！呼噜呼噜，好舒服呀！"),
}


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--design", type=Path, required=True, help="本机 VoiceDesign 模型目录")
    parser.add_argument("--base", type=Path, required=True, help="本机 Base 模型目录")
    parser.add_argument("--out", type=Path, required=True, help="生成样声和台词的工作目录")
    args = parser.parse_args()
    for model in (args.design, args.base):
        if not (model / "config.json").is_file():
            parser.error(f"找不到本机模型 {model}")
    return args


def design_voices(model, folder):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf

    for name, (seed, style, text) in PROFILES.items():
        mx.random.seed(seed)
        samples = model.generate_voice_design(
            text=text, instruct=style, language="chinese",
            temperature=.79, top_p=.93, max_tokens=160,
        )
        audio = np.concatenate([np.array(r.audio).flatten() for r in samples])
        sf.write(str(folder / f"{name}.wav"), audio, model.sample_rate)
        mx.clear_cache()


def render(model, name, script, folder, output):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf

    seed, _, reference_text = PROFILES[name]

    def batch(texts, batch_seed):
        mx.random.seed(batch_seed)
        for clip in model.batch_generate(
            texts=texts, ref_audio=str(folder / f"{name}.wav"), ref_text=reference_text,
            lang_code="chinese", temperature=.68, top_p=.9, max_tokens=70,
        ):
            yield clip.sequence_idx, np.array(clip.audio).flatten(), clip.sample_rate
        mx.clear_cache()

    keys = [key for key in script if key.startswith(name + ".")]
    for begin in range(0, len(keys), 8):
        group = keys[begin:begin + 8]
        texts = [script[key] for key in group]
        for i, audio, rate in batch(texts, 66000 + seed + begin):
            sf.write(str(output / (group[i] + ".wav")), audio, rate)
            print(group[i], texts[i], flush=True)

    # 龙王第一次把名字念成了两声报数。用同一声线试不同的停顿，选第二条连读。
    if name == "rex" and script.get("rex.greet") == "六六，火山刚睡醒！":
        line = script["rex.greet"]
        takes = [line, line.replace("，", "！"), line.replace("，", "、"),
                 line.replace("！", "。").replace("，", "！")] + [line] * 4
        for i, audio, rate in batch(takes, 238):
            if i == 1:
                sf.write(str(output / "rex.greet.wav"), audio, rate)


def main():
    args = arguments()
    os.environ["HF_HUB_OFFLINE"] = "1"
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model

    packer = Path(__file__).with_name("make-petvoices.mjs")
    transcript = subprocess.check_output(["node", str(packer), "--script"])
    script = json.loads(transcript)
    if {key.split(".")[0] for key in script} != set(PROFILES):
        raise ValueError("角色与音色清单不匹配")
    folder, output = args.out / "ref", args.out / "raw"
    folder.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=False)
    design_voices(load_model(str(args.design.resolve())), folder)
    gc.collect()
    mx.clear_cache()
    model = load_model(str(args.base.resolve()))
    for name in PROFILES:
        render(model, name, script, folder, output)
    for key in script:
        if not (output / (key + ".wav")).is_file():
            raise ValueError(f"缺少台词 {key}")
    (output / "script.json").write_bytes(transcript)


if __name__ == "__main__":
    main()
