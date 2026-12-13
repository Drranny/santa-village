import base64
import json
import math
import re
import zlib
from js import window, worldApp, worldState

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
SHAPES = ["sphere", "star", "gift", "bell", "candy", "cube"]
ORN_COLORS = ["#ef4444", "#facc15", "#38bdf8", "#f472b6", "#a855f7", "#ffffff", "#22c55e"]
BLOCKS = [
    "wood", "brick", "snow", "roof", "window",
    "fireplace", "lamp", "giftbox", "stone", "fence", "bench"
]
NPCS = ["snowman", "santa", "rudolph", "villager"]


def get_default_ornaments():
    """world.js의 autoFillOrnaments()와 동일한 초기 오너먼트 목록"""
    palette = ["#ef4444", "#facc15", "#38bdf8", "#f472b6", "#ffffff"]
    shapes = ["sphere", "star", "gift", "bell", "candy"]
    count = 44
    res = []
    for i in range(count):
        t = i / count
        y = 1.3 + t * 5.2
        radius = 2.75 * (1.0 - t * 0.85)
        angle = i * 2.39996
        x = round(math.cos(angle) * radius, 2)
        y = round(y, 2)
        z = round(math.sin(angle) * radius, 2)
        res.append([x, y, z, palette[i % len(palette)], shapes[i % len(shapes)]])
    return res


def get_default_village_blocks():
    """world.js의 buildSampleVillage()와 동일한 초기 블록 맵"""
    b = {}
    for x in range(7, 14):
        for z in range(-7, 0):
            for y in range(0, 3):
                if not (x == 7 or x == 13 or z == -7 or z == -1):
                    continue
                if x == 10 and z == -1 and y in (0, 1):
                    continue
                if y == 1 and x in (8, 12) and z == -1:
                    btype = "window"
                elif x == 10 and z == -7 and y == 0:
                    btype = "fireplace"
                else:
                    btype = "wood"
                b[f"{x},{y},{z}"] = btype

    for x in range(8, 13):
        for z in range(-6, -1):
            b[f"{x},0,{z}"] = "stone"
    b["8,0,-5"] = "bench"

    for x in range(6, 15):
        for z in range(-8, 1):
            b[f"{x},3,{z}"] = "roof"
    for x in range(7, 14):
        for z in range(-7, 0):
            b[f"{x},4,{z}"] = "snow"

    for z in range(-1, 7):
        b[f"10,0,{z}"] = "stone"
    for x in range(3, 11):
        b[f"{x},0,6"] = "stone"
    b["8,0,1"] = "lamp"
    b["12,0,1"] = "bench"

    b["-6,0,4"] = "giftbox"
    b["-7,0,4"] = "giftbox"
    b["-6,0,5"] = "giftbox"
    b["-6,1,4"] = "giftbox"
    b["-8,0,3"] = "lamp"
    return b


def encode_color(hex_str):
    h = str(hex_str).lower()
    return ORN_COLORS.index(h) if h in ORN_COLORS else h


def decode_color(val):
    if isinstance(val, int) and 0 <= val < len(ORN_COLORS):
        return ORN_COLORS[val]
    return str(val)


def encode_world_url():
    # 1. 마을 블록 Diff
    default_blocks = get_default_village_blocks()
    current_blocks = {
        str(entry[0]): str(entry[1])
        for entry in list(worldState.blocks.entries())[:600]
    }
    added_blocks = []
    for k, btype in current_blocks.items():
        if default_blocks.get(k) != btype and btype in BLOCKS:
            cx, cy, cz = [int(v) for v in k.split(",")]
            added_blocks.append([cx, cy, cz, BLOCKS.index(btype)])

    removed_blocks = [
        [int(v) for v in k.split(",")]
        for k in default_blocks
        if k not in current_blocks
    ]

    # 2. 오너먼트 Diff (초기 44개가 앞부분에 그대로 있으면 생략하고 추가분만 저장)
    current_orns = [
        [
            round(float(item.x), 2),
            round(float(item.y), 2),
            round(float(item.z), 2),
            str(item.c).lower(),
            str(item.s),
        ]
        for item in list(worldState.ornaments)[:250]
    ]
    default_orns = get_default_ornaments()
    has_default_orns = 1 if current_orns[:len(default_orns)] == default_orns else 0
    target_orns = current_orns[len(default_orns):] if has_default_orns else current_orns

    orn_list = [
        [
            o[0], o[1], o[2],
            encode_color(o[3]),
            SHAPES.index(o[4]) if o[4] in SHAPES else 0,
        ]
        for o in target_orns
    ]

    # 3. 메시지 태그 (초기 샘플 태그가 1번에 그대로 있으면 생략)
    current_tags = [
        [
            round(float(t.x), 2),
            round(float(t.y), 2),
            round(float(t.z), 2),
            str(t.sender)[:16],
            str(t.text)[:160],
        ]
        for t in list(worldState.tags)[:40]
    ]
    default_tag = [0.0, 3.3, 2.15, "산타클로스", "메리 크리스마스! 트리에 걸린 메시지 카드를 클릭해 읽어보세요."]
    has_default_tag = 1 if (len(current_tags) > 0 and current_tags[0] == default_tag) else 0
    tag_list = current_tags[1:] if has_default_tag else current_tags

    # 4. 캐릭터 Diff (초기 4명이 그대로 있고 추가/삭제가 없으면 생략)
    current_npcs = [
        [
            round(float(n.x), 1),
            round(float(n.z), 1),
            NPCS.index(str(n.t)) if str(n.t) in NPCS else 0,
        ]
        for n in list(worldState.npcs)[:40]
    ]
    default_npcs = [[-5.5, 6.0, 0], [10.0, 4.5, 1], [6.8, 5.2, 2], [-4.0, -5.5, 3]]
    npc_payload = 1 if current_npcs == default_npcs else current_npcs

    payload = [
        str(worldApp.treeColor),
        has_default_orns,
        orn_list,
        has_default_tag,
        tag_list,
        added_blocks,
        removed_blocks,
        npc_payload,
    ]
    raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    compressed = zlib.compress(raw, level=9)
    token = base64.urlsafe_b64encode(compressed).rstrip(b"=").decode("ascii")
    base_url = str(window.location.href).split("?")[0]
    return f"{base_url}?d={token}"


def restore_if_url_has_data():
    search = str(window.location.search)
    key = "d=" if "d=" in search else ("data=" if "data=" in search else None)
    if not key:
        return "산타 마을 준비 완료! (초경량 공유 링크 활성)"

    try:
        token = search.split(key)[1].split("&")[0]
        padding = "=" * ((4 - len(token) % 4) % 4)
        raw = zlib.decompress(base64.urlsafe_b64decode(token + padding))
        payload = json.loads(raw.decode("utf-8"))

        if isinstance(payload, list) and len(payload) == 8:
            (
                tc,
                has_default_orns,
                orn_list,
                has_default_tag,
                tag_list,
                added_blocks,
                removed_blocks,
                npc_payload,
            ) = payload

            if HEX_RE.match(str(tc)):
                worldApp.setTreeColor(tc)

            worldApp.clearOrnaments()
            if has_default_orns == 1:
                worldApp.autoFillOrnaments()
            for o in orn_list[:250]:
                if len(o) == 5 and 0 <= o[4] < len(SHAPES):
                    color = decode_color(o[3])
                    if HEX_RE.match(color):
                        worldApp.addOrnament(o[0], o[1], o[2], color, SHAPES[o[4]])

            worldApp.clearTreeMessageTags()
            if has_default_tag == 1:
                worldApp.addTreeMessageTag(
                    0, 3.3, 2.15, "산타클로스", "메리 크리스마스! 트리에 걸린 메시지 카드를 클릭해 읽어보세요."
                )
            for tg in tag_list[:40]:
                if len(tg) == 5:
                    worldApp.addTreeMessageTag(tg[0], tg[1], tg[2], tg[3], tg[4])

            worldApp.buildSampleVillage()
            for rb in removed_blocks[:600]:
                if len(rb) == 3:
                    worldApp.removeBlock(rb[0], rb[1], rb[2])
            for ab in added_blocks[:600]:
                if len(ab) == 4 and 0 <= ab[3] < len(BLOCKS):
                    worldApp.removeBlock(ab[0], ab[1], ab[2])
                    worldApp.placeBlock(ab[0], ab[1], ab[2], BLOCKS[ab[3]])

            if npc_payload != 1 and isinstance(npc_payload, list):
                worldApp.clearNpcs()
                for n in npc_payload[:40]:
                    if len(n) == 3 and 0 <= n[2] < len(NPCS):
                        worldApp.spawnNpc(n[0], n[1], NPCS[n[2]])

            return "공유된 산타 마을과 트리를 복원했습니다!"
    except Exception:
        return "산타 마을 준비 완료!"
    return "산타 마을 준비 완료!"