"use server";

import { z } from "zod";

const applicationSchema = z.object({
  name: z.string().min(1, "氏名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  company: z.string().min(1, "会社名を入力してください"),
  position: z.string().min(1, "役職を入力してください"),
  industry: z.string().min(1, "業種を選択してください"),
  employeeCount: z.string().min(1, "従業員数を選択してください"),
  reason: z.string().max(100, "100字以内で入力してください"),
  referrer: z.string(),
});

export type ApplicationFormData = z.infer<typeof applicationSchema>;

export async function submitApplication(
  data: ApplicationFormData
): Promise<{ success: boolean; message: string }> {
  const result = applicationSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      message: "入力内容に誤りがあります。確認してください。",
    };
  }

  // TODO: Google Sheets連携
  console.log("Founding Members応募:", result.data);

  return {
    success: true,
    message: "応募を受け付けました。",
  };
}
