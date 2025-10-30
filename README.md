# 发票识别转Excel

一个基于Next.js和Tesseract.js的纯前端发票OCR识别工具，支持批量识别发票并导出为Excel文件。

## ✨ 功能特点

- 📤 **批量上传**：支持最多10张发票同时上传
- 📄 **多格式支持**：支持JPG、PNG、PDF格式
- 🔍 **OCR识别**：使用Tesseract.js进行中英文混合识别
- 📊 **Excel导出**：自动生成包含完整发票信息的Excel文件
- 📈 **进度展示**：实时显示识别进度和结果
- 🔒 **数据安全**：纯前端处理，数据不上传服务器
- 🎨 **现代UI**：基于shadcn/ui的精美界面

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000) 查看应用

### 生产构建

```bash
npm run build
```

## 📋 使用说明

1. **上传发票**
   - 点击上传区域或拖拽发票文件
   - 支持JPG、PNG、PDF格式
   - 最多可上传10张发票

2. **开始识别**
   - 点击"开始识别"按钮
   - 等待OCR识别完成
   - 查看实时进度和结果

3. **导出Excel**
   - 识别完成后点击"导出Excel"
   - 下载包含所有发票信息的Excel文件
   - Excel包含发票代码、号码、金额、税额等完整信息

## 🛠️ 技术栈

- **框架**：Next.js 16 (App Router + SSG)
- **UI组件**：shadcn/ui + Tailwind CSS 4
- **OCR引擎**：Tesseract.js (中英文识别)
- **PDF处理**：pdfjs-dist
- **Excel生成**：xlsx (SheetJS)
- **状态管理**：Zustand
- **文件上传**：react-dropzone
- **语言**：TypeScript

## 📁 项目结构

```
src/
├── app/                    # Next.js App Router页面
│   ├── layout.tsx         # 根布局
│   ├── page.tsx           # 主页面
│   └── globals.css        # 全局样式
├── components/            # React组件
│   ├── ui/               # shadcn/ui基础组件
│   ├── FileUploader.tsx  # 文件上传组件
│   └── ProcessProgress.tsx # 进度展示组件
├── lib/                   # 核心功能库
│   ├── ocr/              # OCR相关
│   │   ├── tesseract.ts  # Tesseract配置
│   │   ├── pdf-processor.ts # PDF处理
│   │   └── image-processor.ts # 图片预处理
│   ├── excel/            # Excel生成
│   │   └── generator.ts
│   ├── parsers/          # 数据解析
│   │   └── invoice-parser.ts
│   └── utils.ts          # 工具函数
├── store/                 # 状态管理
│   └── invoice-store.ts
└── types/                 # TypeScript类型
    └── invoice.ts
```

## 🔧 配置说明

### Tesseract训练数据

项目使用CDN加载Tesseract训练数据：
- 中文简体：`chi_sim.traineddata`
- 英文：`eng.traineddata`

### Excel字段

导出的Excel包含以下字段：
- 序号
- 发票代码
- 发票号码
- 开票日期
- 购买方名称/税号
- 销售方名称/税号
- 金额/税额/价税合计
- 校验码
- 备注
- 识别置信度

## 🌟 特色功能

### 智能识别

- 自动识别发票类型
- 多语言混合识别（中英文）
- 容错处理（识别失败自动跳过）
- 置信度评分

### 批量处理

- 串行处理避免浏览器崩溃
- 实时进度反馈
- 错误日志收集
- PDF多页支持

### 数据安全

- 100%前端处理
- 数据不上传服务器
- 可离线使用（构建后）

## 📦 部署

### 静态导出

项目配置为静态导出模式（SSG），可部署到任何静态托管平台：

```bash
npm run build
```

构建产物在`out/`目录，可直接部署到：
- Vercel
- Netlify
- GitHub Pages
- 任何静态文件服务器

## ⚠️ 注意事项

1. **识别准确度**
   - 发票图片清晰度越高，识别率越高
   - 建议使用300DPI以上的扫描件
   - 支持多次识别以提高准确度

2. **浏览器兼容性**
   - 需要现代浏览器（支持Web Worker和File API）
   - 推荐Chrome、Firefox、Safari最新版本

3. **性能建议**
   - 单次处理不超过10张发票
   - 大文件（>5MB）可能影响处理速度
   - PDF建议不超过20页

## 📝 许可证

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📧 联系方式

如有问题或建议，欢迎提交Issue。
