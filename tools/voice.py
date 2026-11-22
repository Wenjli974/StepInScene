"""把故事里要朗读的句子生成成自然语音，放到 public/voice/。

用的是微软 Edge 的在线神经网络语音（跟系统自带的机械声不是一回事）。
生成一次之后，课堂上播放不再联网。已有的文件会跳过。
"""

import asyncio
import hashlib
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'voice'
SOURCES = [
    ROOT / 'src' / 'story' / 'episodes' / 'fruitShopping.ts',
    ROOT / 'src' / 'world' / 'engine' / 'Director.ts',
    ROOT / 'src' / 'story' / 'store.ts',
]

# 角色、语速、音高、音量、语气。语气不支持时会自动退回普通说法。
# 男声用更年轻的：爸爸 Andrew，老板 Brian，吉姆用轻快的 Guy 再抬高。
VOICES = {
    'dad': ('en-US-AndrewNeural', '+2%', '+8Hz', '+0%', ''),
    'mum': ('en-US-JennyNeural', '-6%', '+2Hz', '+0%', 'friendly'),
    'jim': ('en-US-GuyNeural', '+10%', '+28Hz', '+0%', ''),
    'jenny': ('en-US-AnaNeural', '+2%', '+4Hz', '+0%', ''),
    'keeper': ('en-US-BrianNeural', '+4%', '+6Hz', '+0%', ''),
    'guide': ('en-US-JennyNeural', '-4%', '+6Hz', '+12%', 'cheerful'),
    'coach': ('zh-CN-XiaoxiaoNeural', '+6%', '+2Hz', '+8%', 'cheerful'),
}

def unquote(text: str) -> str:
    return text.replace("\\'", "'").replace('\\"', '"').replace('\\n', ' ')


def pairs_from(source: str):
    """台词：who + 英文 + 中文。"""
    found = []
    pattern = re.compile(
        r"who:\s*'(\w+)'[\s\S]{0,240}?en:\s*(['\"])([\s\S]*?)\2[\s\S]{0,240}?zh:\s*(['\"])([\s\S]*?)\4"
    )
    for who, _q1, en, _q2, zh in pattern.findall(source):
        if '${' in en or '${' in zh:
            continue
        found.append((who, unquote(en), unquote(zh)))
    pattern = re.compile(
        r"say\(\s*'(\w+)'\s*,\s*(['\"])([\s\S]*?)\2\s*,\s*(['\"])([\s\S]*?)\4"
    )
    for who, _q1, en, _q2, zh in pattern.findall(source):
        if '${' in en or '${' in zh:
            continue
        found.append((who, unquote(en), unquote(zh)))
    return found


def guide_lines():
    """没有角色的提示句，用老师的英文声音；中文用引导的声音。"""
    lines = [
        ('guide', 'Walk to the fruit stall!'),
        ('guide', 'Walk home!'),
        ('guide', "Let's go home!"),
        ('guide', 'Wave! Say hello!'),
        ('guide', 'Hands up!'),
        ('guide', 'Open the box!'),
        ('guide', 'Jump and count!'),
        ('guide', 'Go to the fruit stall.'),
        ('guide', 'Buy the fruit on the list.'),
        ('guide', 'Find the bananas!'),
        ('guide', 'Find the grapes!'),
        ('guide', 'Count the bananas!'),
        ('coach', '原地踏步，带大家走到水果摊'),
        ('coach', '水果买齐了！原地踏步，带大家回家找妈妈'),
        ('coach', '挥挥手，和老板打招呼'),
        ('coach', '挥挥手，和妈妈打招呼'),
        ('coach', '双手举高，把青苹果箱举起来看看'),
        ('coach', '张开双臂，把蓝盒子打开'),
        ('coach', '每跳一下，拿一个，大家一起数'),
        ('coach', '点一下地面，或按方向键，带大家走到水果摊'),
        ('coach', '点一下老板，告诉他要买什么'),
        ('coach', '水果买齐了！带大家回家找妈妈'),
    ]
    words = [
        'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
        'bananas', 'grapes', 'apples', 'watermelon', 'oranges', 'orange',
        'Bananas', 'Grapes', 'Apples', 'Watermelon', 'Oranges',
        'in', 'on', 'under', 'Red', 'Green', 'Blue',
        'a banana', 'a watermelon', 'an orange',
        'Bananas, please.', 'Grapes, please.', 'Apples, please.', 'Watermelon, please.', 'Oranges, please.',
        "They're under the green apples.", "They're in the blue box.", "They're on the table.",
        'Red grapes, please.', 'Green grapes, please.', 'Blue grapes, please.',
        'Green apples, please.', "It's a watermelon.", "It's a banana.", "It's an orange.",
        'There are six.', 'There are three.', 'There are four.', 'There are five.',
        "It's under the table.", "It's on the table.",
        'Blue grapes? No, no!', 'No, Dad! Look at the list.',
    ]
    return lines + [('guide', word) for word in words]


def answers():
    """答对以后，角色把整句话说出来。"""
    return [
        ('dad', 'Bananas, please.', '请给我香蕉。'),
        ('dad', 'Grapes, please.', '请给我葡萄。'),
        ('dad', 'Apples, please.', '请给我苹果。'),
        ('dad', 'Watermelon, please.', '请给我西瓜。'),
        ('dad', 'Oranges, please.', '请给我橙子。'),
        ('jim', "They're under the green apples.", '它们在青苹果的下面。'),
        ('jenny', "They're in the blue box.", '它们在蓝盒子的里面。'),
        ('jenny', 'Red grapes, please.', '请给我红葡萄。'),
        ('jim', 'Green grapes, please.', '请给我青葡萄。'),
        ('dad', 'Green apples, please.', '请给我青苹果。'),
        ('dad', "It's a watermelon.", '这是一个西瓜。'),
        ('jenny', 'There are six.', '有六根。'),
        ('jim', "It's under the table.", '它在桌子的下面。'),
        ('jenny', "It's on the table.", '它在桌子的上面。'),
        ('mum', 'There are three.', '有三个。'),
        ('keeper', 'Blue grapes? No, no!', '蓝色的葡萄？没有哦！'),
    ]


def collect():
    jobs = {}

    def add(role, text):
        text = re.sub(r'\s+', ' ', text).strip()
        if text:
            jobs[f'{role}|{text}'] = (role, text)

    for path in SOURCES:
        for who, en, zh in pairs_from(path.read_text(encoding='utf-8')):
            add(who if who in VOICES else 'guide', en)
            add('coach', zh)
    for role, text in guide_lines():
        add(role, text)
    for who, en, zh in answers():
        add(who, en)
        add('coach', zh)
    return jobs


async def synthesize(role: str, text: str, path: Path):
    voice, rate, pitch, volume, _style = VOICES[role]
    # 星号只用来在画面上标重点，读的时候去掉
    spoken = text.replace('*', '')
    voices = [voice]
    if role == 'coach':
        voices.append('zh-CN-XiaoxiaoNeural')
    elif voice != 'en-US-JennyNeural':
        voices.append('en-US-JennyNeural')
    error: Exception | None = None
    for attempt in voices:
        try:
            await edge_tts.Communicate(spoken, attempt, rate=rate, pitch=pitch, volume=volume).save(str(path))
        except Exception as failed:
            error = failed
            path.unlink(missing_ok=True)
            continue
        if path.exists() and path.stat().st_size >= 1500:
            return
        path.unlink(missing_ok=True)
    raise RuntimeError(f'没有生成成功：{role} / {spoken}') from error


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = collect()
    print(f'{len(jobs)} lines')
    sem = asyncio.Semaphore(3)
    done = 0

    async def one(key, role, text):
        nonlocal done
        voice, rate, pitch, volume, _style = VOICES[role]
        # 换过声音的角色把音色写进文件名，避免浏览器还在播旧录音
        stamp = f'{key}|{voice}|{rate}|{pitch}|{volume}' if role in ('dad', 'jim', 'keeper') else key
        name = role + '-' + hashlib.sha1(stamp.encode('utf-8')).hexdigest()[:12] + '.mp3'
        path = OUT / name
        async with sem:
            if not path.exists() or path.stat().st_size < 1500:
                await synthesize(role, text, path)
            done += 1
            if done % 20 == 0 or done == len(jobs):
                print(f'{done}/{len(jobs)}')
        return key, name

    manifest = dict(await asyncio.gather(*(one(key, role, text) for key, (role, text) in jobs.items())))
    lines = ['{']
    for index, key in enumerate(sorted(manifest)):
        comma = ',' if index < len(manifest) - 1 else ''
        lines.append(f'  {json_string(key)}: {json_string(manifest[key])}{comma}')
    lines.append('}')
    (OUT / 'manifest.json').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    keep = set(manifest.values())
    for path in OUT.glob('*.mp3'):
        if path.name not in keep:
            path.unlink()
    total = sum(path.stat().st_size for path in OUT.glob('*.mp3'))
    print(f'{len(manifest)} files, {total / 1024 / 1024:.1f} MB')


def json_string(text: str) -> str:
    return '"' + text.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


if __name__ == '__main__':
    asyncio.run(main())
