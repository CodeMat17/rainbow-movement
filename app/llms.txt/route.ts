import { getSiteContent } from "@/lib/cms"
import { llmsTxt, textResponse } from "@/lib/llms"

/** Keep in sync with CMS_REVALIDATE. */
export const revalidate = 300

export async function GET() {
  return textResponse(llmsTxt(await getSiteContent()))
}
