import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let _r2Client: S3Client | null = null;

function getR2Client(): S3Client {
  if (!_r2Client) {
    _r2Client = new S3Client({
      region: "auto",
      endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return _r2Client;
}

const BUCKET = process.env.CLOUDFLARE_R2_BUCKET ?? "resumeforge";

// Upload a file buffer to R2
export async function uploadFile({
  key,
  body,
  contentType,
}: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<string> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}

// Generate a signed URL for temporary access (1 hour)
export async function getSignedDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
  const client = getR2Client();
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(client, command, { expiresIn });
}

// Delete a file from R2
export async function deleteFile(key: string): Promise<void> {
  const client = getR2Client();
  await client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

// Generate storage key for user files
export function getResumeKey(userId: string, resumeId: string, filename: string): string {
  const ext = filename.split(".").pop() ?? "pdf";
  return `resumes/${userId}/${resumeId}/original.${ext}`;
}

export function getPdfKey(userId: string, transformId: string): string {
  return `transforms/${userId}/${transformId}/resume.pdf`;
}

export function getTexKey(userId: string, transformId: string): string {
  return `transforms/${userId}/${transformId}/resume.tex`;
}
