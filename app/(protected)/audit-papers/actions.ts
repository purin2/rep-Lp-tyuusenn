"use server"

import { db } from "@/db"
import { accounts, fiscalYears, accountBalances, auditMateriality } from "@/db/schema"
import { eq, and, desc, asc, sql } from "drizzle-orm"

export async function getFiscalYears(clientId: string) {
  return db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.clientId, clientId))
    .orderBy(desc(fiscalYears.year))
}

// Get audit materiality settings
export async function getAuditMateriality(clientId: string, fiscalYearId: string) {
  const [result] = await db
    .select()
    .from(auditMateriality)
    .where(
      and(
        eq(auditMateriality.clientId, clientId),
        eq(auditMateriality.fiscalYearId, fiscalYearId)
      )
    )
    .limit(1)

  return result ?? null
}

// Get accounts that have balance data for a given fiscal year, with ending balance
export async function getAccountsWithBalance(clientId: string, fiscalYearId: string) {
  // Get accounts with their ending balance (month 0 = trial balance / year-end)
  // If month 0 doesn't exist, get the max month's balance
  const balanceData = await db
    .select({
      accountCode: accountBalances.accountCode,
      accountName: accountBalances.accountName,
      endingBalance: sql<string>`
        COALESCE(
          MAX(CASE WHEN ${accountBalances.month} = 0 THEN ABS(${accountBalances.balance}) END),
          MAX(ABS(${accountBalances.balance}))
        )
      `.as("ending_balance"),
    })
    .from(accountBalances)
    .where(
      and(
        eq(accountBalances.clientId, clientId),
        eq(accountBalances.fiscalYearId, fiscalYearId)
      )
    )
    .groupBy(accountBalances.accountCode, accountBalances.accountName)
    .orderBy(asc(accountBalances.accountCode))

  // Get account type info from accounts master
  const accountsMaster = await db
    .select({
      code: accounts.code,
      name: accounts.name,
      accountType: accounts.accountType,
      displayOrder: accounts.displayOrder,
    })
    .from(accounts)
    .where(eq(accounts.clientId, clientId))

  const accountTypeMap = new Map(
    accountsMaster.map((a) => [a.code, { accountType: a.accountType, displayOrder: a.displayOrder }])
  )

  // Merge balance data with account type info
  const result = balanceData.map((b) => {
    const master = accountTypeMap.get(b.accountCode)
    return {
      code: b.accountCode,
      name: b.accountName,
      accountType: master?.accountType ?? null,
      displayOrder: master?.displayOrder ?? 0,
      endingBalance: Number(b.endingBalance) || 0,
    }
  })

  // Sort by account type order, then display order, then code
  const typeOrder: Record<string, number> = {
    asset: 1,
    liability: 2,
    equity: 3,
    revenue: 4,
    expense: 5,
  }

  return result.sort((a, b) => {
    const typeA = a.accountType ? typeOrder[a.accountType] : 99
    const typeB = b.accountType ? typeOrder[b.accountType] : 99
    if (typeA !== typeB) return typeA - typeB
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder
    return a.code.localeCompare(b.code)
  })
}
