# API 配置指南

本文档详细说明如何配置计算美学评价系统的 AI 服务。

---

## 目录

- [配置概述](#配置概述)
- [获取智谱 API Key](#获取智谱-api-key)
- [配置步骤](#配置步骤)
- [配置文件说明](#配置文件说明)
- [验证配置](#验证配置)
- [常见问题](#常见问题)

---

## 配置概述

本系统使用智谱 AI 的视觉语言模型（GLM-4V）进行图像分析和美学评价。在使用前，需要配置有效的 API Key。

### 支持的 AI 服务

| 服务商 | 模型 | 说明 |
|--------|------|------|
| 智谱 AI | GLM-4V-Flash | 免费视觉模型，推荐使用 |
| 智谱 AI | GLM-4V | 高级视觉模型，需付费 |

---

## 获取智谱 API Key

### 步骤一：注册账号

1. 访问智谱 AI 开放平台：https://open.bigmodel.cn/
2. 点击右上角"注册/登录"
3. 完成账号注册（支持手机号、微信登录）

### 步骤二：创建 API Key

1. 登录后进入控制台
2. 点击左侧菜单"API Keys"
3. 点击"创建新的 API Key"
4. 复制生成的 API Key

> ⚠️ **重要**：API Key 只显示一次，请务必保存好！

### 步骤三：查看额度

新用户可获得免费额度：
- 登录控制台查看"资源包"或"余额"
- 免费额度足够日常测试使用

---

## 配置步骤

### 方法一：项目目录配置（推荐）

在项目根目录创建配置文件：

```bash
# 进入项目目录
cd /your-project-path

# 创建配置文件
touch .z-ai-config
```

编辑 `.z-ai-config` 文件，添加以下内容：

```json
{
  "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
  "apiKey": "your-api-key-here",
  "token": "your-api-key-here"
}
```

> 💡 **提示**：将 `your-api-key-here` 替换为您的实际 API Key

### 方法二：用户主目录配置

配置文件可放置在用户主目录，对所有项目生效：

```bash
# 创建配置文件
touch ~/.z-ai-config

# 编辑文件
nano ~/.z-ai-config
```

配置内容同上。

### 方法三：系统目录配置

适用于多用户系统：

```bash
# 需要管理员权限
sudo touch /etc/.z-ai-config
sudo nano /etc/.z-ai-config
```

---

## 配置文件说明

### 配置项详解

```json
{
  "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
  "apiKey": "your-api-key-here",
  "token": "your-api-key-here"
}
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `baseUrl` | ✅ | API 服务地址，智谱 AI 固定为上述值 |
| `apiKey` | ✅ | 您的 API Key |
| `token` | ✅ | 与 apiKey 相同即可 |

### 配置文件优先级

系统按以下顺序查找配置文件，使用第一个找到的：

1. **项目目录**：`./.z-ai-config`（优先级最高）
2. **用户主目录**：`~/.z-ai-config`
3. **系统目录**：`/etc/.z-ai-config`

### 安全建议

- ✅ 将 `.z-ai-config` 添加到 `.gitignore`
- ✅ 不要在代码中硬编码 API Key
- ✅ 定期更换 API Key
- ❌ 不要将配置文件提交到代码仓库

---

## 验证配置

### 方法一：命令行测试

```bash
# 测试 API 连接
curl -s -X POST "https://open.bigmodel.cn/api/paas/v4/chat/completions" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "glm-4v-flash",
    "messages": [
      {
        "role": "user",
        "content": [
          { "type": "text", "text": "你好" }
        ]
      }
    ]
  }'
```

成功响应示例：
```json
{"choices":[{"message":{"content":"你好！有什么我可以帮助你的吗？"}}]}
```

### 方法二：应用内测试

1. 启动应用程序
2. 上传任意图片
3. 点击"开始美学评价"
4. 观察是否能正常返回结果

---

## 常见问题

### Q1: 提示 "API request failed with status 401"

**原因**：API Key 无效或未配置

**解决方案**：
1. 检查 `.z-ai-config` 文件是否存在
2. 确认 API Key 格式正确
3. 验证 API Key 是否有效（未过期、有余额）

### Q2: 提示 "Configuration file not found"

**原因**：配置文件不存在

**解决方案**：
按照上述步骤创建配置文件

### Q3: 提示 "API request failed with status 429"

**原因**：请求频率超限

**解决方案**：
1. 等待几秒后重试
2. 检查账户余额是否充足
3. 升级账户套餐

### Q4: 如何查看 API 使用情况？

1. 登录智谱 AI 控制台
2. 查看"用量统计"或"账单中心"
3. 了解 API 调用次数和费用

### Q5: 配置后仍报错？

**排查步骤**：

1. 确认配置文件路径正确
```bash
# 检查项目目录配置
cat ./.z-ai-config

# 检查主目录配置
cat ~/.z-ai-config
```

2. 验证 JSON 格式正确
```bash
# 验证 JSON 格式
cat .z-ai-config | python -m json.tool
```

3. 重启应用程序
```bash
# 重启开发服务器
# 按 Ctrl+C 停止，然后重新运行
bun run dev
```

---

## 费用说明

### GLM-4V-Flash 模型（推荐）

- **价格**：免费
- **额度**：新用户赠送大量免费 tokens
- **适用**：日常测试、学习使用

### GLM-4V 模型

- **价格**：按 tokens 计费
- **适用**：生产环境、大规模使用

详细价格请查看智谱 AI 官方定价页面。

---

## 技术支持

如果遇到无法解决的问题：

1. 查看智谱 AI 官方文档
2. 联系智谱 AI 客服
3. 提交 Issue 反馈

---

**配置完成后，即可开始使用美学评价功能！** 🎉
