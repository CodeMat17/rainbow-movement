import { getSiteContent } from "@/lib/cms"
import { llmsFullTxt, textResponse } from "@/lib/llms"

/** Keep in sync with CMS_REVALIDATE. */
export const revalidate = 300

export async function GET() {
  return textResponse(await llmsFullTxt(await getSiteContent()))
}
