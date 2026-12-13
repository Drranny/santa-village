import base64
import json
import re
import zlib
from js import window, worldApp, worldState

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
VALID_SHAPES = {"sphere", "star", "gift", "bell", "candy", "cube"}
VALID_BLOCKS = {
    "wood", "brick", "snow", "roof", "window",
    "fireplace", "lamp", "giftbox", "stone", "fence", "bench"
}
VALID_NPCS = {"snowman", "santa", "rudolph", "villager"}


def encode_world_url():
    orn_list = [
        {"x": item.x, "y": item.y, "z": item.z, "c": item.c, "s": item.s}
        for item in list(worldState.ornaments)[:250]
    ]
    tag_list = [
        {
            "x": t.x,
            "y": t.y,
            "z": t.z,
            "s": str(t.sender)[:16],
            "t": str(t.text)[:160],
        }
        for t in list(worldState.tags)[:40]
    ]
    block_list = []
    for entry in list(worldState.blocks.entries())[:500]:
        coords = [int(v) for v in str(entry[0]).split(",")]
        block_list.append([coords[0], coords[1], coords[2], str(entry[1])])

    npc_list = [
        {"x": n.x, "z": n.z, "t": str(n.t)}
        for n in list(worldState.npcs)[:40]
    ]
    payload = {
        "tc": str(worldApp.treeColor),
        "o": orn_list,
        "tg": tag_list,
        "b": block_list,
        "n": npc_list,
    }
    raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    token = base64.urlsafe_b64encode(zlib.compress(raw)).decode("ascii")
    base_url = str(window.location.href).split("?")[0]
    return f"{base_url}?data={token}"


def restore_if_url_has_data():
    search = str(window.location.search)
    if "data=" not in search:
        return "산타 마을 준비 완료! (공유 링크 활성)"
    try:
        token = search.split("data=")[1].split("&")[0]
        raw = zlib.decompress(base64.urlsafe_b64decode(token))
        payload = json.loads(raw.decode("utf-8"))

        if HEX_RE.match(str(payload.get("tc", ""))):
            worldApp.setTreeColor(payload["tc"])

        worldApp.clearOrnaments()
        for item in payload.get("o", [])[:250]:
            if HEX_RE.match(str(item.get("c", ""))) and item.get("s") in VALID_SHAPES:
                worldApp.addOrnament(item["x"], item["y"], item["z"], item["c"], item["s"])

        worldApp.clearTreeMessageTags()
        for tg in payload.get("tg", [])[:40]:
            worldApp.addTreeMessageTag(
                tg["x"], tg["y"], tg["z"], tg.get("s", ""), tg.get("t", "")
            )

        worldApp.clearBlocks()
        for b in payload.get("b", [])[:500]:
            if len(b) == 4 and b[3] in VALID_BLOCKS:
                worldApp.placeBlock(b[0], b[1], b[2], b[3])

        worldApp.clearNpcs()
        for n in payload.get("n", [])[:40]:
            if n.get("t") in VALID_NPCS:
                worldApp.spawnNpc(n["x"], n["z"], n["t"])

        return "공유된 산타 마을과 트리를 복원했습니다!"
    except Exception:
        return "산타 마을 준비 완료!"