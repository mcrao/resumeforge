import { callLLM, MODELS } from "./client";

const OUTREACH_SYSTEM = `You are a professional career coach. Write a concise LinkedIn connection request message from a job applicant to a recruiter.

Requirements:
- Maximum 280 characters
- Mention the specific role they're applying for
- Reference one relevant skill from the applicant
- End with a friendly ask to connect
- Professional but warm tone
- No buzzwords or clichés
- Return ONLY the message text, no quotes or explanation`;

export async function generateOutreachMessage({
  recruiterName,
  roleName,
  companyName,
  applicantSkill,
}: {
  recruiterName: string;
  roleName: string;
  companyName: string;
  applicantSkill: string;
}): Promise<string> {
  const prompt = `Write a LinkedIn connection request from a ${roleName} applicant to ${recruiterName} at ${companyName}.
The applicant's key relevant skill: ${applicantSkill}.
Keep it under 280 characters.`;

  const message = await callLLM({
    model: MODELS.HAIKU,
    system: OUTREACH_SYSTEM,
    prompt,
    maxTokens: 200,
  });

  // Ensure it fits LinkedIn's limit
  return message.trim().slice(0, 280);
}
