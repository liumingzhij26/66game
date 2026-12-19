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


# 九位试炼首领的声音分别从文字设计，参考音频只在本地临时目录使用。
CHIEFS = {
    "ape": (473, "中文动画里的森林大猩猩，标准普通话，青年男低音，胸腔浑厚带笑，有弹性，憨厚爱玩，像在草地上跟朋友比力气。说话有节奏，口齿清楚。", "大石头，轻轻一举就起来啦！嘿，来比比力气！看谁跳得高！"),
    "grove": (516, "海边会说话的大树，标准普通话，成年男性温暖的中低音，声音木质温润，像热情迎接朋友的大叔，圆润饱满，带海浪一样起伏的轻快笑意，吐字清楚。", "海风来啦！树叶沙沙响。别急，我这就给你摘一颗大椰子！"),
    "lynx": (588, "灵活的云豹少女，年轻明亮的女性普通话，舞台杂技演员，俏皮自信有一点小得意，动作敏捷，说话短促有力，笑意在上扬的尾音里。", "好戏开场啦！跟上我的节拍，转个圈，再来一个漂亮的飞扑！"),
    "yak": (733, "标准普通话，动画片雪山牦牛战士，成年男中低音，宽厚沉着，字音浑圆，豪爽热情，有山谷呼喊的力度，略带鼻音，语速适中。", "山顶的风真大！嘿，冰柱也能当锤子，看我把雪砸成一朵花！"),
    "shell": (893, "中文卡通小犰狳，调皮活泼的少年男声，普通话，明亮清脆有弹性，像在玩捉迷藏，兴奋又机灵，语尾上挑，吐字清晰。", "嘻嘻，猜我去哪儿？我缩成一颗小球，咕噜噜，一下就滚过去啦！"),
    "boar": (677, "火山锻造工匠，标准普通话，年轻成年男性，有力度略沙哑，热血豪爽，极具爆发力，声音靠前，节奏像打鼓一般干脆有力，带一点笑。", "开炉喽！两把大锤一起上，火花飞起来啦！再来一次，冲呀！"),
    "sphinx": (388, "金色狮子守卫，标准普通话，威严的青年男中音，有力量，厚实有磁性，铿锵干脆，坚定骄傲，像带着小朋友练剑的年轻队长。", "勇士，来吧！举起你的盾牌，站稳了，让我见识一下你的本领！"),
    "jelly": (699, "星空里发光的水母精灵，标准普通话，空灵明亮的少女女声，通透轻柔，像唱歌一样有起伏，神秘又调皮，咬字清晰，声音轻盈有笑意。", "星光在跳舞，你看见了吗？来追星光呀！我藏在这片云彩里。"),
    "comet": (989, "苍蓝星龙，标准普通话，成年男性浑厚有磁性的低音，优雅宏亮，沉稳、庄严而亲切，像神话英雄，声音有穿透力，节奏坚定，吐字字字清晰。", "群星，听令！让夜空亮起来吧！小勇士，这是最后的考验，接招！"),
}


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--design", type=Path, help="本机 VoiceDesign 模型目录")
    parser.add_argument("--base", type=Path, required=True, help="本机 Base 模型目录")
    parser.add_argument("--out", type=Path, required=True, help="生成样声和台词的工作目录")
    role = parser.add_mutually_exclusive_group()
    role.add_argument("--chiefs", action="store_true", help="为九位试炼首领配音")
    role.add_argument("--jr", metavar="TEXT", help="使用工作目录内的 ref/jr.wav 和对应样句为酷霸之子配音")
    narration = parser.add_mutually_exclusive_group()
    narration.add_argument("--reading", action="store_true", help="用酷霸之子的样声制作读题和旁白")
    narration.add_argument("--answers", action="store_true", help="用酷霸之子的样声制作答题讲解")
    args = parser.parse_args()
    if (args.reading or args.answers) and not args.jr:
        parser.error("读题或讲解需要 --jr 样声")
    if not args.jr and not args.design:
        parser.error("请提供 --design 模型目录")
    for model in ([args.base] if args.jr else [args.design, args.base]):
        if not (model / "config.json").is_file():
            parser.error(f"找不到本机模型 {model}")
    return args


def design_voices(model, folder, profiles):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf

    for name, (seed, style, text) in profiles.items():
        mx.random.seed(seed)
        samples = model.generate_voice_design(
            text=text, instruct=style, language="chinese",
            temperature=.79, top_p=.93, max_tokens=160,
        )
        audio = np.concatenate([np.array(r.audio).flatten() for r in samples])
        sf.write(str(folder / f"{name}.wav"), audio, model.sample_rate)
        mx.clear_cache()


def render(model, name, script, folder, output, profiles, reading=False, answers=False):
    import mlx.core as mx
    import numpy as np
    import soundfile as sf

    seed, _, reference_text = profiles[name]

    def batch(texts, batch_seed):
        mx.random.seed(batch_seed)
        for clip in model.batch_generate(
            texts=texts, ref_audio=str(folder / f"{name}.wav"), ref_text=reference_text,
            lang_code="chinese", temperature=.68, top_p=.9, max_tokens=100 if reading else 70,
        ):
            yield clip.sequence_idx, np.array(clip.audio).flatten(), clip.sample_rate
        mx.clear_cache()

    keys = [key for key in script if key.startswith(name + ".")]
    # 固定录音批次起点和种子，追加新题时保留已试听过的语调。
    # 依次为基础题、提示与机关、应用题、桃子辨析与进阶旁白。
    batches = [(304, 8), (413, 24), (833, 16)] if reading else []
    if answers:
        batches = [(len(keys), 24)]
    else:
        batches.append((len(keys), 16 if reading else 8))
    begin = 0
    for end, size in batches:
        while begin < min(end, len(keys)):
            group = keys[begin:min(begin + size, end)]
            texts = [script[key] for key in group]
            for i, audio, rate in batch(texts, 66000 + seed + begin):
                sf.write(str(output / (group[i] + ".wav")), audio, rate)
                print(group[i], texts[i], flush=True)
            begin += len(group)

    # 单独补录数字与量词间的卡顿，以及「每次加二」结尾重复的「二」。
    if reading:
        retakes = {"2 组有 6 个，再加 3 个。": "两组有六个，再加三个。", "每次加二，": "每次加二。"}
        for key, text in script.items():
            if text in retakes:
                for _, audio, rate in batch([retakes[text]], 2173):
                    sf.write(str(output / (key + ".wav")), audio, rate)

    # 龙王第一次把名字念成了两声报数。用同一声线试不同的停顿，选第二条连读。
    if name == "rex" and script.get("rex.greet") == "六六，火山刚睡醒！":
        line = script["rex.greet"]
        takes = [line, line.replace("，", "！"), line.replace("，", "、"),
                 line.replace("！", "。").replace("，", "！")] + [line] * 4
        for i, audio, rate in batch(takes, 238):
            if i == 1:
                sf.write(str(output / "rex.greet.wav"), audio, rate)

    # 连读时「酷」的送气音太轻。用同音字单录这一句，字幕和清单保留角色原名。
    if name == "jr" and script.get("jr.join") == "嘿，酷霸之子出动！":
        for _, audio, rate in batch(["嘿！库霸之子，出动！"], 819):
            sf.write(str(output / "jr.join.wav"), audio, rate)


def main():
    args = arguments()
    os.environ["HF_HUB_OFFLINE"] = "1"
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model

    narration = args.reading or args.answers
    packer = Path(__file__).with_name("make-mandarin.mjs" if narration else "make-petvoices.mjs")
    profiles = CHIEFS if args.chiefs else PROFILES
    flags = ["--chiefs"] if args.chiefs else []
    if args.jr:
        profiles = {"jr": (812, None, args.jr)}
        flags = ["--jr"]
        if args.answers:
            flags.append("--answers")
    transcript = subprocess.check_output(["node", str(packer), "--script", *flags])
    script = json.loads(transcript)
    if {key.split(".")[0] for key in script} != set(profiles):
        raise ValueError("角色与音色清单不匹配")
    folder, output = args.out / "ref", args.out / "raw"
    folder.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=False)
    if not args.jr:
        design_voices(load_model(str(args.design.resolve())), folder, profiles)
    gc.collect()
    mx.clear_cache()
    model = load_model(str(args.base.resolve()))
    for name in profiles:
        render(model, name, script, folder, output, profiles, narration, args.answers)
    for key in script:
        if not (output / (key + ".wav")).is_file():
            raise ValueError(f"缺少台词 {key}")
    (output / "script.json").write_bytes(transcript)


if __name__ == "__main__":
    main()
