# Shade Studio Shopify 主题

这是可直接放在 GitHub 仓库根目录的 Shopify Online Store 2.0 主题。首页是昼夜展厅，两张展厅照片和动画所需文件都随主题交付。商品页、系列页、搜索和购物车使用 Shopify 官方 Dawn 16.2.0。连接 Shopify 后，主题由 Shopify 渲染，无需在仓库中运行构建命令。

## 上传到 GitHub

在 GitHub 创建一个自己的仓库。上传本文件夹**里面的内容**，让仓库根目录直接看到 `assets/`、`config/`、`layout/`、`locales/`、`sections/`、`snippets/` 和 `templates/`。其中 `layout/theme.liquid` 的路径要保持原样。

主题包含几百个文件，使用 GitHub Desktop 或本地 Git 可以一次提交。也可以通过 GitHub 网页分批上传，每次最多 100 个文件，并保留各文件的相对路径。[GitHub 文件上传说明](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

## 在 Shopify 后台连接

1. 打开 **在线商店 → 主题 → 添加主题 → 从 GitHub 连接**。
2. 授权 Shopify 的 GitHub 应用读取你的主题仓库，选择仓库和分支，例如 `main`。
3. 在主题库打开该主题的预览或自定义。首页的 **Shade Studio showroom** 可以更换两张展厅图、标题、默认昼夜和商品系列。两张内置展厅照片会在对应图片设置为空时显示。
4. 在 Shopify 建好商品并归入一个系列，再在展厅区块的 **Shopify lampshade collection** 中选择该系列。已选系列中的商品会以后台商品图、价格和链接显示。未选系列时，目录提供十款既有灯罩的图片预览。

主题连接后，Shopify 后台保存的主题改动也会同步到所选 GitHub 分支。[Shopify GitHub 集成说明](https://shopify.dev/docs/storefronts/themes/tools/github)

## 文件位置

- `sections/shade-showroom.liquid` 是首页区块及其设置。
- `assets/shade-showroom.css`、`assets/shade-showroom.js` 控制展厅布局和雾效。
- `assets/showroom-morning.jpg`、`assets/showroom-night.jpg` 是两张内置展厅照片。
- Dawn 的许可证在 `LICENSE.md`，Instrument Sans 的许可证在 `INSTRUMENT-SANS-LICENSE.txt`。
