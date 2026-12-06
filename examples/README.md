# 示例

- `cast-sheet.jpg`：三个原创人物（小萤 / 先生 / 婆婆）× 8 种表情与漫符。写 film.js 时照着挑。
- `ep00-correlation/film.js`：参考片「相关不等于因果」，约 25 秒、13 拍、横竖屏通用。**新片从复制它开始。**
- `ep00-correlation/contact-sheet-16x9.jpg` / `-9x16.jpg`：check.mjs 出的联系表（每拍最后一帧），也就是「合格成品」长什么样。

重新出片：

```sh
node scripts/build.mjs  --story examples/ep00-correlation/film.js --out out/ep00.html
node scripts/check.mjs  --html out/ep00.html --out out/check
node scripts/render.mjs --html out/ep00.html --out out/ep00.mp4
```

竖屏：浏览器打开 `out/ep00.html?aspect=9:16`；出竖屏 MP4 时把 film.js 第一行的 `'16:9'` 改成 `'9:16'` 再 build。
