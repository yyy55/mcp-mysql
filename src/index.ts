#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import mysql from 'mysql2/promise';

// 数据库连接池
let pool: mysql.Pool | null = null;

// 从环境变量获取数据库配置
const DB_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || '',
  // 单连接配置（个人使用）
  connectionLimit: 1,           // 只需要1个连接
  waitForConnections: true,
  queueLimit: 0,
  // 超时配置（1分钟）
  connectTimeout: 60000,        // 连接超时 1 分钟
  acquireTimeout: 60000,        // 获取连接超时 1 分钟
  timeout: 60000,               // 查询超时 1 分钟
  // 用完立即断开（10秒空闲即释放）
  idleTimeout: 10000,           // 空闲 10 秒自动断开连接
  enableKeepAlive: false,       // 不保持连接
};

// 初始化数据库连接池
function initializePool() {
  if (!pool) {
    pool = mysql.createPool(DB_CONFIG);
  }
  return pool;
}

// 定义工具
const tools: Tool[] = [
  {
    name: 'mysql_query',
    description:
      '执行 MySQL SQL 语句，支持查询（SELECT）和 DDL 操作（如 CREATE、ALTER、DROP）。查询会返回结果集，DDL 会返回执行结果。',
    inputSchema: {
      type: 'object',
      properties: {
        sql: {
          type: 'string',
          description: '要执行的 SQL 语句（例如：SELECT * FROM users WHERE id = ?，或 CREATE TABLE test (...)）',
        },
        params: {
          type: 'array',
          description: 'SQL 参数数组（可选），用于参数化查询以防止 SQL 注入',
          items: {
            type: ['string', 'number', 'boolean', 'null'],
          },
        },
      },
      required: ['sql'],
    },
  },
  {
    name: 'mysql_insert',
    description:
      '向 MySQL 数据库插入数据（INSERT）。返回插入的记录 ID 和影响的行数。',
    inputSchema: {
      type: 'object',
      properties: {
        table: {
          type: 'string',
          description: '要插入数据的表名',
        },
        data: {
          type: 'object',
          description: '要插入的数据，键值对形式（例如：{"name": "张三", "age": 25}）',
        },
      },
      required: ['table', 'data'],
    },
  },
  {
    name: 'mysql_update',
    description:
      '更新 MySQL 数据库中的数据（UPDATE）。返回影响的行数。',
    inputSchema: {
      type: 'object',
      properties: {
        table: {
          type: 'string',
          description: '要更新的表名',
        },
        data: {
          type: 'object',
          description: '要更新的数据，键值对形式（例如：{"name": "李四", "age": 26}）',
        },
        where: {
          type: 'string',
          description: 'WHERE 条件语句（例如：id = ? 或 status = ?）',
        },
        whereParams: {
          type: 'array',
          description: 'WHERE 条件的参数数组（例如：[1] 或 ["active"]）',
          items: {
            type: ['string', 'number', 'boolean', 'null'],
          },
        },
      },
      required: ['table', 'data', 'where'],
    },
  },
];

// 创建 MCP 服务器
const server = new Server(
  {
    name: 'mcp-mysql',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 处理工具列表请求
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// 处理工具调用请求
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const db = initializePool();

    switch (name) {
      case 'mysql_query': {
        const { sql, params = [] } = args as {
          sql: string;
          params?: any[];
        };

        // 执行查询
        const [rows] = await db.execute(sql, params);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(rows, null, 2),
            },
          ],
        };
      }

      case 'mysql_insert': {
        const { table, data } = args as {
          table: string;
          data: Record<string, any>;
        };

        // 构建 INSERT 语句
        const columns = Object.keys(data);
        const placeholders = columns.map(() => '?').join(', ');
        const values = Object.values(data);

        const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;

        // 执行插入
        const [result] = await db.execute(sql, values);
        const insertResult = result as mysql.ResultSetHeader;

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  insertId: insertResult.insertId,
                  affectedRows: insertResult.affectedRows,
                  message: `成功插入 ${insertResult.affectedRows} 行数据`,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case 'mysql_update': {
        const { table, data, where, whereParams = [] } = args as {
          table: string;
          data: Record<string, any>;
          where: string;
          whereParams?: any[];
        };

        // 构建 UPDATE 语句
        const setClause = Object.keys(data)
          .map((key) => `${key} = ?`)
          .join(', ');
        const values = [...Object.values(data), ...whereParams];

        const sql = `UPDATE ${table} SET ${setClause} WHERE ${where}`;

        // 执行更新
        const [result] = await db.execute(sql, values);
        const updateResult = result as mysql.ResultSetHeader;

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  affectedRows: updateResult.affectedRows,
                  changedRows: updateResult.changedRows,
                  message: `成功更新 ${updateResult.affectedRows} 行数据`,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      default:
        throw new Error(`未知的工具: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              success: false,
              error: errorMessage,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// 优雅关闭函数
async function gracefulShutdown(signal: string) {
  console.error(`收到 ${signal} 信号，正在优雅关闭...`);

  try {
    // 关闭数据库连接池
    if (pool) {
      console.error('正在关闭数据库连接池...');
      await pool.end();
      pool = null;
      console.error('数据库连接池已关闭');
    }

    console.error('资源清理完成，进程退出');
    process.exit(0);
  } catch (error) {
    console.error('关闭过程中出错:', error);
    process.exit(1);
  }
}

// 注册进程信号监听器
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGQUIT', () => gracefulShutdown('SIGQUIT'));

// 捕获未处理的异常
process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的 Promise 拒绝:', reason);
  gracefulShutdown('unhandledRejection');
});

// 启动服务器
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP MySQL 已启动');
}

main().catch((error) => {
  console.error('服务器启动失败:', error);
  process.exit(1);
});
