# MCP MySQL

一个基于 Model Context Protocol (MCP) 的 MySQL 数据库操作服务器，支持查询、DDL、插入和更新功能。

## ✨ 功能特性

- 🔍 **查询数据** - 执行 SELECT 查询
- 🏗️ **DDL 操作** - 支持 CREATE、ALTER、DROP 等表结构操作
- ➕ **插入数据** - INSERT 操作
- ✏️ **更新数据** - UPDATE 操作
- 🔒 **参数化查询** - 防止 SQL 注入
- 🎯 **连接池管理** - 高性能数据库连接
- 👥 **多用户独立** - 每个人连接自己的数据库

## 🚀 快速开始

在 Cursor 中使用本服务需要 Node.js 22 或更高版本。以下两种启动方式任选其一。

### 方式一：通过 npx 启动（推荐）

Cursor 可以通过 `npx` 直接运行 npm 上的 [mcp-mysql-y](https://www.npmjs.com/package/mcp-mysql-y)，无需下载源码或手动编译。

打开 Cursor 的全局配置文件 `~/.cursor/mcp.json`，填入以下配置。如果已有其他 MCP 服务，只需将 `mcp-mysql` 条目添加到现有的 `mcpServers` 中。

```json
{
  "mcpServers": {
    "mcp-mysql": {
      "command": "npx",
      "args": ["-y", "mcp-mysql-y"],
      "env": {
        "MYSQL_HOST": "localhost",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "mcp_user",
        "MYSQL_PASSWORD": "your_password",
        "MYSQL_DATABASE": "your_database"
      }
    }
  }
}
```

将 `env` 中的示例值替换为实际连接信息。连接远程数据库时，将 `MYSQL_HOST` 改为数据库的域名或 IP 地址。建议使用权限受限的专用账号，不要分享包含真实密码的配置文件。

保存后重启 Cursor，即可在对话中尝试“请列出当前数据库中的所有表”。

### 方式二：从本地源码启动

#### 1. 安装依赖并编译（一次性）

将下文中的 `{项目路径}` 替换为项目根目录的绝对路径。

```bash
cd "{项目路径}"
npm install
npm run build
```

#### 2. 配置 Cursor

编辑 Cursor 的 MCP 配置文件（`~/.cursor/mcp.json`）：

**本地数据库：**

```json
{
  "mcpServers": {
    "mcp-mysql": {
      "command": "node",
      "args": ["{项目路径}/build/index.js"],
      "env": {
        "MYSQL_HOST": "localhost",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "root",
        "MYSQL_PASSWORD": "your_password",
        "MYSQL_DATABASE": "your_database"
      }
    }
  }
}
```

**远程数据库（IP/域名/云数据库）：**

```json
{
  "mcpServers": {
    "mcp-mysql": {
      "command": "node",
      "args": ["{项目路径}/build/index.js"],
      "env": {
        "MYSQL_HOST": "192.168.1.100",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "remote_user",
        "MYSQL_PASSWORD": "remote_password",
        "MYSQL_DATABASE": "remote_database"
      }
    }
  }
}
```

**切换数据库：** 只需修改 `env` 中的配置，保存后重启 Cursor。

#### 3. 重启 Cursor

完全退出（`Cmd + Q`）并重新打开 Cursor。

### 开始使用

在对话中使用自然语言操作数据库：

```
请查询 users 表中所有数据
请帮我创建一张 users_archive 表，字段包含 id、name、created_at
请在 products 表中添加产品：名称"iPhone"，价格5999
请将 id 为 1 的用户年龄更新为 30 岁
```

### ✨ 即开即停特性

MCP 采用 stdio 模式，**自动管理进程**：
- ✅ Cursor 打开时自动启动
- ✅ Cursor 关闭时自动停止
- ✅ 不使用时不占用资源
- ✅ 无需手动管理进程

**完全无需担心资源占用或泄露！**

---



## 📤 分享给朋友

如果你想分享这个工具给朋友，让他们也能使用（连接各自的数据库）：

### 1. 打包项目

```bash
tar -czf mcp-mysql.tar.gz mcp-mysql/
```

### 2. 发送给朋友

将 `mcp-mysql.tar.gz` 发送给朋友。

### 3. 朋友使用步骤

```bash
# 解压
tar -xzf mcp-mysql.tar.gz
cd mcp-mysql

# 安装依赖并编译
npm install
npm run build

# 配置自己的数据库（参考上面步骤 2）
# 编辑配置文件，填写自己的数据库信息
```

这样每个人都连接自己的数据库，互不干扰！🎉

## 🛠️ 可用工具

部署成功后，可以使用以下三个 MCP 工具：

### mysql_query - 查询数据 / DDL 操作

执行 SQL 查询语句或 DDL 语句。

**参数：**
- `sql` (必填): SQL 语句
- `params` (可选): 参数数组，用于参数化查询

**示例：**

```javascript
// 查询所有用户
{
  "sql": "SELECT * FROM users"
}

// 带参数的查询
{
  "sql": "SELECT * FROM users WHERE id = ?",
  "params": [1]
}

// 创建表（DDL）
{
  "sql": "CREATE TABLE IF NOT EXISTS users_archive (id BIGINT PRIMARY KEY, name VARCHAR(100), created_at DATETIME)"
}
```

### mysql_insert - 插入数据

向指定表插入新记录。

**参数：**
- `table` (必填): 表名
- `data` (必填): 要插入的数据对象

**示例：**

```javascript
{
  "table": "users",
  "data": {
    "name": "张三",
    "email": "zhangsan@example.com",
    "age": 25
  }
}
```

**返回：**
```json
{
  "success": true,
  "insertId": 123,
  "affectedRows": 1,
  "message": "成功插入 1 行数据"
}
```

### mysql_update - 更新数据

根据条件更新现有记录。

**参数：**
- `table` (必填): 表名
- `data` (必填): 要更新的数据对象
- `where` (必填): WHERE 条件语句
- `whereParams` (可选): WHERE 条件的参数数组

**示例：**

```javascript
{
  "table": "users",
  "data": {
    "age": 26
  },
  "where": "id = ?",
  "whereParams": [1]
}
```

**返回：**
```json
{
  "success": true,
  "affectedRows": 1,
  "changedRows": 1,
  "message": "成功更新 1 行数据"
}
```

## 💬 使用示例

在 Claude Desktop 或 Cursor 中，直接用自然语言：

```
# 查询
请查询 users 表中所有用户

# DDL
请帮我创建一张 audit_logs 表，包含 id、action、created_at 字段

# 插入
请在 products 表中添加一个新产品：名称是"手机"，价格是2999

# 更新
请将 id 为 1 的用户的邮箱更新为 newemail@example.com

# 复杂查询
请查询 orders 表中状态为已完成且金额大于1000的订单
```

Claude 会自动调用对应的 MCP 工具完成操作。

## ❓ 故障排查

### 工具未显示

1. 检查配置文件 JSON 格式是否正确
2. 使用 npx 时，确认 Cursor 能找到 `npx`，且 `args` 中的包名为 `mcp-mysql-y`
3. 使用本地源码时，确认已执行 `npm run build`，且 `args` 指向编译后的 `build/index.js`
4. 完全重启 Claude Desktop 或 Cursor

### 数据库连接失败

1. **检查 MySQL 是否运行：**
   ```bash
   mysql -h localhost -u root -p
   ```

2. **验证配置文件中的数据库信息：**
   - `MYSQL_HOST` 是否正确
   - `MYSQL_PORT` 是否正确（默认 3306）
   - `MYSQL_USER` 和 `MYSQL_PASSWORD` 是否正确
   - `MYSQL_DATABASE` 是否存在

3. **测试数据库连接：**
   ```bash
   mysql -h localhost -P 3306 -u root -p your_database
   ```

### 工具调用失败

查看错误信息，常见原因：
- SQL 语法错误
- 表不存在
- 字段不存在
- 权限不足

## 🔧 环境变量说明

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `MYSQL_HOST` | 数据库主机地址 | `localhost` |
| `MYSQL_PORT` | 数据库端口 | `3306` |
| `MYSQL_USER` | 数据库用户名 | `root` |
| `MYSQL_PASSWORD` | 数据库密码 | - |
| `MYSQL_DATABASE` | 数据库名称 | - |

## 🔐 安全建议

1. ✅ **不要分享包含密码的配置文件**
2. ✅ **使用强密码**（至少 12 位，包含大小写字母、数字和特殊字符）
3. ✅ **创建专用数据库用户**（不要使用 root）
4. ✅ **授予最小必要权限**
5. ✅ **定期备份数据库**

### 创建专用数据库用户

```sql
-- 连接到 MySQL
mysql -u root -p

-- 创建用户
CREATE USER 'mcp_user'@'localhost' IDENTIFIED BY 'strong_password';

-- 授予权限（最小化原则）
GRANT SELECT, INSERT, UPDATE ON your_database.* TO 'mcp_user'@'localhost';

-- 刷新权限
FLUSH PRIVILEGES;
```

然后在配置文件中使用 `mcp_user` 而不是 `root`。

## 📂 项目结构

```
mcp-mysql/
├── src/
│   └── index.ts              # MCP 服务器代码
├── package.json              # 项目配置
├── tsconfig.json             # TypeScript 配置
├── .gitignore                # Git 忽略文件
└── README.md                 # 本文档
```

## 📖 NPM 脚本

```bash
npm install        # 安装依赖
npm run build      # 编译 TypeScript
npm run dev        # 监听模式编译（开发时使用）
npm pack           # 自动编译并生成 npm 安装包（.tgz）
```

### 打包分发

将 `npm pack` 生成的 `.tgz` 文件发送给使用者。使用者可通过 `npm install -g ./文件名.tgz` 安装，然后将 MCP 配置中的 `command` 改为 `mcp-mysql`，删除 `args`，保留 `env`。

## 🔄 更新应用

当代码更新后：

```bash
git pull           # 拉取最新代码
npm install        # 安装新依赖（如果有）
npm run build      # 重新编译
```

然后重启 Claude Desktop 或 Cursor。

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**快速开始：**

```bash
# 1. 安装并编译
npm install && npm run build

# 2. 配置 Claude Desktop/Cursor（编辑配置文件）

# 3. 重启应用，开始使用！
```

**分享给朋友：**

```bash
# 打包项目
tar -czf mcp-mysql.tar.gz mcp-mysql/

# 发送给朋友，他们安装后连接自己的数据库
```
