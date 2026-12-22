# 数据结构

IndexedDB 数据库名 `cuoti`，当前版本 8。时间为 ISO 字符串。

## 主帐号

- `profiles` 保存帐号资料 `{id, nickname, avatar, avatarFrame?}`。目前只有 `admin`，`id` 固定，昵称和头像可在页面顶部的资料编辑页修改。
- `avatar` 为默认猫头 `cat`、旧版表情或 JPEG Data URL。新选头像保存压缩后的整张图，最长边 640 像素。`avatarFrame` 的 `x`、`y`、`width`、`height` 用图片比例记录显示选区。旧版头像按已保存的图片显示，旧版默认笑脸读取为猫头。
- 原题、作答、分析、练习和分类均归属 `accountId: 'admin'`。旧记录没有归属字段时，读取和恢复时归入主帐号。

## 原始层（事实，AI 不改写）
- questions 原题：id, text, studentAnswer, source(manual|photo), createdAt, deletedAt(软删除), diagrams?(题目配图),
  history[旧版本人工修改记录]
  - 新题由照片识别。整页照片只在识别和核对期间使用，保存题目文字和核对后保留的配图。
  - `diagrams` 最多 4 张，只裁剪解题所需的区域。最长边为 800 像素，使用 PNG、WebP 或 JPEG，删除原题时移除配图。
  - 已保存的题目只可删除。旧版手动录入和历史修改记录仍可读取和恢复
- attempts 作答结果：id(practiceId_itemId), practiceId, itemId, subject, point, questionIds?(关联的原题 ID), correct, createdAt
  - 新作答的 `pendingSettlement` 为 `true`，点「结算练习」后将当前科目的待结算标记改为 `false`。旧记录缺少该字段时视为已结算。
  - 同一道题再次做错时记一条：questionId, correct=false（不新增原题）
  - 更正对错时更新同一条作答及其小鱼干贡献。已结算结果在再次结算前由 `settledCorrect` 保留，改回已结算结果时取消待结算。删除练习错题后只留带 `deletedAt` 的记录标记，这次作答退出历史、鱼干和掌握状态计算。
  - 练习结果的 `fishPeriod` 对应小鱼干结算期，旧记录默认为第 0 期。

## 分析层（可删除、可用新模型重做）
- analyses：id(同原题 id), subject, category(按题目内容分的大类), point(具体知识点), tags(内容标签), level(原题分级), starred(原题星标), correctAnswer, pitfall?(易错点，可空), by(ai|user), model, updatedAt
- practices：id, subject, createdAt, model, harder?(是否开启挑战，旧记录默认为普通难度), mistakeIds(参考的原题), items[{id, question, point, questionIds?, shortAnswer?, process?, answeredOnce?}]。`answeredOnce` 标记已做过的题，删除练习错题记录时保留此标记。出题查重也用旧作答记录关联历史题面。旧版 `answer` 字段用于读取历史答案。

- taxonomy 分类：id(帐号 ID 与科目的组合), subject, alias{原名称:归并名}, category{知识点:大类}。读取时套用，不改原记录。

重做分析时只覆盖 analyses，建议跳过 by=user 的记录。

练习状态根据每道原题已结算的关联作答计算。普通和低优先级原题做对一次即掌握，最高优先级需连续做对两次。后续出题跳过已掌握的原题，相关练习做错时连续正确数清零。没有关联原题 ID 的旧练习按同科目、同知识点归入当时已加入的原题。

原题默认中级。结算时，关联练习累计做错两次的原题自动升到最高级。重复上传原题的记录不计入练习错题次数，改级仍可手动操作。

每组最多出 4 道，参考最近加入的最多 8 道可练错题。同一时间加入的题按分级、薄弱程度排序，生成题数也不会超过参考错题的数量。

## GitHub 备份

- `rewards` 保存小鱼干和好感度 `{id: 'fish', period, spent, affection, settlementBonus}`。本期练习做对加 1、做错扣 1。结算时每道首次达到 PASS 的原题让 `settlementBonus` 加 1，并在分析记录写入 `passedOnce`。每喂一次猫，`spent` 加 1，`affection` 加 5。余额为负时清零会开启新的一期，结算奖励归零，保留首次通过标记、好感度和历史作答。
- 备份包括帐号资料、原题、作答结果、分析、练习、分类、小鱼干和好感度。JSONL 第一行含帐号资料和版本信息，之后每行是 `{store, value}`。备份格式仍为版本 7，分类的备份主键仍用科目，恢复时转换成本地的帐号分类主键。
- 上传先合并 GitHub 上已有的备份，恢复按主键合并到本地。冲突主要以记录时间选择版本，练习题明细与分类字段也各自合并。鱼干期数取较新的一期，同期累计计数与跨期好感度取较大的已记录值，避免把重复快照相加。
- `admin` 固定使用 `czmao/cuoti` 的 `cuoti-backup` 分支下的 `backups/admin.jsonl`。可配置的备份位置、AI 接口配置和 GitHub 令牌按帐号存于当前浏览器的 `localStorage`。
- 写入需要对所填仓库有 `Contents: Read and write` 权限的细粒度 GitHub 令牌。公开备份可直接读取。备份含头像图片、头像显示选区和题目配图，不含凭据或错题整页照片。

## 以后扩展
- 新增可选字段：直接加，读取时给默认值
- 新增表或改字段含义：db.js 里 SCHEMA 加 1，写新的 MIGRATIONS 步骤，表名加入 RAW 或 DERIVED
- 新版本从 GitHub 恢复旧格式备份时，在 restore 里做同样的转换
- 路径规则：改 path.js（考试占比、遗忘时间、每题用时）
- 旧设备上的照片表保留在原设备，从版本 4 起应用不再读取、写入或备份它们。恢复旧格式备份时只恢复文字数据。
