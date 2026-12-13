import base64
import json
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


def get_default_village_blocks():
    """world.js의 buildSampleVillage()와 동일한 초기 블록 맵 반환"""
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
    # 1. 현재 블록과 기본 샘플 오두막의 차이(Diff)만 계산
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

    removed_blocks = []
    for k in default_blocks:
        if k not in current_blocks:
            cx, cy, cz = [int(v) for v in k.split(",")]
            removed_blocks.append([cx, cy, cz])

    # 2. 오너먼트 경량 배열
    orn_list = [
        [
            round(float(item.x), 2),
            round(float(item.y), 2),
            round(float(item.z), 2),
            encode_color(item.c),
            SHAPES.index(str(item.s)) if str(item.s) in SHAPES else 0,
        ]
        for item in list(worldState.ornaments)[:250]
    ]

    # 3. 트리에 매달린 메시지 태그
    tag_list = [
        [
            round(float(t.x), 2),
            round(float(t.y), 2),
            round(float(t.z), 2),
            str(t.sender)[:16],
            str(t.text)[:160],
        ]
        for t in list(worldState.tags)[:40]
    ]

    # 4. 캐릭터 위치 및 타입
    npc_list = [
        [
            round(float(n.x), 1),
            round(float(n.z), 1),
            NPCS.index(str(n.t)) if str(n.t) in NPCS else 0,
        ]
        for n in list(worldState.npcs)[:40]
    ]

    payload = [
        str(worldApp.treeColor),
        orn_list,
        tag_list,
        added_blocks,
        removed_blocks,
        npc_list,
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
        return "산타 마을 준비 완료! (공유 링크 활성)"

    try:
        token = search.split(key)[1].split("&")[0]
        padding = "=" * ((4 - len(token) % 4) % 4)
        raw = zlib.decompress(base64.urlsafe_b64decode(token + padding))
        payload = json.loads(raw.decode("utf-8"))

        # 신규 Diff 배열 포맷 (길이 6)
        if isinstance(payload, list) and len(payload) == 6:
            tc, orn_list, tag_list, added_blocks, removed_blocks, npc_list = payload

            if HEX_RE.match(str(tc)):
                worldApp.setTreeColor(tc)

            worldApp.clearOrnaments()
            for o in orn_list[:250]:
                if len(o) == 5 and 0 <= o[4] < len(SHAPES):
                    color = decode_color(o[3])
                    if HEX_RE.match(color):
                        worldApp.addOrnament(o[0], o[1], o[2], color, SHAPES[o[4]])

            worldApp.clearTreeMessageTags()
            for tg in tag_list[:40]:
                if len(tg) == 5:
                    worldApp.addTreeMessageTag(tg[0], tg[1], tg[2], tg[3], tg[4])

            # 기본 오두막을 먼저 세운 뒤 삭제된 블록을 제거하고 추가된 블록을 배치
            worldApp.buildSampleVillage()
            for rb in removed_blocks[:600]:
                if len(rb) == 3:
                    worldApp.removeBlock(rb[0], rb[1], rb[2])
            for ab in added_blocks[:600]:
                if len(ab) == 4 and 0 <= ab[3] < len(BLOCKS):
                    worldApp.removeBlock(ab[0], ab[1], ab[2])
                    worldApp.placeBlock(ab[0], ab[1], ab[2], BLOCKS[ab[3]])

            worldApp.clearNpcs()
            for n in npc_list[:40]:
                if len(n) == 3 and 0 <= n[2] < len(NPCS):
                    worldApp.spawnNpc(n[0], n[1], NPCS[n[2]])

            return "공유된 산타 마을과 트리를 복원했습니다!"
    except Exception:
        return "산타 마을 준비 완료!"
    return "산타 마을 준비 완료!"