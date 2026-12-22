import 'dotenv/config'

import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'

import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '../../src/generated/prisma/client'

const apiRoot = resolve(__dirname, '../..')
const prismaCli = require.resolve('prisma/build/index.js')

function urlFor(base: string, database: string): string {
  const url = new URL(base)
  url.pathname = '/' + database
  return url.toString()
}

function connect(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })
}

function prisma(args: string[], url: string): string {
  return execFileSync(process.execPath, [prismaCli, ...args], {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: url },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export interface TestDatabase {
  db: PrismaClient
  url: string
  /** Chạy `prisma migrate diff`, trả về mã thoát: 0 là schema và migration khớp nhau */
  schemaDriftExitCode: () => number
  drop: () => Promise<void>
}

// Tạo database tạm từ DATABASE_URL, nâng cấp từ trống bằng `prisma migrate deploy`.
// Không đụng database phát triển đang dùng.
export async function createTestDatabase(): Promise<TestDatabase> {
  const base = process.env.DATABASE_URL
  if (!base) throw new Error('Thiếu DATABASE_URL')
  const name = 'strideshop_it_' + randomBytes(6).toString('hex')
  const admin = connect(base)
  await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`)
  await admin.$disconnect()
  const url = urlFor(base, name)
  let db: PrismaClient | undefined
  try {
    prisma(['migrate', 'deploy'], url)
    db = connect(url)
  } catch (error) {
    await dropDatabase(base, name)
    throw error
  }
  const client = db
  return {
    db: client,
    url,
    schemaDriftExitCode: () => {
      try {
        prisma(
          [
            'migrate',
            'diff',
            '--from-config-datasource',
            '--to-schema',
            'prisma/schema.prisma',
            '--exit-code',
          ],
          url,
        )
        return 0
      } catch (error) {
        return (error as { status?: number }).status ?? 1
      }
    },
    drop: async () => {
      await client.$disconnect()
      await dropDatabase(base, name)
    },
  }
}

async function dropDatabase(base: string, name: string) {
  const admin = connect(base)
  try {
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`)
  } finally {
    await admin.$disconnect()
  }
}
