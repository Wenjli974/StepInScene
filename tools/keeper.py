"""从市场背景图里把店主抠出来，做成和其他角色一样的白边贴纸。

用法:
    python tools/keeper.py

店主画在背景图的摊位里，身后是米色的挡板。做法: 从裁剪框边缘出发、不越过轮廓线
能走到的地方算背景（脸和手与挡板颜色接近，不能按颜色分）；抠完以后在外面补一圈白边。
图片最下面一条是柜台的木头，没有去掉：在 3D 场景里这一条正好藏在柜台后面。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/art/fruit/bg-market.jpg"
DST = ROOT / "public/art/fruit/keeper.png"

BOX = (935, 228, 1196, 458)  # 店主在背景图里的位置 (左, 上, 右, 下)
SCALE = 4
EDGE_BLUR = 1.5  # 找轮廓线之前先模糊一点，免得把纸纹当成线
EDGE_THRESHOLD = 13  # 颜色变化比它快的地方算轮廓线
SEAL = 7  # 把轮廓线加粗这么多像素，堵住线条上的小缺口
# 草帽顶和挡板之间几乎没有线，只能按颜色分：草帽比亮处的挡板浓，比阴影里的挡板亮
STRAW_SATURATION = 0.585
STRAW_BRIGHT_SATURATION = 0.50
STRAW_BRIGHTNESS = 238
BORDER = 9  # 白边宽度（放大后的像素）
COUNTER_TOP = 0.89  # 柜台上沿在裁剪框高度里的比例，下面的木头不参与抠图


def main() -> None:
    crop = Image.open(SRC).convert("RGB").crop(BOX)
    big = crop.resize((crop.width * SCALE, crop.height * SCALE), Image.LANCZOS)
    rgb = np.asarray(big).astype(np.float32)
    height, width = rgb.shape[:2]
    counter_row = int(height * COUNTER_TOP)

    # 挡板有明有暗，店主的脸和手又和它颜色接近，所以不按颜色分，按轮廓线分：
    # 从裁剪框的上、左、右三条边出发，不越过轮廓线能走到的地方就是挡板
    smooth = ndimage.gaussian_filter(rgb, sigma=(EDGE_BLUR, EDGE_BLUR, 0))
    slope = np.sqrt(
        sum(ndimage.sobel(smooth[..., c], axis=a) ** 2 for c in range(3) for a in (0, 1))
    ) / 8
    brightest = smooth.max(axis=2)
    saturation = (brightest - smooth.min(axis=2)) / np.maximum(brightest, 1)
    straw = (saturation > STRAW_SATURATION) | (
        (saturation > STRAW_BRIGHT_SATURATION) & (brightest > STRAW_BRIGHTNESS)
    )
    edges = (slope > EDGE_THRESHOLD) | ndimage.binary_opening(straw, iterations=3)
    walls = ndimage.binary_dilation(edges, iterations=SEAL)
    walls[counter_row:] = True
    labels, _ = ndimage.label(~walls)
    edge_labels = np.unique(
        np.concatenate([labels[0, :], labels[:counter_row, 0], labels[:counter_row, -1]])
    )
    background = np.isin(labels, edge_labels[edge_labels > 0])
    # 刚才为了堵缺口退开了一圈，现在贴回到轮廓线上
    open_area = ~edges
    open_area[counter_row:] = False
    background = ndimage.binary_dilation(background, iterations=SEAL + 1, mask=open_area)
    filled = ndimage.binary_fill_holes(~background)
    # 摊位的柱子、遮阳棚等边角也被线围着：留下最大的一块（店主）即可
    parts, count = ndimage.label(filled)
    sizes = ndimage.sum(filled, parts, range(1, count + 1))
    figure = parts == (int(np.argmax(sizes)) + 1)
    figure = ndimage.binary_opening(figure, iterations=2)
    # 柜台那一条只留店主身体正下方的部分
    columns = np.flatnonzero(figure[:counter_row].any(axis=0))
    figure[counter_row:, : columns[0]] = False
    figure[counter_row:, columns[-1] + 1 :] = False

    alpha = Image.fromarray((figure * 255).astype(np.uint8), "L")
    outline = alpha.filter(ImageFilter.MaxFilter(2 * BORDER + 1))
    sticker = Image.new("RGB", big.size, (255, 255, 255))
    sticker.paste(big, mask=alpha.filter(ImageFilter.GaussianBlur(1.2)))
    sticker.putalpha(outline.filter(ImageFilter.GaussianBlur(1.0)))

    left, top, right, bottom = outline.getbbox()
    result = sticker.crop((left, top, right, bottom))
    result.save(DST)
    hidden = (bottom - counter_row) / (bottom - top)
    print(f"{DST.name} {result.size} counter strip = bottom {hidden:.1%}")


if __name__ == "__main__":
    main()
