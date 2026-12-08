# 错题复习

一个面向 iPad 的错题本。页面由 GitHub Pages 托管，错题和练习数据保存在当前浏览器的 IndexedDB 中。 [打开错题本](https://czmao.github.io/cuoti/)

## 录入和复习

1. 在错题本点「拍照」或「从相册选」。iPad 横屏时，核对页会把照片和识别结果并排显示。
2. 核对题目、答案和科目，按需调整大类、知识点和标签，再勾选保存。保存的是错题数据，照片只在识别和核对期间使用。
3. 原题可以分级、标星或删除。练习题只记录对错，同一知识点连续做对 3 次后会从后续出题范围移除。做错的练习可在「练习错题历史」中查看和删除。
4. 练习做对一题得一条小鱼干，做错扣一条，余额为负时可以手动清零。把小鱼干拖给小猫或点鱼干喂食，每次消耗一条并获得 5 点好感度。猫头动效由 DeskHelper 的三维头部模型投影成帧。

在「设置」里保存 DeepSeek API Key 后即可使用识别和出题功能。DeepSeek 默认使用 `deepseek-flash`。页面右上角可修改主帐号 `admin` 的昵称和头像。

## GitHub 备份

- 在 GitHub 创建细粒度个人访问令牌，仓库范围只选 `czmao/cuoti`，权限设置为 **Contents → Read and write**。到错题本的「设置 → GitHub 备份」保存令牌。 [创建令牌](https://github.com/settings/personal-access-tokens/new)
- 点「备份到 GitHub」，会把错题、分类、练习历史和帐号资料写到 `cuoti-backup` 分支的 `backups/admin.jsonl`。该仓库是公开的，备份为明文，文件不含照片、API Key 或令牌。
- 换设备时点「从 GitHub 恢复」即可。恢复会覆盖当前浏览器的数据，读取公开备份无需令牌。

## 本地预览

在仓库目录运行以下命令，然后 [打开本地页面](http://127.0.0.1:8765/)。

```sh
python -m http.server 8765 --bind 127.0.0.1
```

数据表和备份格式见 [DATA.md](DATA.md)。

猫头动画由 [WebPetExport.cs](tools/WebPetExport.cs) 与 DeskHelper 的 `PetProjection.cs`、`ExportAssets.cs`、`SleepFlower.cs` 一起编译生成。输出是网页使用的 20 帧横排 `pet-feed.png`。
