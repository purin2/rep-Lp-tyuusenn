"use server"

import { db } from "@/db"
import {
  accountBalances,
  journalEntries,
  subsidiaryAccounts,
  fiscalYears,
} from "@/db/schema"
import { eq, and, asc, desc } from "drizzle-orm"

// Account type for sorting
export type AccountType = "asset" | "liability" | "equity" | "revenue" | "expense"

const ACCOUNT_TYPE_ORDER: Record<AccountType, number> = {
  asset: 1,
  liability: 2,
  equity: 3,
  revenue: 4,
  expense: 5,
}

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: "資産の部",
  liability: "負債の部",
  equity: "純資産の部",
  revenue: "収益の部",
  expense: "費用の部",
}

// Get fiscal years for a client
export async function getFiscalYears(clientId: string) {
  return db
    .select()
    .from(fiscalYears)
    .where(eq(fiscalYears.clientId, clientId))
    .orderBy(desc(fiscalYears.year))
}

// Get monthly balances (for 月次推移表 view)
export async function getMonthlyBalances(
  clientId: string,
  fiscalYearId: string
) {
  const data = await db
    .select()
    .from(accountBalances)
    .where(
      and(
        eq(accountBalances.clientId, clientId),
        eq(accountBalances.fiscalYearId, fiscalYearId)
      )
    )
    .orderBy(asc(accountBalances.displayOrder), asc(accountBalances.accountName), asc(accountBalances.month))

  // Group by account name (use displayOrder for sorting)
  const grouped: Record<
    string,
    {
      accountCode: string
      accountName: string
      accountType: AccountType | null
      displayOrder: number
      months: Record<number, { debit: number; credit: number; balance: number }>
    }
  > = {}

  for (const row of data) {
    const key = row.accountName
    if (!grouped[key]) {
      grouped[key] = {
        accountCode: row.accountCode,
        accountName: row.accountName,
        accountType: row.accountType as AccountType | null,
        displayOrder: row.displayOrder ?? 99999,
        months: {},
      }
    }
    grouped[key].months[row.month] = {
      debit: Number(row.debitAmount) || 0,
      credit: Number(row.creditAmount) || 0,
      balance: Number(row.balance) || 0,
    }
  }

  // Sort by displayOrder (preserves F/S order from Excel)
  const result = Object.values(grouped).sort((a, b) => {
    return a.displayOrder - b.displayOrder
  })

  // Group by account type and add section headers/totals
  const sections: {
    type: "header" | "data" | "subtotal"
    accountType?: AccountType
    label?: string
    accountCode: string
    accountName: string
    months: Record<number, { debit: number; credit: number; balance: number }>
  }[] = []

  let currentType: AccountType | null = null
  let sectionTotals: Record<number, { debit: number; credit: number; balance: number }> = {}

  for (const item of result) {
    const itemType = item.accountType

    // Add section header when type changes
    if (itemType && itemType !== currentType) {
      // Add subtotal for previous section
      if (currentType !== null) {
        sections.push({
          type: "subtotal",
          accountType: currentType,
          accountCode: "",
          accountName: `${ACCOUNT_TYPE_LABELS[currentType]} 合計`,
          months: { ...sectionTotals },
        })
      }

      // Reset totals and add header
      sectionTotals = {}
      currentType = itemType
      sections.push({
        type: "header",
        accountType: currentType,
        label: ACCOUNT_TYPE_LABELS[currentType],
        accountCode: "",
        accountName: ACCOUNT_TYPE_LABELS[currentType],
        months: {},
      })
    }

    // Add data row
    sections.push({
      type: "data",
      accountType: itemType ?? undefined,
      accountCode: item.accountCode,
      accountName: item.accountName,
      months: item.months,
    })

    // Accumulate totals
    if (itemType) {
      for (const [month, values] of Object.entries(item.months)) {
        const m = Number(month)
        if (!sectionTotals[m]) {
          sectionTotals[m] = { debit: 0, credit: 0, balance: 0 }
        }
        sectionTotals[m].debit += values.debit
        sectionTotals[m].credit += values.credit
        sectionTotals[m].balance += values.balance
      }
    }
  }

  // Add final subtotal
  if (currentType !== null) {
    sections.push({
      type: "subtotal",
      accountType: currentType,
      accountCode: "",
      accountName: `${ACCOUNT_TYPE_LABELS[currentType]} 合計`,
      months: { ...sectionTotals },
    })
  }

  return sections
}

// Get trial balance (試算表 view)
export async function getTrialBalance(clientId: string, fiscalYearId: string) {
  const data = await db
    .select()
    .from(accountBalances)
    .where(
      and(
        eq(accountBalances.clientId, clientId),
        eq(accountBalances.fiscalYearId, fiscalYearId),
        eq(accountBalances.month, 0) // month 0 = trial balance total
      )
    )
    .orderBy(asc(accountBalances.accountCode), asc(accountBalances.accountName))

  return data.map((row) => ({
    accountCode: row.accountCode,
    accountName: row.accountName,
    debitAmount: Number(row.debitAmount) || 0,
    creditAmount: Number(row.creditAmount) || 0,
    balance: Number(row.balance) || 0,
  }))
}

// Get journal entries (仕訳帳 view)
export async function getJournalEntries(
  clientId: string,
  fiscalYearId: string,
  limit: number = 500,
  offset: number = 0
) {
  const data = await db
    .select()
    .from(journalEntries)
    .where(
      and(
        eq(journalEntries.clientId, clientId),
        eq(journalEntries.fiscalYearId, fiscalYearId)
      )
    )
    .orderBy(asc(journalEntries.entryDate), asc(journalEntries.entryNumber))
    .limit(limit)
    .offset(offset)

  return data.map((row) => ({
    id: row.id,
    entryDate: row.entryDate,
    entryNumber: row.entryNumber,
    accountCode: row.accountCode,
    accountName: row.accountName,
    subAccountCode: row.subAccountCode,
    subAccountName: row.subAccountName,
    debitAmount: Number(row.debitAmount) || 0,
    creditAmount: Number(row.creditAmount) || 0,
    description: row.description,
  }))
}

// Get subsidiary accounts (補助科目内訳 view)
export async function getSubsidiaryAccounts(
  clientId: string,
  fiscalYearId: string
) {
  const data = await db
    .select()
    .from(subsidiaryAccounts)
    .where(
      and(
        eq(subsidiaryAccounts.clientId, clientId),
        eq(subsidiaryAccounts.fiscalYearId, fiscalYearId)
      )
    )
    .orderBy(
      asc(subsidiaryAccounts.accountCode),
      asc(subsidiaryAccounts.subAccountCode)
    )

  // Group by parent account
  const grouped: Record<
    string,
    {
      accountCode: string
      accountName: string
      subsidiaries: {
        subAccountCode: string
        subAccountName: string
        balance: number
      }[]
      total: number
    }
  > = {}

  for (const row of data) {
    const key = `${row.accountCode}-${row.accountName}`
    if (!grouped[key]) {
      grouped[key] = {
        accountCode: row.accountCode,
        accountName: row.accountName,
        subsidiaries: [],
        total: 0,
      }
    }
    const balance = Number(row.balance) || 0
    grouped[key].subsidiaries.push({
      subAccountCode: row.subAccountCode,
      subAccountName: row.subAccountName,
      balance,
    })
    grouped[key].total += balance
  }

  return Object.values(grouped)
}
