# 棱塔 · 学生管理系统

[打开在线演示](https://ling-124.github.io/prism-student-manager/) · [罗德岛主题](https://ling-124.github.io/prism-student-manager/?theme=rhodes) · [终末地主题](https://ling-124.github.io/prism-student-manager/?theme=endfield)

这是学生管理系统的浏览器演示版。包含学生、班级、专业、系别、学会、参与记录六个管理页面，以及学会人数和系人数核对两个统计页面。可搜索、组合筛选、排序和导出 CSV。

## 快速体验

1. 在「学生档案」搜索 S009，把该学生从 240501 班转入 260101 班。
2. 打开「班级管理」，查看两个班的人数变化。进入「系人数核对」，检查通信工程和计算机科学与技术两个系的人数。
3. 在「参与记录」中为 S004 选择书法学会 A03，输入 2021 年会看到成立年份提示。改成 2022 年即可保存，再到「学会人数」查看新增的成员。
4. 回到「学会管理」，尝试把 A03 的成立年份改成 2023 年。系统会提示现有成员最早在 2022 年入会。
5. 点击顶部「重置」并确认，即可恢复初始样例。主题和角色偏好会保留。

## 数据与运行方式

所有样例均为虚构数据。演示版由 GitHub Pages 提供静态文件，在浏览器内模拟关联约束、级联更新和统计逻辑，不连接学校或个人数据库。修改只保存在当前浏览器，其他设备不会同步。禁用本地存储时，刷新页面会丢失修改。请勿录入真实个人信息。

本地预览可在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，然后访问 http://127.0.0.1:8000/ 。

## 素材

[罗德岛主题](themes/rhodes/ATTRIBUTION.md) · [终末地主题](themes/endfield/ATTRIBUTION.md) · [Lucide](lucide-license.txt) · [Barlow Condensed](fonts/barlow-condensed-LICENSE.txt) · [IBM Plex Mono](fonts/ibm-plex-mono-LICENSE.txt)

本项目为非官方课程演示。角色、标识与相关美术归原权利人所有。
