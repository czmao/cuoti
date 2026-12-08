# 数据结构（版本 3）

IndexedDB 数据库名 `cuoti`。时间为 ISO 字符串。

## 原始层（事实，AI 不改写）
- photos 原照片：id, data(原文件内容), createdAt。只能新增，不能覆盖
- questions 原题：id, photoId, text, studentAnswer, source(manual|photo), createdAt, deletedAt(软删除),
  history[旧版本：人工改过时保留]
  - 拍照录入的 text 是 AI 抄录、经人工核对的文字；以照片为准
- attempts 作答结果：id(practiceId_itemId), practiceId, itemId, subject, point, correct, createdAt
  - 同一道题再次做错时记一条：questionId, photoId, correct=false（不新增原题）

## 分析层（可删除、可用新模型重做）
- analyses：id(同原题 id), subject, point, correctAnswer, by(ai|user), model, updatedAt
- practices：id, subject, createdAt, model, mistakeIds(依据的原题), items[{id, question, answer, point}]

- taxonomy 分类：id(科目), alias{原名称:归并名}, category{知识点:大类}。读取时套用，不改原记录

重做分析时只覆盖 analyses，建议跳过 by=user 的记录。

## 备份格式
.jsonl 文件：第一行是版本信息，之后每行 {store, value}。

## 以后扩展
- 新增可选字段：直接加，读取时给默认值
- 新增表或改字段含义：db.js 里 SCHEMA 加 1，写新的 MIGRATIONS 步骤，表名加入 RAW 或 DERIVED
- 旧备份导入新版本时，在 restore 里做同样的转换
- 路径规则：改 path.js（考试占比、遗忘时间、每题用时）
- 版本 2 的 mistakes、images 表保留在设备上作后备，不再使用
