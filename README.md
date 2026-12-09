# 错题复习

一个面向 iPad 的错题本。页面由 GitHub Pages 托管，错题和练习数据保存在当前浏览器的 IndexedDB 中。 [打开错题本](https://czmao.github.io/cuoti/)

## 录入和复习

1. 在错题本点「拍照」或「从相册选」。核对页逐条显示识别出的文字，默认勾选可保存的题。点「查看原图」可对照照片，iPad 横屏时原图和题目并排显示。
2. 核对题目、答案和科目，按需调整大类、知识点和标签，再勾选保存。几何图等必要配图会裁成小图，并淡化纸面阴影和浅污渍。核对时可移除配图。
3. 原题可以分级、标星或删除。「出题」打开难度相同的最近一组，首次出题或切换难度时会生成练习。默认普通难度，开启「挑战」后出较难题。点「换一组」可重新出题，每组最多 4 道。点「看答案」一次查看本组简短答案，点单题的「看过程」展开该题过程。普通和低优先级原题的关联练习做对 1 次即掌握，最高优先级需连续做对 2 次。练习错题历史支持分组查看和删除。
4. 练习做对一题得一条小鱼干，做错扣一条，余额为负时可以手动清零。小猫浮窗默认在右上角，可以拖动。点鱼形饼干喂猫，每次消耗一条并获得 5 点好感度。猫头动效由 DeskHelper 的三维头部模型投影成帧。

通过页面右上角的齿轮进入「设置」，保存 DeepSeek API Key 后即可使用识别和出题功能。DeepSeek 默认使用 `deepseek-flash`。点旁边的头像可进入帐号资料。在资料页点头像选图，再拖动和缩放圆形选区。支持 20 MB 以内的 JPG、PNG、WebP 和浏览器能读取的 HEIC/HEIF 图片。

## GitHub 备份

- `admin` 使用固定备份位置 `czmao/cuoti` 仓库、`cuoti-backup` 分支下的 `backups/admin.jsonl`，可在「设置 → GitHub 备份」查看。
- 在 GitHub 创建细粒度个人访问令牌，仓库范围选备份仓库，权限设置为 **Contents → Read and write**，然后在页面保存令牌。 [创建令牌](https://github.com/settings/personal-access-tokens/new)
- 点「备份到 GitHub」会保存错题、分类、练习和帐号资料。公开仓库的备份可公开读取。备份包含裁剪后的头像和题目配图，不含整页照片、API Key 或令牌。
- 换设备时点「从 GitHub 恢复」。恢复会覆盖当前帐号在此浏览器上的错题和帐号资料，读取公开备份无需令牌。

## 本地预览

在仓库目录运行以下命令，然后 [打开本地页面](http://127.0.0.1:8765/)。

```sh
python -m http.server 8765 --bind 127.0.0.1
```

数据表和备份格式见 [DATA.md](DATA.md)。

猫头动画由 [WebPetExport.cs](tools/WebPetExport.cs) 与 DeskHelper 的 `PetProjection.cs`、`ExportAssets.cs`、`SleepFlower.cs` 一起编译生成。输出是网页使用的 20 帧横排 `pet-feed.png`。
