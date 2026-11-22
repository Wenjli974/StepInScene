"""把"纯色底 + 白边贴纸"风格的生成图抠成透明 PNG。

用法:
    python tools/cutout.py <输入图> <输出.png> [<输入图> <输出.png> ...]
        一张图一个贴纸。
    python tools/cutout.py --split <合集图> <输出目录> <名字1> <名字2> ...
        一张图里有多个互不相连的贴纸，按从上到下、从左到右的顺序命名。

做法: 底色取自四个角；与底色接近、且和图片边缘连通的像素算背景。
人物身上的红色离洋红底色不远，但被白边围住，洪水填充碰不到它们。
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

FLOOD_THRESHOLD = 120  # 与边缘连通时，颜色距离小于它即为背景
ISLAND_THRESHOLD = 45  # 被白边围住的底色小块（手臂和身体之间等）
EDGE_BAND = 5          # 贴纸边缘刷白的宽度（像素），用来去掉底色溢出
CORNER_PATCH = 12
PADDING = 6
MIN_STICKER_AREA = 0.2  # 合集里小于最大贴纸面积这个比例的碎块会被丢掉
SOLID_ALPHA = 40


def key_color(rgb: np.ndarray) -> np.ndarray:
    p = CORNER_PATCH
    corners = [rgb[:p, :p], rgb[:p, -p:], rgb[-p:, :p], rgb[-p:, -p:]]
    return np.median(np.concatenate([c.reshape(-1, 3) for c in corners]), axis=0)


def background_mask(rgb: np.ndarray) -> np.ndarray:
    dist = np.linalg.norm(rgb - key_color(rgb), axis=2)
    # 外面垫一圈"背景"，这样从 (0,0) 出发就能到达所有贴边的背景像素
    near_key = np.pad(dist < FLOOD_THRESHOLD, 1, constant_values=True)
    canvas = Image.fromarray((near_key * 255).astype(np.uint8), "L")
    ImageDraw.floodfill(canvas, (0, 0), 128)
    connected = np.asarray(canvas)[1:-1, 1:-1] == 128
    return connected | (dist < ISLAND_THRESHOLD)


def remove_background(src: Path) -> Image.Image:
    """返回与原图同尺寸的 RGBA 图，背景透明。"""
    rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    background = background_mask(rgb)

    bg_image = Image.fromarray((background * 255).astype(np.uint8), "L")
    edge_band = np.asarray(bg_image.filter(ImageFilter.MaxFilter(2 * EDGE_BAND + 1))) > 0
    rgb[edge_band] = 255  # 贴纸边缘本来就是白的，直接刷白可以消掉洋红色的毛边

    alpha = Image.fromarray(((~background) * 255).astype(np.uint8), "L")
    result = Image.fromarray(rgb.astype(np.uint8), "RGB")
    result.putalpha(alpha.filter(ImageFilter.GaussianBlur(0.8)))
    return result


def save_cropped(image: Image.Image, dst: Path) -> None:
    left, top, right, bottom = image.getchannel("A").getbbox()
    box = (
        max(left - PADDING, 0),
        max(top - PADDING, 0),
        min(right + PADDING, image.width),
        min(bottom + PADDING, image.height),
    )
    dst.parent.mkdir(parents=True, exist_ok=True)
    cropped = image.crop(box)
    cropped.save(dst)
    print(f"  {dst.name} {cropped.size}")


def reading_order(boxes: list[tuple[int, slice, slice]]) -> list[tuple[int, slice, slice]]:
    """把贴纸按行分组，行内从左到右。同一行的判断：中心高度相差不到半个贴纸。"""
    centre_y = lambda box: (box[1].start + box[1].stop) / 2
    centre_x = lambda box: (box[2].start + box[2].stop) / 2
    row_gap = 0.5 * float(np.median([box[1].stop - box[1].start for box in boxes]))

    rows: list[list[tuple[int, slice, slice]]] = []
    for box in sorted(boxes, key=centre_y):
        if rows and centre_y(box) - centre_y(rows[-1][0]) < row_gap:
            rows[-1].append(box)
        else:
            rows.append([box])
    return [box for row in rows for box in sorted(row, key=centre_x)]


def split_sheet(src: Path, out_dir: Path, names: list[str]) -> None:
    image = remove_background(src)
    alpha = np.asarray(image.getchannel("A"))
    labels, count = ndimage.label(alpha > SOLID_ALPHA)
    areas = ndimage.sum(alpha > SOLID_ALPHA, labels, range(1, count + 1))
    slices = ndimage.find_objects(labels)
    boxes = [
        (index + 1, *slices[index])
        for index in range(count)
        if areas[index] >= MIN_STICKER_AREA * areas.max()
    ]
    if len(boxes) != len(names):
        sys.exit(f"{src.name}: 找到 {len(boxes)} 个贴纸，但给了 {len(names)} 个名字")

    pixels = np.asarray(image).copy()
    for (label, _, _), name in zip(reading_order(boxes), names):
        # 只保留这一个贴纸，再稍微外扩一点以留住边缘的半透明像素
        own = ndimage.binary_dilation(labels == label, iterations=3)
        sticker = pixels.copy()
        sticker[~own, 3] = 0
        save_cropped(Image.fromarray(sticker, "RGBA"), out_dir / f"{name}.png")


def main() -> None:
    args = sys.argv[1:]
    if len(args) >= 4 and args[0] == "--split":
        split_sheet(Path(args[1]), Path(args[2]), args[3:])
    elif args and len(args) % 2 == 0 and not args[0].startswith("--"):
        for src, dst in zip(args[::2], args[1::2]):
            save_cropped(remove_background(Path(src)), Path(dst))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
